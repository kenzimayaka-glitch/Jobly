-- Executed in the original B1 transaction after its forced rollback.
do $$
declare
  fn regprocedure;
begin
  if (select count(*) from b1_probe_report) <> 1 or not exists (
    select 1 from b1_probe_report where result =
      '{"scenarios":4,"assertions_passed":46,"rollback":true,"external_calls":false}'::jsonb
  ) then raise exception 'B1 report incomplete'; end if;
  if exists(select from "User") or exists(select from "Partner") or exists(select from "PartnerReferral")
    or exists(select from "Commission") or exists(select from "Subscription") or exists(select from "Payment")
    or exists(select from "PaymentSmsDevice") or exists(select from "PaymentSmsReceipt")
  then raise exception 'SMS test left records behind'; end if;
  foreach fn in array array[
    'public.finalize_payment(text,text,text,integer,timestamptz,text)'::regprocedure,
    'public.finalize_payment_from_sms(uuid,text,text,timestamptz,text)'::regprocedure,
    'public.jobly_record_refund(text)'::regprocedure
  ] loop
    if has_function_privilege('anon',fn,'execute') or has_function_privilege('authenticated',fn,'execute')
       or not has_function_privilege('service_role',fn,'execute')
    then raise exception 'Incorrect access on %',fn; end if;
  end loop;
end $$;
rollback;
