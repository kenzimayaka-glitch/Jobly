-- Before any rollout, after disabling the offers endpoint and draining writers.
-- Existing rows stop this transaction. For a live release switch off access
-- and retain the data until a separate, reviewed recovery plan is in place.
begin;
set local lock_timeout='4s';
set local statement_timeout='30s';
lock table public.jobly_detail_views, public.jobly_direct_receipts in access exclusive mode;
set local row_security=off;
do $guard$
begin
 if exists(select 1 from public.jobly_detail_views)
    or exists(select 1 from public.jobly_direct_receipts)
 then raise exception 'R02_DOWN_REFUSES_DATA'; end if;
 if not exists (
   select 1 from pg_attribute
    where attrelid='public.jobly_direct_receipts'::regclass
      and attname='recruiter_account' and attgenerated='s' and not attisdropped
 ) then raise exception 'R02_DOWN_UNEXPECTED_SCHEMA'; end if;
end $guard$;
drop function public.jobly_view_counts(uuid) restrict;
drop function public.jobly_android_offer(uuid,uuid,text,text,text,text,integer,uuid) restrict;
drop table public.jobly_direct_receipts, public.jobly_detail_views restrict;
commit;
