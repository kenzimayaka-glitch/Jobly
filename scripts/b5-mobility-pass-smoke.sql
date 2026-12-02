\set ON_ERROR_STOP on
CREATE ROLE anon NOLOGIN;
CREATE ROLE authenticated NOLOGIN;
CREATE ROLE service_role NOLOGIN BYPASSRLS;
CREATE TABLE public."User"(id text PRIMARY KEY,role text NOT NULL);
CREATE TABLE public."MobilityCompanyAgreement"(id uuid PRIMARY KEY,"recruiterUserId" uuid,accepted boolean,"repaymentGuaranteed" boolean,"acceptedAt" timestamptz);
CREATE TABLE public."MobilityRecruiterGuarantee"(id uuid PRIMARY KEY,"mobilityRequestId" uuid,"recruiterUserId" uuid,accepted boolean,status text,"acceptedAt" timestamptz,currency text,"guaranteedAmount" numeric);
CREATE TABLE public."MobilityRequest"(id uuid PRIMARY KEY,"userId" text,"recruiterUserId" uuid,"companyAgreementId" uuid,"recruiterGuaranteeId" uuid,status text,"currentStep" integer,"eligibilityStatus" text,"eligibilityThresholdPercent" numeric,"salaryApproved" numeric,"costTotal" numeric,"salaryCurrency" text,"recruiterGuaranteed" boolean,"updatedAt" timestamptz);
CREATE TABLE public."MobilityProgram"(id uuid PRIMARY KEY,code text,name text,currency text,"commitmentVerifiedAt" timestamptz,"commitmentReference" text,"commitmentEvidenceUrl" text);
CREATE TABLE public."MobilityFundingAllocation"(id uuid PRIMARY KEY,"mobilityRequestId" uuid,"programId" uuid,status text,currency text,"approvedAmount" numeric);
CREATE TABLE public."MobilityFundingTransaction"(id uuid PRIMARY KEY,"allocationId" uuid,"transactionType" text,status text,currency text,amount numeric,"executedAt" timestamptz,"verifiedAt" timestamptz,"verifiedByUserId" text,"externalReference" text,"evidenceUrl" text);
CREATE TABLE public."MobilityProcessEvent"("mobilityRequestId" uuid,"actorUserId" text,"actorRole" text,"eventType" text,"fromStatus" text,"toStatus" text,title text,description text,metadata jsonb,"visibleToTalent" boolean,"visibleToRecruiter" boolean,"visibleToInstitution" boolean);
GRANT SELECT,INSERT,UPDATE ON ALL TABLES IN SCHEMA public TO service_role;
\ir b5-mobility-pass-patch.sql
\ir b5-mobility-pass-patch.sql
INSERT INTO public."User" VALUES ('admin','ADMIN'),('talent','TALENT');
INSERT INTO public."MobilityCompanyAgreement" VALUES ('00000000-0000-0000-0000-000000000001','00000000-0000-0000-0000-000000000002',true,true,now());
INSERT INTO public."MobilityRecruiterGuarantee" VALUES ('00000000-0000-0000-0000-000000000003','00000000-0000-0000-0000-000000000004','00000000-0000-0000-0000-000000000002',true,'ACCEPTED',now(),'XAF',100);
INSERT INTO public."MobilityRequest" VALUES ('00000000-0000-0000-0000-000000000004','talent','00000000-0000-0000-0000-000000000002','00000000-0000-0000-0000-000000000001','00000000-0000-0000-0000-000000000003','SUBSIDY_VALIDATED',4,'ELIGIBLE',50,200,100,'XAF',true,now());
INSERT INTO public."MobilityProgram" VALUES ('00000000-0000-0000-0000-000000000005','SYNTHETIC-CI','Test isolé','XAF',now(),'fixture','https://example.invalid/evidence');
INSERT INTO public."MobilityFundingAllocation" VALUES ('00000000-0000-0000-0000-000000000006','00000000-0000-0000-0000-000000000004','00000000-0000-0000-0000-000000000005','DISBURSED','XAF',100);
DO $$ BEGIN
 IF has_function_privilege('authenticated','public.mobility_issue_pass(uuid,text,text)','EXECUTE') OR has_function_privilege('anon','public.mobility_pass_ready(uuid)','EXECUTE') OR has_table_privilege('authenticated','public."MobilityPass"','SELECT') THEN RAISE EXCEPTION 'client privilege leak'; END IF;
 IF public.mobility_pass_ready('00000000-0000-0000-0000-000000000004') THEN RAISE EXCEPTION 'unverified funding accepted'; END IF;
