-- JOBLY-E2E only; run after loading the migration into the same test transaction.
-- This fixture creates random IDs, exercises only the test environment, sends no push.
do $verify$
declare
 uid text:=gen_random_uuid()::text; rid text:=gen_random_uuid()::text; other text:=gen_random_uuid()::text;
 sid uuid:=gen_random_uuid(); sid2 uuid:=gen_random_uuid(); fid text:='cn6wqyK8z6M1B2hR6t9XkQ'; nid uuid; offer uuid; external_job uuid; entity text; n int; payload jsonb;
begin
 if has_table_privilege('anon','public."JoblyNotificationDevice"','SELECT') or has_table_privilege('authenticated','public."JoblyPushDelivery"','SELECT') or has_function_privilege('authenticated','public.jobly_match_notice(text,text,text,text,text,text,jsonb,text)','EXECUTE') then raise exception 'unexpected client access'; end if;
 insert into public."User"(id,role) values(uid,'TALENT'),(rid,'RECRUITER'),(other,'RECRUITER');
 insert into public."Profile"(id,"userId","publicDiscoverable") values(gen_random_uuid()::text,uid,false);
 select count(*) into n from public."JoblyMatchScan" where "entityId"=uid;
 if n<>2 then raise exception 'profile scan was not enqueued: %',n; end if;
 insert into public."UserDeviceSession"("userId","authSessionId","deviceId") values(uid,sid,'jobly-notification-qa');
 if not public.jobly_bind_notification_device(uid,sid,fid) then raise exception 'device binding failed'; end if;
 if public.jobly_bind_notification_device(other,sid,fid) then raise exception 'foreign session bound'; end if;
 perform public.jobly_patch_notification_preferences(uid,'{"push":true,"matching":true}');
 insert into public."RecruiterJob"("recruiterUserId",title,description,status,"applicationReady") values(rid::uuid,'Synthetic QA','Synthetic QA','published',true) returning id into offer;
 entity='MATCH90:recruiter:'||offer::text||':'||uid;
 payload=jsonb_build_object('offerId',offer,'talentId',uid,'source','recruiter','score',89,'confidence',100);
 if public.jobly_match_notice(uid,'MATCH90_TALENT',entity,'QA','QA','/jobs',payload,'fr') then raise exception '89 accepted'; end if;
 payload=payload||'{"score":90}';
 if not public.jobly_match_notice(uid,'MATCH90_TALENT',entity,'QA','QA','/jobs',payload,'fr') then raise exception '90 not inserted'; end if;
 if public.jobly_match_notice(uid,'MATCH90_TALENT',entity,'QA','QA','/jobs',payload,'fr') then raise exception 'duplicate match'; end if;
 if public.jobly_match_notice(rid,'MATCH90_RECRUITER',entity,'QA','QA','/recruiter/talents',payload,'fr') then raise exception 'private profile leaked'; end if;
 update public."Profile" set "publicDiscoverable"=true where "userId"=uid;
 if public.jobly_match_notice(other,'MATCH90_RECRUITER',entity,'QA','QA','/recruiter/talents',payload,'fr') then raise exception 'non-owner recruiter notified'; end if;
 if not public.jobly_match_notice(rid,'MATCH90_RECRUITER',entity,'QA','QA','/recruiter/talents',payload,'fr') then raise exception 'recruiter 90 alert missing'; end if;
 select id into nid from public."Notification" where "userId"=uid::uuid and "entityId"=entity;
 select count(*) into n from public."JoblyPushDelivery" where "notificationId"=nid;
 if n<>1 then raise exception 'outbox missing: %',n; end if;
 -- New notifications for dated events, plus the pre-existing application trigger.
 insert into public."Application"("userId","recruiterJobId",status,"interviewAt") values(uid::uuid,offer,'INTERVIEW',now()+interval '30 minutes');
 insert into public."Job"(title,description,"isActive",deadline) values('Synthetic QA deadline','Synthetic QA',true,now()+interval '12 hours') returning id into external_job;
 insert into public."Application"("userId","jobId",status) values(uid::uuid,external_job,'PREPARED');
 insert into public."Subscription"("userId",status,"currentPeriodEnd") values(uid::uuid,'ACTIVE',now()+interval '24 hours');
 perform public.jobly_due_notification_reminders(80);
 perform public.jobly_due_notification_reminders(80);
 select count(*) into n from public."Notification" where "userId"=uid::uuid and type in ('JOBLY360_INTERVIEW_REMINDER','JOBLY360_APPLICATION_DEADLINE','JOBLY360_BILLING_REMINDER');
 if n<>3 then raise exception 'expected exactly three distinct reminders, found %',n; end if;
 update public."UserDeviceSession" set "authSessionId"=sid2 where "authSessionId"=sid;
 if exists(select 1 from public."JoblyNotificationDevice" where "sessionId"=sid) then raise exception 'replaced session still bound'; end if;
 if not public.jobly_bind_notification_device(uid,sid2,fid) then raise exception 'session rebind failed'; end if;
 update public."UserDeviceSession" set "revokedAt"=now() where "authSessionId"=sid2;
 if exists(select 1 from public."JoblyNotificationDevice" where "sessionId"=sid2) then raise exception 'revoked device still bound'; end if;
end $verify$;
select 'JOBLY_NOTIFICATION_360_BILATERAL_REMINDERS_E2E_OK' as result;
