-- JOBLY PROD ANON DML ACL REHEARSAL ONLY. Execute as a single transaction; never promote automatically.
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
-- Preserve the three public SELECT contracts exactly as in E2E.
CREATE TEMP TABLE jobly_anon_target ON COMMIT DROP AS
SELECT s.name,p.privilege FROM jobly_acl_scope s
CROSS JOIN (VALUES ('SELECT'),('INSERT'),('UPDATE'),('DELETE')) p(privilege)
WHERE NOT (p.privilege='SELECT' AND s.name IN ('BonPlan','BonPlanComment','Institution'));
CREATE TEMP TABLE jobly_acl_before ON COMMIT DROP AS
SELECT c.oid AS oid,c.relname AS name,r.rolname AS role_name,p.privilege,
       has_table_privilege(r.oid,c.oid,p.privilege) AS allowed,c.relrowsecurity AS rls
FROM pg_class c JOIN pg_namespace n ON n.oid=c.relnamespace
CROSS JOIN pg_roles r CROSS JOIN (VALUES ('SELECT'),('INSERT'),('UPDATE'),('DELETE'),('TRUNCATE'),('REFERENCES'),('TRIGGER')) p(privilege)
WHERE n.nspname='public' AND c.relkind IN ('r','p') AND r.rolname IN ('anon','authenticated','service_role');
DO $guard$
BEGIN
 IF (SELECT count(*) FROM jobly_acl_before b JOIN jobly_anon_target s ON s.name=b.name AND s.privilege=b.privilege WHERE b.role_name='anon' AND b.allowed AND b.rls)<>89
 THEN RAISE EXCEPTION 'Unexpected scope, ACL or RLS state; stop'; END IF;
 IF (SELECT count(*) FROM jobly_acl_before WHERE role_name='anon' AND privilege='SELECT' AND allowed AND name IN ('BonPlan','BonPlanComment','Institution'))<>3 THEN RAISE EXCEPTION 'Public read baseline changed'; END IF;
 IF EXISTS (SELECT 1 FROM pg_policies p JOIN jobly_anon_target t ON t.name=p.tablename AND (p.cmd=t.privilege OR p.cmd='ALL') WHERE p.schemaname='public' AND p.permissive='PERMISSIVE' AND ('anon'=ANY(p.roles) OR 'public'=ANY(p.roles))) THEN RAISE EXCEPTION 'Public policy requires functional review'; END IF;
 IF EXISTS(SELECT 1 FROM jobly_acl_before WHERE NOT rls) THEN RAISE EXCEPTION 'RLS drift; stop'; END IF;
END $guard$;
DO $revoke$
DECLARE t record;
BEGIN
 FOR t IN SELECT name,privilege FROM jobly_anon_target ORDER BY name,privilege LOOP
 EXECUTE format('REVOKE %s ON TABLE public.%I FROM anon',t.privilege,t.name);
 END LOOP;
END $revoke$;
DO $verify$
BEGIN
 IF EXISTS (
 SELECT 1 FROM jobly_acl_before b
 LEFT JOIN jobly_anon_target s ON s.name=b.name AND s.privilege=b.privilege
 WHERE has_table_privilege(b.role_name,b.oid,b.privilege) IS DISTINCT FROM
 CASE WHEN s.name IS NOT NULL AND b.role_name='anon' THEN false ELSE b.allowed END
 ) THEN RAISE EXCEPTION 'Unintended effective privilege change or inherited grant; rollback'; END IF;
 IF EXISTS(SELECT 1 FROM jobly_acl_before b JOIN pg_class c ON c.oid=b.oid WHERE c.relrowsecurity IS DISTINCT FROM b.rls)
 THEN RAISE EXCEPTION 'Unexpected RLS change; rollback'; END IF;
END $verify$;
SELECT 'JOBLY_ANON_ACL_REHEARSAL_OK' AS verdict,89 AS targeted_privileges,23 AS tables;
ROLLBACK;