END $$;
INSERT INTO public."MobilityFundingTransaction" VALUES ('00000000-0000-0000-0000-000000000007','00000000-0000-0000-0000-000000000006','DISBURSEMENT','PENDING_VERIFICATION','XAF',100,NULL,NULL,NULL,'fixture','https://example.invalid/evidence');
DO $$ BEGIN
 IF public.mobility_pass_ready('00000000-0000-0000-0000-000000000004') THEN RAISE EXCEPTION 'pending accepted'; END IF;
END $$;
UPDATE public."MobilityFundingTransaction" SET status='EXECUTED',"executedAt"=now(),"verifiedAt"=now(),"verifiedByUserId"='admin',amount=50;
DO $$ BEGIN
 IF public.mobility_pass_ready('00000000-0000-0000-0000-000000000004') THEN RAISE EXCEPTION 'partial accepted'; END IF;
END $$;
UPDATE public."MobilityFundingTransaction" SET amount=100;
UPDATE public."MobilityProgram" SET code='DEMO';
DO $$ BEGIN
 IF public.mobility_pass_ready('00000000-0000-0000-0000-000000000004') THEN RAISE EXCEPTION 'DEMO accepted'; END IF;
END $$;
UPDATE public."MobilityProgram" SET code='SYNTHETIC-CI';
SET ROLE service_role;
DO $$ DECLARE p jsonb; q jsonb; BEGIN
 BEGIN
 PERFORM public.mobility_issue_pass('00000000-0000-0000-0000-000000000004','talent','JOBLY-MOB-11111111111111111111111111111111');
 RAISE EXCEPTION 'nonadmin accepted';
 EXCEPTION WHEN raise_exception THEN IF SQLERRM<>'MOBILITY_ADMIN_REQUIRED' THEN RAISE; END IF; END;
 p:=public.mobility_issue_pass('00000000-0000-0000-0000-000000000004','admin','JOBLY-MOB-11111111111111111111111111111111');
 q:=public.mobility_issue_pass('00000000-0000-0000-0000-000000000004','admin','JOBLY-MOB-22222222222222222222222222222222');
 IF p->>'passCode' IS DISTINCT FROM q->>'passCode' OR q->>'reused' IS DISTINCT FROM 'true' OR p->>'passUsages' IS DISTINCT FROM '3' THEN RAISE EXCEPTION 'not idempotent'; END IF;
 IF (SELECT count(*) FROM public."MobilityPass")<>1 OR (SELECT count(*) FROM public."MobilityProcessEvent")<>1 THEN RAISE EXCEPTION 'duplicate issue/audit'; END IF;
 IF (SELECT status FROM public."MobilityRequest")<>'SUBSIDY_VALIDATED' OR (SELECT "currentStep" FROM public."MobilityRequest")<>5 OR (SELECT count(*) FROM public."MobilityFundingTransaction")<>1 THEN RAISE EXCEPTION 'financial state changed'; END IF;
END $$;
RESET ROLE;
UPDATE public."MobilityRecruiterGuarantee" SET accepted=false;
DO $$ BEGIN
 IF public.mobility_pass_ready('00000000-0000-0000-0000-000000000004') THEN RAISE EXCEPTION 'revoked guarantee accepted'; END IF;
END $$;
SELECT 'MOBILITY_PASS_SQL_OK' AS result;


