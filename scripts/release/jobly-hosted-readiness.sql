-- Read-only verification. No personal fields, test messages, account creation or synthetic views.
with published as (
  select id, "recruiterUserId" as owner, "createdAt" between (now() at time zone 'UTC') - interval '60 days'
      and (now() at time zone 'UTC') as in_window
  from public."RecruiterJob" where status='published'
), counts as (
  select p.in_window,
      (select count(*) from public.jobly_detail_views where offer=p.id) as observed,
      (select views from public.jobly_view_counts(p.owner) where offer_id=p.id) as reported,
      exists(select from public.jobly_view_counts('00000000-0000-0000-0000-000000000000'::uuid) where offer_id=p.id) as other_owner
  from published p
), seals as (
  select to_regprocedure('public.jobly_event_booking(text,text,text)') as rpc,
         to_regclass('public."AuditLog"') as audit_table, to_regclass('public."JoblyEventBooking"') as bookings
)
select
  (select count(*) from counts) as published,
  (select count(*) from counts where in_window) as eligible,
  (select count(*) from counts where reported=observed and not other_owner) as matching_and_scoped,
  (select count(*) from counts where in_window and observed>0 and reported=observed and not other_owner) as measured_nonzero,
  has_function_privilege('service_role','public.jobly_view_counts(uuid)','EXECUTE')
     and not has_function_privilege('anon','public.jobly_view_counts(uuid)','EXECUTE')
     and not has_function_privilege('authenticated','public.jobly_view_counts(uuid)','EXECUTE') as counts_service_only,
  (select count(*) from public."JoblyNotificationDevice") as registered_devices,
  (select count(*) from public."JoblyPushDelivery" where "sentAt" is not null) as push_sent,
  (select count(*) from public."PaymentSmsProviderConfig" where "isActive" and provider in ('SMS_MTN','SMS_ORANGE')) as enabled_providers,
  (select count(*) from public."PaymentSmsDevice" where "revokedAt" is null) as unrevoked_receivers,
  exists (select from public."RecruiterGmailConnection") as recruiter_mail,
  exists (select from public."CandidateGmailConnection") as candidate_mail,
  exists(select from storage.buckets where id='mobility-provider-documents' and public=false) as private_provider_bucket,
  (select count(*) from information_schema.columns where table_schema='public' and table_name='CareerMission' and column_name in ('createdAt','updatedAt'))=2 as mission_timestamps,
  audit_table is not null and has_table_privilege('service_role',audit_table,'SELECT')
    and has_table_privilege('service_role',audit_table,'INSERT')
    and not has_table_privilege('authenticated',audit_table,'SELECT,INSERT,UPDATE,DELETE')
    and not has_table_privilege('anon',audit_table,'SELECT,INSERT,UPDATE,DELETE')
    and (select relrowsecurity from pg_class where oid=audit_table) as private_audit,
  bookings is not null and rpc is not null and (select relrowsecurity from pg_class where oid=bookings)
    and not has_table_privilege('authenticated',bookings,'SELECT,INSERT,UPDATE,DELETE')
    and not has_table_privilege('anon',bookings,'SELECT,INSERT,UPDATE,DELETE')
    and not has_table_privilege('service_role',bookings,'SELECT,INSERT,UPDATE,DELETE,TRUNCATE,REFERENCES,TRIGGER')
    and has_function_privilege('service_role',rpc,'EXECUTE')
    and not has_function_privilege('anon',rpc,'EXECUTE') and not has_function_privilege('authenticated',rpc,'EXECUTE')
    and exists(select from information_schema.columns where table_schema='public' and table_name='Event' and column_name='registrationCapacity')
    as private_bookings
from seals;
