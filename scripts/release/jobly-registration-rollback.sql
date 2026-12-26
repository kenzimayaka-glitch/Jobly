-- R01. Run jobly-registration-preflight.sql separately first and require all seven checks.
-- One fresh connection, stop on error. No signup, Auth write, JWT, mail, password, OTP or provider operation.
-- A pending managed invitation must not authenticate. A separate fixture tests the application device registry.
BEGIN ISOLATION LEVEL REPEATABLE READ;
SET LOCAL lock_timeout='2s';
SET LOCAL statement_timeout='15s';
SET LOCAL idle_in_transaction_session_timeout='25s';
SET LOCAL search_path=pg_catalog;
SET LOCAL TIME ZONE 'UTC';
LOCK TABLE public."User",
           public."Profile",
           public."JoblyIdentityAlias",
           public."AdminManagedAccount",
           public."JoblyManagedActivation",
           public."UserDeviceSession",
           public."JoblyMatchScan",
           public."JoblyNotificationDevice",
           public."Notification",
           public."JoblyPushDelivery"
IN ROW EXCLUSIVE MODE NOWAIT;
DO $guard$
BEGIN
  IF current_setting('transaction_isolation') NOT IN ('repeatable read','serializable')
    THEN RAISE EXCEPTION 'A fresh isolated transaction is required'; END IF;
  IF NOT EXISTS (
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
    select from checks where private_tables and no_unreviewed_defaults and reviewed_routines
      and reviewed_triggers and server_only_rpc and no_client_grants and fixture_access
  ) THEN RAISE EXCEPTION 'R01 schema or execution contract has changed'; END IF;
  PERFORM set_config('jobly.registration_guard','passed',true);
END
$guard$;

SET LOCAL ROLE service_role;
DO $probe$
DECLARE
  applicant text := gen_random_uuid()::text;
  member_key text := gen_random_uuid()::text;
  owner_stub text := gen_random_uuid()::text;
  account_keys text[] := ARRAY[applicant,member_key,owner_stub];
  applicant_auth uuid := gen_random_uuid();
  member_auth uuid := gen_random_uuid();
  sid_a uuid := gen_random_uuid();
  sid_b uuid := gen_random_uuid();
  session_keys uuid[] := ARRAY[sid_a,sid_b];
  alias_one text := 'JB-QA' || translate(left(replace(applicant,'-',''),22),'0123456789abcdef','ABCDEFGHIJKLMNOP');
  alias_two text := alias_one || '2';
  alias_three text := alias_one || '3';
  aliases text[] := ARRAY[lower(alias_one),lower(alias_two),lower(alias_three)];
  answer jsonb;
