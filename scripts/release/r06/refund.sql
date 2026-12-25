begin;
set local role service_role;
do $$
declare fixed_time timestamptz;
begin
  if (select count(*) from "Commission" where "sourceType"='ACQUISITION' and amount=5000) <> 1
     or not exists(select from "Payment" where id='payment' and status='SUCCESSFUL' and "reportedTransactionId"='fixture-r06')
     or not exists(select from "PaymentSmsReceipt" where "processingStatus"='MATCHED' and "matchedPaymentId"='payment')
     or not exists(select from "Subscription" where id='current' and status='ACTIVE')
     or not exists(select from "Subscription" where id='other-product' and status='ACTIVE')
  then raise exception 'Concurrent settlement did not preserve rights and commission'; end if;
  if (public.jobly_record_refund('payment')->>'idempotent') is distinct from 'false'
  then raise exception 'Refund not applied'; end if;
  select "refundedAt" into fixed_time from "Payment" where id='payment' and status='REFUNDED';
  if fixed_time is null or (public.jobly_record_refund('payment')->>'idempotent') is distinct from 'true'
  then raise exception 'Refund replay invalid'; end if;
  if not exists(select from "Payment" where id='payment' and "refundedAt"=fixed_time)
     or not exists(select from "Subscription" where id='current' and status='CANCELED')
     or not exists(select from "Subscription" where id='other-product' and status='ACTIVE')
  then raise exception 'Refund changed another product or failed to withdraw rights'; end if;
end $$;
rollback;
