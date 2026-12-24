-- JOBLY-E2E only. No persisted fixtures.
begin;
do $test$
declare
 t uuid:=gen_random_uuid(); r uuid:=gen_random_uuid(); j uuid:=gen_random_uuid();
 a uuid:=gen_random_uuid(); v public."RecruitmentReview"; original uuid;
begin
 insert into public."User"(id,role) values(t::text,'TALENT'),(r::text,'RECRUITER');
 insert into public."RecruiterJob"(id,"recruiterUserId",title,description,status) values(j,r,'QA review','QA','published');
 insert into public."Recruitment360"("recruiterJobId") values(j) on conflict do nothing;
 insert into public."Application"(id,"userId","recruiterJobId",status) values(a,t,j,'SUBMITTED');
 begin
  perform public.recruitment360_lot7_submit_review(a,t::text,'TALENT',3,4,5);
  raise exception 'Open file accepted';
 exception when others then if sqlerrm<>'REVIEW_NOT_OPEN' then raise; end if;
 end;
 update public."Application" set "recruitment360Status"='HIRED' where id=a;
 begin
  perform public.recruitment360_lot7_submit_review(a,r::text,'TALENT',3,4,5);
  raise exception 'Other actor accepted';
 exception when others then if sqlerrm<>'FORBIDDEN' then raise; end if;
 end;
 begin
  perform public.recruitment360_lot7_submit_review(a,t::text,'TALENT',0,4,5);
  raise exception 'Invalid score accepted';
 exception when others then if sqlerrm<>'INVALID_RATING' then raise; end if;
 end;
 v:=public.recruitment360_lot7_submit_review(a,t::text,'TALENT',3,4,5,false,' QA ');
 original:=v.id;
 if v.status is distinct from 'PENDING' or v.recommendation is distinct from false or v.comment is distinct from 'QA' then raise exception 'Unexpected review'; end if;
 v:=public.recruitment360_lot7_submit_review(a,t::text,'TALENT',4,3,2,true,'Updated');
 if v.id is distinct from original or (select count(*) from public."RecruitmentReview" where "applicationId"=a)<>1 or not exists(select 1 from public."RecruitmentReview" where id=original and "reviewerUserId"=t::text and "processRating"=4 and "experienceRating"=3 and "joblyRating"=2 and recommendation and comment='Updated' and status='PENDING') then raise exception 'Unexpected readback';end if;
end $test$;
select 'OK' as review_checks;
rollback;