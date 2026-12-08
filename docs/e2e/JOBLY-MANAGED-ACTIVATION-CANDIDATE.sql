-- Historical rehearsal candidate retained. The current staged version is docs/e2e/migrations/JOBLY-IDENTITY-V2-V1.sql.
-- Candidate schema; review and exercise in disposable PostgreSQL/E2E before migration.
-- DO NOT execute on production. Requires existing User and AdminManagedAccount.
begin;
create schema if not exists jobly_identity_private;
revoke all on schema jobly_identity_private from public,anon,authenticated;
create unique index if not exists "User_username_normalized_v2_key" on public."User"(lower(btrim(username))) where username is not null;
create table public."JoblyIdentityAlias" (
 "normalized" text primary key,
 "ownerUserId" text not null,
 "retiredAt" timestamptz
);
alter table public."JoblyIdentityAlias" enable row level security;
revoke all on public."JoblyIdentityAlias" from public,anon,authenticated;
grant all on public."JoblyIdentityAlias" to service_role;
insert into public."JoblyIdentityAlias"("normalized","ownerUserId")
select lower(btrim(username)),id from public."User" where username is not null;
create function jobly_identity_private.reserve_alias() returns trigger language plpgsql security definer set search_path=pg_catalog,public as $$
declare old_key text; new_key text; reserved text;
begin
 if TG_OP='UPDATE' then old_key:=lower(btrim(old.username)); end if;
 new_key:=lower(btrim(new.username));
 if new_key is not distinct from old_key then return new; end if;
 if new_key is not null then
  insert into public."JoblyIdentityAlias"("normalized","ownerUserId") values(new_key,new.id)
  on conflict do nothing returning "normalized" into reserved;
  if reserved is null then raise exception 'IDENTITY_ALIAS_RESERVED' using errcode='23505'; end if;
 end if;
 if old_key is not null then update public."JoblyIdentityAlias" set "retiredAt"=now() where "normalized"=old_key and "ownerUserId"=new.id; end if;
 return new;
end $$;
revoke all on function jobly_identity_private.reserve_alias() from public,anon,authenticated;
create trigger jobly_identity_alias_reservation before insert or update of username on public."User" for each row execute function jobly_identity_private.reserve_alias();
create table public."JoblyManagedActivation" (
 "userId" text primary key references public."User"(id) on delete cascade,
 "authUserId" text not null unique,
 "initialIdentifier" text not null,
 "nonce" text not null,
 "codeDigest" text not null,
 "codeExpiresAt" timestamptz not null,
 "inviteExpiresAt" timestamptz not null,
 "attempts" integer not null default 0 check ("attempts" between 0 and 5),
 "state" text not null default 'PENDING' check ("state" in ('PENDING','VERIFIED','COMMITTING','ACTIVE')),
 "grantDigest" text,
 "grantExpiresAt" timestamptz,
 "activatedAt" timestamptz
);
alter table public."JoblyManagedActivation" enable row level security;
revoke all on public."JoblyManagedActivation" from public,anon,authenticated;
grant all on public."JoblyManagedActivation" to service_role;
-- Live check for suspended or incomplete managed accounts, including stale JWTs.
create function jobly_identity_private.managed_access_allowed() returns boolean language sql stable security definer set search_path=pg_catalog,public as $$
 select case when coalesce(auth.jwt()->'app_metadata'->>'jobly_activation_pending','false')='true' then false
 when exists(select 1 from public."JoblyManagedActivation" a where a."authUserId"=auth.jwt()->>'sub') or coalesce(auth.jwt()->'app_metadata'->>'jobly_managed_v2','false')='true' then exists(select 1 from public."JoblyManagedActivation" a join public."AdminManagedAccount" m on m."userId"=a."userId" where a."authUserId"=auth.jwt()->>'sub' and a.state='ACTIVE' and m.status='ACTIVE')
 else true end
$$;
revoke all on function jobly_identity_private.managed_access_allowed() from public,anon,authenticated;
grant usage on schema jobly_identity_private to authenticated;
grant execute on function jobly_identity_private.managed_access_allowed() to authenticated;
-- Defense in depth for pending native tokens, even if a provider issues one
-- before the ban. Restrictive policies never broaden existing RLS access.
-- Review every table/Storage/RPC/view in isolated qualification before enabling.
do $$ declare t record; begin
 for t in select n.nspname as ns,c.relname as name from pg_class c join pg_namespace n on n.oid=c.relnamespace
 where n.nspname in ('public','storage') and c.relkind in ('r','p') and c.relrowsecurity
 loop
  execute format('create policy jobly_pending_activation_deny on %I.%I as restrictive for all to authenticated using ((select jobly_identity_private.managed_access_allowed())) with check ((select jobly_identity_private.managed_access_allowed()))',t.ns,t.name);
 end loop;
end $$;
commit;
