-- First run jobly-offer-preflight.sql separately. All checks must be true.
-- Run this entire file on one fresh PostgreSQL connection with stop-on-error.
-- No auth identities, real offers, files, devices, HTTP calls or external deliveries.
-- Synthetic notifications and scan requests live only inside the rolled-back subtransaction.
BEGIN;
SET LOCAL lock_timeout = '2s';
SET LOCAL statement_timeout = '15s';
SET LOCAL idle_in_transaction_session_timeout = '25s';
SET LOCAL search_path = pg_catalog;
SET LOCAL TIME ZONE 'UTC';
LOCK TABLE public."User",
           public."RecruiterJob",
           public."Application",
           public."jobly_direct_receipts",
           public."jobly_detail_views",
           public."Notification",
           public."CareerJourney",
           public."CareerMission",
           public."RecruitmentApplicationState",
           public."Recruitment360",
           public."RecruitmentRole",
           public."JoblyPushDelivery",
           public."JoblyMatchScan"
IN ROW EXCLUSIVE MODE NOWAIT;

DO $guard$
BEGIN
  IF NOT EXISTS (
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
    select from checks where tables_ready and no_sequence_defaults and routine_bodies_reviewed
      and all_triggers_reviewed and server_only_rpcs and private_views_and_receipts and required_grants
  ) THEN RAISE EXCEPTION 'Unreviewed procedures, triggers, defaults or permissions'; END IF;
  PERFORM set_config('jobly.offer_guard','passed',true);
END
$guard$;

SET LOCAL ROLE service_role;
DO $probe$
DECLARE
  owner_key uuid := gen_random_uuid();
  actor_key uuid := gen_random_uuid();
  other_key uuid := gen_random_uuid();
  job_key uuid := gen_random_uuid();
  second_job uuid := gen_random_uuid();
  direct_id uuid := gen_random_uuid();
  review_id uuid := gen_random_uuid();
  blocked_id uuid := gen_random_uuid();
  mission_key text := gen_random_uuid()::text;
  process_key uuid;
  original_cv text := 'qa/' || actor_key::text || '.pdf';
  sample_doc bytea := convert_to(E'%PDF-1.4\n%JOBLY-SYNTHETIC\n%%EOF','UTF8');
  rev text;
  receipt jsonb;
  reply jsonb;
  saved public."Application"%rowtype;
  stamp timestamptz;
