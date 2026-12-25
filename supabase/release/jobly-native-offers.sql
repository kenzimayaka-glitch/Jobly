-- Apply once on a reviewed target after qualification. Keep both API switches off during installation.
-- No user fixtures, no data backfill. Transaction aborts if any object already exists.
begin;
set local lock_timeout='4s';
set local statement_timeout='30s';
do $guard$
begin
 if to_regprocedure('public.create_application_with_quota(uuid,integer,jsonb)') is null
    or not exists(select 1 from storage.buckets where id='talent-cvs' and public=false)
 then raise exception 'Missing quota function or private CV bucket'; end if;
 if not exists(select 1 from pg_catalog.pg_roles where rolname='service_role' and rolbypassrls)
    or not has_function_privilege('service_role','public.create_application_with_quota(uuid,integer,jsonb)','EXECUTE')
 then raise exception 'Missing service role privileges'; end if;
end $guard$;
create table public.jobly_detail_views (
  offer uuid not null references public."RecruiterJob"(id) on delete cascade,
  viewer text not null references public."User"(id) on delete cascade,
  bucket bigint not null,
  seen_at timestamptz not null default now(),
  primary key (offer,viewer,bucket)
);
create table public.jobly_direct_receipts (
  application uuid primary key references public."Application"(id) on delete cascade,
  recruiter uuid not null,
  -- Application.userId and RecruiterJob.recruiterUserId are UUIDs without
  -- FKs to the text User.id. Delete this private snapshot with either account.
  candidate_account text not null references public."User"(id) on delete cascade,
  recruiter_account text generated always as (recruiter::text) stored references public."User"(id) on delete cascade,
  version text not null,
  document bytea not null check (octet_length(document) between 5 and 3145728),
  sent_at timestamptz not null default now()
);
create index jobly_views_by_viewer on public.jobly_detail_views(viewer);
create index jobly_receipts_by_candidate on public.jobly_direct_receipts(candidate_account);
create index jobly_receipts_by_recruiter on public.jobly_direct_receipts(recruiter_account);
alter table public.jobly_detail_views enable row level security;
alter table public.jobly_direct_receipts enable row level security;
revoke all on public.jobly_detail_views, public.jobly_direct_receipts from public, anon, authenticated;
revoke all on public.jobly_detail_views, public.jobly_direct_receipts from service_role;
grant select,insert on public.jobly_detail_views, public.jobly_direct_receipts to service_role;

create function public.jobly_android_offer(actor uuid, offer_id uuid, operation text,
  revision text, cv_path text, pdf text, weekly integer, candidate_id uuid)
returns jsonb language plpgsql security invoker set search_path = pg_catalog, pg_temp as $$
declare
  job public."RecruiterJob"%rowtype;
  talent public."User"%rowtype;
  receipt jsonb;
  prior text;
begin
  select * into talent from public."User" where id=actor::text and role='TALENT' for update;
  if not found then return jsonb_build_object('state','FORBIDDEN'); end if;
  select * into job from public."RecruiterJob" where id=offer_id for share;
  if not found or job."recruiterUserId"=actor then return jsonb_build_object('state','FORBIDDEN'); end if;
  if operation='apply' then
    select a.id,jsonb_build_object('state','RECEIVED','reference',a.id,'submittedAt',r.sent_at)
      into prior,receipt from public."Application" a left join public.jobly_direct_receipts r
      on r.application=a.id and r.candidate_account=actor::text and r.recruiter=job."recruiterUserId"
      where a."userId"=actor and a."recruiterJobId"=offer_id;
    if prior is not null then
      if receipt->>'submittedAt' is null then return jsonb_build_object('state','EXISTING'); end if;
      return receipt;
    end if;
  end if;
  if job.status<>'published' or job."createdAt" < now()-interval '60 days'
    or job."createdAt">clock_timestamp() or job."updatedAt" is distinct from revision::timestamp
    then return jsonb_build_object('state','STALE'); end if;
  if operation='render' then
    -- One authenticated actor per offer per fixed UTC half-hour.
    insert into public.jobly_detail_views(offer,viewer,bucket)
      values(offer_id,actor::text,floor(extract(epoch from now())/1800)::bigint) on conflict do nothing;
    return jsonb_build_object('state','RECORDED');
  end if;
  if operation is distinct from 'apply' or job."applicationReady" is not true
    or job."applicationProfile"::jsonb is distinct from '{"channel":"JOBLY","adapterKey":"JOBLY_ATS_CV_ONLY"}'::jsonb
    or cv_path is null or talent."cvOriginalStoragePath" is distinct from cv_path
    or weekly is null or weekly<1 or pdf is null or left(pdf,6)<>'JVBERi'
    then return jsonb_build_object('state','INELIGIBLE'); end if;
  perform public.create_application_with_quota(p_user_id=>actor,p_weekly_limit=>weekly,
    p_application=>jsonb_build_object('id',candidate_id,'userId',actor,'recruiterJobId',offer_id,
      'jobId',null,'language','fr','status','SUBMITTED','sourceType','JOBLY','officialListingConsent',false,'statusSource','CANDIDATE',
      'submittedAt',now(),'createdAt',now(),'updatedAt',now()));
  update public."Application" set status='SUBMITTED',"submittedAt"=now()
    where id=candidate_id and "userId"=actor and "recruiterJobId"=offer_id and "jobId" is null;
  if not found then raise exception 'APPLICATION_WRITE_NOT_CONFIRMED'; end if;
  insert into public.jobly_direct_receipts(application,recruiter,candidate_account,version,document)
    values(candidate_id,job."recruiterUserId",actor::text,cv_path,decode(pdf,'base64'));
  return jsonb_build_object('state','RECEIVED','reference',candidate_id,'submittedAt',now());
end $$;
revoke all on function public.jobly_android_offer(uuid,uuid,text,text,text,text,integer,uuid) from public,anon,authenticated;
grant execute on function public.jobly_android_offer(uuid,uuid,text,text,text,text,integer,uuid) to service_role;
create function public.jobly_view_counts(owner_id uuid) returns table(offer_id uuid, views bigint)
language sql stable security invoker set search_path=pg_catalog,pg_temp as $$
 select j.id,count(v.offer) from public."RecruiterJob" j
 left join public.jobly_detail_views v on v.offer=j.id
 where j."recruiterUserId"=owner_id group by j.id
$$;
revoke all on function public.jobly_view_counts(uuid) from public, anon, authenticated;
grant execute on function public.jobly_view_counts(uuid) to service_role;
commit;
