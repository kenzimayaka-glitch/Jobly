begin;
-- No client can enumerate devices, preferences of another user, or send push.
create table if not exists public."JoblyNotificationPreference" (
 "userId" text primary key references public."User"("id") on delete cascade,
 "settings" jsonb not null default '{}'::jsonb, "updatedAt" timestamptz not null default now()
);
do $$ begin
 if exists(select 1 from information_schema.columns where table_schema='public' and table_name='User' and column_name='notificationsEnabled') then
 execute 'insert into public."JoblyNotificationPreference"("userId","settings") select id, jsonb_build_object(''push'',false,''matching'',false) from public."User" where "notificationsEnabled"=false on conflict do nothing';
 end if;
end $$;
create table if not exists public."JoblyNotificationDevice" (
 "fid" text primary key check ("fid" ~ '^[A-Za-z0-9_-]{22}$'),
 "userId" text not null references public."User"("id") on delete cascade,
 "sessionId" uuid not null, -- authSessionId can change on legitimate reauthentication; validate and revoke explicitly
 "updatedAt" timestamptz not null default now()
);
create index if not exists jobly_notification_devices_owner on public."JoblyNotificationDevice"("userId","sessionId");
create table if not exists public."JoblyPushDelivery" (
 "notificationId" uuid not null references public."Notification"("id") on delete cascade,
 "fid" text not null, "userId" text not null, "sessionId" uuid not null, "notificationType" text not null,
 "state" text not null default 'pending' check ("state" in ('pending','sending','sent','skipped','failed')),
 "attempts" int not null default 0 check ("attempts" between 0 and 6),
 "availableAt" timestamptz not null default now(), "lease" uuid,
 "createdAt" timestamptz not null default now(), "sentAt" timestamptz,
 primary key ("notificationId","fid")
);
create index if not exists jobly_push_due on public."JoblyPushDelivery"("state","availableAt");
create table if not exists public."JoblyMatchScan" (
 "kind" text not null check ("kind" in ('profile_recruiter','profile_discovery','recruiter','discovery')),
 "entityId" text not null, "revision" uuid not null default gen_random_uuid(),
 "cursor" text not null default '', "availableAt" timestamptz not null default now(),
 "updatedAt" timestamptz not null default now(), "lease" uuid,
 primary key ("kind","entityId")
);
create index if not exists jobly_match_scan_due on public."JoblyMatchScan"("availableAt","updatedAt");
do $$ declare t text; begin
 foreach t in array array['JoblyNotificationPreference','JoblyNotificationDevice','JoblyPushDelivery','JoblyMatchScan'] loop
   execute format('alter table public.%I enable row level security',t);
   execute format('revoke all on public.%I from public, anon, authenticated',t);
   execute format('grant select, insert, update, delete on public.%I to service_role',t);
 end loop;
end $$;
create or replace function public.jobly_patch_notification_preferences(p_user text,p_patch jsonb)
returns jsonb language plpgsql security invoker set search_path=public,pg_catalog as $$
declare result jsonb; begin
 if jsonb_typeof(p_patch) <> 'object' or exists(select 1 from jsonb_each(p_patch) x where x.key not in ('push','matching','applications','recruitment','messages','support','billing','security','events','community','jia','updates','other') or jsonb_typeof(x.value)<>'boolean') then
   raise exception 'Invalid preferences';
 end if;
 insert into public."JoblyNotificationPreference"("userId","settings") values(p_user,p_patch)
 on conflict("userId") do update set "settings"="JoblyNotificationPreference"."settings"||excluded."settings","updatedAt"=now()
 returning "settings" into result; return result;
end $$;
create or replace function public.jobly_bind_notification_device(p_user text,p_session uuid,p_fid text)
returns boolean language plpgsql security invoker set search_path=public,pg_catalog as $$
begin
 if p_fid !~ '^[A-Za-z0-9_-]{22}$' or not exists(
  select 1 from public."UserDeviceSession" where "userId"=p_user and "authSessionId"=p_session and "revokedAt" is null
 ) then return false; end if;
 delete from public."JoblyNotificationDevice" where "userId"=p_user and "sessionId"=p_session and "fid"<>p_fid;
 insert into public."JoblyNotificationDevice"("fid","userId","sessionId")
 values(p_fid,p_user,p_session)
 on conflict("fid") do update set "userId"=excluded."userId","sessionId"=excluded."sessionId","updatedAt"=now();
 return true;
