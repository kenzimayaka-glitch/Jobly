-- Atomic existing Mobility provider transition and audit. Server only.
CREATE OR REPLACE FUNCTION public.mobility_transition_assignment(p_assignment_id uuid,p_actor_user_id text,p_next_status text)
RETURNS jsonb LANGUAGE plpgsql SECURITY INVOKER SET search_path='' AS $fn$
DECLARE a public."MobilityProviderAssignment"%ROWTYPE;
 old_status text;
 provider_id uuid;
 ts timestamptz := now();
BEGIN
 IF p_next_status IS NULL OR p_next_status NOT IN ('ACCEPTED','DECLINED','IN_PROGRESS','COMPLETED') THEN RAISE EXCEPTION 'MOBILITY_ASSIGNMENT_INVALID'; END IF;
 -- Same assignment-first lock ordering as mobility_consume_pass.
 SELECT * INTO a FROM public."MobilityProviderAssignment" WHERE id=p_assignment_id FOR UPDATE;
 SELECT id INTO provider_id FROM public."MobilityServiceProvider" WHERE "userId"=p_actor_user_id AND status='ACTIVE' AND "kycStatus"='VERIFIED' FOR SHARE;
 IF NOT FOUND THEN RAISE EXCEPTION 'MOBILITY_PROVIDER_REQUIRED'; END IF;
 IF a.id IS NULL OR a."providerId" IS DISTINCT FROM provider_id THEN RAISE EXCEPTION 'MOBILITY_ASSIGNMENT_NOT_FOUND'; END IF;
 IF a.status=p_next_status THEN RETURN jsonb_build_object('id',a.id,'status',a.status,'acceptedAt',a."acceptedAt",'completedAt',a."completedAt"); END IF;
 old_status:=a.status;
 IF NOT ((old_status='PROPOSED' AND p_next_status IN ('ACCEPTED','DECLINED')) OR (old_status='ACCEPTED' AND p_next_status='IN_PROGRESS') OR (old_status='IN_PROGRESS' AND p_next_status='COMPLETED')) THEN RAISE EXCEPTION 'MOBILITY_ASSIGNMENT_TRANSITION_DENIED'; END IF;
 UPDATE public."MobilityProviderAssignment" SET status=p_next_status,"updatedAt"=ts,"acceptedAt"=CASE WHEN p_next_status='ACCEPTED' THEN ts ELSE "acceptedAt" END,"completedAt"=CASE WHEN p_next_status='COMPLETED' THEN ts ELSE "completedAt" END WHERE id=a.id AND "providerId"=provider_id AND status=old_status RETURNING * INTO a;
 IF NOT FOUND THEN RAISE EXCEPTION 'MOBILITY_ASSIGNMENT_TRANSITION_DENIED'; END IF;
 INSERT INTO public."MobilityProcessEvent" ("mobilityRequestId","actorUserId","actorRole","eventType","fromStatus","toStatus",title,description,metadata,"visibleToTalent","visibleToRecruiter","visibleToInstitution") VALUES (a."mobilityRequestId",p_actor_user_id,'MOBILITY_PROVIDER','PROVIDER_ASSIGNMENT_'||p_next_status,old_status,p_next_status,'Mise à jour du service partenaire','Le prestataire a mis à jour l''état de sa mission.',jsonb_build_object('assignmentId',a.id),true,true,true);
 RETURN jsonb_build_object('id',a.id,'status',a.status,'acceptedAt',a."acceptedAt",'completedAt',a."completedAt");
END;
$fn$;
REVOKE ALL ON FUNCTION public.mobility_transition_assignment(uuid,text,text) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.mobility_transition_assignment(uuid,text,text) TO service_role;
