-- JOBLY PROD ACL REHEARSAL ONLY. Execute as a single transaction; never promote automatically.
-- Reuses the verified E2E least-privilege baseline. No business DML, no schema or user changes.
BEGIN;
SET LOCAL lock_timeout = '1500ms';
SET LOCAL statement_timeout = '20s';
CREATE TEMP TABLE jobly_acl_scope(name text PRIMARY KEY) ON COMMIT DROP;
INSERT INTO jobly_acl_scope VALUES
('ApplicationBatch'),('ApplicationBatchItem'),('BonPlan'),('BonPlanComment'),('CVShare'),('CandidateFile'),
('CareerCompetencyAssessment'),('CareerCompetencyAttempt'),('CareerEvidence'),('CareerGoal'),
('CareerJourney'),('CareerMission'),('CareerMissionUpdate'),('CareerPathScenario'),('CareerPortfolioItem'),
('CareerRecommendation'),('CareerReview'),('Institution'),('JiaWatchRun'),('JiaWatchSnapshot'),
('JiaWatchSubscription'),('RecruiterProfile'),('jia_preferences');
CREATE TEMP TABLE jobly_acl_before ON COMMIT DROP AS
SELECT c.oid AS oid,c.relname AS name,r.rolname AS role_name,p.privilege,
       has_table_privilege(r.oid,c.oid,p.privilege) AS allowed,c.relrowsecurity AS rls
FROM pg_class c JOIN pg_namespace n ON n.oid=c.relnamespace
CROSS JOIN pg_roles r CROSS JOIN (VALUES ('SELECT'),('INSERT'),('UPDATE'),('DELETE'),('TRUNCATE'),('REFERENCES'),('TRIGGER')) p(privilege)
WHERE n.nspname='public' AND c.relkind IN ('r','p') AND r.rolname IN ('anon','authenticated','service_role');
DO $guard$
BEGIN
 IF (SELECT count(*) FROM jobly_acl_before b JOIN jobly_acl_scope s ON s.name=b.name WHERE b.role_name IN ('anon','authenticated') AND b.privilege IN ('TRUNCATE','REFERENCES','TRIGGER') AND b.allowed AND b.rls)<>138
 THEN RAISE EXCEPTION 'Unexpected scope, ACL or RLS state; stop'; END IF;
 IF EXISTS(SELECT 1 FROM jobly_acl_before WHERE NOT rls) THEN RAISE EXCEPTION 'RLS drift; stop'; END IF;
END $guard$;
DO $revoke$
DECLARE t record;
BEGIN
 FOR t IN SELECT name FROM jobly_acl_scope ORDER BY name LOOP
 EXECUTE format('REVOKE TRUNCATE, REFERENCES, TRIGGER ON TABLE public.%I FROM anon, authenticated',t.name);
 END LOOP;
END $revoke$;
DO $verify$
BEGIN
 IF EXISTS (
 SELECT 1 FROM jobly_acl_before b
 LEFT JOIN jobly_acl_scope s ON s.name=b.name
 WHERE has_table_privilege(b.role_name,b.oid,b.privilege) IS DISTINCT FROM
 CASE WHEN s.name IS NOT NULL AND b.role_name IN ('anon','authenticated') AND b.privilege IN ('TRUNCATE','REFERENCES','TRIGGER') THEN false ELSE b.allowed END
 ) THEN RAISE EXCEPTION 'Unintended effective privilege change or inherited grant; rollback'; END IF;
 IF EXISTS(SELECT 1 FROM jobly_acl_before b JOIN pg_class c ON c.oid=b.oid WHERE c.relrowsecurity IS DISTINCT FROM b.rls)
 THEN RAISE EXCEPTION 'Unexpected RLS change; rollback'; END IF;
END $verify$;
SELECT 'JOBLY_ACL_REHEARSAL_OK' AS verdict,138 AS targeted_privileges,23 AS tables;
ROLLBACK;