end $$;
create or replace function public.jobly_enqueue_push()
returns trigger language plpgsql security definer set search_path=public,pg_catalog as $$
begin
 if new."channels"->>'push'='true' or new.type in ('NEW_APPLICATION','APPLICATION_VIEWED','INTERVIEW','OFFER','REJECTED','JOBLY_EVENT','JOBLY_EVENT_PARTNER_OPPORTUNITY','COMMUNITY_CREATED','COMMUNITY_MODERATION') then
   insert into public."JoblyPushDelivery"("notificationId","fid","userId","sessionId","notificationType")
   select new.id,d.fid,d."userId",d."sessionId",new.type
   from public."JoblyNotificationDevice" d
   join public."UserDeviceSession" s on s."authSessionId"=d."sessionId" and s."userId"=d."userId" and s."revokedAt" is null
   join public."JoblyNotificationPreference" p on p."userId"=d."userId" and p.settings->>'push'='true'
   where d."userId"=new."userId"::text
   on conflict do nothing;
 end if;
 return new;
end $$;
drop trigger if exists jobly_notifications_push on public."Notification";
create trigger jobly_notifications_push after insert on public."Notification" for each row execute function public.jobly_enqueue_push();
-- Claim only leased bounded work. A stale worker cannot overwrite a newer lease.
create or replace function public.jobly_claim_push(p_limit int default 30)
returns setof public."JoblyPushDelivery" language sql security invoker set search_path=public,pg_catalog as $$
 with selected as (
  select "notificationId","fid" from public."JoblyPushDelivery"
  where state in ('pending','sending') and "availableAt"<=now() and attempts<6
    and "createdAt">now()-interval '1 day'
  order by "availableAt","notificationId","fid" limit greatest(1,least(p_limit,50)) for update skip locked
 ) update public."JoblyPushDelivery" d set state='sending',attempts=attempts+1,lease=gen_random_uuid(),"availableAt"=now()+interval '3 minutes'
 from selected s where d."notificationId"=s."notificationId" and d.fid=s.fid returning d.*;
$$;
create or replace function public.jobly_claim_match_scans(p_limit int default 3)
returns setof public."JoblyMatchScan" language sql security invoker set search_path=public,pg_catalog as $$
 with selected as (select kind,"entityId" from public."JoblyMatchScan" where "availableAt"<=now() order by "updatedAt",kind,"entityId" limit greatest(1,least(p_limit,10)) for update skip locked)
 update public."JoblyMatchScan" q set lease=gen_random_uuid(),"availableAt"=now()+interval '3 minutes'
 from selected s where q.kind=s.kind and q."entityId"=s."entityId" returning q.*;
$$;
create or replace function public.jobly_enqueue_match_scan(p_kind text,p_id text)
returns void language sql security invoker set search_path=public,pg_catalog as $$
 insert into public."JoblyMatchScan"(kind,"entityId") values(p_kind,p_id)
 on conflict(kind,"entityId") do update set revision=gen_random_uuid(),cursor='',lease=null,"availableAt"=now(),"updatedAt"=now();
$$;
create or replace function public.jobly_match_changed()
returns trigger language plpgsql security definer set search_path=public,pg_catalog as $$
declare j jsonb; uid text; begin
 j=case when tg_op='DELETE' then to_jsonb(old) else to_jsonb(new) end;
 if tg_table_name='Job' then perform public.jobly_enqueue_match_scan('discovery',j->>'id');
 elsif tg_table_name='RecruiterJob' then perform public.jobly_enqueue_match_scan('recruiter',j->>'id');
 else
  uid=case when tg_table_name='User' then j->>'id' else j->>'userId' end;
  if uid is not null then
   perform public.jobly_enqueue_match_scan('profile_recruiter',uid);
   perform public.jobly_enqueue_match_scan('profile_discovery',uid);
  end if;
 end if;
 return case when tg_op='DELETE' then old else new end;
