-- Jobly R06. First run jobly-sms-preflight.sql separately and require seven true checks.
-- Run this file as one unit on a fresh connection, with stop-on-error, after review.
-- SQL contract only. No handset, provider configuration, SMS ingestion, USSD, Auth identity or external calls.
-- The 1-unit test amount has no monetary effect. The invalid device credential cannot authenticate.
BEGIN ISOLATION LEVEL REPEATABLE READ;
SET LOCAL lock_timeout='2s';
SET LOCAL statement_timeout='12s';
SET LOCAL idle_in_transaction_session_timeout='20s';
SET LOCAL search_path=pg_catalog;
SET LOCAL TIME ZONE 'UTC';
LOCK TABLE public."User",
           public."Subscription",
           public."Payment",
           public."PaymentSmsReceipt",
           public."PaymentSmsDevice",
           public."Notification",
           public."JoblyPushDelivery"
IN ROW EXCLUSIVE MODE NOWAIT;

DO $guard$
BEGIN
  IF current_setting('transaction_isolation') NOT IN ('repeatable read','serializable')
    THEN RAISE EXCEPTION 'A fresh isolated transaction is required'; END IF;
  IF NOT EXISTS (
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
    select from checks where private_tables and no_unreviewed_defaults and reviewed_routines and reviewed_triggers
      and server_only_finalize and server_only_records and fixture_access
  ) THEN RAISE EXCEPTION 'R06 schema or execution contract has changed'; END IF;
  PERFORM set_config('jobly.sms_guard','passed',true);
END
$guard$;

SET LOCAL ROLE service_role;
DO $test$
DECLARE
  actor_id uuid := gen_random_uuid();
  actor_key text := actor_id::text;
  plan_key text := 'qa_plan_' || actor_key;
  order_key text := 'qa_order_' || actor_key;
  device_key uuid := gen_random_uuid();
  receipt_key uuid := gen_random_uuid();
  reference_key text := 'QA_LOCAL_' || receipt_key::text;
  -- Deliberately non-routable and never used to generate an operator code.
  dummy_merchant constant text := '000000000000';
  checked_at timestamptz := now();
  result jsonb;
  replay jsonb;
  plan_before jsonb;
  receipt_before jsonb;
