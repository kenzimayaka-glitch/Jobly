-- Fixture only for an empty, disposable GitHub Actions PostgreSQL service.
\set ON_ERROR_STOP on
do $$begin
 if exists(select 1 from pg_catalog.pg_tables where schemaname='public') then
   raise exception 'An empty disposable database is required';
 end if;
end$$;
create role anon nologin;
create role authenticated nologin;
create role service_role nologin;
create table public."User"(id text primary key);
create table public."Event"(id text primary key,status text not null,"registrationMode" text not null,
 "campaignStartAt" timestamp not null,"campaignEndAt" timestamp not null,"startAt" timestamp not null,"endAt" timestamp not null);
-- Reproduce default grants on new tables in the hosted public schema.
alter default privileges in schema public grant all on tables to service_role;
\ir ../supabase/migrations/20261225184500_jobly_internal_event_booking.sql
set time zone 'UTC';
insert into public."User" values('a'),('b');
insert into public."Event" values
 ('event','PUBLISHED','INTERNAL',now()-interval '1 day',now()+interval '3 day',now()+interval '1 day',now()+interval '2 day',1),
 ('overlap','PUBLISHED','INTERNAL',now()-interval '1 day',now()+interval '3 day',now()+interval '1 day',now()+interval '2 day',null),
 ('expired','PUBLISHED','INTERNAL',now()-interval '2 day',now()-interval '1 day',now()-interval '2 day',now()-interval '1 day',null),
 ('started','PUBLISHED','INTERNAL',now()-interval '2 day',now()+interval '1 day',now()-interval '2 day',now()+interval '1 day',null),
 ('other','PUBLISHED','EXTERNAL',now()-interval '1 day',now()+interval '3 day',now()+interval '1 day',now()+interval '2 day',null);
do $$begin
 if has_function_privilege('authenticated','public.jobly_event_booking(text,text,text)','execute')
 or has_function_privilege('anon','public.jobly_event_booking(text,text,text)','execute')
 or has_table_privilege('authenticated','public."JoblyEventBooking"','select') then raise exception 'Unexpected private access'; end if;
 if has_table_privilege('service_role', 'public."JoblyEventBooking"', 'SELECT,INSERT,UPDATE,DELETE,TRUNCATE,REFERENCES,TRIGGER')
 or not has_function_privilege('service_role','public.jobly_event_booking(text,text,text)','execute')
 then raise exception 'Service role must use the booking function exclusively'; end if;
end$$;
set role service_role;
do $$
declare test record; actual jsonb;
begin
 for test in select * from(values
 ('event','a','READ','{"registered":false,"remaining":1}'),
 ('event','a','REGISTER','{"registered":true,"remaining":0}'),
 ('event','a','REGISTER','{"registered":true,"remaining":0}'),
 ('event','b','CANCEL','{"registered":false,"remaining":0}'),
 ('event','b','REGISTER','{"error":"FULL"}'),
 ('overlap','a','REGISTER','{"error":"OVERLAP"}'),
 ('expired','a','REGISTER','{"error":"UNAVAILABLE"}'),
 ('other','a','REGISTER','{"error":"UNAVAILABLE"}'),
 ('started','b','REGISTER','{"error":"CLOSED"}'),
 ('event','a','CANCEL','{"registered":false,"remaining":1}'),
 ('event','a','CANCEL','{"registered":false,"remaining":1}'),
 ('event','b','REGISTER','{"registered":true,"remaining":0}'),
 ('event','a','READ','{"registered":false,"remaining":0}'),
 ('event','a','DELETE','{"error":"ACTION"}'),
 ('overlap','unknown','REGISTER','{"error":"FORBIDDEN"}')
 ) as cases(event_id,actor,verb,expected) loop
   actual:=public.jobly_event_booking(test.event_id,test.actor,test.verb);
   if actual is null or not (actual @> test.expected::jsonb) then raise exception 'Case % failed: %',test,actual; end if;
 end loop;
end$$;
reset role;
