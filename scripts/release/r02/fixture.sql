-- PostgreSQL 17 only. Disposable container, no network, synthetic rows.
-- Minimal relations for the offers protocol, based on schema metadata from
-- 2026-12-25. No Auth, Storage API, PostgREST, scheduler, or outbound messages.
-- Service role / client grants model the Supabase access boundary.
do $guard$
begin
 if current_database() <> 'jobly_r02_ci' or inet_server_addr() is not null
 then raise exception 'R02 fixture requires the disposable local socket'; end if;
end $guard$;
create role anon nologin;
create role authenticated nologin;
create role service_role nologin bypassrls;
alter default privileges in schema public grant all on tables to anon, authenticated, service_role;
alter default privileges in schema public grant execute on functions to anon, authenticated, service_role;
create schema storage;
create table storage.buckets(id text primary key, public boolean not null);
insert into storage.buckets values ('talent-cvs',false);
create type public."ApplicationStatus" as enum ('DISCOVERED','PREPARED','USER_REVIEW','SUBMITTING','SUBMITTED','ACKNOWLEDGED','INTERVIEW','OFFER','REJECTED','WITHDRAWN');
create type public."RecruiterJobStatus" as enum ('draft','published','closed');
create type public."UserRole" as enum ('TALENT','RECRUITER','PARTNER','ADMIN','SUPPORT','FINANCE','MODERATOR','ANALYST');

create table public."User" (
  id text primary key,
  role public."UserRole" not null default 'TALENT',
  email text,
  "cvOriginalStoragePath" text
);
create table public."RecruiterJob" (
  id uuid primary key default gen_random_uuid(),
  "recruiterUserId" uuid not null,
  title text not null,
  description text not null,
  status public."RecruiterJobStatus" not null default 'draft',
  "createdAt" timestamp(3) not null default current_timestamp,
  "updatedAt" timestamp(3) not null default current_timestamp,
  "applicationReady" boolean not null default true,
  "applicationProfile" jsonb not null default '{}'::jsonb
);
create table public."Application" (
  "id" uuid not null,
  "userId" uuid not null,
  "jobId" uuid,
  "recruiterJobId" uuid,
  "status" "ApplicationStatus" not null,
  "language" text not null,
  "cvUrl" text,
  "cvPhotoUrl" text,
  "letterText" text,
  "atsScore" integer,
  "submittedAt" timestamp with time zone,
  "proofUrl" text,
  "viewedAt" timestamp with time zone,
  "interviewAt" timestamp with time zone,
  "statusSource" text not null,
  "createdAt" timestamp with time zone not null,
  "updatedAt" timestamp with time zone not null,
  "sourceType" text not null,
  "sourceMessageId" text,
  "sourceEmail" text,
  "sourceCandidateName" text,
  "sourceThreadId" text,
  "sourceAttachmentId" text,
  "sourceFilename" text,
  "tailoredCvText" text,
  "batchId" uuid,
  "cvFileId" uuid,
  "coverLetterFileId" uuid,
  "readinessScoreAtApply" integer,
  "atsScoreAtApply" integer,
  "locale" text,
  "recruitment360Status" text,
  "salaryExpectation" integer,
  "salaryCurrency" text,
  "officialListingConsent" boolean not null,
  "officialListingDisplayName" text,
  "sourceRecruiterUserId" text,
  primary key (id),
  foreign key ("recruiterJobId") references public."RecruiterJob" (id) on delete cascade,
  check (("jobId" is null) <> ("recruiterJobId" is null)),
  check ("statusSource" in ('CANDIDATE', 'RECRUITER')),
  check ("atsScore" between 0 and 100),
  unique ("userId","recruiterJobId"),
  unique ("userId","jobId")
);
create table public."Notification" (
  id uuid primary key default gen_random_uuid(),
  "userId" uuid not null,
  type text not null,
  title text not null,
  body text not null,
  link text,
  "entityId" text
);
create table public."RecruitmentApplicationState" (
  "applicationId" uuid primary key references public."Application" on delete cascade,
  "currentState" text not null
);
alter table public."User" enable row level security;
alter table public."RecruiterJob" enable row level security;
alter table public."Application" enable row level security;
alter table public."Notification" enable row level security;
alter table public."RecruitmentApplicationState" enable row level security;
revoke all on all tables in schema public from public, anon, authenticated;

