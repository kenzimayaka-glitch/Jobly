-- Isolated CI PostgreSQL only: minimal schema of columns used by this migration.
CREATE ROLE anon NOLOGIN;
CREATE ROLE authenticated NOLOGIN;
CREATE ROLE service_role NOLOGIN BYPASSRLS;
CREATE TABLE public."Subscription" (
 id text PRIMARY KEY, "userId" uuid NOT NULL, status text NOT NULL,
 "canceledAt" timestamptz, "updatedAt" timestamptz,
 CONSTRAINT b1_simulated_cancel_failure CHECK (id <> 'blocked' OR status <> 'CANCELED')
);
CREATE TABLE public."Payment" (
 id text PRIMARY KEY, "userId" text NOT NULL, "subscriptionId" text,
 status text NOT NULL, "refundedAt" timestamptz, "updatedAt" timestamptz
);
GRANT SELECT, UPDATE ON public."Payment", public."Subscription" TO service_role;
\ir ../supabase/migrations/20261201184500_b1_atomic_refund.sql
\ir ../supabase/migrations/20261201184500_b1_atomic_refund.sql
BEGIN;
INSERT INTO public."Subscription"(id,"userId",status) VALUES
 ('old','11111111-1111-4111-8111-111111111111','ACTIVE'),
 ('renewal','11111111-1111-4111-8111-111111111111','ACTIVE'),
 ('foreign','22222222-2222-4222-8222-222222222222','ACTIVE'),
 ('blocked','11111111-1111-4111-8111-111111111111','ACTIVE');
INSERT INTO public."Payment"(id,"userId","subscriptionId",status) VALUES
 ('ok','11111111-1111-4111-8111-111111111111','old','SUCCESSFUL'),
 ('mismatch','11111111-1111-4111-8111-111111111111','foreign','SUCCESSFUL'),
 ('failed','11111111-1111-4111-8111-111111111111','blocked','SUCCESSFUL'),
 ('pending','11111111-1111-4111-8111-111111111111',NULL,'PENDING'),
 ('other','11111111-1111-4111-8111-111111111111',NULL,'SUCCESSFUL'),
 ('orphan','11111111-1111-4111-8111-111111111111','absent','SUCCESSFUL');
DO $$ BEGIN
 IF has_function_privilege('anon','public.jobly_record_refund(text)','EXECUTE') OR has_function_privilege('authenticated','public.jobly_record_refund(text)','EXECUTE') OR NOT has_function_privilege('service_role','public.jobly_record_refund(text)','EXECUTE') THEN RAISE EXCEPTION 'grant mismatch'; END IF;
END $$;
SET LOCAL ROLE service_role;
DO $$ DECLARE result jsonb; original timestamptz; BEGIN
 result:=public.jobly_record_refund('ok');
 IF result->'payment'->>'status' IS DISTINCT FROM 'REFUNDED' OR result->>'idempotent' IS DISTINCT FROM 'false' THEN RAISE EXCEPTION 'refund result'; END IF;
 IF (SELECT status FROM public."Subscription" WHERE id='old') IS DISTINCT FROM 'CANCELED' OR (SELECT status FROM public."Subscription" WHERE id='renewal') IS DISTINCT FROM 'ACTIVE' THEN RAISE EXCEPTION 'rights invariant'; END IF;
 SELECT "refundedAt" INTO original FROM public."Payment" WHERE id='ok';
 result:=public.jobly_record_refund('ok');
 IF result->>'idempotent' IS DISTINCT FROM 'true' OR (SELECT "refundedAt" FROM public."Payment" WHERE id='ok') IS DISTINCT FROM original THEN RAISE EXCEPTION 'replay changed state'; END IF;
 BEGIN PERFORM public.jobly_record_refund('mismatch'); RAISE EXCEPTION 'accepted foreign'; EXCEPTION WHEN check_violation THEN NULL; END;
 BEGIN PERFORM public.jobly_record_refund('orphan'); RAISE EXCEPTION 'accepted missing subscription'; EXCEPTION WHEN check_violation THEN NULL; END;
 BEGIN PERFORM public.jobly_record_refund('failed'); RAISE EXCEPTION 'accepted cancellation failure'; EXCEPTION WHEN check_violation THEN NULL; END;
 IF EXISTS(SELECT 1 FROM public."Payment" WHERE id IN ('mismatch','failed','orphan') AND status <> 'SUCCESSFUL') OR (SELECT status FROM public."Subscription" WHERE id='foreign') IS DISTINCT FROM 'ACTIVE' THEN RAISE EXCEPTION 'partial mutation'; END IF;
 BEGIN PERFORM public.jobly_record_refund('pending'); RAISE EXCEPTION 'accepted pending'; EXCEPTION WHEN invalid_parameter_value THEN NULL; END;
 BEGIN PERFORM public.jobly_record_refund('missing'); RAISE EXCEPTION 'accepted missing'; EXCEPTION WHEN no_data_found THEN NULL; END;
 result:=public.jobly_record_refund('other');
 IF result->'payment'->>'status' IS DISTINCT FROM 'REFUNDED' THEN RAISE EXCEPTION 'non-subscription regression'; END IF;
END $$;
RESET ROLE;
ROLLBACK;
DO $$ BEGIN IF EXISTS(SELECT 1 FROM public."Payment") OR EXISTS(SELECT 1 FROM public."Subscription") THEN RAISE EXCEPTION 'cleanup failed'; END IF; END $$;
SELECT 'B1 refund: grants, atomicity, replay, ownership, invalid states, non-subscription, rollback PASS';
