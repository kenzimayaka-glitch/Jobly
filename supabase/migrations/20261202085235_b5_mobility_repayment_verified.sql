BEGIN;
-- Financial repayments are evidence only, never payments executed by Jobly.
CREATE OR REPLACE FUNCTION public.mobility_record_repayment(p_allocation_id uuid,p_provider_id uuid,p_actor_user_id text,p_amount numeric,p_external_reference text,p_evidence_url text,p_idempotency_key text)
RETURNS jsonb LANGUAGE plpgsql SECURITY INVOKER SET search_path='' AS $fn$
DECLARE a public."MobilityFundingAllocation"%rowtype; p public."MobilityRepaymentPlan"%rowtype; v public."MobilityServiceProvider"%rowtype; t public."MobilityFundingTransaction"%rowtype; reserved numeric;
BEGIN
 IF p_amount IS NULL OR p_amount<=0 OR coalesce(trim(p_external_reference),'')='' OR coalesce(p_evidence_url,'') NOT LIKE 'https://%' OR coalesce(trim(p_idempotency_key),'')='' THEN RAISE EXCEPTION 'MOBILITY_REPAYMENT_EVIDENCE_REQUIRED'; END IF;
 SELECT * INTO a FROM public."MobilityFundingAllocation" WHERE id=p_allocation_id FOR UPDATE;
 IF NOT FOUND OR a.status<>'DISBURSED' THEN RAISE EXCEPTION 'MOBILITY_REPAYMENT_NOT_READY'; END IF;
 IF NOT EXISTS(SELECT 1 FROM public."MobilityProgram" pr JOIN public."InstitutionMember" im ON im."institutionId"=pr."institutionId" WHERE pr.id=a."programId" AND im."userId"=p_actor_user_id AND im.active AND upper(im.role)='INSTITUTION_ADMIN') THEN RAISE EXCEPTION 'MOBILITY_INSTITUTION_ADMIN_REQUIRED'; END IF;
 SELECT * INTO p FROM public."MobilityRepaymentPlan" WHERE "allocationId"=a.id FOR UPDATE;
 IF NOT FOUND OR p.currency<>'XAF' OR p.currency<>a.currency THEN RAISE EXCEPTION 'MOBILITY_REPAYMENT_NOT_READY'; END IF;
 SELECT * INTO v FROM public."MobilityServiceProvider" WHERE id=p_provider_id AND "providerType"='FINANCE' AND status='ACTIVE' AND "kycStatus"='VERIFIED';
 IF NOT FOUND THEN RAISE EXCEPTION 'MOBILITY_VERIFIED_FINANCE_PROVIDER_REQUIRED'; END IF;
 SELECT * INTO t FROM public."MobilityFundingTransaction" WHERE "idempotencyKey"=p_idempotency_key;
 IF FOUND THEN
  IF t."allocationId"=a.id AND t."transactionType"='REPAYMENT' AND t."providerId"=p_provider_id AND t.amount=p_amount AND t."externalReference"=p_external_reference AND t."evidenceUrl"=p_evidence_url THEN RETURN to_jsonb(t); END IF;
  RAISE EXCEPTION 'MOBILITY_REPAYMENT_IDEMPOTENCY_CONFLICT';
 END IF;
 SELECT * INTO t FROM public."MobilityFundingTransaction" WHERE "providerId"=p_provider_id AND "externalReference"=p_external_reference;
 IF FOUND THEN
  IF t."allocationId"=a.id AND t."transactionType"='REPAYMENT' AND t.amount=p_amount AND t."evidenceUrl"=p_evidence_url THEN RETURN to_jsonb(t); END IF;
  RAISE EXCEPTION 'MOBILITY_REPAYMENT_REFERENCE_CONFLICT';
 END IF;
 SELECT coalesce(sum(amount),0) INTO reserved FROM public."MobilityFundingTransaction" WHERE "allocationId"=a.id AND "transactionType"='REPAYMENT' AND status IN ('EXECUTED','PENDING_VERIFICATION');
 IF reserved+p_amount>p."totalAmount" THEN RAISE EXCEPTION 'MOBILITY_REPAYMENT_EXCEEDS_PRINCIPAL'; END IF;
 INSERT INTO public."MobilityFundingTransaction" ("allocationId","transactionType",amount,currency,provider,"providerId","externalReference",status,"evidenceUrl","idempotencyKey",metadata)
 VALUES(a.id,'REPAYMENT',p_amount,p.currency,v."displayName",p_provider_id,p_external_reference,'PENDING_VERIFICATION',p_evidence_url,p_idempotency_key,jsonb_build_object('verificationMode','MANUAL_EXTERNAL_EVIDENCE')) RETURNING * INTO t;
 INSERT INTO public."MobilityProcessEvent" ("mobilityRequestId","actorUserId","actorRole","eventType",title,description,metadata,"visibleToTalent","visibleToRecruiter","visibleToInstitution")
 VALUES(a."mobilityRequestId",p_actor_user_id,'INSTITUTION_ADMIN','REPAYMENT_SUBMITTED','Preuve de remboursement soumise','Transfert externe à vérifier; aucune retenue automatique.',jsonb_build_object('transactionId',t.id,'amount',p_amount),true,true,true);
 RETURN to_jsonb(t);
