-- Run jobly-migrations-preflight.sql separately first. Require all checks to be true.
-- Run this entire file in one fresh PostgreSQL session with stop-on-error enabled.
-- No Auth identities, contact details, storage objects or existing accounts are used.
-- All fixture DML is rolled back inside a subtransaction before the final ROLLBACK.
BEGIN;
SET LOCAL lock_timeout = '2s';
SET LOCAL statement_timeout = '12s';
SET LOCAL idle_in_transaction_session_timeout = '20s';
SET LOCAL search_path = pg_catalog;
SET LOCAL TIME ZONE 'UTC';

-- Keep the trigger check valid while concurrent schema changes are excluded.
LOCK TABLE public."User", public."Event", public."JoblyEventBooking",
           public."AuditLog", public."CareerJourney", public."CareerMission"
     IN ROW EXCLUSIVE MODE NOWAIT;
DO $guard$
BEGIN
  IF EXISTS (
    SELECT FROM pg_class c
    WHERE c.relnamespace='public'::regnamespace
      AND c.relname IN ('User','Event','JoblyEventBooking','AuditLog','CareerJourney','CareerMission')
      AND (c.relkind<>'r' OR c.relhasrules)
  ) OR EXISTS (
    SELECT FROM pg_class b JOIN pg_trigger t ON t.tgrelid=b.oid
    JOIN pg_proc p ON p.oid=t.tgfoid JOIN pg_namespace n ON n.oid=p.pronamespace
    WHERE b.relnamespace='public'::regnamespace
      AND b.relname IN ('User','Event','JoblyEventBooking','AuditLog','CareerJourney','CareerMission')
      AND NOT t.tgisinternal AND t.tgenabled<>'D'
      AND ((t.tgtype & 4)<>0 OR (b.relname='CareerMission' AND (t.tgtype & 16)<>0)
        OR (b.relname='JoblyEventBooking' AND (t.tgtype & 8)<>0))
      -- This reviewed trigger exits immediately when both alias values are NULL.
      AND NOT (b.relname='User' AND t.tgname='jobly_identity_alias_reservation'
        AND n.nspname='jobly_identity_private' AND p.proname='reserve_alias'
        AND encode(sha256(convert_to(p.prosrc,'UTF8')),'hex')='e4b165d957073d32527d8e067e224fe6b7f67e0d2d3db8812856daa4d7ba82fc')
  ) THEN RAISE EXCEPTION 'Unexpected write rules or triggers. Review before testing.'; END IF;
  IF NOT EXISTS (
    SELECT FROM pg_proc WHERE oid='public.jobly_event_booking(text,text,text)'::regprocedure
      AND prosecdef AND encode(sha256(convert_to(prosrc,'UTF8')),'hex')='8f2f34b0d39fc82960099ad843200468ed80f4b492eb9abcbaf0e901dfb215e4'
  ) THEN RAISE EXCEPTION 'Unreviewed booking RPC'; END IF;
  PERFORM set_config('jobly.probe_id','jobly_qa_' || gen_random_uuid()::text,true);
END
$guard$;

SET LOCAL ROLE service_role;
DO $probe$
DECLARE
  k text := current_setting('jobly.probe_id');
  a text := k || '_a';
  b text := k || '_b';
  event_id text := k || '_event';
  created timestamptz;
  modified timestamptz;
  actual jsonb;
  scenario record;
