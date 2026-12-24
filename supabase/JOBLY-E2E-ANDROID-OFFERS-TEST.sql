begin;
set local role service_role;
do $test$
declare
 t uuid:=gen_random_uuid(); r uuid:=gen_random_uuid(); j uuid:=gen_random_uuid(); a uuid:=gen_random_uuid(); other_job uuid:=gen_random_uuid(); other_actor uuid:=gen_random_uuid(); rev text; result jsonb;
begin
 insert into public."User"(id,role,"cvOriginalStoragePath") values(t::text,'TALENT','qa-only.pdf'),(r::text,'RECRUITER',null);
 insert into public."RecruiterJob"(id,"recruiterUserId",title,description,status,"applicationReady","applicationProfile") values(j,r,'QA transaction','Test','published',true,'{"channel":"JOBLY","adapterKey":"JOBLY_ATS_CV_ONLY"}') returning "updatedAt"::text into rev;
 if public.jobly_android_offer(r,j,'render',rev,null,null,0,a)->>'state' is distinct from 'FORBIDDEN' then raise exception 'wrong role'; end if;
 if public.jobly_android_offer(t,j,'render','2020-01-01',null,null,0,a)->>'state' is distinct from 'STALE' then raise exception 'revision'; end if;
 if public.jobly_android_offer(t,j,'apply',rev,'other.pdf','JVBERi0xLjU=',1,a)->>'state' is distinct from 'INELIGIBLE' then raise exception 'wrong file'; end if;
 if public.jobly_android_offer(t,j,'apply',rev,'qa-only.pdf','JVBERi0xLjU=',0,a)->>'state' is distinct from 'INELIGIBLE' then raise exception 'zero allowance'; end if;
 if public.jobly_android_offer(t,j,'apply',rev,'qa-only.pdf','bad',1,a)->>'state' is distinct from 'INELIGIBLE' then raise exception 'invalid pdf header'; end if;
 if exists(select from public.jobly_detail_views where offer=j) or exists(select from public."Application" where "recruiterJobId"=j) then raise exception 'premature write'; end if;
 if (select views from public.jobly_view_counts(r) where offer_id=j) is distinct from 0 then raise exception 'initial zero'; end if;
 update public."RecruiterJob" set "createdAt"=now()-interval '61 days' where id=j returning "updatedAt"::text into rev;
 if public.jobly_android_offer(t,j,'apply',rev,'qa-only.pdf','JVBERi0xLjU=',1,a)->>'state' is distinct from 'STALE' then raise exception 'expired'; end if;
 update public."RecruiterJob" set "createdAt"=now(),"applicationReady"=false where id=j returning "updatedAt"::text into rev;
 if public.jobly_android_offer(t,j,'apply',rev,'qa-only.pdf','JVBERi0xLjU=',1,a)->>'state' is distinct from 'INELIGIBLE' then raise exception 'not ready'; end if;
 update public."RecruiterJob" set "applicationReady"=true,"applicationProfile"='{"channel":"JOBLY","adapterKey":"JOBLY_ATS_CV_ONLY","letter":true}' where id=j returning "updatedAt"::text into rev;
 if public.jobly_android_offer(t,j,'apply',rev,'qa-only.pdf','JVBERi0xLjU=',1,a)->>'state' is distinct from 'INELIGIBLE' then raise exception 'letter required'; end if;
 update public."RecruiterJob" set "applicationProfile"='{"channel":"JOBLY","adapterKey":"JOBLY_ATS_CV_ONLY"}' where id=j returning "updatedAt"::text into rev;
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
 if not exists(select from public."Application" app join public."RecruiterJob" job on job.id=app."recruiterJobId" join public.jobly_direct_receipts rec on rec.application=app.id where app.id=a and app."userId"=t and job."recruiterUserId"=r and rec.recruiter=r and rec.document=decode('JVBERi0xLjU=','base64') and rec.sent_at is not null) then raise exception 'receipt not associated'; end if;
 update public."Application" set "viewedAt"=now() where id=a;
 if (select views from public.jobly_view_counts(r) where offer_id=j) is distinct from 1 then raise exception 'application view polluted metric'; end if;
 insert into public."User"(id,role,"cvOriginalStoragePath") values(other_actor::text,'TALENT','qa-second.pdf');
 if public.jobly_android_offer(other_actor,j,'render',rev,null,null,0,gen_random_uuid())->>'state' is distinct from 'RECORDED' then raise exception 'second actor'; end if;
 if (select views from public.jobly_view_counts(r) where offer_id=j) is distinct from 2 then raise exception 'different actors'; end if;
 if public.jobly_android_offer(other_actor,j,'apply',rev,'qa-only.pdf','JVBERi0xLjU=',1,gen_random_uuid())->>'state' is distinct from 'INELIGIBLE' then raise exception 'other receipt or file'; end if;
 insert into public."RecruiterJob"(id,"recruiterUserId",title,description,status,"applicationReady","applicationProfile") values(other_job,r,'QA second job','Test','published',true,'{"channel":"JOBLY","adapterKey":"JOBLY_ATS_CV_ONLY"}') returning "updatedAt"::text into rev;
 begin
   result:=public.jobly_android_offer(t,other_job,'apply',rev,'qa-only.pdf','JVBERi0xLjU=',1,gen_random_uuid());
   raise exception 'quota bypassed %',result;
 exception when others then
   if position('QUOTA_EXCEEDED' in sqlerrm)=0 then raise; end if;
 end;
 if exists(select from public."Application" where "recruiterJobId"=other_job) then raise exception 'quota side effect'; end if;
 if (select views from public.jobly_view_counts(r) where offer_id=other_job) is distinct from 0 then raise exception 'cross offer view'; end if;
end $test$;
select 'OK' as qa;
rollback;