ALTER TABLE public."MobilityCompanyAgreement" ADD COLUMN "payrollDeductionMonths" integer DEFAULT 3;
ALTER TABLE public."MobilityRecruiterGuarantee" ADD COLUMN "repaymentMonths" integer DEFAULT 3, ADD COLUMN "terminationStillDue" boolean DEFAULT true;
ALTER TABLE public."MobilityProgram" ADD COLUMN "institutionId" uuid, ADD COLUMN status text DEFAULT 'ACTIVE', ADD COLUMN "budgetTotal" numeric DEFAULT 1000, ADD COLUMN "eligibilityRule" jsonb DEFAULT '{"coFundingAllowed":true}', ADD COLUMN "fundingModel" text DEFAULT 'REPAYABLE_ADVANCE';
ALTER TABLE public."MobilityFundingAllocation" ALTER COLUMN id SET DEFAULT gen_random_uuid(), ADD COLUMN "approvedAt" timestamptz, ADD COLUMN "approvedByUserId" text, ADD COLUMN "updatedAt" timestamptz;
CREATE TABLE public."InstitutionMember" ("institutionId" uuid,"userId" text,active boolean,role text);
CREATE TABLE public."MobilityProgramApplication" ("programId" uuid,"mobilityRequestId" uuid,status text);
CREATE TABLE public."MobilityServiceProvider"(id uuid PRIMARY KEY,"userId" text,"providerType" text,status text,"kycStatus" text);
CREATE TABLE public."MobilityProviderService"(id uuid PRIMARY KEY,"providerId" uuid,"serviceType" text,status text);
CREATE TABLE public."MobilityProviderAssignment"(id uuid PRIMARY KEY,"mobilityRequestId" uuid,"providerId" uuid,"serviceId" uuid,status text);
CREATE TABLE public."MobilityRepaymentPlan"(id uuid PRIMARY KEY DEFAULT gen_random_uuid(),"allocationId" uuid,"guarantorRecruiterUserId" uuid,"totalAmount" numeric,currency text,"installmentCount" integer,"installmentAmount" numeric,"deductionMethod" text,status text,"terminationStillDue" boolean);
GRANT SELECT,INSERT,UPDATE ON ALL TABLES IN SCHEMA public TO service_role;
\ir b5-mobility-settlement-patch.sql
\ir b5-mobility-settlement-patch.sql
DO $qa$
DECLARE r uuid:='00000000-0000-0000-0000-000000000004'; p1 uuid:='00000000-0000-0000-0000-000000000005'; p2 uuid:=gen_random_uuid(); inst uuid:=gen_random_uuid();
 a1 uuid:='00000000-0000-0000-0000-000000000006'; a2 uuid; t1 uuid:='00000000-0000-0000-0000-000000000007'; t2 uuid:=gen_random_uuid(); t3 uuid:=gen_random_uuid();
 prov uuid:=gen_random_uuid(); srv uuid; assignments uuid[]:=ARRAY[]::uuid[]; aid uuid; i integer; x jsonb;
 code text:='JOBLY-MOB-11111111111111111111111111111111';