end $$;
drop trigger if exists jobly_match_job_changed on public."Job";
create trigger jobly_match_job_changed after insert or update of title,description,"countryCode","isActive","contractType","remoteMode","minExperienceYears",deadline,"languageRequirements" on public."Job" for each row execute function public.jobly_match_changed();
drop trigger if exists jobly_match_recruiter_job_changed on public."RecruiterJob";
create trigger jobly_match_recruiter_job_changed after insert or update of title,description,"countryCode",status,"applicationReady",contract,"remoteMode","minExperienceYears",tags,"languageRequirements" on public."RecruiterJob" for each row execute function public.jobly_match_changed();
drop trigger if exists jobly_match_profile_changed on public."Profile";
create trigger jobly_match_profile_changed after insert or update on public."Profile" for each row execute function public.jobly_match_changed();
drop trigger if exists jobly_match_skill_changed on public."Skill";
create trigger jobly_match_skill_changed after insert or update or delete on public."Skill" for each row execute function public.jobly_match_changed();
drop trigger if exists jobly_match_experience_changed on public."Experience";
create trigger jobly_match_experience_changed after insert or update or delete on public."Experience" for each row execute function public.jobly_match_changed();
drop trigger if exists jobly_match_education_changed on public."Education";
create trigger jobly_match_education_changed after insert or update or delete on public."Education" for each row execute function public.jobly_match_changed();
drop trigger if exists jobly_match_user_changed on public."User";
create trigger jobly_match_user_changed after update of country,"preferredLanguages","englishLevel" on public."User" for each row execute function public.jobly_match_changed();
-- Backfill bounded queue; no notifications are created by the migration itself.
insert into public."JoblyMatchScan"(kind,"entityId") select k,p."userId" from public."Profile" p
 join public."User" u on u.id=p."userId" cross join (values ('profile_recruiter'),('profile_discovery')) kinds(k)
 where u.role::text='TALENT' on conflict do nothing;
-- Match and event notification identities are separate from existing producers; atomic dedup.
create unique index if not exists jobly_notification_new_event_unique
 on public."Notification"("userId",type,"entityId")
 where type in ('MATCH90_TALENT','MATCH90_RECRUITER','JOBLY360_BILLING_STATUS','JOBLY360_SUPPORT_REPLY','JOBLY360_SECURITY_DEVICE','JOBLY360_INTERVIEW_REMINDER','JOBLY360_APPLICATION_DEADLINE','JOBLY360_BILLING_REMINDER') and "entityId" is not null;
create or replace function public.jobly_new_notice(p_recipient text,p_type text,p_entity text,p_title text,p_body text,p_link text,p_payload jsonb default '{}'::jsonb,p_locale text default 'fr')
returns boolean language plpgsql security invoker set search_path=public,pg_catalog as $$
declare inserted int; begin
 if p_recipient !~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$' or not exists (select 1 from public."User" where id=p_recipient) then return false; end if;
 if p_type in ('MATCH90_TALENT','MATCH90_RECRUITER') and exists(select 1 from public."JoblyNotificationPreference" p where p."userId"=p_recipient and p.settings->>'matching'='false') then return false; end if;
 insert into public."Notification"("userId",type,"entityId",title,body,link,"actionPayload",locale,channels)
 values(p_recipient::uuid,p_type,p_entity,p_title,p_body,p_link,p_payload,p_locale,'{"inApp":true,"push":true,"email":false}'::jsonb)
 on conflict do nothing;
 get diagnostics inserted=row_count; return inserted=1;
