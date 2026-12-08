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

-- Native Auth representative fixture and Storage object policy test.
create function auth.uid() returns uuid language sql stable as $$select nullif(auth.jwt()->>'sub','')::uuid$$;
grant execute on function auth.uid() to authenticated;
create table auth.users(id uuid primary key,email_confirmed_at timestamptz,raw_app_meta_data jsonb,banned_until timestamptz);
create table auth.sessions(id uuid primary key,user_id uuid references auth.users(id),not_after timestamptz);
insert into auth.users values('00000000-0000-4000-8000-000000000001',now(),'{"jobly_managed_v2":true}',null);
insert into auth.sessions values('00000000-0000-4000-8000-000000000002','00000000-0000-4000-8000-000000000001',null);
create schema storage;
create table storage.objects(id text primary key);
alter table storage.objects enable row level security;
grant usage on schema storage to authenticated;
grant select,insert,update,delete on storage.objects to authenticated;
create policy fixture_storage_access on storage.objects for all to authenticated using(true) with check(true);
insert into storage.objects values('synthetic-object');