END;$fn$;
REVOKE ALL ON FUNCTION public.mobility_record_repayment(uuid,uuid,text,numeric,text,text,text) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.mobility_record_repayment(uuid,uuid,text,numeric,text,text,text) TO service_role;

CREATE OR REPLACE FUNCTION public.mobility_verify_repayment(p_transaction_id uuid,p_admin_user_id text)
RETURNS jsonb LANGUAGE plpgsql SECURITY INVOKER SET search_path='' AS $fn$
DECLARE a public."MobilityFundingAllocation"%rowtype; p public."MobilityRepaymentPlan"%rowtype; t public."MobilityFundingTransaction"%rowtype; paid numeric; allocation_id uuid;
BEGIN
 IF NOT EXISTS(SELECT 1 FROM public."User" WHERE id=p_admin_user_id AND upper(role::text)='ADMIN') THEN RAISE EXCEPTION 'MOBILITY_ADMIN_REQUIRED'; END IF;
 SELECT "allocationId" INTO allocation_id FROM public."MobilityFundingTransaction" WHERE id=p_transaction_id AND "transactionType"='REPAYMENT';
 IF NOT FOUND THEN RAISE EXCEPTION 'MOBILITY_REPAYMENT_NOT_FOUND'; END IF;
 SELECT * INTO a FROM public."MobilityFundingAllocation" WHERE id=allocation_id FOR UPDATE;
 IF NOT FOUND OR a.status<>'DISBURSED' THEN RAISE EXCEPTION 'MOBILITY_REPAYMENT_NOT_READY'; END IF;
 SELECT * INTO p FROM public."MobilityRepaymentPlan" WHERE "allocationId"=a.id FOR UPDATE;
 IF NOT FOUND THEN RAISE EXCEPTION 'MOBILITY_REPAYMENT_NOT_READY'; END IF;
 SELECT * INTO t FROM public."MobilityFundingTransaction" WHERE id=p_transaction_id FOR UPDATE;
 IF t.status='EXECUTED' THEN RETURN to_jsonb(t); END IF;
 IF t.status<>'PENDING_VERIFICATION' OR t."transactionType"<>'REPAYMENT' OR t."allocationId"<>a.id OR t.amount<=0 OR t.currency<>p.currency OR coalesce(t."externalReference",'')='' OR coalesce(t."evidenceUrl",'') NOT LIKE 'https://%'
 OR NOT EXISTS(SELECT 1 FROM public."MobilityServiceProvider" WHERE id=t."providerId" AND "providerType"='FINANCE' AND status='ACTIVE' AND "kycStatus"='VERIFIED') THEN RAISE EXCEPTION 'MOBILITY_REPAYMENT_NOT_VERIFIABLE'; END IF;
 SELECT coalesce(sum(amount),0) INTO paid FROM public."MobilityFundingTransaction" WHERE "allocationId"=a.id AND "transactionType"='REPAYMENT' AND status='EXECUTED';
 IF paid+t.amount>p."totalAmount" THEN RAISE EXCEPTION 'MOBILITY_REPAYMENT_EXCEEDS_PRINCIPAL'; END IF;
 UPDATE public."MobilityFundingTransaction" SET status='EXECUTED',"executedAt"=now(),"verifiedAt"=now(),"verifiedByUserId"=p_admin_user_id WHERE id=t.id RETURNING * INTO t;
 paid:=paid+t.amount;
 UPDATE public."MobilityRepaymentPlan" SET status=CASE WHEN paid=p."totalAmount" THEN 'COMPLETED' ELSE 'IN_PROGRESS' END,"updatedAt"=now() WHERE id=p.id;
 INSERT INTO public."MobilityProcessEvent" ("mobilityRequestId","actorUserId","actorRole","eventType",title,description,metadata,"visibleToTalent","visibleToRecruiter","visibleToInstitution")
 VALUES(a."mobilityRequestId",p_admin_user_id,'ADMIN',CASE WHEN paid=p."totalAmount" THEN 'REPAYMENT_COMPLETED' ELSE 'REPAYMENT_VERIFIED' END,'Remboursement externe vérifié','Solde recalculé sur les preuves indépendamment vérifiées.',jsonb_build_object('transactionId',t.id,'verifiedAmount',t.amount,'remaining',p."totalAmount"-paid),true,true,true);
 RETURN to_jsonb(t);