end $$;
create or replace function public.jobly_match_notice(p_recipient text,p_type text,p_entity text,p_title text,p_body text,p_link text,p_payload jsonb,p_locale text)
returns boolean language plpgsql security invoker set search_path=public,pg_catalog as $$
declare talent text; offer uuid; src text; begin
 if p_type not in ('MATCH90_TALENT','MATCH90_RECRUITER') or coalesce(p_payload->>'score','') !~ '^(9[0-9]|100)$' or p_payload->>'confidence' is distinct from '100' then return false; end if;
 if coalesce(p_payload->>'offerId','') !~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$' then return false; end if;
 offer=(p_payload->>'offerId')::uuid; src=p_payload->>'source';
 talent=case when p_type='MATCH90_TALENT' then p_recipient else p_payload->>'talentId' end;
 if coalesce(talent,'') !~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$' then return false; end if;
 if not exists(select 1 from public."User" u where u.id=talent and u.role::text='TALENT') then return false; end if;
 if src='recruiter' then
  if not exists(select 1 from public."RecruiterJob" r where r.id=offer and r.status::text='published' and r."applicationReady" and r."recruiterUserId"::text<>talent and (p_type='MATCH90_TALENT' or r."recruiterUserId"::text=p_recipient)) then return false; end if;
  if exists(select 1 from public."Application" a where a."recruiterJobId"=offer and a."userId"=talent::uuid) then return false; end if;
  if p_type='MATCH90_RECRUITER' and not exists(select 1 from public."Profile" p where p."userId"=talent and p."publicDiscoverable" is true) then return false; end if;
 elsif src='discovery' and p_type='MATCH90_TALENT' then
  if not exists(select 1 from public."Job" j where j.id=offer and j."isActive" and (j.deadline is null or j.deadline>=now())) then return false; end if;
  if exists(select 1 from public."Application" a where a."jobId"=offer and a."userId"=talent::uuid) then return false; end if;
 else return false;
 end if;
 if p_entity is distinct from ('MATCH90:'||src||':'||offer::text||':'||talent) then return false; end if;
 return public.jobly_new_notice(p_recipient,p_type,p_entity,p_title,p_body,p_link,p_payload,p_locale);
end $$;
-- Only active, still-relevant account events; dedup includes the authoritative scheduled timestamp.
create or replace function public.jobly_due_notification_reminders(p_limit int default 40)
returns jsonb language plpgsql security invoker set search_path=public,pg_catalog as $$
declare row record; count_interviews int:=0; count_deadlines int:=0; count_billing int:=0;
 cap int:=greatest(1,least(coalesce(p_limit,40),80)); begin
 for row in
   with due as (
    select a."userId"::text as uid,a.id,a."interviewAt" as date_at,
     'interview:'||a.id||':'||extract(epoch from a."interviewAt")::bigint||':'||
       case when a."interviewAt"<=now()+interval '1 hour' then '1h' else '24h' end as entity,
     case when a."interviewAt"<=now()+interval '1 hour' then '1h' else '24h' end as horizon
    from public."Application" a where a.status::text='INTERVIEW' and a."interviewAt">now() and a."interviewAt"<=now()+interval '24 hours'
   ) select d.* from due d where not exists(select 1 from public."Notification" n where n."userId"::text=d.uid and n.type='JOBLY360_INTERVIEW_REMINDER' and n."entityId"=d.entity)
   order by date_at limit cap
 loop
  if public.jobly_new_notice(row.uid,'JOBLY360_INTERVIEW_REMINDER',row.entity,'Rappel entretien',
    case when row.horizon='1h' then 'Votre entretien est prévu dans moins d’une heure.' else 'Votre entretien approche. Pensez à vous préparer.' end,
    '/candidatures',jsonb_build_object('applicationId',row.id,'interviewAt',row.date_at,'horizon',row.horizon)) then count_interviews=count_interviews+1; end if;
 end loop;
 for row in
  with due as (
   select a."userId"::text as uid,a.id,j.id as jobid,j.deadline,
     'deadline:'||a.id||':'||extract(epoch from j.deadline)::bigint as entity
   from public."Application" a join public."Job" j on j.id=a."jobId"
   where a.status::text in ('DISCOVERED','PREPARED','USER_REVIEW') and j."isActive" and j.deadline>now() and j.deadline<=now()+interval '48 hours'
  ) select d.* from due d where not exists(select 1 from public."Notification" n where n."userId"::text=d.uid and n.type='JOBLY360_APPLICATION_DEADLINE' and n."entityId"=d.entity)
  order by deadline limit cap
 loop
  if public.jobly_new_notice(row.uid,'JOBLY360_APPLICATION_DEADLINE',row.entity,'Clôture prochaine d’une offre',
   'Une offre enregistrée arrive à échéance. Consultez-la avant de décider de postuler.',
   '/jobs/'||row.jobid||'?source=discovery',jsonb_build_object('offerId',row.jobid,'applicationId',row.id,'deadline',row.deadline)) then count_deadlines=count_deadlines+1; end if;
 end loop;
 for row in
  with due as (
   select s."userId"::text as uid,s.id,s."currentPeriodEnd" as date_at,
    'billing:'||s.id||':'||extract(epoch from s."currentPeriodEnd")::bigint as entity
   from public."Subscription" s where s.status in ('ACTIVE','TRIAL') and s."currentPeriodEnd">now() and s."currentPeriodEnd"<=now()+interval '72 hours'
  ) select d.* from due d where not exists(select 1 from public."Notification" n where n."userId"::text=d.uid and n.type='JOBLY360_BILLING_REMINDER' and n."entityId"=d.entity)
  order by date_at limit cap
 loop
  if public.jobly_new_notice(row.uid,'JOBLY360_BILLING_REMINDER',row.entity,'Échéance de votre abonnement',
   'Votre abonnement arrive à échéance. Vérifiez les options de renouvellement dans Jobly.','/abonnement',jsonb_build_object('subscriptionId',row.id,'periodEnd',row.date_at)) then count_billing=count_billing+1; end if;
 end loop;
 return jsonb_build_object('interviews',count_interviews,'deadlines',count_deadlines,'billing',count_billing);