BEGIN
  IF current_user<>'service_role' OR current_setting('jobly.offer_guard',true) IS DISTINCT FROM 'passed'
    THEN RAISE EXCEPTION 'Missing transaction guard or incorrect role'; END IF;
  IF EXISTS (SELECT FROM public."JoblyNotificationDevice" WHERE "userId" IN (owner_key::text,actor_key::text,other_key::text))
     OR EXISTS (SELECT FROM public."JoblyMatchScan" WHERE kind='recruiter' AND "entityId" IN (job_key::text,second_job::text))
    THEN RAISE EXCEPTION 'Synthetic ID collision'; END IF;
  BEGIN
    INSERT INTO public."User" (id,role,"authUserId",username,email,phone,"notificationsEnabled","cvOriginalStoragePath")
    VALUES (owner_key::text,'RECRUITER',NULL,NULL,NULL,NULL,false,NULL),
           (actor_key::text,'TALENT',NULL,NULL,NULL,NULL,false,original_cv),
           (other_key::text,'TALENT',NULL,NULL,NULL,NULL,false,NULL);

    INSERT INTO public."RecruiterJob" (id,"recruiterUserId",title,description,status,"applicationReady","applicationProfile")
    VALUES (job_key,owner_key,'QA','QA','draft',true,'{"channel":"JOBLY","adapterKey":"JOBLY_ATS_CV_ONLY"}'),
           (second_job,owner_key,'QA2','QA2','published',true,'{"channel":"JOBLY","adapterKey":"JOBLY_ATS_CV_ONLY"}');
    SELECT id INTO STRICT process_key FROM public."Recruitment360" WHERE "recruiterJobId"=job_key;
    IF NOT EXISTS (SELECT FROM public."RecruitmentRole" WHERE "recruitmentId"=process_key
                   AND "userId"=owner_key::text AND role='OWNER')
      THEN RAISE EXCEPTION 'Missing owner assignment'; END IF;
    UPDATE public."RecruiterJob" SET status='published',"updatedAt"=now()
      WHERE id=job_key AND "recruiterUserId"=owner_key AND status='draft'
      RETURNING "updatedAt"::text INTO STRICT rev;

    -- Use exact named parameters from the server RPC. Repeated renders share a bucket.
    reply := public.jobly_android_offer(owner_key,job_key,'render',rev,NULL,NULL,0,NULL);
    IF reply->>'state' IS DISTINCT FROM 'FORBIDDEN' THEN RAISE EXCEPTION 'Owner view was accepted'; END IF;
    FOR i IN 1..2 LOOP
      reply := public.jobly_android_offer(actor_key,job_key,'render',rev,NULL,NULL,0,NULL);
      IF reply->>'state' IS DISTINCT FROM 'RECORDED' THEN RAISE EXCEPTION 'Render failed'; END IF;
    END LOOP;
    IF (SELECT views FROM public.jobly_view_counts(owner_key) WHERE offer_id=job_key) IS DISTINCT FROM 1::bigint
       OR EXISTS(SELECT FROM public.jobly_view_counts(other_key) WHERE offer_id=job_key)
      THEN RAISE EXCEPTION 'View count duplicated or visible outside owner'; END IF;

    receipt := public.jobly_android_offer(actor=>actor_key,offer_id=>job_key,operation=>'apply',revision=>rev,
       cv_path=>original_cv,pdf=>encode(sample_doc,'base64'),weekly=>1,candidate_id=>direct_id);
    IF receipt->>'state' IS DISTINCT FROM 'RECEIVED' OR receipt->>'reference' IS DISTINCT FROM direct_id::text
       OR (receipt->>'submittedAt')::timestamptz IS DISTINCT FROM now()
       OR NOT EXISTS (
         SELECT FROM public."Application" a JOIN public.jobly_direct_receipts d ON d.application=a.id
         JOIN public."RecruitmentApplicationState" s ON s."applicationId"=a.id
         WHERE a.id=direct_id AND a."userId"=actor_key AND a."recruiterJobId"=job_key
           AND a.status='SUBMITTED' AND a."officialListingConsent" IS FALSE AND a."submittedAt"=now()
           AND s."currentState"='SENT' AND d.recruiter=owner_key AND d.candidate_account=actor_key::text
           AND d.sent_at=now() AND d.version=original_cv AND d.document=sample_doc
       ) THEN RAISE EXCEPTION 'Receipt, document or application mismatch'; END IF;
    reply := public.jobly_android_offer(actor_key,job_key,'apply',rev,original_cv,encode(sample_doc,'base64'),1,gen_random_uuid());
    IF reply IS DISTINCT FROM receipt THEN RAISE EXCEPTION 'Replayed request changed the receipt'; END IF;

    -- A second offer shares the same weekly quota. Only the exact quota refusal is expected.
    SELECT "updatedAt"::text INTO STRICT rev FROM public."RecruiterJob" WHERE id=second_job;
    BEGIN
      PERFORM public.jobly_android_offer(actor_key,second_job,'apply',rev,original_cv,encode(sample_doc,'base64'),1,blocked_id);
      RAISE EXCEPTION USING ERRCODE='JY003',MESSAGE='Expected quota refusal';
    EXCEPTION WHEN SQLSTATE 'P0001' THEN
      IF SQLERRM<>'APPLICATION_QUOTA_EXCEEDED' THEN RAISE; END IF;
    END;
    IF (SELECT count(*) FROM public."Application" WHERE "userId"=actor_key)<>1
       OR (SELECT count(*) FROM public.jobly_direct_receipts WHERE candidate_account=actor_key::text)<>1
       OR EXISTS (SELECT FROM public."Application" WHERE id=blocked_id)
      THEN RAISE EXCEPTION 'Replay or quota left an unexpected application'; END IF;

    -- Classic application payload from the HTTP handler, with its own candidate and quota.
    saved := public.create_application_with_quota(other_key,1,jsonb_build_object('id',review_id,
       'userId',other_key,'recruiterJobId',second_job,'jobId',NULL,'language','fr','status','USER_REVIEW',
       'sourceType','EMAIL','officialListingConsent',false,'statusSource','CANDIDATE','createdAt',now(),'updatedAt',now()));
    IF saved.id IS DISTINCT FROM review_id OR saved."officialListingConsent" IS DISTINCT FROM false
       OR NOT EXISTS(SELECT FROM public."Application" WHERE id=review_id AND "userId"=other_key
                     AND status='USER_REVIEW' AND "submittedAt" IS NULL)
       OR EXISTS(SELECT FROM public.jobly_direct_receipts WHERE application=review_id)
       OR EXISTS(SELECT FROM public."Notification" WHERE "entityId"=review_id::text)
      THEN RAISE EXCEPTION 'Unexpected classic application, consent or notification'; END IF;
    UPDATE public."RecruiterJob" SET status='closed',"updatedAt"=now()
      WHERE id=job_key AND "recruiterUserId"=owner_key RETURNING "updatedAt"::text INTO STRICT rev;
    reply := public.jobly_android_offer(actor_key,job_key,'render',rev,NULL,NULL,0,NULL);
    IF reply->>'state' IS DISTINCT FROM 'STALE' THEN RAISE EXCEPTION 'Closed offer was counted'; END IF;

    -- Optimistic mission transition, stale replay refusal and completion for this candidate only.
    INSERT INTO public."CareerJourney" (id,"userId") VALUES (mission_key,actor_key::text);
    INSERT INTO public."CareerMission" (id,"journeyId","userId",title,objective,description)
      VALUES (mission_key,mission_key,actor_key::text,'QA','QA','QA') RETURNING "updatedAt" INTO STRICT stamp;
    UPDATE public."CareerMission" SET status='ACCEPTED',"acceptedAt"=now(),"updatedAt"=stamp+interval '1 second'
      WHERE id=mission_key AND "userId"=actor_key::text AND status='PROPOSED' AND "updatedAt"=stamp;
    IF NOT FOUND THEN RAISE EXCEPTION 'Mission acceptance failed'; END IF;
    UPDATE public."CareerMission" SET status='DEFERRED'
      WHERE id=mission_key AND "userId"=actor_key::text AND status='PROPOSED' AND "updatedAt"=stamp;
    IF FOUND THEN RAISE EXCEPTION 'Stale mission transition accepted'; END IF;
    UPDATE public."CareerMission" SET status='COMPLETED',"completedAt"=now(),"progressPercent"=100,"updatedAt"=stamp+interval '2 seconds'
      WHERE id=mission_key AND "userId"=actor_key::text AND status='ACCEPTED' AND "updatedAt"=stamp+interval '1 second';
    IF NOT EXISTS (SELECT FROM public."CareerMission" WHERE id=mission_key AND "userId"=actor_key::text
      AND status='COMPLETED' AND "progressPercent"=100 AND "createdAt"=stamp AND "updatedAt">stamp)
      THEN RAISE EXCEPTION 'Mission completion failed'; END IF;

    IF (SELECT count(*) FROM public."Notification" WHERE "userId"=owner_key AND "entityId"=direct_id::text
           AND type='NEW_APPLICATION' AND "emailSentAt" IS NULL AND "pushSentAt" IS NULL)<>1
       OR EXISTS (SELECT FROM public."JoblyPushDelivery" WHERE "userId" IN (owner_key::text,actor_key::text,other_key::text))
      THEN RAISE EXCEPTION 'Unexpected notification or delivery'; END IF;

    RAISE EXCEPTION USING ERRCODE='JY002',MESSAGE='JOBLY_OFFER_COMPLETE';
  EXCEPTION WHEN SQLSTATE 'JY002' THEN
    IF SQLERRM<>'JOBLY_OFFER_COMPLETE' THEN RAISE; END IF;
  END;
  IF EXISTS (SELECT FROM public."User" WHERE id IN (owner_key::text,actor_key::text,other_key::text))
     OR EXISTS (SELECT FROM public."RecruiterJob" WHERE id IN (job_key,second_job))
     OR EXISTS (SELECT FROM public."Application" WHERE "userId" IN (actor_key,other_key))
     OR EXISTS (SELECT FROM public.jobly_direct_receipts WHERE recruiter=owner_key)
     OR EXISTS (SELECT FROM public.jobly_detail_views WHERE offer IN (job_key,second_job))
     OR EXISTS (SELECT FROM public."Recruitment360" WHERE "recruiterJobId" IN (job_key,second_job))
     OR EXISTS (SELECT FROM public."RecruitmentRole" WHERE "userId"=owner_key::text)
     OR EXISTS (SELECT FROM public."RecruitmentApplicationState" WHERE "applicationId" IN (direct_id,review_id,blocked_id))
     OR EXISTS (SELECT FROM public."CareerJourney" WHERE id=mission_key)
     OR EXISTS (SELECT FROM public."CareerMission" WHERE id=mission_key)
     OR EXISTS (SELECT FROM public."Notification" WHERE "userId" IN (owner_key,actor_key,other_key))
     OR EXISTS (SELECT FROM public."JoblyPushDelivery" WHERE "userId" IN (owner_key::text,actor_key::text,other_key::text))
     OR EXISTS (SELECT FROM public."JoblyMatchScan" WHERE kind='recruiter' AND "entityId" IN (job_key::text,second_job::text))
    THEN RAISE EXCEPTION 'Residual fixture rows after rollback'; END IF;
  PERFORM set_config('jobly.offer_complete','yes',true);
END
$probe$;
SET LOCAL ROLE NONE;
SELECT current_setting('jobly.offer_complete')='yes' AS offer_receipt_quota_mission_verified,
       13 AS tables_checked_after_rollback;
ROLLBACK;