END;$fn$;
REVOKE ALL ON FUNCTION public.mobility_verify_repayment(uuid,text) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.mobility_verify_repayment(uuid,text) TO service_role;

-- Subsidy validation and audit are atomic, and never reinitialise an emitted pass.
CREATE OR REPLACE FUNCTION public.mobility_validate_subsidy(p_request_id uuid,p_actor_user_id text,p_percentage numeric)
RETURNS jsonb LANGUAGE plpgsql SECURITY INVOKER SET search_path='' AS $fn$
DECLARE r public."MobilityRequest"%rowtype; actor_role text;
BEGIN
 IF p_percentage IS NULL OR p_percentage<0 OR p_percentage>100 THEN RAISE EXCEPTION 'MOBILITY_SUBSIDY_INVALID'; END IF;
 SELECT * INTO r FROM public."MobilityRequest" WHERE id=p_request_id FOR UPDATE;
 IF NOT FOUND THEN RAISE EXCEPTION 'MOBILITY_REQUEST_NOT_FOUND'; END IF;
 IF EXISTS(SELECT 1 FROM public."User" WHERE id=p_actor_user_id AND upper(role::text)='ADMIN') THEN actor_role:='ADMIN';
 ELSIF EXISTS(SELECT 1 FROM public."MobilityFundingAllocation" f JOIN public."MobilityProgram" p ON p.id=f."programId" JOIN public."InstitutionMember" im ON im."institutionId"=p."institutionId" WHERE f."mobilityRequestId"=r.id AND f.status IN ('APPROVED','PARTIALLY_DISBURSED','DISBURSEMENT_PENDING','DISBURSED') AND im."userId"=p_actor_user_id AND im.active AND upper(im.role)='INSTITUTION_ADMIN') THEN actor_role:='INSTITUTION_ADMIN';
 ELSE RAISE EXCEPTION 'MOBILITY_SUBSIDY_FORBIDDEN'; END IF;
 IF r."eligibilityStatus" IS DISTINCT FROM 'ELIGIBLE' OR r."eligibilityThresholdPercent" IS DISTINCT FROM 50 OR r."recruiterGuaranteed" IS DISTINCT FROM true
 OR NOT EXISTS(SELECT 1 FROM public."MobilityRecruiterGuarantee" g JOIN public."MobilityCompanyAgreement" a ON a.id=r."companyAgreementId" WHERE g.id=r."recruiterGuaranteeId" AND g."mobilityRequestId"=r.id AND g."recruiterUserId"=r."recruiterUserId" AND g.accepted AND g.status='ACCEPTED' AND a.accepted AND a."repaymentGuaranteed" AND a."recruiterUserId"=r."recruiterUserId")
 THEN RAISE EXCEPTION 'MOBILITY_SUBSIDY_NOT_READY'; END IF;
 IF r.status='SUBSIDY_VALIDATED' AND r."subventionPercent"=p_percentage THEN RETURN to_jsonb(r); END IF;
 IF r.status NOT IN ('GUARANTEED','SUBSIDY_VALIDATED') OR EXISTS(SELECT 1 FROM public."MobilityPass" WHERE "mobilityRequestId"=r.id) THEN RAISE EXCEPTION 'MOBILITY_SUBSIDY_ALREADY_LOCKED'; END IF;
 UPDATE public."MobilityRequest" SET "subventionPercent"=p_percentage,"currentStep"=greatest("currentStep",4),status='SUBSIDY_VALIDATED',"updatedAt"=now() WHERE id=r.id RETURNING * INTO r;
 INSERT INTO public."MobilityProcessEvent" ("mobilityRequestId","actorUserId","actorRole","eventType",title,description,metadata,"visibleToTalent","visibleToRecruiter","visibleToInstitution")
 VALUES(r.id,p_actor_user_id,actor_role,'SUBSIDY_VALIDATED','Subvention validée','Validation du taux; aucun paiement créé.',jsonb_build_object('subventionPercent',p_percentage),true,true,true);
 RETURN to_jsonb(r);
END;$fn$;
REVOKE ALL ON FUNCTION public.mobility_validate_subsidy(uuid,text,numeric) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.mobility_validate_subsidy(uuid,text,numeric) TO service_role;
COMMIT;
