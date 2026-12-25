-- A transaction-independent sample for real independent concurrent sessions.
-- cv_pdf is the exact synthetic QA document in JOBLY-E2E-ANDROID-OFFERS-TEST.sql.
create table public.r02_sample (
 actor uuid default gen_random_uuid(),
 recruiter uuid default gen_random_uuid(),
 outsider uuid default gen_random_uuid(),
 offer uuid default gen_random_uuid(),
 pdf text not null
);
revoke all on public.r02_sample from public,anon,authenticated;
insert into public.r02_sample(pdf) values (:'cv_pdf');
set role service_role;
insert into public."User"(id,role,"cvOriginalStoragePath")
 select actor::text,'TALENT','cv-1.pdf' from public.r02_sample;
insert into public."User"(id,role)
 select recruiter::text,'RECRUITER' from public.r02_sample;
insert into public."User"(id,role)
 select outsider::text,'RECRUITER' from public.r02_sample;
insert into public."RecruiterJob"(id,"recruiterUserId",title,description,status,"applicationProfile")
 select offer,recruiter,'QA concurrent','Synthetic','published',
        '{"channel":"JOBLY","adapterKey":"JOBLY_ATS_CV_ONLY"}' from public.r02_sample;
reset role;
create function public.r02_request(op text) returns jsonb language sql security invoker
set search_path=pg_catalog,pg_temp as $$
 select public.jobly_android_offer(s.actor,s.offer,op,j."updatedAt"::text,'cv-1.pdf',s.pdf,1,gen_random_uuid())
 from public.r02_sample s join public."RecruiterJob" j on j.id=s.offer;
$$;
revoke all on function public.r02_request(text) from public,anon,authenticated;
grant execute on function public.r02_request(text) to service_role;

begin;
set local role service_role;
do $before$
declare
 s public.r02_sample%rowtype;
 ext text;
begin
 select * into strict s from public.r02_sample;
 if (select views from public.jobly_view_counts(s.recruiter) where offer_id=s.offer) is distinct from 0
 then raise exception 'VUE05 expected zero'; end if;
 if public.r02_request('prefetch')->>'state' is distinct from 'INELIGIBLE'
    or exists(select from public.jobly_detail_views)
 then raise exception 'VUE02 prefetch must not count'; end if;
 foreach ext in array array['GMAIL','EXTERNAL','WHATSAPP'] loop
   update public."RecruiterJob" set "applicationProfile"=jsonb_build_object('channel',ext,'adapterKey','JOBLY_ATS_CV_ONLY') where id=s.offer;
   if public.r02_request('apply')->>'state' is distinct from 'INELIGIBLE'
   then raise exception 'APPLY06 direct submission on external channel %',ext; end if;
 end loop;
 if exists(select from public."Application") or exists(select from public.jobly_direct_receipts)
    or exists(select from public."Notification")
 then raise exception 'APPLY06 external side effect'; end if;
 update public."RecruiterJob" set "applicationProfile"='{"channel":"JOBLY","adapterKey":"JOBLY_ATS_CV_ONLY"}' where id=s.offer;
 update public.r02_sample set pdf='JVBERi0x' || repeat('A',4194304);
 begin
   perform public.r02_request('apply');
   raise exception 'APPLY05 oversized document accepted';
 exception when check_violation then null;
 end;
 if exists(select from public."Application") or exists(select from public.jobly_direct_receipts)
    or exists(select from public."Notification") or exists(select from public."RecruitmentApplicationState")
 then raise exception 'APPLY07 incomplete rollback after document rejection'; end if;
end $before$;
rollback;
