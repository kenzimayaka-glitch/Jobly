-- R01. Metadata only. Require all seven results to be true.
-- The probe explicitly supplies the AdminManagedAccount id, so its default does not run.
with reviewed(signature,digest) as (values
  ('jobly_identity_private.reserve_alias()','e4b165d957073d32527d8e067e224fe6b7f67e0d2d3db8812856daa4d7ba82fc'),
  ('public.jobly_managed_session_allowed(uuid,uuid)','588ca83faa8712927760f8a1b1953502daecb64a9176202a3b66618476b8d20a'),
  ('public.revoke_jobly_device_session(text,uuid,text)','9b13bb4ca70be122fab3762361d5e58fb4732a9d00d52cad4037b466ea720cfa'),
  ('public.register_jobly_device_session(text,uuid,text,text,text)','ead2360badf031ec3d329642169e6f50c5c1700af16ca3c8b35c6f1b24a91130'),
  ('public.jobly_enqueue_match_scan(text,text)','6c9b8707d90a78a5b6584bcb4200248b13cad5f8b6cafee5ac92067d2ae8e66c'),
  ('public.jobly_enqueue_push()','bf1c482c36c478e2c7c33aab04f1f1e66c968a675a41499e701a728db243a8c9'),
  ('public.jobly_match_changed()','ee5b3ca0cefcc2a33d778ef01ca17f77b7ceb2f9efe5b39754bc58eb009521ee'),
  ('public.jobly_new_notice(text,text,text,text,text,text,jsonb,text)','c00c5c560ece4faf7cd3f25d3ef0ac83a808c55e353d9021872e251114dbf02a'),
  ('public.jobly_security_notification()','4fe90bb00c41df4a847e6de8a4993d7707571776dbb7923a8ec027617dc71a14')
), triggers_expected(relation_name,trigger_name,kind,signature) as (values
  ('Notification','jobly_notifications_push',5,'public.jobly_enqueue_push()'),
  ('Profile','jobly_match_profile_changed',21,'public.jobly_match_changed()'),
  ('User','jobly_identity_alias_reservation',23,'jobly_identity_private.reserve_alias()'),
  ('User','jobly_match_user_changed',17,'public.jobly_match_changed()'),
  ('UserDeviceSession','jobly_security_notification',29,'public.jobly_security_notification()')
), touched as (
  select oid,relname,relkind,relhasrules,relrowsecurity from pg_class
  where relnamespace='public'::regnamespace and relname in ('User','Profile','JoblyIdentityAlias','AdminManagedAccount','JoblyManagedActivation','UserDeviceSession','JoblyMatchScan','JoblyNotificationDevice','Notification','JoblyPushDelivery')
), triggers_active as (
  select c.relname::text relation_name,t.tgname::text trigger_name,t.tgtype::int kind,t.tgfoid fn
  from touched c join pg_trigger t on t.tgrelid=c.oid
  where not t.tgisinternal and t.tgenabled<>'D' and
    ((t.tgtype & 4)<>0 or ((t.tgtype & 16)<>0 and c.relname in ('User','UserDeviceSession','JoblyIdentityAlias','JoblyMatchScan'))
       or ((t.tgtype & 8)<>0 and c.relname='JoblyNotificationDevice'))
), checks as (
  select
    (select count(*)=10 and bool_and(relkind='r' and not relhasrules and relrowsecurity) from touched) as private_tables,
    not exists (select from touched t join pg_attrdef d on d.adrelid=t.oid
      join pg_attribute a on a.attrelid=t.oid and a.attnum=d.adnum
      where pg_get_expr(d.adbin,d.adrelid) ~ '[a-zA-Z0-9_]+\('
        and pg_get_expr(d.adbin,d.adrelid) not in ('now()','gen_random_uuid()','(gen_random_uuid())::text')
        and not (t.relname='AdminManagedAccount' and a.attname='id' and a.attgenerated=''))
      and not exists (select from touched t join pg_attribute a on a.attrelid=t.oid
        where a.attidentity<>'' and not a.attisdropped) as no_unreviewed_defaults,
    not exists (select from reviewed r left join pg_proc p on p.oid=to_regprocedure(r.signature)
      where encode(sha256(convert_to(p.prosrc,'UTF8')),'hex') is distinct from r.digest) as reviewed_routines,
    not exists (select from triggers_active a full join triggers_expected e using(relation_name,trigger_name,kind)
      where a.fn is null or a.fn is distinct from to_regprocedure(e.signature)::oid) as reviewed_triggers,
    (select count(*)=3 and bool_and(has_function_privilege('service_role',to_regprocedure(signature),'EXECUTE')
       and not has_function_privilege('authenticated',to_regprocedure(signature),'EXECUTE')
       and not has_function_privilege('anon',to_regprocedure(signature),'EXECUTE'))
       from reviewed where signature in ('public.jobly_managed_session_allowed(uuid,uuid)',
         'public.register_jobly_device_session(text,uuid,text,text,text)','public.revoke_jobly_device_session(text,uuid,text)')) as server_only_rpc,
    not exists(select from touched where has_table_privilege('anon',oid,'SELECT,INSERT,UPDATE,DELETE')
       or has_table_privilege('authenticated',oid,'SELECT,INSERT,UPDATE,DELETE')) as no_client_grants,
    pg_has_role(current_user,'service_role','MEMBER') and has_language_privilege('service_role','plpgsql','USAGE')
      and (select bool_and(has_table_privilege('service_role',oid,'SELECT')
        and (relname not in ('User','Profile','AdminManagedAccount','JoblyManagedActivation') or has_table_privilege('service_role',oid,'INSERT'))
        and (relname<>'User' or has_table_privilege('service_role',oid,'UPDATE'))) from touched) as fixture_access
)
select * from checks;
