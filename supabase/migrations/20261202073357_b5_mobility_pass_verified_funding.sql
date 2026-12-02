-- B5 Mobility: existing optional pass is distinct from financing.
-- Reviewable additive patch. No historical payments, balances or passes fabricated.
BEGIN;
CREATE TABLE IF NOT EXISTS public."MobilityPass" (
  "mobilityRequestId" uuid PRIMARY KEY REFERENCES public."MobilityRequest"(id) ON DELETE RESTRICT,
  "passCode" text NOT NULL UNIQUE CHECK ("passCode" ~ '^JOBLY-MOB-[0-9a-f]{32}$'),
  "passUsages" integer NOT NULL DEFAULT 3 CHECK ("passUsages" BETWEEN 0 AND 3),
  "issuedByUserId" text NOT NULL REFERENCES public."User"(id) ON DELETE RESTRICT,
  "issuedAt" timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public."MobilityPass" ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public."MobilityPass" FROM PUBLIC, anon, authenticated;
GRANT SELECT,INSERT ON public."MobilityPass" TO service_role;

-- This gate deliberately accepts only fully evidenced XAF funding of the
-- dossier cost. Partial/co-funded/in-kind amounts without a verified ledger
-- remain blocked, never treated as paid. Reused by issue and both readers.
CREATE OR REPLACE FUNCTION public.mobility_pass_ready(p_request_id uuid)
RETURNS boolean LANGUAGE sql STABLE SECURITY INVOKER SET search_path = ''
AS $fn$
 SELECT EXISTS (
  SELECT 1 FROM public."MobilityRequest" r
  JOIN public."MobilityCompanyAgreement" a ON a.id=r."companyAgreementId"
  JOIN public."MobilityRecruiterGuarantee" g ON g.id=r."recruiterGuaranteeId"
  WHERE r.id=p_request_id AND r.status='SUBSIDY_VALIDATED' AND r."currentStep">=4
   AND r."eligibilityStatus"='ELIGIBLE' AND r."eligibilityThresholdPercent"=50
   AND r."salaryApproved">0 AND r."costTotal">0
   AND r."costTotal"<=r."salaryApproved"*0.5
   AND r."salaryCurrency"='XAF' AND r."recruiterGuaranteed" IS TRUE
   AND a.accepted IS TRUE AND a."repaymentGuaranteed" IS TRUE AND a."acceptedAt" IS NOT NULL
   AND a."recruiterUserId"=r."recruiterUserId"
   AND g.accepted IS TRUE AND g.status='ACCEPTED' AND g."acceptedAt" IS NOT NULL
   AND g."mobilityRequestId"=r.id AND g."recruiterUserId"=r."recruiterUserId"
   AND g.currency=r."salaryCurrency" AND g."guaranteedAmount">=r."costTotal"
   AND (
     SELECT COALESCE(sum(f."approvedAmount"),0)
     FROM public."MobilityFundingAllocation" f
     JOIN public."MobilityProgram" p ON p.id=f."programId"
     WHERE f."mobilityRequestId"=r.id AND f.status='DISBURSED'
       AND f.currency=r."salaryCurrency" AND p.currency=f.currency
       AND f."approvedAmount">0
       AND p."commitmentVerifiedAt" IS NOT NULL
       AND COALESCE(p."commitmentReference",'')<>''
       AND COALESCE(p."commitmentEvidenceUrl",'') LIKE 'https://%'
       AND upper(COALESCE(p.code,'')||' '||COALESCE(p.name,'')) NOT LIKE '%DEMO%'
       AND (
         SELECT COALESCE(sum(t.amount),0)
         FROM public."MobilityFundingTransaction" t
         WHERE t."allocationId"=f.id AND t."transactionType"='DISBURSEMENT'
           AND t.status='EXECUTED' AND t.currency=f.currency AND t.amount>0
           AND t."executedAt" IS NOT NULL AND t."verifiedAt" IS NOT NULL
           AND COALESCE(t."verifiedByUserId",'')<>'' AND COALESCE(t."externalReference",'')<>''
           AND COALESCE(t."evidenceUrl",'') LIKE 'https://%'
       )=f."approvedAmount"
       AND NOT EXISTS (
         SELECT 1 FROM public."MobilityFundingTransaction" t
         WHERE t."allocationId"=f.id AND t."transactionType"='DISBURSEMENT'
           AND t.status IN ('EXECUTED','PENDING_VERIFICATION')
           AND (t.status<>'EXECUTED' OR t.currency<>f.currency OR t.amount<=0
             OR t."executedAt" IS NULL OR t."verifiedAt" IS NULL
             OR COALESCE(t."verifiedByUserId",'')='' OR COALESCE(t."externalReference",'')=''
             OR COALESCE(t."evidenceUrl",'') NOT LIKE 'https://%')
       )
   )=r."costTotal"
 );
$fn$;
REVOKE ALL ON FUNCTION public.mobility_pass_ready(uuid) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.mobility_pass_ready(uuid) TO service_role;

CREATE OR REPLACE FUNCTION public.mobility_issue_pass(p_request_id uuid,p_admin_user_id text,p_code text)
RETURNS jsonb LANGUAGE plpgsql SECURITY INVOKER SET search_path = ''
AS $fn$
DECLARE
 v_request public."MobilityRequest"%rowtype;
 v_pass public."MobilityPass"%rowtype;
BEGIN
 IF NOT EXISTS(SELECT 1 FROM public."User" u WHERE u.id=p_admin_user_id AND upper(u.role::text)='ADMIN')
 THEN RAISE EXCEPTION 'MOBILITY_ADMIN_REQUIRED'; END IF;
 SELECT * INTO v_request FROM public."MobilityRequest" WHERE id=p_request_id FOR UPDATE;
 IF NOT FOUND THEN RAISE EXCEPTION 'MOBILITY_REQUEST_NOT_FOUND'; END IF;
 IF NOT public.mobility_pass_ready(p_request_id) THEN RAISE EXCEPTION 'MOBILITY_PASS_FUNDING_NOT_VERIFIED'; END IF;
 SELECT * INTO v_pass FROM public."MobilityPass" WHERE "mobilityRequestId"=p_request_id;
 IF FOUND THEN RETURN jsonb_build_object('passCode',v_pass."passCode",'passUsages',v_pass."passUsages",'reused',true); END IF;
 IF p_code IS NULL OR p_code !~ '^JOBLY-MOB-[0-9a-f]{32}$' THEN RAISE EXCEPTION 'MOBILITY_PASS_CODE_INVALID'; END IF;
 INSERT INTO public."MobilityPass" ("mobilityRequestId","passCode","issuedByUserId")
 VALUES(p_request_id,p_code,p_admin_user_id) RETURNING * INTO v_pass;
 UPDATE public."MobilityRequest" SET "currentStep"=greatest("currentStep",5),"updatedAt"=now()
 WHERE id=p_request_id;
 INSERT INTO public."MobilityProcessEvent" ("mobilityRequestId","actorUserId","actorRole","eventType","fromStatus","toStatus",title,description,metadata,"visibleToTalent","visibleToRecruiter","visibleToInstitution")
 VALUES(p_request_id,p_admin_user_id,'ADMIN','PASS_GENERATED',v_request.status,v_request.status,'Pass Mobility généré','Pass de service émis après contrôle du financement; aucun paiement créé.',jsonb_build_object('usages',3),true,true,true);
 RETURN jsonb_build_object('passCode',v_pass."passCode",'passUsages',v_pass."passUsages",'reused',false);
END;
$fn$;
REVOKE ALL ON FUNCTION public.mobility_issue_pass(uuid,text,text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.mobility_issue_pass(uuid,text,text) TO service_role;
COMMIT;
