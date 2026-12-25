-- The two concurrent client sessions have committed. Check final server state
-- and run each destructive case inside a savepoint on disposable records.
begin;
set local role service_role;
do $verify$
declare
 s public.r02_sample%rowtype;
 a uuid;
begin
 select * into strict s from public.r02_sample;
 if (select count(*) from public.jobly_detail_views) <> 1
    or (select views from public.jobly_view_counts(s.recruiter) where offer_id=s.offer) is distinct from 1
 then raise exception 'VUE01/03 concurrent render'; end if;
 if exists(select from public.jobly_view_counts(s.outsider))
 then raise exception 'VUE04 second owner'; end if;
 select id into strict a from public."Application"
 where "recruiterJobId"=s.offer and "userId"=s.actor and status='SUBMITTED';
 if (select count(*) from public."Application")<>1 or (select count(*) from public.jobly_direct_receipts)<>1
 then raise exception 'APPLY02 concurrent submission'; end if;
 if not exists(select from public.jobly_direct_receipts where application=a
       and candidate_account=s.actor::text and recruiter_account=s.recruiter::text and recruiter=s.recruiter
       and document=decode(s.pdf,'base64') and version='cv-1.pdf' and sent_at is not null)
 then raise exception 'APPLY01 incomplete or mismatched receipt'; end if;
 if (select count(*) from public."Notification" where type='NEW_APPLICATION'
       and "userId"=s.recruiter and "entityId"=a::text)<>1
    or (select "currentState" from public."RecruitmentApplicationState" where "applicationId"=a) is distinct from 'SENT'
 then raise exception 'APPLY08 recruitment state or notification fixture'; end if;
 update public."Application" set "viewedAt"=now() where id=a;
 if (select views from public.jobly_view_counts(s.recruiter) where offer_id=s.offer) is distinct from 1
    or (select count(*) from public."Notification" where type='APPLICATION_VIEWED'
          and "userId"=s.actor and "entityId"=a::text)<>1
 then raise exception 'VUE06 opening application'; end if;
 update public."User" set "cvOriginalStoragePath"='cv-2.pdf' where id=s.actor::text;
 if public.r02_request('apply')->>'reference' is distinct from a::text
    or not exists(select from public.jobly_direct_receipts where application=a and document=decode(s.pdf,'base64') and version='cv-1.pdf')
 then raise exception 'APPLY07 replaced CV or failed reconciliation'; end if;
end $verify$;
savepoint original;
delete from public."User" where id=(select outsider::text from public.r02_sample);
do $$ begin
 if (select count(*) from public.jobly_direct_receipts)<>1 then raise exception 'unrelated deletion'; end if;
end $$;
rollback to original;
delete from public."User" where id=(select actor::text from public.r02_sample);
do $$ begin
 if exists(select from public.jobly_direct_receipts) or exists(select from public.jobly_detail_views)
 then raise exception 'talent erasure'; end if;
end $$;
rollback to original;
delete from public."User" where id=(select recruiter::text from public.r02_sample);
do $$ begin
 if exists(select from public.jobly_direct_receipts) then raise exception 'recruiter erasure'; end if;
end $$;
rollback to original;
delete from public."Application";
do $$ begin
 if exists(select from public.jobly_direct_receipts) then raise exception 'application erasure'; end if;
end $$;
rollback to original;
delete from public."RecruiterJob";
do $$ begin
 if exists(select from public.jobly_direct_receipts) or exists(select from public.jobly_detail_views)
 then raise exception 'offer erasure'; end if;
end $$;
rollback;
