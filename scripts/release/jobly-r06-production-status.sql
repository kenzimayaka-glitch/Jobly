-- R06 | One read-only snapshot. No identifiers, SMS, codes or customer data returned.
-- Totals are operational signals only. They cannot certify an operator settlement,
-- prove a live permission or replace the entitlement check for a given order.
with operators(provider) as (values ('SMS_MTN'),('SMS_ORANGE')),
admins as (
  select i."ownerUserId" from public."AdminIdentity" i
  join public."User" u on u.id=i."ownerUserId" and u."authUserId"::text=i."authUserId"::text
  where i.active and u.role::text='ADMIN'
), active_configs as (
  select provider::text provider,"merchantAccount" from public."PaymentSmsProviderConfig"
  where "isActive" and length(trim("merchantCode"))>0 and length(trim("merchantAccount"))>0
), terminals as (
  select d.id,d.provider::text provider,d."lastSeenAt",d."merchantAccount",d."senderIds"
  from public."PaymentSmsDevice" d
  join active_configs c on c.provider=d.provider::text and c."merchantAccount"=d."merchantAccount"
  where d.status='ACTIVE' and d."revokedAt" is null and cardinality(d."senderIds")>0
), order_proofs as (
  select p.id,p.provider::text provider,p."paidAt",p."refundedAt",
    count(r.id) as linked_receipts,
    count(r.id) filter (where r."processingStatus"='MATCHED' and r.status='SUCCESSFUL'
      and p.provider::text=r.provider::text and r."merchantAccount"=p."smsMerchantAccount"
      and r.currency=p.currency and r.amount=p.amount and nullif(trim(r."transactionId"),'') is not null) as matched
  from public."Payment" p left join public."PaymentSmsReceipt" r on r."matchedPaymentId"=p.id
  where p.provider::text in ('SMS_MTN','SMS_ORANGE')
  group by p.id,p.provider,p."paidAt",p."refundedAt"
)
select now() at time zone 'Africa/Lagos' as checked_at,o.provider,
  (select count(*) from admins) as active_admins,
  (select count(*) from active_configs c where c.provider=o.provider) as active_configs,
  (select count(*) from terminals t where t.provider=o.provider) as paired,
  (select count(*) from terminals t where t.provider=o.provider and t."lastSeenAt" is not null) as seen,
  (select count(*) from public."PaymentSmsReceipt" r where r.provider::text=o.provider) as received,
  count(p.id) as orders,
  count(p.id) filter(where p."paidAt" is not null and p.matched=1 and p.linked_receipts=1) as paid_unique_receipt,
  count(p.id) filter(where p."paidAt" is not null and (p.matched<>1 or p.linked_receipts<>1)) as paid_review,
  count(p.id) filter(where p."refundedAt" is not null and p.matched=1 and p.linked_receipts=1) as internal_refunds
from operators o left join order_proofs p on p.provider=o.provider
group by o.provider order by o.provider;
