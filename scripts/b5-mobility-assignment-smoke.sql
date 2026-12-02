\set ON_ERROR_STOP on
BEGIN;
CREATE SCHEMA jobly_qa_assignment_20261202;
GRANT USAGE ON SCHEMA jobly_qa_assignment_20261202 TO service_role;
CREATE TABLE jobly_qa_assignment_20261202."MobilityServiceProvider"(id uuid primary key,"userId" text unique,status text,"kycStatus" text);
CREATE TABLE jobly_qa_assignment_20261202."MobilityProviderAssignment"(id uuid primary key,"mobilityRequestId" uuid,"providerId" uuid,status text,"updatedAt" timestamptz,"acceptedAt" timestamptz,"completedAt" timestamptz);
CREATE TABLE jobly_qa_assignment_20261202."MobilityProcessEvent"("mobilityRequestId" uuid,"actorUserId" text,"actorRole" text,"eventType" text,"fromStatus" text,"toStatus" text,title text,description text,metadata jsonb,"visibleToTalent" boolean,"visibleToRecruiter" boolean,"visibleToInstitution" boolean, CHECK ("mobilityRequestId"<>'00000000-0000-0000-0000-000000000099'));
GRANT SELECT,UPDATE ON jobly_qa_assignment_20261202."MobilityServiceProvider",jobly_qa_assignment_20261202."MobilityProviderAssignment" TO service_role;
GRANT SELECT,INSERT ON jobly_qa_assignment_20261202."MobilityProcessEvent" TO service_role;
INSERT INTO jobly_qa_assignment_20261202."MobilityServiceProvider" VALUES ('00000000-0000-0000-0000-000000000001','owner','ACTIVE','VERIFIED'),('00000000-0000-0000-0000-000000000002','other','ACTIVE','VERIFIED'),('00000000-0000-0000-0000-000000000003','inactive','SUSPENDED','VERIFIED');
INSERT INTO jobly_qa_assignment_20261202."MobilityProviderAssignment" VALUES ('00000000-0000-0000-0000-000000000010','00000000-0000-0000-0000-000000000020','00000000-0000-0000-0000-000000000001','PROPOSED',now(),NULL,NULL),('00000000-0000-0000-0000-000000000011','00000000-0000-0000-0000-000000000099','00000000-0000-0000-0000-000000000001','PROPOSED',now(),NULL,NULL);

-- Atomic existing Mobility provider transition and audit. Server only.
CREATE OR REPLACE FUNCTION jobly_qa_assignment_20261202.mobility_transition_assignment(p_assignment_id uuid,p_actor_user_id text,p_next_status text)
RETURNS jsonb LANGUAGE plpgsql SECURITY INVOKER SET search_path='' AS $fn$
DECLARE a jobly_qa_assignment_20261202."MobilityProviderAssignment"%ROWTYPE;
 old_status text;
 provider_id uuid;
 ts timestamptz := now();
BEGIN
 IF p_next_status IS NULL OR p_next_status NOT IN ('ACCEPTED','DECLINED','IN_PROGRESS','COMPLETED') THEN RAISE EXCEPTION 'MOBILITY_ASSIGNMENT_INVALID'; END IF;
 -- Same assignment-first lock ordering as mobility_consume_pass.
 SELECT * INTO a FROM jobly_qa_assignment_20261202."MobilityProviderAssignment" WHERE id=p_assignment_id FOR UPDATE;
 SELECT id INTO provider_id FROM jobly_qa_assignment_20261202."MobilityServiceProvider" WHERE "userId"=p_actor_user_id AND status='ACTIVE' AND "kycStatus"='VERIFIED' FOR SHARE;
 IF NOT FOUND THEN RAISE EXCEPTION 'MOBILITY_PROVIDER_REQUIRED'; END IF;
 IF a.id IS NULL OR a."providerId" IS DISTINCT FROM provider_id THEN RAISE EXCEPTION 'MOBILITY_ASSIGNMENT_NOT_FOUND'; END IF;
 IF a.status=p_next_status THEN RETURN jsonb_build_object('id',a.id,'status',a.status,'acceptedAt',a."acceptedAt",'completedAt',a."completedAt"); END IF;
 old_status:=a.status;
 IF NOT ((old_status='PROPOSED' AND p_next_status IN ('ACCEPTED','DECLINED')) OR (old_status='ACCEPTED' AND p_next_status='IN_PROGRESS') OR (old_status='IN_PROGRESS' AND p_next_status='COMPLETED')) THEN RAISE EXCEPTION 'MOBILITY_ASSIGNMENT_TRANSITION_DENIED'; END IF;
 UPDATE jobly_qa_assignment_20261202."MobilityProviderAssignment" SET status=p_next_status,"updatedAt"=ts,"acceptedAt"=CASE WHEN p_next_status='ACCEPTED' THEN ts ELSE "acceptedAt" END,"completedAt"=CASE WHEN p_next_status='COMPLETED' THEN ts ELSE "completedAt" END WHERE id=a.id AND "providerId"=provider_id AND status=old_status RETURNING * INTO a;
 IF NOT FOUND THEN RAISE EXCEPTION 'MOBILITY_ASSIGNMENT_TRANSITION_DENIED'; END IF;
 INSERT INTO jobly_qa_assignment_20261202."MobilityProcessEvent" ("mobilityRequestId","actorUserId","actorRole","eventType","fromStatus","toStatus",title,description,metadata,"visibleToTalent","visibleToRecruiter","visibleToInstitution") VALUES (a."mobilityRequestId",p_actor_user_id,'MOBILITY_PROVIDER','PROVIDER_ASSIGNMENT_'||p_next_status,old_status,p_next_status,'Mise à jour du service partenaire','Le prestataire a mis à jour l''état de sa mission.',jsonb_build_object('assignmentId',a.id),true,true,true);
 RETURN jsonb_build_object('id',a.id,'status',a.status,'acceptedAt',a."acceptedAt",'completedAt',a."completedAt");
