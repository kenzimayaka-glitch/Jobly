BEGIN;
create or replace function public.mobility_approve_funding_allocation(
  p_program_id uuid,
  p_request_id uuid,
  p_actor_user_id text,
  p_amount numeric,
  p_currency text
) returns jsonb
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_program public."MobilityProgram"%rowtype;
  v_request public."MobilityRequest"%rowtype;
  v_reserved numeric;
  v_request_reserved numeric;
  v_allocation public."MobilityFundingAllocation"%rowtype;
begin
  if p_amount is null or p_amount <= 0 then
    raise exception 'MOBILITY_FUNDING_AMOUNT_INVALID';
  end if;

  select * into v_program
  from public."MobilityProgram"
  where id = p_program_id
  for update;

  if not found then raise exception 'MOBILITY_PROGRAM_NOT_FOUND'; end if;
  if v_program.status <> 'ACTIVE'
    or v_program."commitmentVerifiedAt" is null
    or coalesce(v_program."commitmentReference",'') = ''
    or coalesce(v_program."commitmentEvidenceUrl",'') not like 'https://%'
    or upper(coalesce(v_program.code,'') || ' ' || coalesce(v_program.name,'')) like '%DEMO%'
  then
    raise exception 'MOBILITY_PROGRAM_NOT_FUNDING_READY';
  end if;

  if not exists (
    select 1 from public."InstitutionMember" im
    where im."institutionId" = v_program."institutionId"
      and im."userId" = p_actor_user_id
      and im.active = true
      and upper(im.role) = 'INSTITUTION_ADMIN'
  ) then
    raise exception 'MOBILITY_INSTITUTION_ADMIN_REQUIRED';
  end if;

  select * into v_request
  from public."MobilityRequest"
  where id = p_request_id
  for update;

  if not found then raise exception 'MOBILITY_REQUEST_NOT_FOUND'; end if;
  if v_request."eligibilityStatus" is distinct from 'ELIGIBLE'
    or coalesce(v_request."eligibilityThresholdPercent",0) <> 50
    or v_request."recruiterGuaranteed" is not true
    or v_request."recruiterGuaranteeId" is null
  then
    raise exception 'MOBILITY_REQUEST_NOT_FUNDING_ELIGIBLE';
  end if;

  if not exists (
    select 1 from public."MobilityProgramApplication" pa
    where pa."programId" = p_program_id
      and pa."mobilityRequestId" = p_request_id
      and pa.status = 'APPROVED'
  ) then
    raise exception 'MOBILITY_PROGRAM_APPLICATION_NOT_APPROVED';
  end if;
  if upper(coalesce(p_currency,'')) <> upper(coalesce(v_program.currency,'XAF'))
     or upper(coalesce(p_currency,'')) <> upper(coalesce(v_request."salaryCurrency",'XAF'))
  then
    raise exception 'MOBILITY_FUNDING_CURRENCY_MISMATCH';
  end if;
  -- Request row is locked above, so different programmes cannot over-reserve it.
  select coalesce(sum(a."approvedAmount"),0) into v_request_reserved
  from public."MobilityFundingAllocation" a
  where a."mobilityRequestId"=p_request_id and a.status not in ('REJECTED','CANCELLED');
  if v_request_reserved > 0 and (
    v_program."eligibilityRule"->>'coFundingAllowed' is distinct from 'true'
    or exists (select 1 from public."MobilityFundingAllocation" a
      join public."MobilityProgram" p on p.id=a."programId"
      where a."mobilityRequestId"=p_request_id and a.status not in ('REJECTED','CANCELLED')
        and (p."eligibilityRule"->>'coFundingAllowed' is distinct from 'true' or a.currency<>upper(p_currency)))
  ) then raise exception 'MOBILITY_COFUNDING_NOT_AUTHORIZED'; end if;
  if v_request_reserved + p_amount > coalesce(v_request."costTotal",0) then
    raise exception 'MOBILITY_FUNDING_EXCEEDS_MOBILITY_COST';
  end if;
  if exists (
    select 1 from public."MobilityFundingAllocation" a
    where a."programId" = p_program_id
      and a."mobilityRequestId" = p_request_id
      and a.status not in ('REJECTED','CANCELLED')
  ) then
    raise exception 'MOBILITY_ALLOCATION_ALREADY_EXISTS';
  end if;

  select coalesce(sum(a."approvedAmount"),0) into v_reserved
  from public."MobilityFundingAllocation" a
  where a."programId" = p_program_id
    and a.status not in ('REJECTED','CANCELLED');

  if v_program."budgetTotal" is null or v_program."budgetTotal" <= 0
     or v_reserved + p_amount > v_program."budgetTotal"
  then
    raise exception 'MOBILITY_PROGRAM_BUDGET_EXCEEDED';
  end if;

  insert into public."MobilityFundingAllocation" (
    "programId","mobilityRequestId","approvedAmount",currency,status,"approvedAt","approvedByUserId"
  ) values (
    p_program_id,p_request_id,p_amount,upper(p_currency),'APPROVED',now(),p_actor_user_id
  ) returning * into v_allocation;

  insert into public."MobilityProcessEvent" (
    "mobilityRequestId","actorUserId","actorRole","eventType","fromStatus","toStatus",
    title,description,metadata,"visibleToTalent","visibleToRecruiter","visibleToInstitution"
  ) values (
    p_request_id,p_actor_user_id,'INSTITUTION_ADMIN','FUNDING_APPROVED',
    v_request.status,v_request.status,'Financement approuvé',
    'Une allocation a été approuvée dans le cadre d’un programme dont le budget engagé a été vérifié.',
    jsonb_build_object('allocationId',v_allocation.id,'programId',p_program_id,'approvedAmount',p_amount,'currency',upper(p_currency)),
    true,true,true
  );

  return to_jsonb(v_allocation);