end $$;
-- Existing deployed application_notifications_trigger is authoritative and is not replaced.
create or replace function public.jobly_billing_notification()
returns trigger language plpgsql security definer set search_path=public,pg_catalog as $$
begin
 if tg_op='UPDATE' and new.status is not distinct from old.status then return new; end if;
 if new.status in ('ACTIVE','EXPIRED','CANCELED','CANCELLED') then
 perform public.jobly_new_notice(new."userId"::text,'JOBLY360_BILLING_STATUS','subscription:'||new.id||':'||new.status||':'||coalesce(new."currentPeriodEnd"::text,''),'Votre abonnement Jobly','Le statut de votre abonnement a changé.','/abonnement');
 end if; return new;
end $$;
drop trigger if exists jobly_billing_notification on public."Subscription";
create trigger jobly_billing_notification after insert or update of status on public."Subscription" for each row execute function public.jobly_billing_notification();
create or replace function public.jobly_support_notification()
returns trigger language plpgsql security definer set search_path=public,pg_catalog as $$
declare requester text; begin
 if new."authorRole"::text='ADMIN' and new."isInternal" is false then
 select "requesterUserId"::text into requester from public."AdminSupportTicket" where id=new."ticketId";
 if requester is not null then perform public.jobly_new_notice(requester,'JOBLY360_SUPPORT_REPLY','support:'||new.id,'Réponse du support Jobly','Une réponse à votre demande est disponible.','/support'); end if;
 end if; return new;
end $$;
drop trigger if exists jobly_support_notification on public."AdminSupportTicketMessage";
create trigger jobly_support_notification after insert on public."AdminSupportTicketMessage" for each row execute function public.jobly_support_notification();
create or replace function public.jobly_security_notification()
returns trigger language plpgsql security definer set search_path=public,pg_catalog as $$
begin
 if tg_op='INSERT' then perform public.jobly_new_notice(new."userId",'JOBLY360_SECURITY_DEVICE','device:'||new."authSessionId",'Sécurité Jobly','Une nouvelle session a été ouverte. Vérifiez vos appareils connectés.','/settings');
 elsif tg_op='DELETE' then
 delete from public."JoblyNotificationDevice" where "sessionId"=old."authSessionId"; return old;
 elsif new."authSessionId" is distinct from old."authSessionId" or (new."revokedAt" is not null and old."revokedAt" is null) then
 delete from public."JoblyNotificationDevice" where "sessionId"=old."authSessionId";
 end if; return new;
end $$;
drop trigger if exists jobly_security_notification on public."UserDeviceSession";
create trigger jobly_security_notification after insert or update of "revokedAt","authSessionId" or delete on public."UserDeviceSession" for each row execute function public.jobly_security_notification();
-- Service-only RPC and trigger helpers; no anonymous or authenticated execution.
do $$ declare f regprocedure; begin
 for f in select p.oid::regprocedure from pg_proc p join pg_namespace n on n.oid=p.pronamespace
 where n.nspname='public' and p.proname in ('jobly_patch_notification_preferences','jobly_bind_notification_device','jobly_enqueue_push','jobly_claim_push','jobly_claim_match_scans','jobly_enqueue_match_scan','jobly_match_changed','jobly_new_notice','jobly_match_notice','jobly_due_notification_reminders','jobly_billing_notification','jobly_support_notification','jobly_security_notification') loop
 execute format('revoke execute on function %s from public, anon, authenticated',f);
 execute format('grant execute on function %s to service_role',f);
 end loop;
end $$;
commit;
