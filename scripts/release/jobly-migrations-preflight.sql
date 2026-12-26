-- JOBLY-PROD. Metadata only. Check that every result is true before the rollback probe.
with targets as (
  select to_regclass('public."JoblyEventBooking"') as booking,
         to_regclass('public."AuditLog"') as audit,
         to_regprocedure('public.jobly_event_booking(text,text,text)') as rpc
), base as (
  select c.* from pg_class c where c.relnamespace='public'::regnamespace
  and c.relname in ('User','Event','JoblyEventBooking','AuditLog','CareerJourney','CareerMission')
), changed as (
  select c.relname,a.attname,a.atttypid,a.attnotnull,a.atthasdef
  from base c join pg_attribute a on a.attrelid=c.oid and not a.attisdropped
)
select
  (select count(*)=6 and bool_and(relkind='r' and not relhasrules) from base) as tables_ready,
  exists(select from changed where relname='Event' and attname='registrationCapacity'
         and atttypid='integer'::regtype and not attnotnull) as capacity_column,
  (select count(*)=2 from changed where relname='CareerMission' and attname in ('createdAt','updatedAt')
       and atttypid='timestamptz'::regtype and not attnotnull and atthasdef) as mission_dates,
  (select count(*)=2 and bool_and(relrowsecurity) from base where oid in (booking,audit)) as private_rls,
  not exists(
    select from base cross join (values ('anon'),('authenticated')) as roles(role_name)
    where oid in (booking,audit) and has_table_privilege(role_name::name,oid,'SELECT,INSERT,UPDATE,DELETE,TRUNCATE,TRIGGER,REFERENCES')
  ) as no_client_grants,
  booking is not null and not has_table_privilege('service_role',booking,'SELECT,INSERT,UPDATE,DELETE,TRUNCATE,TRIGGER,REFERENCES') as booking_rpc_only,
  audit is not null and has_table_privilege('service_role',audit,'SELECT')
    and has_table_privilege('service_role',audit,'INSERT')
    and not has_table_privilege('service_role',audit,'UPDATE,DELETE,TRUNCATE,TRIGGER,REFERENCES') as append_only_audit,
  rpc is not null and has_function_privilege('service_role',rpc,'EXECUTE')
    and not has_function_privilege('authenticated',rpc,'EXECUTE')
    and not has_function_privilege('anon',rpc,'EXECUTE')
    and exists(select from pg_proc where oid=rpc and prosecdef and
      encode(sha256(convert_to(prosrc,'UTF8')),'hex')='8f2f34b0d39fc82960099ad843200468ed80f4b492eb9abcbaf0e901dfb215e4')
    as known_server_rpc,
  pg_has_role(current_user,'service_role','MEMBER')
    and has_language_privilege('service_role','plpgsql','USAGE')
    and (select bool_and(has_table_privilege('service_role',oid,'SELECT') and has_table_privilege('service_role',oid,'INSERT'))
         from base where relname in ('User','Event','CareerJourney','CareerMission'))
    and has_table_privilege('service_role','public."CareerMission"','UPDATE') as fixture_access,
  not exists (
    select from base b join pg_trigger t on t.tgrelid=b.oid
    join pg_proc p on p.oid=t.tgfoid join pg_namespace n on n.oid=p.pronamespace
    where not t.tgisinternal and t.tgenabled<>'D'
      and ((t.tgtype & 4)<>0 or (b.relname='CareerMission' and (t.tgtype & 16)<>0)
        or (b.relname='JoblyEventBooking' and (t.tgtype & 8)<>0))
      and not (b.relname='User' and t.tgname='jobly_identity_alias_reservation'
        and n.nspname='jobly_identity_private' and p.proname='reserve_alias'
        and encode(sha256(convert_to(p.prosrc,'UTF8')),'hex')='e4b165d957073d32527d8e067e224fe6b7f67e0d2d3db8812856daa4d7ba82fc')
  ) as no_unreviewed_write_triggers
from targets;