BEGIN
  IF current_user<>'service_role' OR current_setting('jobly.sms_guard',true) IS DISTINCT FROM 'passed'
    THEN RAISE EXCEPTION 'Missing R06 transaction guard'; END IF;

  -- The finalizer expires prior plans of this account. No such account or plan may exist.
  IF EXISTS (SELECT FROM public."User" WHERE id=actor_key OR "authUserId"=actor_key)
    OR EXISTS (SELECT FROM public."Subscription" WHERE "userId"=actor_id OR id=plan_key)
    OR EXISTS (SELECT FROM public."Payment" WHERE "userId"=actor_key OR id=order_key)
    OR EXISTS (SELECT FROM public."PaymentSmsDevice" WHERE id=device_key)
    OR EXISTS (SELECT FROM public."PaymentSmsReceipt" WHERE id=receipt_key OR "transactionId"=reference_key)
    OR EXISTS (SELECT FROM public."JoblyNotificationDevice" WHERE "userId"=actor_key)
    OR EXISTS (SELECT FROM public."JoblyPushDelivery" WHERE "userId"=actor_key)
    OR EXISTS (SELECT FROM public."Notification" WHERE "userId"=actor_id)
    OR EXISTS (SELECT FROM public."Commission" WHERE "referredUserId"=actor_key OR "subscriptionId"=plan_key)
    THEN RAISE EXCEPTION 'Synthetic ID collision'; END IF;

  BEGIN
    INSERT INTO public."User" (id,role,"authUserId",username,email,phone,"notificationsEnabled")
      VALUES (actor_key,'TALENT',NULL,NULL,NULL,NULL,false);
    -- Only a Talent subscription. The distributor-commission branch is never entered.
    INSERT INTO public."Subscription" (id,"userId","productType","planCode",status,"billingInterval",
        "priceAmount","priceCurrency",provider)
      VALUES (plan_key,actor_id,'TALENT','START','PENDING','MONTHLY',1,'XAF','SMS_MTN');
    INSERT INTO public."Payment" (id,"userId","subscriptionId",provider,status,amount,currency,
        "idempotencyKey","smsMerchantAccount")
      VALUES (order_key,actor_key,plan_key,'SMS_MTN','PENDING',1,'XAF',order_key,dummy_merchant);

    -- Without a matched merchant receipt the subscription must remain pending.
    BEGIN
      PERFORM public.finalize_payment(order_key,actor_key,'SUCCESSFUL',1,checked_at,NULL);
      RAISE EXCEPTION USING ERRCODE='JY011',MESSAGE='Unexpected activation without trusted receipt';
    EXCEPTION WHEN SQLSTATE 'P0001' THEN
      IF SQLERRM<>'SUBSCRIPTION_MERCHANT_SMS_REQUIRED' THEN RAISE; END IF;
    END;

    INSERT INTO public."PaymentSmsDevice" (id,label,provider,"merchantAccount","senderIds","tokenHash",
        "createdByUserId",status,"revokedAt")
      VALUES (device_key,'QA LOCAL ONLY','SMS_MTN',dummy_merchant,ARRAY['QA_LOCAL_ONLY'],
        '!INVALID_NO_CREDENTIAL!',actor_key,'REVOKED',checked_at);
    INSERT INTO public."PaymentSmsReceipt" (id,"deviceId",provider,"senderId","transactionId",amount,
        currency,"merchantAccount",status,"processingStatus","parserVersion","payloadHash","rawMessageHash")
      VALUES (receipt_key,device_key,'SMS_MTN','QA_LOCAL_ONLY',reference_key,2,'XAF',dummy_merchant,
        'SUCCESSFUL','RECEIVED','QA_LOCAL_ONLY','QA_PAYLOAD_'||receipt_key::text,'QA_RAW_'||receipt_key::text);

    BEGIN
      PERFORM public.finalize_payment_from_sms(receipt_key,order_key,actor_key,checked_at,'QA_LOCAL_ONLY');
      RAISE EXCEPTION USING ERRCODE='JY012',MESSAGE='Revoked test device accepted';
    EXCEPTION WHEN SQLSTATE 'P0001' THEN
      IF SQLERRM<>'SMS_DEVICE_REVOKED' THEN RAISE; END IF;
    END;
    UPDATE public."PaymentSmsDevice" SET status='ACTIVE',"revokedAt"=NULL
      WHERE id=device_key AND "createdByUserId"=actor_key AND status='REVOKED';
    IF NOT FOUND THEN RAISE EXCEPTION 'Missing synthetic receiver'; END IF;

    BEGIN
      PERFORM public.finalize_payment_from_sms(receipt_key,order_key,actor_key,checked_at,'QA_LOCAL_ONLY');
      RAISE EXCEPTION USING ERRCODE='JY013',MESSAGE='Incorrect receipt amount accepted';
    EXCEPTION WHEN SQLSTATE 'P0001' THEN
      IF SQLERRM<>'SMS_AMOUNT_OR_CURRENCY_MISMATCH' THEN RAISE; END IF;
    END;
    IF NOT EXISTS (SELECT FROM public."Subscription" WHERE id=plan_key AND "userId"=actor_id AND status='PENDING')
       OR NOT EXISTS (SELECT FROM public."Payment" WHERE id=order_key AND "userId"=actor_key
         AND status='PENDING' AND "paidAt" IS NULL AND "reportedTransactionId" IS NULL)
      THEN RAISE EXCEPTION 'Rejected evidence changed the pending order'; END IF;

    UPDATE public."PaymentSmsReceipt" SET amount=1 WHERE id=receipt_key AND "deviceId"=device_key
      AND "processingStatus"='RECEIVED' AND "matchedPaymentId" IS NULL;
    IF NOT FOUND THEN RAISE EXCEPTION 'Incorrect pending receipt state'; END IF;
    result := public.finalize_payment_from_sms(p_receipt_id=>receipt_key,p_payment_id=>order_key,
         p_user_id=>actor_key,p_now=>checked_at,p_match_reason=>'QA_LOCAL_ONLY');

    IF result->'idempotent' IS DISTINCT FROM 'false'::jsonb
       OR result->>'receiptId' IS DISTINCT FROM receipt_key::text
       OR result->'commission' IS DISTINCT FROM 'null'::jsonb
       OR NOT EXISTS (SELECT FROM public."Payment" p WHERE p.id=order_key AND p."userId"=actor_key
         AND p."subscriptionId"=plan_key AND p.status='SUCCESSFUL' AND p."paidAt"=checked_at
         AND p.amount=1 AND p.currency='XAF' AND p.provider='SMS_MTN' AND p."smsMerchantAccount"=dummy_merchant
         AND p."reportedTransactionId"=reference_key AND to_jsonb(p)=result->'payment')
      THEN RAISE EXCEPTION 'Incorrect payment acknowledgement'; END IF;
    SELECT to_jsonb(s) INTO STRICT plan_before FROM public."Subscription" s
      WHERE s.id=plan_key AND s."userId"=actor_id AND s.status='ACTIVE' AND s."productType"='TALENT'
        AND s."planCode"='START' AND s."currentPeriodStart"=checked_at
        AND s."currentPeriodEnd"=checked_at+interval '1 month';
    SELECT to_jsonb(r) INTO STRICT receipt_before FROM public."PaymentSmsReceipt" r
      WHERE r.id=receipt_key AND r."matchedPaymentId"=order_key AND r."processingStatus"='MATCHED'
        AND r."transactionId"=reference_key AND r."matchDetails"->>'reason'='QA_LOCAL_ONLY';

    -- Recheck later. No second activation, renewal, notification or commission is allowed.
    replay := public.finalize_payment_from_sms(receipt_key,order_key,actor_key,checked_at+interval '1 hour','QA_REPLAY');
    IF replay->'idempotent' IS DISTINCT FROM 'true'::jsonb
       OR replay->'payment' IS DISTINCT FROM result->'payment'
       OR (SELECT to_jsonb(s) FROM public."Subscription" s WHERE s.id=plan_key) IS DISTINCT FROM plan_before
       OR (SELECT to_jsonb(r) FROM public."PaymentSmsReceipt" r WHERE r.id=receipt_key) IS DISTINCT FROM receipt_before
       OR (SELECT count(*) FROM public."Notification" WHERE "userId"=actor_id AND type='JOBLY360_BILLING_STATUS'
         AND "emailSentAt" IS NULL AND "pushSentAt" IS NULL)<>1
       OR EXISTS (SELECT FROM public."JoblyPushDelivery" WHERE "userId"=actor_key)
       OR EXISTS (SELECT FROM public."Commission" WHERE "referredUserId"=actor_key OR "subscriptionId"=plan_key)
      THEN RAISE EXCEPTION 'Replay or effects mismatch'; END IF;

    RAISE EXCEPTION USING ERRCODE='JY010',MESSAGE='JOBLY_SMS_COMPLETE';
  EXCEPTION WHEN SQLSTATE 'JY010' THEN
    IF SQLERRM<>'JOBLY_SMS_COMPLETE' THEN RAISE; END IF;
  END;

  IF EXISTS (SELECT FROM public."User" WHERE id=actor_key)
    OR EXISTS (SELECT FROM public."Subscription" WHERE "userId"=actor_id OR id=plan_key)
    OR EXISTS (SELECT FROM public."Payment" WHERE "userId"=actor_key OR id=order_key)
    OR EXISTS (SELECT FROM public."PaymentSmsDevice" WHERE id=device_key)
    OR EXISTS (SELECT FROM public."PaymentSmsReceipt" WHERE id=receipt_key OR "transactionId"=reference_key)
    OR EXISTS (SELECT FROM public."Notification" WHERE "userId"=actor_id)
    OR EXISTS (SELECT FROM public."JoblyPushDelivery" WHERE "userId"=actor_key)
    OR EXISTS (SELECT FROM public."Commission" WHERE "referredUserId"=actor_key OR "subscriptionId"=plan_key)
    THEN RAISE EXCEPTION 'Residual synthetic rows'; END IF;
  PERFORM set_config('jobly.sms_complete','yes',true);
END
$test$;
SET LOCAL ROLE NONE;
SELECT current_setting('jobly.sms_complete')='yes' AS sms_finalization_and_replay_verified,
       3 AS rejected_inputs, 8 AS residual_checks;
ROLLBACK;