END;
$fn$;
REVOKE ALL ON FUNCTION jobly_qa_assignment_20261202.mobility_transition_assignment(uuid,text,text) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION jobly_qa_assignment_20261202.mobility_transition_assignment(uuid,text,text) TO service_role;

DO $$ BEGIN IF has_function_privilege('anon','jobly_qa_assignment_20261202.mobility_transition_assignment(uuid,text,text)','EXECUTE') OR has_function_privilege('authenticated','jobly_qa_assignment_20261202.mobility_transition_assignment(uuid,text,text)','EXECUTE') OR NOT has_function_privilege('service_role','jobly_qa_assignment_20261202.mobility_transition_assignment(uuid,text,text)','EXECUTE') THEN RAISE EXCEPTION 'privilege mismatch'; END IF; END $$;
SET LOCAL ROLE service_role;
DO $$ DECLARE a uuid:='00000000-0000-0000-0000-000000000010'; b uuid:='00000000-0000-0000-0000-000000000011'; r jsonb; BEGIN
 BEGIN PERFORM jobly_qa_assignment_20261202.mobility_transition_assignment(a,'other','ACCEPTED'); RAISE EXCEPTION 'foreign accepted'; EXCEPTION WHEN raise_exception THEN IF SQLERRM<>'MOBILITY_ASSIGNMENT_NOT_FOUND' THEN RAISE; END IF; END;
 BEGIN PERFORM jobly_qa_assignment_20261202.mobility_transition_assignment(a,'inactive','ACCEPTED'); RAISE EXCEPTION 'inactive accepted'; EXCEPTION WHEN raise_exception THEN IF SQLERRM<>'MOBILITY_PROVIDER_REQUIRED' THEN RAISE; END IF; END;
 r:=jobly_qa_assignment_20261202.mobility_transition_assignment(a,'owner','ACCEPTED');
 IF r->>'status'<>'ACCEPTED' OR r->>'acceptedAt' IS NULL THEN RAISE EXCEPTION 'transition failed'; END IF;
 IF jobly_qa_assignment_20261202.mobility_transition_assignment(a,'owner','ACCEPTED') IS DISTINCT FROM r THEN RAISE EXCEPTION 'replay'; END IF;
 BEGIN PERFORM jobly_qa_assignment_20261202.mobility_transition_assignment(a,'owner','DECLINED'); RAISE EXCEPTION 'conflicting transition accepted'; EXCEPTION WHEN raise_exception THEN IF SQLERRM<>'MOBILITY_ASSIGNMENT_TRANSITION_DENIED' THEN RAISE; END IF; END;
 PERFORM jobly_qa_assignment_20261202.mobility_transition_assignment(a,'owner','IN_PROGRESS'); PERFORM jobly_qa_assignment_20261202.mobility_transition_assignment(a,'owner','COMPLETED');
 IF (SELECT count(*) FROM jobly_qa_assignment_20261202."MobilityProcessEvent")<>3 THEN RAISE EXCEPTION 'audit cardinality'; END IF;
 BEGIN PERFORM jobly_qa_assignment_20261202.mobility_transition_assignment(b,'owner','ACCEPTED'); RAISE EXCEPTION 'audit failure accepted'; EXCEPTION WHEN check_violation THEN NULL; END;
 IF (SELECT status FROM jobly_qa_assignment_20261202."MobilityProviderAssignment" WHERE id=b)<>'PROPOSED' OR (SELECT count(*) FROM jobly_qa_assignment_20261202."MobilityProcessEvent")<>3 THEN RAISE EXCEPTION 'partial update'; END IF;
END $$;
RESET ROLE;
SELECT 'MOBILITY_ASSIGNMENT_ATOMIC_OK' AS result;
ROLLBACK;