BEGIN
 UPDATE public."MobilityRecruiterGuarantee" SET accepted=true;
 UPDATE public."MobilityProgram" SET "institutionId"=inst;
 INSERT INTO public."MobilityProgram"(id,code,name,currency,"commitmentVerifiedAt","commitmentReference","commitmentEvidenceUrl","institutionId","fundingModel") VALUES(p2,'SYNTHETIC-SECOND','Second fixture','XAF',now(),'fixture','https://example.invalid/evidence',inst,'NON_REPAYABLE_GRANT');
 INSERT INTO public."InstitutionMember" VALUES(inst,'institution',true,'INSTITUTION_ADMIN');
 INSERT INTO public."MobilityProgramApplication" VALUES(p2,r,'APPROVED');
 BEGIN PERFORM public.mobility_approve_funding_allocation(p2,r,'institution',1,'XAF'); RAISE EXCEPTION 'overfund accepted';
 EXCEPTION WHEN raise_exception THEN IF SQLERRM<>'MOBILITY_FUNDING_EXCEEDS_MOBILITY_COST' THEN RAISE; END IF; END;
 UPDATE public."MobilityFundingAllocation" SET "approvedAmount"=40,status='APPROVED' WHERE id=a1;
 UPDATE public."MobilityFundingTransaction" SET amount=20,status='PENDING_VERIFICATION',"executedAt"=NULL,"verifiedAt"=NULL,"verifiedByUserId"=NULL WHERE id=t1;
 UPDATE public."MobilityProgram" SET "eligibilityRule"='{"coFundingAllowed":false}' WHERE id=p2;
 BEGIN PERFORM public.mobility_approve_funding_allocation(p2,r,'institution',60,'XAF'); RAISE EXCEPTION 'unauthorized cofund accepted';
 EXCEPTION WHEN raise_exception THEN IF SQLERRM<>'MOBILITY_COFUNDING_NOT_AUTHORIZED' THEN RAISE; END IF; END;
 UPDATE public."MobilityProgram" SET "eligibilityRule"='{"coFundingAllowed":true}' WHERE id=p2;
 x:=public.mobility_approve_funding_allocation(p2,r,'institution',60,'XAF'); a2:=(x->>'id')::uuid;
 PERFORM public.mobility_verify_funding_disbursement(t1,'admin');
 IF (SELECT status FROM public."MobilityFundingAllocation" WHERE id=a1)<>'PARTIALLY_DISBURSED' OR EXISTS(SELECT 1 FROM public."MobilityRepaymentPlan") OR public.mobility_pass_ready(r) THEN RAISE EXCEPTION 'partial funding incorrectly ready'; END IF;
 INSERT INTO public."MobilityFundingTransaction" VALUES(t2,a1,'DISBURSEMENT','PENDING_VERIFICATION','XAF',20,NULL,NULL,NULL,'fixture2','https://example.invalid/evidence');
 PERFORM public.mobility_verify_funding_disbursement(t2,'admin');
 PERFORM public.mobility_verify_funding_disbursement(t2,'admin');
 IF (SELECT count(*) FROM public."MobilityRepaymentPlan")<>1 OR NOT EXISTS(SELECT 1 FROM public."MobilityRepaymentPlan" WHERE "allocationId"=a1 AND "totalAmount"=40 AND "installmentCount"=3 AND "installmentAmount"=13.33) THEN RAISE EXCEPTION 'repayment plan incorrect'; END IF;
 IF public.mobility_pass_ready(r) THEN RAISE EXCEPTION 'remaining funding ignored'; END IF;
 INSERT INTO public."MobilityFundingTransaction" VALUES(t3,a2,'DISBURSEMENT','PENDING_VERIFICATION','XAF',60,NULL,NULL,NULL,'fixture3','https://example.invalid/evidence');
 PERFORM public.mobility_verify_funding_disbursement(t3,'admin');
 IF (SELECT count(*) FROM public."MobilityRepaymentPlan")<>1 OR NOT public.mobility_pass_ready(r) THEN RAISE EXCEPTION 'cofund or grant incorrect'; END IF;
 INSERT INTO public."MobilityServiceProvider" VALUES(prov,'provider','TRANSPORT','ACTIVE','VERIFIED');
 FOR i IN 1..4 LOOP
  srv:=gen_random_uuid(); aid:=gen_random_uuid(); assignments:=array_append(assignments,aid);
  INSERT INTO public."MobilityProviderService" VALUES(srv,prov,'TRANSPORT','ACTIVE');
  INSERT INTO public."MobilityProviderAssignment" VALUES(aid,r,prov,srv,'IN_PROGRESS');
 END LOOP;
 BEGIN PERFORM public.mobility_consume_pass(assignments[1],'intruder',code); RAISE EXCEPTION 'wrong owner accepted';
 EXCEPTION WHEN raise_exception THEN IF SQLERRM<>'MOBILITY_PASS_ASSIGNMENT_DENIED' THEN RAISE; END IF; END;
 BEGIN PERFORM public.mobility_consume_pass(assignments[1],'provider','wrong-code'); RAISE EXCEPTION 'wrong code accepted';
 EXCEPTION WHEN raise_exception THEN IF SQLERRM<>'MOBILITY_PASS_INVALID' THEN RAISE; END IF; END;
 FOR i IN 1..3 LOOP
  x:=public.mobility_consume_pass(assignments[i],'provider',code);
  IF (x->>'remaining')::int<>3-i THEN RAISE EXCEPTION 'wrong remaining count'; END IF;
 END LOOP;
 x:=public.mobility_consume_pass(assignments[1],'provider',code);
 IF x->>'reused'<>'true' OR (x->>'remaining')::int<>0 THEN RAISE EXCEPTION 'replay debited'; END IF;
 BEGIN PERFORM public.mobility_consume_pass(assignments[4],'provider',code); RAISE EXCEPTION 'fourth use accepted';
 EXCEPTION WHEN raise_exception THEN IF SQLERRM<>'MOBILITY_PASS_EXHAUSTED' THEN RAISE; END IF; END;
 IF (SELECT count(*) FROM public."MobilityPassUse")<>3 OR (SELECT count(*) FROM public."MobilityProcessEvent" WHERE "eventType"='PASS_USED')<>3 OR (SELECT count(*) FROM public."MobilityFundingTransaction")<>3 THEN RAISE EXCEPTION 'incorrect usage or financial side effects'; END IF;
 IF has_function_privilege('authenticated','public.mobility_consume_pass(uuid,text,text)','EXECUTE') OR has_table_privilege('anon','public."MobilityPassUse"','SELECT') THEN RAISE EXCEPTION 'pass use exposed'; END IF;