end;
$function$;

revoke all on function public.mobility_approve_funding_allocation(uuid,uuid,text,numeric,text) from public, anon, authenticated;
grant execute on function public.mobility_approve_funding_allocation(uuid,uuid,text,numeric,text) to service_role;


-- One explicitly presented pass per assigned physical service; no payment or automatic consumption.
CREATE TABLE IF NOT EXISTS public."MobilityPassUse" (
 "assignmentId" uuid PRIMARY KEY REFERENCES public."MobilityProviderAssignment"(id) ON DELETE RESTRICT,
 "mobilityRequestId" uuid NOT NULL REFERENCES public."MobilityPass"("mobilityRequestId") ON DELETE RESTRICT,
 "providerId" uuid NOT NULL REFERENCES public."MobilityServiceProvider"(id) ON DELETE RESTRICT,
 "usedAt" timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public."MobilityPassUse" ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public."MobilityPassUse" FROM PUBLIC, anon, authenticated;
GRANT SELECT, INSERT ON public."MobilityPassUse" TO service_role;
GRANT UPDATE ("passUsages") ON public."MobilityPass" TO service_role;
CREATE OR REPLACE FUNCTION public.mobility_consume_pass(p_assignment_id uuid,p_actor_user_id text,p_code text)
RETURNS jsonb LANGUAGE plpgsql SECURITY INVOKER SET search_path='' AS $fn$
DECLARE
 v_assignment public."MobilityProviderAssignment"%rowtype;
 v_pass public."MobilityPass"%rowtype;
 v_provider public."MobilityServiceProvider"%rowtype;
BEGIN
 SELECT * INTO v_assignment FROM public."MobilityProviderAssignment" WHERE id=p_assignment_id FOR UPDATE;
 IF NOT FOUND THEN RAISE EXCEPTION 'MOBILITY_PASS_ASSIGNMENT_DENIED'; END IF;
 SELECT * INTO v_provider FROM public."MobilityServiceProvider"
 WHERE id=v_assignment."providerId" AND "userId"=p_actor_user_id AND status='ACTIVE' AND "kycStatus"='VERIFIED';
 IF NOT FOUND OR NOT EXISTS (SELECT 1 FROM public."MobilityProviderService" s
 WHERE s.id=v_assignment."serviceId" AND s."providerId"=v_provider.id AND s.status='ACTIVE'
 AND ((v_provider."providerType"='TRANSPORT' AND s."serviceType"='TRANSPORT') OR (v_provider."providerType"='HOUSING' AND s."serviceType"='HOUSING')))
 THEN RAISE EXCEPTION 'MOBILITY_PASS_ASSIGNMENT_DENIED'; END IF;
 PERFORM 1 FROM public."MobilityRequest" WHERE id=v_assignment."mobilityRequestId" FOR UPDATE;
 SELECT * INTO v_pass FROM public."MobilityPass" WHERE "mobilityRequestId"=v_assignment."mobilityRequestId" FOR UPDATE;
 IF NOT FOUND OR p_code IS DISTINCT FROM v_pass."passCode" THEN RAISE EXCEPTION 'MOBILITY_PASS_INVALID'; END IF;
 IF EXISTS(SELECT 1 FROM public."MobilityPassUse" WHERE "assignmentId"=p_assignment_id)
 THEN RETURN jsonb_build_object('remaining',v_pass."passUsages",'reused',true); END IF;
 IF v_assignment.status<>'IN_PROGRESS' OR NOT public.mobility_pass_ready(v_assignment."mobilityRequestId") THEN RAISE EXCEPTION 'MOBILITY_PASS_NOT_READY'; END IF;
 IF v_pass."passUsages"<=0 THEN RAISE EXCEPTION 'MOBILITY_PASS_EXHAUSTED'; END IF;
 INSERT INTO public."MobilityPassUse" ("assignmentId","mobilityRequestId","providerId")
 VALUES(p_assignment_id,v_assignment."mobilityRequestId",v_provider.id);
 UPDATE public."MobilityPass" SET "passUsages"="passUsages"-1 WHERE "mobilityRequestId"=v_assignment."mobilityRequestId" RETURNING * INTO v_pass;
 INSERT INTO public."MobilityProcessEvent" ("mobilityRequestId","actorUserId","actorRole","eventType",title,description,metadata,"visibleToTalent","visibleToRecruiter","visibleToInstitution")
 VALUES(v_assignment."mobilityRequestId",p_actor_user_id,'MOBILITY_PROVIDER','PASS_USED','Pass Mobility utilisé','Usage de service confirmé sans création de paiement.',jsonb_build_object('assignmentId',p_assignment_id,'remaining',v_pass."passUsages"),true,true,true);
 RETURN jsonb_build_object('remaining',v_pass."passUsages",'reused',false);
END;
$fn$;
REVOKE ALL ON FUNCTION public.mobility_consume_pass(uuid,text,text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.mobility_consume_pass(uuid,text,text) TO service_role;

-- The existing guaranteed advance is repayable only once external funding is independently verified.
CREATE UNIQUE INDEX IF NOT EXISTS "MobilityRepaymentPlan_allocation_unique" ON public."MobilityRepaymentPlan" ("allocationId");
CREATE OR REPLACE FUNCTION public.mobility_prepare_repayment_plan(p_allocation_id uuid)
RETURNS void LANGUAGE plpgsql SECURITY INVOKER SET search_path='' AS $fn$
DECLARE
 v_allocation public."MobilityFundingAllocation"%rowtype;
 v_program public."MobilityProgram"%rowtype;
 v_request public."MobilityRequest"%rowtype;
 v_guarantee public."MobilityRecruiterGuarantee"%rowtype;
 v_agreement public."MobilityCompanyAgreement"%rowtype;
 v_verified numeric;
 v_months integer;
BEGIN
 SELECT * INTO v_allocation FROM public."MobilityFundingAllocation" WHERE id=p_allocation_id FOR UPDATE;
 IF NOT FOUND OR v_allocation.status<>'DISBURSED' THEN RETURN; END IF;
 SELECT * INTO v_program FROM public."MobilityProgram" WHERE id=v_allocation."programId";
 -- Do not infer repayment from a revolving fund, a grant, or an unspecified model.
 IF v_program."fundingModel" IS DISTINCT FROM 'REPAYABLE_ADVANCE' THEN RETURN; END IF;
 SELECT * INTO v_request FROM public."MobilityRequest" WHERE id=v_allocation."mobilityRequestId";
 SELECT * INTO v_guarantee FROM public."MobilityRecruiterGuarantee" WHERE id=v_request."recruiterGuaranteeId";
 SELECT * INTO v_agreement FROM public."MobilityCompanyAgreement" WHERE id=v_request."companyAgreementId";
 v_months:=v_guarantee."repaymentMonths";
 IF v_guarantee.id IS NULL OR v_guarantee.accepted IS DISTINCT FROM true OR v_guarantee.status<>'ACCEPTED'
 OR v_guarantee."mobilityRequestId" IS DISTINCT FROM v_request.id OR v_guarantee."recruiterUserId" IS DISTINCT FROM v_request."recruiterUserId"
 OR v_agreement.id IS NULL OR v_agreement.accepted IS DISTINCT FROM true OR v_agreement."repaymentGuaranteed" IS DISTINCT FROM true
 OR v_agreement."recruiterUserId" IS DISTINCT FROM v_request."recruiterUserId" OR v_months NOT BETWEEN 1 AND 3
 OR v_months IS DISTINCT FROM v_agreement."payrollDeductionMonths" OR v_guarantee.currency<>v_allocation.currency
 OR v_guarantee."guaranteedAmount"<v_allocation."approvedAmount" THEN RAISE EXCEPTION 'MOBILITY_REPAYMENT_TERMS_INVALID'; END IF;
 SELECT coalesce(sum(t.amount),0) INTO v_verified FROM public."MobilityFundingTransaction" t
 WHERE t."allocationId"=p_allocation_id AND t."transactionType"='DISBURSEMENT' AND t.status='EXECUTED' AND t.currency=v_allocation.currency
 AND t.amount>0 AND t."executedAt" IS NOT NULL AND t."verifiedAt" IS NOT NULL
 AND coalesce(t."verifiedByUserId",'')<>'' AND coalesce(t."externalReference",'')<>'' AND coalesce(t."evidenceUrl",'') LIKE 'https://%';
 IF v_verified<>v_allocation."approvedAmount" THEN RAISE EXCEPTION 'MOBILITY_REPAYMENT_FUNDING_UNVERIFIED'; END IF;
 INSERT INTO public."MobilityRepaymentPlan" ("allocationId","guarantorRecruiterUserId","totalAmount",currency,"installmentCount","installmentAmount","deductionMethod",status,"terminationStillDue")
 VALUES (p_allocation_id,v_guarantee."recruiterUserId",v_verified,v_allocation.currency,v_months,trunc(v_verified/v_months,2),'PAYROLL_API','PENDING',v_guarantee."terminationStillDue")
 ON CONFLICT ("allocationId") DO NOTHING;
 -- No start date, payment or salary deduction is fabricated: start depends on the actual employment contract.
END;
$fn$;
REVOKE ALL ON FUNCTION public.mobility_prepare_repayment_plan(uuid) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.mobility_prepare_repayment_plan(uuid) TO service_role;

create or replace function public.mobility_verify_funding_disbursement(
  p_transaction_id uuid,
  p_admin_user_id text
) returns jsonb
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_user public."User"%rowtype;
  v_transaction public."MobilityFundingTransaction"%rowtype;
  v_allocation public."MobilityFundingAllocation"%rowtype;
  v_disbursed numeric;
begin
  select * into v_user from public."User" where id = p_admin_user_id;
  if not found or upper(v_user.role::text) <> 'ADMIN' then
    raise exception 'MOBILITY_ADMIN_REQUIRED';
  end if;

  select * into v_transaction
  from public."MobilityFundingTransaction"
  where id = p_transaction_id
  for update;
  if not found then raise exception 'MOBILITY_TRANSACTION_NOT_FOUND'; end if;
  if v_transaction."transactionType" IS DISTINCT FROM 'DISBURSEMENT' then raise exception 'MOBILITY_TRANSACTION_NOT_VERIFIABLE'; end if;
  if v_transaction.status = 'EXECUTED' then
    perform public.mobility_prepare_repayment_plan(v_transaction."allocationId");
    return to_jsonb(v_transaction);
  end if;
  if v_transaction.status <> 'PENDING_VERIFICATION'
    or coalesce(v_transaction."externalReference",'') = ''
    or coalesce(v_transaction."evidenceUrl",'') not like 'https://%'
  then
    raise exception 'MOBILITY_TRANSACTION_NOT_VERIFIABLE';
  end if;

  update public."MobilityFundingTransaction"
    set status = 'EXECUTED',
        "verifiedByUserId" = p_admin_user_id,
        "verifiedAt" = now(),
        "executedAt" = now()
    where id = p_transaction_id
    returning * into v_transaction;

  select * into v_allocation
  from public."MobilityFundingAllocation"
  where id = v_transaction."allocationId"
  for update;

  select coalesce(sum(t.amount),0) into v_disbursed
  from public."MobilityFundingTransaction" t
  where t."allocationId" = v_allocation.id
    and t."transactionType" = 'DISBURSEMENT'
    and t.status = 'EXECUTED';

  if v_disbursed > v_allocation."approvedAmount" then raise exception 'MOBILITY_DISBURSEMENT_EXCEEDS_ALLOCATION'; end if;
  update public."MobilityFundingAllocation"
    set status = case
      when v_disbursed >= v_allocation."approvedAmount" then 'DISBURSED'
      else 'PARTIALLY_DISBURSED'
    end,
    "updatedAt" = now()
    where id = v_allocation.id;

  if v_disbursed = v_allocation."approvedAmount" then
    perform public.mobility_prepare_repayment_plan(v_allocation.id);
  end if;
  insert into public."MobilityProcessEvent" (
    "mobilityRequestId","actorUserId","actorRole","eventType","fromStatus","toStatus",
    title,description,metadata,"visibleToTalent","visibleToRecruiter","visibleToInstitution"
  ) values (
    v_allocation."mobilityRequestId",p_admin_user_id,'ADMIN','FUNDING_DISBURSEMENT_VERIFIED',
    'DISBURSEMENT_PENDING',
    case when v_disbursed >= v_allocation."approvedAmount" then 'DISBURSED' else 'PARTIALLY_DISBURSED' end,
    'Décaissement vérifié',
    'La preuve de transfert externe a été contrôlée et confirmée par un administrateur Jobly.',
    jsonb_build_object('transactionId',v_transaction.id,'allocationId',v_allocation.id,'verifiedAmount',v_transaction.amount,'totalDisbursed',v_disbursed),
    true,true,true
  );

  return to_jsonb(v_transaction);
end;
$function$;

revoke all on function public.mobility_verify_funding_disbursement(uuid,text) from public, anon, authenticated;
grant execute on function public.mobility_verify_funding_disbursement(uuid,text) to service_role;

COMMIT;
