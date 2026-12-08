-- JOBLY Identity V2 staged migration revision 2 (2026-12-08).
-- NOT auto-deployed; apply in disposable E2E only after preflight. PROD backup gate remains.
begin;
set local lock_timeout = '1500ms';
set local statement_timeout = '30s';
do $$ begin
 if exists(select 1 from public."User" where username is not null group by lower(btrim(username)) having count(*)>1) or exists(select 1 from public."User" where username is not null and btrim(username)='') then raise exception 'IDENTITY_ALIAS_PREFLIGHT_FAILED'; end if;
end $$;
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
 if TG_OP='DELETE' then
  update public."JoblyIdentityAlias" set "retiredAt"=coalesce("retiredAt",now()) where "normalized"=lower(btrim(old.username)) and "ownerUserId"=old.id;
  return old;
 end if;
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
create trigger jobly_identity_alias_retire_delete before delete on public."User" for each row execute function jobly_identity_private.reserve_alias();
create table public."JoblyManagedActivation" (
 "userId" text primary key references public."User"(id) on delete cascade,
 "authUserId" text not null unique,
 "initialIdentifier" text not null unique,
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
 when exists(select 1 from public."JoblyManagedActivation" a where a."authUserId"=auth.jwt()->>'sub') or coalesce(auth.jwt()->'app_metadata'->>'jobly_managed_v2','false')='true' or exists(select 1 from auth.users u where u.id=auth.uid() and (coalesce(u.raw_app_meta_data->>'jobly_managed_v2','false')='true' or coalesce(u.raw_app_meta_data->>'jobly_activation_pending','false')='true')) then exists(select 1 from public."JoblyManagedActivation" a join public."AdminManagedAccount" m on m."userId"=a."userId" join auth.users u on u.id=auth.uid() and u.id::text=a."authUserId" join auth.sessions s on s.user_id=u.id and s.id::text=auth.jwt()->>'session_id' where a."authUserId"=auth.jwt()->>'sub' and a.state='ACTIVE' and m.status='ACTIVE' and u.email_confirmed_at is not null and coalesce(u.raw_app_meta_data->>'jobly_activation_pending','false')<>'true' and (u.banned_until is null or u.banned_until<=now()) and (s.not_after is null or s.not_after>now()))
 else true end
$$;
revoke all on function jobly_identity_private.managed_access_allowed() from public,anon,authenticated;
grant usage on schema jobly_identity_private to authenticated;
grant execute on function jobly_identity_private.managed_access_allowed() to authenticated;
-- The server calls this service-only RPC after the Auth provider verifies the token.
-- No client may invoke it or select the underlying auth schema.
create function public.jobly_managed_session_allowed(p_auth_user_id uuid,p_session_id uuid) returns boolean
language sql stable security definer set search_path=pg_catalog,public as $$
 select exists(select 1 from public."JoblyManagedActivation" a join public."AdminManagedAccount" m on m."userId"=a."userId" join auth.users u on u.id=p_auth_user_id and u.id::text=a."authUserId" join auth.sessions s on s.user_id=u.id and s.id=p_session_id where a.state='ACTIVE' and m.status='ACTIVE' and u.email_confirmed_at is not null and coalesce(u.raw_app_meta_data->>'jobly_activation_pending','false')<>'true' and (u.banned_until is null or u.banned_until<=now()) and (s.not_after is null or s.not_after>now()))
$$;
revoke all on function public.jobly_managed_session_allowed(uuid,uuid) from public,anon,authenticated;
grant execute on function public.jobly_managed_session_allowed(uuid,uuid) to service_role;
-- Defense in depth for pending native tokens, even if a provider issues one
-- before the ban. Restrictive policies never broaden existing RLS access.
-- Only storage.objects is an application data target. Never alter provider-internal storage tables.
-- Fail closed if the Storage object policy cannot be installed; no policy omissions silently accepted.
do $$ declare t record; begin
 if not exists(select 1 from pg_class c join pg_namespace n on n.oid=c.relnamespace where n.nspname='storage' and c.relname='objects' and c.relrowsecurity) then raise exception 'STORAGE_OBJECT_RLS_REQUIRED'; end if;
 for t in select n.nspname as ns,c.relname as name from pg_class c join pg_namespace n on n.oid=c.relnamespace
 where (n.nspname='public' or (n.nspname='storage' and c.relname='objects')) and c.relkind in ('r','p') and c.relrowsecurity
 loop
  execute format('create policy jobly_pending_activation_deny on %I.%I as restrictive for all to authenticated using ((select jobly_identity_private.managed_access_allowed())) with check ((select jobly_identity_private.managed_access_allowed()))',t.ns,t.name);
 end loop;
end $$;
commit;
