-- B1: rollback-only synthetic settlement, never run on production.
create temporary table b1_probe_report(result jsonb) on commit drop;
do $b1$
declare
  op text; period text; product text; uid text; oldsub text; sub text; pay text; dev uuid; receipt uuid;
  partner_user text; partner_id uuid; tx text; ts timestamptz:=now(); result jsonb; checks int:=0; scenarios int:=0;
begin
  begin
    foreach op in array array['SMS_MTN','SMS_ORANGE'] loop
      foreach product in array array['TALENT','RECRUITER'] loop
        period:=case when (op='SMS_MTN')=(product='TALENT') then 'MONTHLY' else 'ANNUAL' end;
        uid:=gen_random_uuid()::text; oldsub:=gen_random_uuid()::text; sub:=gen_random_uuid()::text; pay:=gen_random_uuid()::text; tx:='B1-E2E-'||gen_random_uuid()::text;
        insert into public."User"(id,role) values(uid,product::public."UserRole");
        if product='RECRUITER' then
          partner_user:=gen_random_uuid()::text;
          insert into public."User"(id,role) values(partner_user,'PARTNER');
          insert into public."Partner"("userId","referralCode","partnerType") values(partner_user::uuid,'B1-'||gen_random_uuid()::text,'DISTRIBUTOR') returning id into partner_id;
          insert into public."PartnerReferral"("partnerId","referredUserId","accountType") values(partner_id,uid,'RECRUITER');
        end if;
        insert into public."Subscription"(id,"userId","planCode",status,"billingInterval","priceAmount","priceCurrency",provider,"productType","currentPeriodStart","currentPeriodEnd")
        values(oldsub,uid::uuid,'START','ACTIVE','MONTHLY',1000,'XAF',op,product,ts-interval '1 day',ts+interval '10 days'),
        (sub,uid::uuid,'PREMIUM','PENDING',period,5000,'XAF',op,product,null,null);
        insert into public."Payment"(id,"userId","subscriptionId",provider,"externalId",amount,currency,status,"idempotencyKey","payerPhone","smsMerchantAccount","createdAt")
        values(pay,uid,sub,op,pay,5000,'XAF','PENDING',pay,'237600000001','237600000002',ts-interval '1 minute');
        begin perform public.finalize_payment(pay,uid,'SUCCESSFUL',5000,ts,null); raise exception 'unexpected direct acceptance';
        exception when others then if sqlerrm not like '%SUBSCRIPTION_MERCHANT_SMS_REQUIRED%' then raise; end if; end; checks:=checks+1;
        insert into public."PaymentSmsDevice"(label,provider,"merchantAccount","senderIds","tokenHash",status,"createdByUserId")
        values('B1 rollback fixture',op,'237600000002',array['B1-SYNTHETIC'],repeat('0',64),'ACTIVE',uid) returning id into dev;
        insert into public."PaymentSmsReceipt"("deviceId",provider,"senderId","transactionId",amount,currency,"payerPhone","merchantAccount",status,"processingStatus","occurredAt","parserVersion","payloadHash","rawMessageHash")
        values(dev,op,'B1-SYNTHETIC',tx,4999,'XAF','237600000001','237600000002','SUCCESSFUL','RECEIVED',ts,'B1-test',gen_random_uuid()::text,gen_random_uuid()::text) returning id into receipt;
        begin perform public.finalize_payment_from_sms(receipt,pay,uid,ts,'TRANSACTION_ID'); raise exception 'unexpected amount acceptance';
        exception when others then if sqlerrm not like '%SMS_AMOUNT_OR_CURRENCY_MISMATCH%' then raise; end if; end; checks:=checks+1;
        update public."PaymentSmsReceipt" set amount=5000,"payerPhone"='237600000003' where id=receipt;
        begin perform public.finalize_payment_from_sms(receipt,pay,uid,ts,'TRANSACTION_ID'); raise exception 'unexpected payer acceptance';
        exception when others then if sqlerrm not like '%SMS_PAYER_MISMATCH%' then raise; end if; end; checks:=checks+1;
        update public."PaymentSmsReceipt" set "payerPhone"='237600000001' where id=receipt;
        update public."PaymentSmsDevice" set status='REVOKED' where id=dev;
        begin perform public.finalize_payment_from_sms(receipt,pay,uid,ts,'TRANSACTION_ID'); raise exception 'unexpected revoked acceptance';
        exception when others then if sqlerrm not like '%SMS_DEVICE_REVOKED%' then raise; end if; end; checks:=checks+1;
        update public."PaymentSmsDevice" set status='ACTIVE' where id=dev;
        if not exists(select 1 from public."Subscription" where id=sub and status='PENDING') then raise exception 'premature entitlement'; end if; checks:=checks+1;
        result:=public.finalize_payment_from_sms(receipt,pay,uid,ts,'TRANSACTION_ID');
        if not exists(select 1 from public."Payment" where id=pay and status='SUCCESSFUL' and "reportedTransactionId"=tx) then raise exception 'payment not finalized'; end if; checks:=checks+1;
        if not exists(select 1 from public."Subscription" where id=sub and status='ACTIVE' and "currentPeriodStart"=ts and "currentPeriodEnd"=case when period='ANNUAL' then ts+interval '1 year' else ts+interval '1 month' end) then raise exception 'subscription not correctly activated'; end if; checks:=checks+1;
        if not exists(select 1 from public."Subscription" where id=oldsub and status='EXPIRED') then raise exception 'old entitlement not expired'; end if; checks:=checks+1;
        result:=public.finalize_payment_from_sms(receipt,pay,uid,ts+interval '1 hour','TRANSACTION_ID');
        if result->>'idempotent' is distinct from 'true' then raise exception 'duplicate not idempotent'; end if; checks:=checks+1;
        if not exists(select 1 from public."Subscription" where id=sub and "currentPeriodStart"=ts) then raise exception 'replay shifted start'; end if; checks:=checks+1;
        begin perform public.finalize_payment_from_sms(receipt,gen_random_uuid()::text,uid,ts,'TRANSACTION_ID'); raise exception 'receipt reuse accepted';
        exception when others then if sqlerrm not like '%SMS_TRANSACTION_ALREADY_CLAIMED%' then raise; end if; end; checks:=checks+1;
        if product='RECRUITER' then
          if (select count(*) from public."Commission" where "partnerId"=partner_id and "referredUserId"=uid and "subscriptionId"=sub and amount=5000 and "sourceType"='ACQUISITION')<>1 then raise exception 'commission not unique or invalid'; end if;
          checks:=checks+1;
        end if;
        scenarios:=scenarios+1;
      end loop;
    end loop;
    raise exception using errcode='ZB001',message='B1_FORCE_ROLLBACK';
  exception when sqlstate 'ZB001' then
    if scenarios<>4 or checks<>46 then raise exception 'incomplete probe'; end if;
  end;
  insert into b1_probe_report values(jsonb_build_object('scenarios',scenarios,'assertions_passed',checks,'rollback',true,'external_calls',false));
end $b1$;
select * from b1_probe_report;