BEGIN
  IF current_user<>'service_role' OR current_setting('jobly.registration_guard',true) IS DISTINCT FROM 'passed'
    THEN RAISE EXCEPTION 'Missing registration guard'; END IF;

  -- Revocation also removes notification bindings by session id. Reject every possible preexisting binding.
  IF EXISTS (SELECT FROM public."User" WHERE id=ANY(account_keys) OR "authUserId" IN (applicant_auth::text,member_auth::text)
        OR lower(btrim(username))=ANY(aliases))
     OR EXISTS (SELECT FROM public."Profile" WHERE "userId"=ANY(account_keys))
     OR EXISTS (SELECT FROM public."JoblyIdentityAlias" WHERE normalized=ANY(aliases) OR "ownerUserId"=ANY(account_keys))
     OR EXISTS (SELECT FROM public."AdminManagedAccount" WHERE "userId"=ANY(account_keys) OR "ownerAdminUserId"=ANY(account_keys))
     OR EXISTS (SELECT FROM public."JoblyManagedActivation" WHERE "userId"=ANY(account_keys)
           OR "authUserId" IN (applicant_auth::text,member_auth::text) OR lower("initialIdentifier")=ANY(aliases))
     OR EXISTS (SELECT FROM public."UserDeviceSession" WHERE "userId"=ANY(account_keys) OR "authSessionId"=ANY(session_keys))
     OR EXISTS (SELECT FROM public."JoblyNotificationDevice" WHERE "userId"=ANY(account_keys) OR "sessionId"=ANY(session_keys))
     OR EXISTS (SELECT FROM public."JoblyPushDelivery" WHERE "userId"=ANY(account_keys) OR "sessionId"=ANY(session_keys))
     OR EXISTS (SELECT FROM public."Notification" WHERE "userId"::text=ANY(account_keys))
     OR EXISTS (SELECT FROM public."JoblyMatchScan" WHERE "entityId"=ANY(account_keys))
    THEN RAISE EXCEPTION 'Synthetic ID collision'; END IF;

  BEGIN
    -- owner_stub is only a foreign-key placeholder. No administrator identity or privileges are created.
    INSERT INTO public."User" (id,role,"authUserId",username,email,phone,"notificationsEnabled")
      VALUES (owner_stub,'TALENT',NULL,NULL,NULL,NULL,false),
             (applicant,'TALENT',applicant_auth::text,NULL,NULL,NULL,false),
             (member_key,'TALENT',member_auth::text,NULL,NULL,NULL,false);
    INSERT INTO public."Profile" (id,"userId","publicDiscoverable") VALUES (applicant,applicant,false);
    INSERT INTO public."User" (id,role,"authUserId","notificationsEnabled")
      VALUES (gen_random_uuid()::text,'TALENT',applicant_auth::text,false) ON CONFLICT ("authUserId") DO NOTHING;
    IF FOUND THEN RAISE EXCEPTION 'Duplicate account accepted'; END IF;
    INSERT INTO public."Profile" (id,"userId","publicDiscoverable")
      VALUES (gen_random_uuid()::text,applicant,false) ON CONFLICT ("userId") DO NOTHING;
    IF FOUND OR (SELECT count(*) FROM public."Profile" WHERE "userId"=applicant)<>1
      THEN RAISE EXCEPTION 'Duplicate profile accepted'; END IF;

    UPDATE public."User" SET username=alias_one WHERE id=applicant AND username IS NULL;
    IF NOT FOUND OR NOT EXISTS (SELECT FROM public."JoblyIdentityAlias" WHERE normalized=lower(alias_one)
        AND "ownerUserId"=applicant AND "retiredAt" IS NULL) THEN RAISE EXCEPTION 'Alias reservation failed'; END IF;
    BEGIN
      UPDATE public."User" SET username=' '||lower(alias_one)||' ' WHERE id=member_key AND username IS NULL;
      RAISE EXCEPTION USING ERRCODE='JY022',MESSAGE='Normalized collision accepted';
    EXCEPTION WHEN unique_violation THEN
      IF SQLERRM<>'IDENTITY_ALIAS_RESERVED' THEN RAISE; END IF;
    END;
    UPDATE public."User" SET username=alias_two WHERE id=member_key AND username IS NULL;
    IF NOT FOUND THEN RAISE EXCEPTION 'Numbered alias unavailable'; END IF;
    UPDATE public."User" SET username=alias_three WHERE id=member_key AND username=alias_two;
    IF NOT FOUND OR NOT EXISTS (SELECT FROM public."JoblyIdentityAlias" WHERE normalized=lower(alias_two)
        AND "ownerUserId"=member_key AND "retiredAt" IS NOT NULL)
        OR NOT EXISTS (SELECT FROM public."JoblyIdentityAlias" WHERE normalized=lower(alias_three)
        AND "ownerUserId"=member_key AND "retiredAt" IS NULL)
      THEN RAISE EXCEPTION 'Alias retirement failed'; END IF;
    BEGIN
      UPDATE public."User" SET username=alias_two WHERE id=owner_stub AND username IS NULL;
      RAISE EXCEPTION USING ERRCODE='JY023',MESSAGE='Retired identifier was reassigned';
    EXCEPTION WHEN unique_violation THEN
      IF SQLERRM<>'IDENTITY_ALIAS_RESERVED' THEN RAISE; END IF;
    END;

    -- An inert, expired fixture. Never promote it or manufacture an Auth session.
    INSERT INTO public."AdminManagedAccount" (id,"userId","ownerAdminUserId","accountType",status)
      VALUES ('qa_'||applicant,applicant,owner_stub,'TALENT','INVITED');
    INSERT INTO public."JoblyManagedActivation" ("userId","authUserId","initialIdentifier",state,
        nonce,"codeDigest","codeExpiresAt","inviteExpiresAt")
      VALUES (applicant,applicant_auth::text,alias_one,'PENDING','QA_INERT','!INVALID_NO_CODE!',
        now()-interval '2 days',now()-interval '1 day');
    IF public.jobly_managed_session_allowed(applicant_auth,sid_a) IS DISTINCT FROM false
      THEN RAISE EXCEPTION 'Pending synthetic account unexpectedly authorized'; END IF;

    -- Only application-level bookkeeping. These UUIDs do not represent signed-in users.
    answer := public.register_jobly_device_session(member_auth::text,sid_a,'qa-a','QA A','QA');
    IF answer IS NULL OR NOT (answer @> '{"registered":true,"allowed":true,"activeDeviceLimit":3}')
      THEN RAISE EXCEPTION 'First registration failed'; END IF;
    answer := public.register_jobly_device_session(member_auth::text,sid_a,'qa-renamed','QA A','QA');
    IF answer IS NULL OR NOT (answer @> '{"registered":true,"allowed":true}')
       OR NOT EXISTS (SELECT FROM public."UserDeviceSession" WHERE "userId"=member_key
            AND "authSessionId"=sid_a AND "deviceId"='qa-a' AND "revokedAt" IS NULL)
      THEN RAISE EXCEPTION 'Retry changed device identity'; END IF;
    answer := public.register_jobly_device_session(applicant_auth::text,sid_a,'qa-a','QA','QA');
    IF answer IS NULL OR NOT (answer @> '{"registered":false,"allowed":false,"reason":"SESSION_OWNER_MISMATCH"}')
      THEN RAISE EXCEPTION 'Cross-account session accepted'; END IF;
    answer := public.register_jobly_device_session(member_auth::text,sid_b,'qa-b','QA B','QA');
    IF answer IS NULL OR NOT (answer @> '{"registered":true,"allowed":true}')
       OR (SELECT count(*) FROM public."UserDeviceSession" WHERE "userId"=member_key AND "revokedAt" IS NULL)<>2
      THEN RAISE EXCEPTION 'Expected exactly two active devices'; END IF;
    IF public.revoke_jobly_device_session(member_auth::text,sid_a,'qa-a') IS DISTINCT FROM false
       OR public.revoke_jobly_device_session(applicant_auth::text,sid_a,'qa-b') IS DISTINCT FROM false
      THEN RAISE EXCEPTION 'Self or cross-account revocation accepted'; END IF;
    IF public.revoke_jobly_device_session(member_auth::text,sid_a,'qa-b') IS DISTINCT FROM true
      THEN RAISE EXCEPTION 'Second device not revoked'; END IF;
    IF public.revoke_jobly_device_session(member_auth::text,sid_a,'qa-b') IS DISTINCT FROM false
      THEN RAISE EXCEPTION 'Revocation replay changed state'; END IF;
    answer := public.register_jobly_device_session(member_auth::text,sid_b,'qa-b','QA B','QA');
    IF answer IS NULL OR NOT (answer @> '{"registered":true,"allowed":false,"reason":"DEVICE_REVOKED"}')
      THEN RAISE EXCEPTION 'Revoked session reopened'; END IF;
    answer := public.register_jobly_device_session(member_auth::text,sid_a,'qa-a','QA A','QA');
    IF answer IS NULL OR NOT (answer @> '{"allowed":true,"revokedDeviceIds":["qa-b"]}')
       OR (SELECT count(*) FROM public."UserDeviceSession" WHERE "userId"=member_key)<>2
       OR (SELECT count(*) FROM public."UserDeviceSession" WHERE "userId"=member_key AND "revokedAt" IS NULL)<>1
       OR (SELECT count(*) FROM public."Notification" WHERE "userId"=member_key::uuid AND type='JOBLY360_SECURITY_DEVICE'
             AND "emailSentAt" IS NULL AND "pushSentAt" IS NULL)<>2
       OR EXISTS (SELECT FROM public."JoblyPushDelivery" WHERE "userId"=ANY(account_keys) OR "sessionId"=ANY(session_keys))
      THEN RAISE EXCEPTION 'Session readback or safety check failed'; END IF;

    RAISE EXCEPTION USING ERRCODE='JY020',MESSAGE='JOBLY_REGISTRATION_COMPLETE';
  EXCEPTION WHEN SQLSTATE 'JY020' THEN
    IF SQLERRM<>'JOBLY_REGISTRATION_COMPLETE' THEN RAISE; END IF;
  END;

  IF EXISTS (SELECT FROM public."User" WHERE id=ANY(account_keys) OR "authUserId" IN (applicant_auth::text,member_auth::text))
     OR EXISTS (SELECT FROM public."Profile" WHERE "userId"=ANY(account_keys))
     OR EXISTS (SELECT FROM public."JoblyIdentityAlias" WHERE normalized=ANY(aliases) OR "ownerUserId"=ANY(account_keys))
     OR EXISTS (SELECT FROM public."AdminManagedAccount" WHERE "userId"=ANY(account_keys))
     OR EXISTS (SELECT FROM public."JoblyManagedActivation" WHERE "userId"=ANY(account_keys))
     OR EXISTS (SELECT FROM public."UserDeviceSession" WHERE "userId"=ANY(account_keys) OR "authSessionId"=ANY(session_keys))
     OR EXISTS (SELECT FROM public."JoblyNotificationDevice" WHERE "userId"=ANY(account_keys) OR "sessionId"=ANY(session_keys))
     OR EXISTS (SELECT FROM public."JoblyPushDelivery" WHERE "userId"=ANY(account_keys) OR "sessionId"=ANY(session_keys))
     OR EXISTS (SELECT FROM public."Notification" WHERE "userId"::text=ANY(account_keys))
     OR EXISTS (SELECT FROM public."JoblyMatchScan" WHERE "entityId"=ANY(account_keys))
    THEN RAISE EXCEPTION 'Residual registration fixtures'; END IF;
  PERFORM set_config('jobly.registration_complete','yes',true);
END
$probe$;
SET LOCAL ROLE NONE;
SELECT current_setting('jobly.registration_complete')='yes' AS identity_and_device_registry_verified,
       2 AS distinct_devices, 1 AS revoked_devices, 10 AS residual_checks;
ROLLBACK;