-- Captured quota implementation, including the advisory lock and seven-day window.
CREATE OR REPLACE FUNCTION public.create_application_with_quota(p_user_id uuid, p_weekly_limit integer, p_application jsonb)
 RETURNS "Application"
 LANGUAGE plpgsql
 SET search_path TO 'public'
AS $function$
declare
  v_used integer;
  v_app public."Application";
begin
  if p_weekly_limit < 0 then
    raise exception 'INVALID_QUOTA_LIMIT';
  end if;

  perform pg_advisory_xact_lock(hashtextextended(p_user_id::text, 0));

  select count(*)::integer
    into v_used
  from public."Application"
  where "userId" = p_user_id
    and status <> 'DISCOVERED'
    and "createdAt" >= now() - interval '7 days';

  if v_used >= p_weekly_limit then
    raise exception using
      errcode = 'P0001',
      message = 'APPLICATION_QUOTA_EXCEEDED';
  end if;

  insert into public."Application"
  select *
  from jsonb_populate_record(null::public."Application", p_application)
  returning * into v_app;

  return v_app;
end;
$function$;
revoke all on function public.create_application_with_quota(uuid,integer,jsonb) from public,anon,authenticated;
grant execute on function public.create_application_with_quota(uuid,integer,jsonb) to service_role;

-- Recruitment state transition on insert, as in the current schema.
CREATE OR REPLACE FUNCTION public.recruitment360_bootstrap_application()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
begin
  if new."recruiterJobId" is not null then
    insert into public."RecruitmentApplicationState" ("applicationId","currentState")
    values (
      new.id,
      case new.status::text
        when 'SUBMITTED' then 'SENT'
        when 'ACKNOWLEDGED' then 'RECEIVED'
        when 'INTERVIEW' then 'INTERVIEW'
        when 'OFFER' then 'OFFER'
        when 'REJECTED' then 'REJECTED'
        when 'WITHDRAWN' then 'WITHDRAWN'
        else 'REVIEW'
      end
    )
    on conflict ("applicationId") do nothing;

    update public."Application"
    set "recruitment360Status" = (
      select ras."currentState"
      from public."RecruitmentApplicationState" ras
      where ras."applicationId" = new.id
    )
    where id = new.id;
  end if;
  return new;
end;
$function$;
revoke all on function public.recruitment360_bootstrap_application() from public,anon,authenticated;
create trigger recruitment360_bootstrap_application after insert on public."Application"
  for each row execute function public.recruitment360_bootstrap_application();

-- Model the two notification branches exercised by this suite. The test does
-- not exercise production notification preferences or FCM delivery.
create function public.r02_record_notification() returns trigger language plpgsql
security invoker set search_path=pg_catalog,pg_temp as $fn$
begin
 if tg_op='INSERT' and new."recruiterJobId" is not null and new.status='SUBMITTED' then
   insert into public."Notification"("userId",type,title,body,"entityId")
   select "recruiterUserId",'NEW_APPLICATION','QA','Test',new.id::text
   from public."RecruiterJob" where id=new."recruiterJobId";
 elsif tg_op='UPDATE' and old."viewedAt" is null and new."viewedAt" is not null then
   insert into public."Notification"("userId",type,title,body,"entityId")
   values(new."userId",'APPLICATION_VIEWED','QA','Test',new.id::text);
 end if;
 return new;
end $fn$;
revoke all on function public.r02_record_notification() from public,anon,authenticated;
create trigger application_notifications_trigger after insert or update of status,"viewedAt","interviewAt"
  on public."Application" for each row execute function public.r02_record_notification();