BEGIN
  IF current_user<>'service_role' OR k IS NULL OR k !~ '^jobly_qa_[0-9a-f-]{36}$' THEN
    RAISE EXCEPTION 'Missing transaction guard or incorrect role';
  END IF;
  BEGIN
    INSERT INTO public."User" (id,"authUserId",username,email,phone,"notificationsEnabled")
    VALUES (a,NULL,NULL,NULL,NULL,false),(b,NULL,NULL,NULL,NULL,false);

    INSERT INTO public."CareerJourney" (id,"userId") VALUES (k,a);
    INSERT INTO public."CareerMission" (id,"journeyId","userId",title,objective,description)
    VALUES (k,k,a,'QA','QA','QA')
    RETURNING "createdAt","updatedAt" INTO created,modified;
    IF created IS DISTINCT FROM now() OR modified IS DISTINCT FROM now() THEN
      RAISE EXCEPTION 'Missing mission timestamps';
    END IF;
    UPDATE public."CareerMission" SET status='ACCEPTED',"acceptedAt"=now(),"updatedAt"=modified + interval '1 second'
      WHERE id=k AND "userId"=a AND status='PROPOSED' AND "updatedAt"=modified;
    IF NOT FOUND OR NOT EXISTS (SELECT FROM public."CareerMission" WHERE id=k AND "userId"=a
      AND "createdAt"=created AND "updatedAt">modified AND status='ACCEPTED') THEN
      RAISE EXCEPTION 'Mission readback failed';
    END IF;

    INSERT INTO public."AuditLog" ("userId",action,"entityType","entityId",metadata)
    VALUES (a,'OPPORTUNITY_FEEDBACK_INTERESTED','Job',k,'{"source":"qa"}');
    IF NOT EXISTS (SELECT FROM public."AuditLog" WHERE "userId"=a AND "entityId"=k
        AND action='OPPORTUNITY_FEEDBACK_INTERESTED' AND "entityType"='Job'
        AND id IS NOT NULL AND "createdAt"=now()) THEN RAISE EXCEPTION 'Audit readback failed'; END IF;

    INSERT INTO public."Event" (id,"creatorUserId",title,description,domain,"organizerName",
      status,"registrationMode","registrationCapacity","startAt","endAt","campaignStartAt","campaignEndAt")
    VALUES (event_id,a,'QA','QA','QA','QA','PUBLISHED','INTERNAL',1,
      now()+interval '1 day',now()+interval '2 days',now()-interval '1 hour',now()+interval '2 days');
    FOR scenario IN SELECT * FROM (VALUES
      (1,a,'READ',     '{"registered":false,"remaining":1,"open":true}'),
      (2,a,'REGISTER', '{"registered":true,"remaining":0}'),
      (3,a,'REGISTER', '{"registered":true,"remaining":0}'),
      (4,b,'REGISTER', '{"error":"FULL"}'),
      (5,a,'CANCEL',   '{"registered":false,"remaining":1}'),
      (6,b,'REGISTER', '{"registered":true,"remaining":0}'),
      (7,a,'READ',     '{"registered":false,"remaining":0}')
    ) AS cases(step,actor,verb,expected) ORDER BY step LOOP
      actual := public.jobly_event_booking(event_id,scenario.actor,scenario.verb);
      IF actual IS NULL OR NOT (actual @> scenario.expected::jsonb)
         OR (scenario.step<>4 AND (actual ? 'error' OR actual->>'eventId' IS DISTINCT FROM event_id)) THEN
        RAISE EXCEPTION 'Booking step % failed',scenario.step;
      END IF;
    END LOOP;
    -- Roll back even if a client incorrectly omits the final transaction command.
    RAISE EXCEPTION USING ERRCODE='JY001', MESSAGE='JOBLY_SYNTHETIC_COMPLETE';
  EXCEPTION WHEN SQLSTATE 'JY001' THEN
    IF SQLERRM<>'JOBLY_SYNTHETIC_COMPLETE' THEN RAISE; END IF;
  END;
  PERFORM set_config('jobly.probe_complete',k,true);
END
$probe$;

SET LOCAL ROLE NONE;
DO $check$
DECLARE k text := current_setting('jobly.probe_id');
BEGIN
  IF current_setting('jobly.probe_complete',true) IS DISTINCT FROM k
     OR EXISTS(SELECT FROM public."User" WHERE id IN (k||'_a',k||'_b'))
     OR EXISTS(SELECT FROM public."CareerJourney" WHERE id=k)
     OR EXISTS(SELECT FROM public."CareerMission" WHERE id=k)
     OR EXISTS(SELECT FROM public."Event" WHERE id=k||'_event')
     OR EXISTS(SELECT FROM public."JoblyEventBooking" WHERE "eventId"=k||'_event')
     OR EXISTS(SELECT FROM public."AuditLog" WHERE "userId"=k||'_a' AND "entityType"='Job' AND "entityId"=k)
  THEN RAISE EXCEPTION 'Incomplete probe or unrolled fixture data'; END IF;
END
$check$;
SELECT true AS mission_dates_checked, true AS audit_checked, 7 AS booking_steps, true AS no_fixture_rows;
ROLLBACK;
