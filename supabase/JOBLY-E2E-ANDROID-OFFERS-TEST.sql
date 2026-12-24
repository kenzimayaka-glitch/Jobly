begin;
set local role service_role;
do $test$
declare
 t uuid:=gen_random_uuid(); r uuid:=gen_random_uuid(); j uuid:=gen_random_uuid(); a uuid:=gen_random_uuid(); rev text; result jsonb;
begin
 insert into public."User"(id,role,"cvOriginalStoragePath") values(t::text,'TALENT','qa-only.pdf'),(r::text,'RECRUITER',null);
 insert into public."RecruiterJob"(id,"recruiterUserId",title,description,status,"applicationReady","applicationProfile") values(j,r,'QA transaction','Test','published',true,'{"channel":"JOBLY","adapterKey":"JOBLY_ATS_CV_ONLY"}') returning "updatedAt"::text into rev;
 if public.jobly_android_offer(r,j,'render',rev,null,null,0,a)->>'state' is distinct from 'FORBIDDEN' then raise exception 'wrong role'; end if;
 if public.jobly_android_offer(t,j,'render','2020-01-01',null,null,0,a)->>'state' is distinct from 'STALE' then raise exception 'revision'; end if;
 if public.jobly_android_offer(t,j,'apply',rev,'other.pdf','JVBERi0xLjU=',1,a)->>'state' is distinct from 'INELIGIBLE' then raise exception 'wrong file'; end if;
 if public.jobly_android_offer(t,j,'apply',rev,'qa-only.pdf','JVBERi0xLjU=',0,a)->>'state' is distinct from 'INELIGIBLE' then raise exception 'zero allowance'; end if;
 if public.jobly_android_offer(t,j,'apply',rev,'qa-only.pdf','bad',1,a)->>'state' is distinct from 'INELIGIBLE' then raise exception 'invalid pdf header'; end if;
 if exists(select from public.jobly_detail_views where offer=j) or exists(select from public."Application" where "recruiterJobId"=j) then raise exception 'premature write'; end if;
 for i in 1..2 loop
 result:=public.jobly_android_offer(t,j,'render',rev,null,null,0,a); if result->>'state' is distinct from 'RECORDED' then raise exception 'render %',result; end if;
 end loop;
 if (select views from public.jobly_view_counts(r) where offer_id=j) is distinct from 1 then raise exception 'view count'; end if;
 if exists(select from public.jobly_view_counts(t) where offer_id=j) then raise exception 'visibility'; end if;
 for i in 1..2 loop
 result:=public.jobly_android_offer(t,j,'apply',rev,'qa-only.pdf','JVBERi0xLjU=',1,a);
 if result->>'reference' is distinct from a::text then raise exception 'receipt %',result; end if;
 end loop;
 if (select count(*) from public."Application" where "recruiterJobId"=j and "userId"=t and status='SUBMITTED')<>1 then raise exception 'duplicates'; end if;
 if public.jobly_android_offer(t,j,'apply',rev,'qa-only.pdf','JVBERi0xLjU=',1,gen_random_uuid())->>'reference' is distinct from a::text then raise exception 'retry with new request id'; end if;
 if (select count(*) from public.jobly_direct_receipts where application=a)<>1 then raise exception 'receipt count'; end if;
end $test$;
select 'OK' as qa;
rollback;