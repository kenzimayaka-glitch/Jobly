-- JOBLY-PROD. Metadata only. All seven results must be true before the rollback probe.
-- Reviewed routines enqueue only transactional database rows. No external call is allowed.
with reviewed(signature,body_hash) as (values
  ('public.create_application_with_quota(uuid,integer,jsonb)','dcdd04ae9bab4598e77ed99ad1bf2520b7df6fa0c5518b869a1110133c38eb30'),
  ('public.jobly_android_offer(uuid,uuid,text,text,text,text,integer,uuid)','7c6742e4e271a52d22a765da4cb45ed124276797e3ec0fa4ed0ba7a6c42498b7'),
  ('public.jobly_application_notification()','84ad205f762ea050b1497db172036c662471398de34f0e9082b0059badc64b0b'),
  ('public.jobly_enqueue_push()','bf1c482c36c478e2c7c33aab04f1f1e66c968a675a41499e701a728db243a8c9'),
  ('public.jobly_match_changed()','ee5b3ca0cefcc2a33d778ef01ca17f77b7ceb2f9efe5b39754bc58eb009521ee'),
  ('public.jobly_view_counts(uuid)','a23b9559a633ce095f60cf96af0460f4704ca73ded15d2007de670b6003ceae1'),
  ('public.recruitment360_bootstrap_application()','52f3b65c02a2ead293a3cdaa75dd5f5da47c898844365e577f1126d8112bbc12'),
  ('public.recruitment360_bootstrap_recruiter_job()','3f65b864233340a2f1712d811cbed8703c19b224ffedcefa93c969619bb8e5d4'),
  ('public.jobly_enqueue_match_scan(text,text)','6c9b8707d90a78a5b6584bcb4200248b13cad5f8b6cafee5ac92067d2ae8e66c'),
  ('jobly_identity_private.reserve_alias()','e4b165d957073d32527d8e067e224fe6b7f67e0d2d3db8812856daa4d7ba82fc')
), known_triggers(table_name,trigger_name,signature) as (values
  ('Application','application_notifications_trigger','public.jobly_application_notification()'),
  ('Application','recruitment360_bootstrap_application','public.recruitment360_bootstrap_application()'),
  ('Notification','jobly_notifications_push','public.jobly_enqueue_push()'),
  ('RecruiterJob','jobly_match_recruiter_job_changed','public.jobly_match_changed()'),
  ('RecruiterJob','recruitment360_bootstrap_recruiter_job','public.recruitment360_bootstrap_recruiter_job()'),
  ('User','jobly_identity_alias_reservation','jobly_identity_private.reserve_alias()')
), touched as (
  select oid,relname,relhasrules,relkind,relrowsecurity from pg_class where relnamespace='public'::regnamespace
  and relname in ('User','RecruiterJob','Application','jobly_direct_receipts','jobly_detail_views','Notification','CareerJourney','CareerMission','RecruitmentApplicationState','Recruitment360','RecruitmentRole','JoblyPushDelivery','JoblyMatchScan')
), actual_triggers as (
  select c.relname::text as table_name, t.tgname::text as trigger_name, t.tgfoid as function_id
  from touched c join pg_trigger t on t.tgrelid=c.oid
  where not t.tgisinternal and t.tgenabled<>'D' and
    ((t.tgtype & 4)<>0 or ((t.tgtype & 16)<>0 and c.relname in ('Application','RecruiterJob','JoblyMatchScan','CareerMission')))
), rpc as (
  select to_regprocedure(signature) as id from reviewed where signature like 'public.jobly_android_offer(%'
    or signature like 'public.jobly_view_counts(%' or signature like 'public.create_application_with_quota(%'
), checks as (
  select
    (select count(*)=13 and bool_and(relkind='r' and not relhasrules) from touched) as tables_ready,
    not exists (select from information_schema.columns c join touched t on c.table_name=t.relname
        where c.table_schema='public' and (c.is_identity='YES' or c.column_default ilike '%nextval%')) as no_sequence_defaults,
    not exists (select from reviewed r left join pg_proc p on p.oid=to_regprocedure(r.signature)
        where encode(sha256(convert_to(p.prosrc,'UTF8')),'hex') is distinct from r.body_hash) as routine_bodies_reviewed,
    not exists (
      select from actual_triggers a full join known_triggers k using(table_name,trigger_name)
      where a.function_id is null or a.function_id is distinct from to_regprocedure(k.signature)::oid
    ) as all_triggers_reviewed,
    (select count(*)=3 and bool_and(id is not null and has_function_privilege('service_role',id,'EXECUTE') and
      not has_function_privilege('anon',id,'EXECUTE') and not has_function_privilege('authenticated',id,'EXECUTE')) from rpc) as server_only_rpcs,
    (select count(*)=2 and bool_and(relrowsecurity and
      not has_table_privilege('anon',oid,'SELECT,INSERT,UPDATE,DELETE') and
      not has_table_privilege('authenticated',oid,'SELECT,INSERT,UPDATE,DELETE')) from touched
      where relname in ('jobly_detail_views','jobly_direct_receipts')) as private_views_and_receipts,
    pg_has_role(current_user,'service_role','MEMBER') and has_language_privilege('service_role','plpgsql','USAGE')
      and has_table_privilege('service_role','public."JoblyNotificationDevice"','SELECT')
      and (select bool_and(has_table_privilege('service_role',oid,'SELECT') and
        (relname not in ('User','RecruiterJob','Application','jobly_direct_receipts','jobly_detail_views','CareerJourney','CareerMission')
           or has_table_privilege('service_role',oid,'INSERT')) and
        (relname not in ('RecruiterJob','Application','CareerMission') or has_table_privilege('service_role',oid,'UPDATE')))
        from touched) as required_grants
)
select * from checks;
