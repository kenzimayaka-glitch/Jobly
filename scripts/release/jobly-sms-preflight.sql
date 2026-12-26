-- R06. Read-only metadata inspection. Require all seven checks to be true.
-- No account, merchant, device, phone number, payment or receipt data is returned.
with reviewed(signature,digest) as (values
  ('public.finalize_payment(text,text,text,integer,timestamp with time zone,text)','ff7005ccb43b65860c27cf56bdf71f5399487279adce64d6faece87a7701b577'),
  ('public.finalize_payment_from_sms(uuid,text,text,timestamp with time zone,text)','703e9881dee74724c77024ba55ef1f79070416f41c96233996b0f74119415eaf'),
  ('public.jobly_billing_notification()','acb90fe804c5902a1d38a7f14ae530d41b0075ab24fa81b0edc2b28eafe0b77b'),
  ('public.jobly_enqueue_push()','bf1c482c36c478e2c7c33aab04f1f1e66c968a675a41499e701a728db243a8c9'),
  ('public.jobly_new_notice(text,text,text,text,text,text,jsonb,text)','c00c5c560ece4faf7cd3f25d3ef0ac83a808c55e353d9021872e251114dbf02a'),
  ('jobly_identity_private.reserve_alias()','e4b165d957073d32527d8e067e224fe6b7f67e0d2d3db8812856daa4d7ba82fc')
), triggers_expected(relation_name,trigger_name,kind,signature) as (values
  ('Notification','jobly_notifications_push',5,'public.jobly_enqueue_push()'),
  ('Subscription','jobly_billing_notification',21,'public.jobly_billing_notification()'),
  ('User','jobly_identity_alias_reservation',23,'jobly_identity_private.reserve_alias()')
), touched as (
  select oid,relname,relkind,relhasrules,relrowsecurity from pg_class
  where relnamespace='public'::regnamespace and relname in ('User','Subscription','Payment','PaymentSmsReceipt','PaymentSmsDevice','Notification','JoblyPushDelivery')
), triggers_active as (
  select c.relname::text relation_name,t.tgname::text trigger_name,t.tgtype::int kind,t.tgfoid fn
  from touched c join pg_trigger t on t.tgrelid=c.oid
  where not t.tgisinternal and t.tgenabled<>'D' and
    ((t.tgtype & 4)<>0 or ((t.tgtype & 16)<>0 and c.relname in ('Payment','PaymentSmsReceipt','PaymentSmsDevice','Subscription')))
), checks as (
  select
    (select count(*)=7 and bool_and(relkind='r' and not relhasrules and relrowsecurity) from touched) as private_tables,
    not exists (select from touched t join pg_attrdef d on d.adrelid=t.oid
      where pg_get_expr(d.adbin,d.adrelid) ~ '[a-zA-Z0-9_]+\('
        and pg_get_expr(d.adbin,d.adrelid) not in ('now()','gen_random_uuid()','(gen_random_uuid())::text'))
      and not exists (select from touched t join pg_attribute a on a.attrelid=t.oid
        where a.attidentity<>'' and not a.attisdropped) as no_unreviewed_defaults,
    not exists (select from reviewed r left join pg_proc p on p.oid=to_regprocedure(r.signature)
      where encode(sha256(convert_to(p.prosrc,'UTF8')),'hex') is distinct from r.digest) as reviewed_routines,
    not exists (select from triggers_active a full join triggers_expected e using(relation_name,trigger_name,kind)
      where a.fn is null or a.fn is distinct from to_regprocedure(e.signature)::oid) as reviewed_triggers,
    (select count(*)=2 and bool_and(has_function_privilege('service_role',to_regprocedure(signature),'EXECUTE')
       and not has_function_privilege('authenticated',to_regprocedure(signature),'EXECUTE')
       and not has_function_privilege('anon',to_regprocedure(signature),'EXECUTE'))
       from reviewed where signature like 'public.finalize_payment%') as server_only_finalize,
    not exists(select from touched where relname in ('Payment','Subscription','PaymentSmsReceipt','PaymentSmsDevice')
       and (has_table_privilege('anon',oid,'SELECT,INSERT,UPDATE,DELETE')
         or has_table_privilege('authenticated',oid,'SELECT,INSERT,UPDATE,DELETE'))) as server_only_records,
    pg_has_role(current_user,'service_role','MEMBER') and has_language_privilege('service_role','plpgsql','USAGE')
      and has_table_privilege('service_role','public."JoblyNotificationDevice"','SELECT')
      and has_table_privilege('service_role','public."Commission"','SELECT')
      and (select bool_and(has_table_privilege('service_role',oid,'SELECT')
        and (relname in ('Notification','JoblyPushDelivery') or has_table_privilege('service_role',oid,'INSERT'))
        and (relname not in ('Payment','PaymentSmsReceipt','PaymentSmsDevice') or has_table_privilege('service_role',oid,'UPDATE')))
        from touched) as fixture_access
)
select * from checks;
