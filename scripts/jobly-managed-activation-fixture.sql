-- CI disposable only. No real data.
create schema auth;
create function auth.jwt() returns jsonb language sql stable as $$select coalesce(nullif(current_setting('request.jwt.claims',true),''),'{}')::jsonb$$;
grant usage on schema auth to authenticated;
grant execute on function auth.jwt() to authenticated;
create table public."User"(id text primary key,username text unique);
alter table public."User" enable row level security;
grant select on public."User" to authenticated;
create policy visible_fixture on public."User" for select to authenticated using(true);
insert into public."User" values('legacy','Legacy'),('candidate',null);
create table public."AdminManagedAccount"("userId" text primary key,"status" text);
alter table public."AdminManagedAccount" enable row level security;
grant all on public."User",public."AdminManagedAccount" to service_role;
