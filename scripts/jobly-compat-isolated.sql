-- Empty disposable PostgreSQL service only. All fixtures and roles roll back.
\set ON_ERROR_STOP on
begin;
do $$
begin
  if exists(select from pg_catalog.pg_tables where schemaname='public')
     or exists(select from pg_roles where rolname in ('anon','authenticated','service_role')) then
    raise exception 'An empty disposable PostgreSQL service is required';
  end if;
end $$;
create role anon nologin;
create role authenticated nologin;
create role service_role nologin bypassrls;
create table public."User"(id text primary key);
create table public."CareerMission"(
  id text primary key, "userId" text references public."User"(id),
  status text not null, "completedAt" timestamp
);
insert into public."User" values ('a'),('b'),('admin');
insert into public."CareerMission" values ('historic','a','COMPLETED','2025-07-10');
grant select, insert, update on public."CareerMission" to service_role;

\ir ../supabase/migrations/20261226070200_jobly_opportunity_audit_and_missions.sql

do $$
begin
  if not (select relrowsecurity from pg_class where oid='public."AuditLog"'::regclass)
    or has_table_privilege('anon','public."AuditLog"','select,insert,update,delete')
    or has_table_privilege('authenticated','public."AuditLog"','select,insert,update,delete')
    or has_table_privilege('service_role','public."AuditLog"','update,delete,truncate') then
    raise exception 'Unexpected ledger privileges';
  end if;
  if not exists (select from public."CareerMission" where id='historic' and "createdAt" is null
                 and "updatedAt" is null and "completedAt"='2025-07-10') then
    raise exception 'Historical mission was rewritten';
  end if;
end $$;
set local role service_role;
insert into public."AuditLog" ("userId",action,"entityType","entityId",metadata,"createdAt") values
 ('a','OPPORTUNITY_FEEDBACK_INTERESTED','Job','job-1','{"source":"discovery"}','2026-11-02'),
 ('b','OPPORTUNITY_FEEDBACK_APPLIED','Job','job-1','{}','2026-11-03'),
 ('a','OPPORTUNITY_FEEDBACK_NOT_RELEVANT','Job','job-1','{}','2026-11-01');
insert into public."AuditLog" (id,"userId",action,"entityType","entityId")
 values ('explicit-id','admin','ADMIN_ACCOUNT_INVITED','User','b');
insert into public."CareerMission" (id,"userId",status) values ('new','a','PROPOSED');

do $$
declare latest text;
begin
  select action into latest from public."AuditLog"
   where "userId"='a' and "entityType"='Job' and "entityId"='job-1'
   order by "createdAt" desc, id desc limit 1;
  if latest is distinct from 'OPPORTUNITY_FEEDBACK_INTERESTED' then raise exception 'Wrong ranking input'; end if;
  if (select count(*) from public."AuditLog" where id is not null and "createdAt" is not null)<>4 then
    raise exception 'Audit inserts or defaults missing';
  end if;
  begin
    insert into public."AuditLog" ("userId",action,"entityType") values ('missing','x','Job');
    raise exception 'Unknown actor accepted';
  exception when foreign_key_violation then null;
  end;
  if not exists (select from public."CareerMission" where id='new' and "createdAt" is not null
                 and "updatedAt" is not null) then raise exception 'New mission timestamps missing'; end if;
  update public."CareerMission" set status='ACCEPTED', "updatedAt"='2026-11-05T00:00:00Z'
    where id='new' and "userId"='a' and status='PROPOSED';
  if not found then raise exception 'Mission update failed'; end if;
  update public."CareerMission" set status='PROPOSED'
    where id='new' and "userId"='a' and "updatedAt"='2026-11-04T00:00:00Z';
  if found then raise exception 'Stale mission rollback passed'; end if;
  update public."CareerMission" set status='PROPOSED'
    where id='new' and "userId"='a' and "updatedAt"='2026-11-05T00:00:00Z';
  if not found then raise exception 'Matching mission rollback failed'; end if;
end $$;
reset role;
rollback;
\echo 'PASS Jobly private audit, ranking, permissions, historical and new missions, rollback'
