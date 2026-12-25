-- Shared synthetic receipt used by two separate PostgreSQL sessions.
begin;
set local role service_role;
insert into "User"(id,role) values
  ('00000000-0000-4000-8000-000000000001','RECRUITER'),('00000000-0000-4000-8000-000000000002','PARTNER');
insert into "Partner"(id,"userId","referralCode","partnerType") values
  ('00000000-0000-4000-8000-000000000003','00000000-0000-4000-8000-000000000002','R06','DISTRIBUTOR');
insert into "PartnerReferral"("partnerId","referredUserId","accountType") values
  ('00000000-0000-4000-8000-000000000003','00000000-0000-4000-8000-000000000001','RECRUITER');
insert into "Subscription"(id,"userId","planCode",status,"billingInterval","priceAmount","priceCurrency",provider,"productType") values
  ('current','00000000-0000-4000-8000-000000000001','PREMIUM','PENDING','MONTHLY',5000,'XAF','SMS_ORANGE','RECRUITER'),
  ('other-product','00000000-0000-4000-8000-000000000001','START','ACTIVE','ANNUAL',1000,'XAF','SMS_MTN','TALENT');
insert into "Payment"(id,"userId","subscriptionId",provider,"externalId",amount,currency,status,"idempotencyKey","payerPhone","smsMerchantAccount") values
  ('payment','00000000-0000-4000-8000-000000000001','current','SMS_ORANGE','test-order',5000,'XAF','PENDING','r06','000000001','000000002');
insert into "PaymentSmsDevice"(id,label,provider,"merchantAccount","senderIds","tokenHash",status,"createdByUserId") values
  ('00000000-0000-4000-8000-000000000004','Test','SMS_ORANGE','000000002',array['TEST'],repeat('0',64),'ACTIVE','00000000-0000-4000-8000-000000000001');
insert into "PaymentSmsReceipt"(id,"deviceId",provider,"senderId","transactionId",amount,currency,"payerPhone","merchantAccount",status,"processingStatus","occurredAt","parserVersion","payloadHash","rawMessageHash") values
  ('00000000-0000-4000-8000-000000000005','00000000-0000-4000-8000-000000000004','SMS_ORANGE','TEST','fixture-r06',5000,'XAF','000000001','000000002','SUCCESSFUL','RECEIVED',now(),'Test','payload','message');
commit;
