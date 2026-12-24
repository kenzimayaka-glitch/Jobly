begin;
set local role service_role;
do $test$
declare
 t uuid:=gen_random_uuid(); r uuid:=gen_random_uuid(); j uuid:=gen_random_uuid(); a uuid:=gen_random_uuid(); rev text; result jsonb;
begin
 insert into public."User"(id,role,"cvOriginalStoragePath") values(t::text,'TALENT','qa-only.pdf'),(r::text,'RECRUITER',null);
 insert into public."RecruiterJob"(id,"recruiterUserId",title,description,status,"applicationReady","applicationProfile") values(j,r,'QA transaction','Test','published',true,'{"channel":"JOBLY","adapterKey":"JOBLY_ATS_CV_ONLY"}') returning "updatedAt"::text into rev;
 for i in 1..2 loop
 result:=public.jobly_android_offer(t,j,'render',rev,null,null,0,a); if result->>'state' <> 'RECORDED' then raise exception 'render %',result; end if;
 end loop;
 if (select views from public.jobly_view_counts(r) where offer_id=j) is distinct from 1 then raise exception 'view count'; end if;
 if exists(select from public.jobly_view_counts(t) where offer_id=j) then raise exception 'visibility'; end if;
 for i in 1..2 loop
 result:=public.jobly_android_offer(t,j,'apply',rev,'qa-only.pdf','JVBERi0xLjU=',1,a);
 if result->>'reference' is distinct from a::text then raise exception 'receipt %',result; end if;
 end loop;
 if (select count(*) from public."Application" where "recruiterJobId"=j and "userId"=t and status='SUBMITTED')<>1 then raise exception 'duplicates'; end if;
end $test$;
select 'OK' as qa;
rollback;