END;
$qa$;
SELECT 'MOBILITY_SETTLEMENT_SQL_OK' AS result;


-- Full external repayment and subsidy validation on the same isolated cofunded dossier.
ALTER TABLE public."MobilityFundingTransaction" ALTER COLUMN id SET DEFAULT gen_random_uuid(), ADD COLUMN "providerId" uuid, ADD COLUMN provider text, ADD COLUMN "idempotencyKey" text, ADD COLUMN metadata jsonb DEFAULT '{}';
ALTER TABLE public."MobilityServiceProvider" ADD COLUMN "displayName" text;
ALTER TABLE public."MobilityRepaymentPlan" ADD COLUMN "updatedAt" timestamptz;
ALTER TABLE public."MobilityRequest" ADD COLUMN "subventionPercent" numeric DEFAULT 0;
CREATE UNIQUE INDEX ON public."MobilityFundingTransaction" ("idempotencyKey") WHERE "idempotencyKey" IS NOT NULL;
CREATE UNIQUE INDEX ON public."MobilityFundingTransaction" ("providerId","externalReference") WHERE "providerId" IS NOT NULL;
GRANT SELECT,INSERT,UPDATE ON ALL TABLES IN SCHEMA public TO service_role;
\ir b5-mobility-repayment-patch.sql
\ir b5-mobility-repayment-patch.sql
DO $qa$
DECLARE r uuid:='00000000-0000-0000-0000-000000000004'; a uuid:='00000000-0000-0000-0000-000000000006'; finance uuid:=gen_random_uuid(); t1 uuid; t2 uuid; x jsonb; event_count integer; newr uuid:=gen_random_uuid(); newg uuid:=gen_random_uuid();
BEGIN
 INSERT INTO public."MobilityServiceProvider"(id,"userId","providerType",status,"kycStatus","displayName") VALUES(finance,'finance','FINANCE','ACTIVE','VERIFIED','Synthetic finance');
 BEGIN PERFORM public.mobility_record_repayment(a,finance,'intruder',15,'repay1','https://example.invalid/proof','repay-key-1'); RAISE EXCEPTION 'unauthorized repayment';
 EXCEPTION WHEN raise_exception THEN IF SQLERRM<>'MOBILITY_INSTITUTION_ADMIN_REQUIRED' THEN RAISE; END IF; END;
 x:=public.mobility_record_repayment(a,finance,'institution',15,'repay1','https://example.invalid/proof','repay-key-1'); t1:=(x->>'id')::uuid;
 IF x->>'status'<>'PENDING_VERIFICATION' OR (SELECT status FROM public."MobilityRepaymentPlan" WHERE "allocationId"=a)<>'PENDING' THEN RAISE EXCEPTION 'submission treated as paid'; END IF;
 x:=public.mobility_record_repayment(a,finance,'institution',15,'repay1','https://example.invalid/proof','repay-key-1');
 IF (x->>'id')::uuid<>t1 THEN RAISE EXCEPTION 'duplicate repayment'; END IF;
 BEGIN PERFORM public.mobility_record_repayment(a,finance,'institution',26,'repay2','https://example.invalid/proof','repay-key-2'); RAISE EXCEPTION 'overpayment accepted';
 EXCEPTION WHEN raise_exception THEN IF SQLERRM<>'MOBILITY_REPAYMENT_EXCEEDS_PRINCIPAL' THEN RAISE; END IF; END;
 BEGIN PERFORM public.mobility_verify_repayment(t1,'talent'); RAISE EXCEPTION 'nonadmin verification';
 EXCEPTION WHEN raise_exception THEN IF SQLERRM<>'MOBILITY_ADMIN_REQUIRED' THEN RAISE; END IF; END;
 PERFORM public.mobility_verify_repayment(t1,'admin');
 PERFORM public.mobility_verify_repayment(t1,'admin');
 IF (SELECT status FROM public."MobilityRepaymentPlan" WHERE "allocationId"=a)<>'IN_PROGRESS' THEN RAISE EXCEPTION 'partial repayment status incorrect'; END IF;
 x:=public.mobility_record_repayment(a,finance,'institution',25,'repay2','https://example.invalid/proof','repay-key-2');t2:=(x->>'id')::uuid;
 PERFORM public.mobility_verify_repayment(t2,'admin');
 IF (SELECT status FROM public."MobilityRepaymentPlan" WHERE "allocationId"=a)<>'COMPLETED' OR (SELECT sum(amount) FROM public."MobilityFundingTransaction" WHERE "allocationId"=a AND "transactionType"='REPAYMENT' AND status='EXECUTED')<>40 OR (SELECT status FROM public."MobilityFundingAllocation" WHERE id=a)<>'DISBURSED' THEN RAISE EXCEPTION 'repayment balance wrong'; END IF;
 IF (SELECT count(*) FROM public."MobilityProcessEvent" WHERE "eventType"='REPAYMENT_VERIFIED')<>1 OR (SELECT count(*) FROM public."MobilityProcessEvent" WHERE "eventType"='REPAYMENT_COMPLETED')<>1 THEN RAISE EXCEPTION 'duplicate repayment audit'; END IF;
 -- No second validation can reset the already-issued Pass.
 PERFORM public.mobility_validate_subsidy(r,'admin',0);
 BEGIN PERFORM public.mobility_validate_subsidy(r,'admin',50); RAISE EXCEPTION 'issued pass subsidy edited';
 EXCEPTION WHEN raise_exception THEN IF SQLERRM<>'MOBILITY_SUBSIDY_ALREADY_LOCKED' THEN RAISE; END IF; END;
 INSERT INTO public."MobilityRecruiterGuarantee"(id,"mobilityRequestId","recruiterUserId",accepted,status,"acceptedAt",currency,"guaranteedAmount","repaymentMonths","terminationStillDue")
 SELECT newg,newr,"recruiterUserId",true,'ACCEPTED',now(),currency,"guaranteedAmount",3,true FROM public."MobilityRecruiterGuarantee" WHERE "mobilityRequestId"=r;
 INSERT INTO public."MobilityRequest"(id,"userId","recruiterUserId","companyAgreementId","recruiterGuaranteeId",status,"currentStep","eligibilityStatus","eligibilityThresholdPercent","salaryApproved","costTotal","salaryCurrency","recruiterGuaranteed","updatedAt","subventionPercent")
 SELECT newr,"userId","recruiterUserId","companyAgreementId",newg,'GUARANTEED',3,"eligibilityStatus","eligibilityThresholdPercent","salaryApproved","costTotal","salaryCurrency",true,now(),0 FROM public."MobilityRequest" WHERE id=r;
 BEGIN PERFORM public.mobility_validate_subsidy(newr,'intruder',50); RAISE EXCEPTION 'unauthorized subsidy';
 EXCEPTION WHEN raise_exception THEN IF SQLERRM<>'MOBILITY_SUBSIDY_FORBIDDEN' THEN RAISE; END IF; END;
 PERFORM public.mobility_validate_subsidy(newr,'admin',50);
 PERFORM public.mobility_validate_subsidy(newr,'admin',50);
 IF (SELECT status FROM public."MobilityRequest" WHERE id=newr)<>'SUBSIDY_VALIDATED' OR (SELECT "currentStep" FROM public."MobilityRequest" WHERE id=newr)<>4 OR (SELECT count(*) FROM public."MobilityProcessEvent" WHERE "mobilityRequestId"=newr AND "eventType"='SUBSIDY_VALIDATED')<>1 THEN RAISE EXCEPTION 'subsidy idempotency failed'; END IF;
 IF public.mobility_pass_ready(newr) THEN RAISE EXCEPTION 'subsidy marked as funding'; END IF;
 IF (SELECT count(*) FROM public."MobilityFundingTransaction")<>5 OR (SELECT count(*) FROM public."MobilityPassUse")<>3 THEN RAISE EXCEPTION 'unexpected financial/pass side effect'; END IF;
 IF has_function_privilege('anon','public.mobility_verify_repayment(uuid,text)','EXECUTE') OR has_function_privilege('authenticated','public.mobility_record_repayment(uuid,uuid,text,numeric,text,text,text)','EXECUTE') OR has_function_privilege('authenticated','public.mobility_validate_subsidy(uuid,text,numeric)','EXECUTE') THEN RAISE EXCEPTION 'private RPC exposed'; END IF;
END;
$qa$;
SELECT 'MOBILITY_REPAYMENT_SQL_OK' AS result;
