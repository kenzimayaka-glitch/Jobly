-- Disposable rehearsal on JOBLY-E2E only, using its existing test fixtures inside the transaction.
-- Apply once on a reviewed target after qualification. Keep both API switches off during installation.
-- No user fixtures, no data backfill. Transaction aborts if any object already exists.
begin;
create schema jobly_release_probe;
grant usage on schema jobly_release_probe to service_role;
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
create table jobly_release_probe.jobly_detail_views (
  offer uuid not null references public."RecruiterJob"(id) on delete cascade,
  viewer text not null references public."User"(id) on delete cascade,
  bucket bigint not null,
  seen_at timestamptz not null default now(),
  primary key (offer,viewer,bucket)
);
create table jobly_release_probe.jobly_direct_receipts (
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
create index jobly_views_by_viewer on jobly_release_probe.jobly_detail_views(viewer);
create index jobly_receipts_by_candidate on jobly_release_probe.jobly_direct_receipts(candidate_account);
create index jobly_receipts_by_recruiter on jobly_release_probe.jobly_direct_receipts(recruiter_account);
alter table jobly_release_probe.jobly_detail_views enable row level security;
alter table jobly_release_probe.jobly_direct_receipts enable row level security;
revoke all on jobly_release_probe.jobly_detail_views, jobly_release_probe.jobly_direct_receipts from public, anon, authenticated;
revoke all on jobly_release_probe.jobly_detail_views, jobly_release_probe.jobly_direct_receipts from service_role;
grant select,insert on jobly_release_probe.jobly_detail_views, jobly_release_probe.jobly_direct_receipts to service_role;

create function jobly_release_probe.jobly_android_offer(actor uuid, offer_id uuid, operation text,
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
      into prior,receipt from public."Application" a left join jobly_release_probe.jobly_direct_receipts r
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
    insert into jobly_release_probe.jobly_detail_views(offer,viewer,bucket)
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
  insert into jobly_release_probe.jobly_direct_receipts(application,recruiter,candidate_account,version,document)
    values(candidate_id,job."recruiterUserId",actor::text,cv_path,decode(pdf,'base64'));
  return jsonb_build_object('state','RECEIVED','reference',candidate_id,'submittedAt',now());
end $$;
revoke all on function jobly_release_probe.jobly_android_offer(uuid,uuid,text,text,text,text,integer,uuid) from public,anon,authenticated;
grant execute on function jobly_release_probe.jobly_android_offer(uuid,uuid,text,text,text,text,integer,uuid) to service_role;
create function jobly_release_probe.jobly_view_counts(owner_id uuid) returns table(offer_id uuid, views bigint)
language sql stable security invoker set search_path=pg_catalog,pg_temp as $$
 select j.id,count(v.offer) from public."RecruiterJob" j
 left join jobly_release_probe.jobly_detail_views v on v.offer=j.id
 where j."recruiterUserId"=owner_id group by j.id
$$;
revoke all on function jobly_release_probe.jobly_view_counts(uuid) from public, anon, authenticated;
grant execute on function jobly_release_probe.jobly_view_counts(uuid) to service_role;


set local role service_role;
do $test$
declare
 cv_pdf constant text:='JVBERi0xLjMKJZOMi54gUmVwb3J0TGFiIEdlbmVyYXRlZCBQREYgZG9jdW1lbnQgKG9wZW5zb3VyY2UpCjEgMCBvYmoKPDwKL0YxIDIgMCBSCj4+CmVuZG9iagoyIDAgb2JqCjw8Ci9CYXNlRm9udCAvSGVsdmV0aWNhIC9FbmNvZGluZyAvV2luQW5zaUVuY29kaW5nIC9OYW1lIC9GMSAvU3VidHlwZSAvVHlwZTEgL1R5cGUgL0ZvbnQKPj4KZW5kb2JqCjMgMCBvYmoKPDwKL0NvbnRlbnRzIDcgMCBSIC9NZWRpYUJveCBbIDAgMCA1OTUuMjc1NiA4NDEuODg5OCBdIC9QYXJlbnQgNiAwIFIgL1Jlc291cmNlcyA8PAovRm9udCAxIDAgUiAvUHJvY1NldCBbIC9QREYgL1RleHQgL0ltYWdlQiAvSW1hZ2VDIC9JbWFnZUkgXQo+PiAvUm90YXRlIDAgL1RyYW5zIDw8Cgo+PiAKICAvVHlwZSAvUGFnZQo+PgplbmRvYmoKNCAwIG9iago8PAovUGFnZU1vZGUgL1VzZU5vbmUgL1BhZ2VzIDYgMCBSIC9UeXBlIC9DYXRhbG9nCj4+CmVuZG9iago1IDAgb2JqCjw8Ci9BdXRob3IgKGFub255bW91cykgL0NyZWF0aW9uRGF0ZSAoRDoyMDAwMDEwMTAwMDAwMCswMCcwMCcpIC9DcmVhdG9yIChhbm9ueW1vdXMpIC9LZXl3b3JkcyAoKSAvTW9kRGF0ZSAoRDoyMDAwMDEwMTAwMDAwMCswMCcwMCcpIC9Qcm9kdWNlciAoUmVwb3J0TGFiIFBERiBMaWJyYXJ5IC0gXChvcGVuc291cmNlXCkpIAogIC9TdWJqZWN0ICh1bnNwZWNpZmllZCkgL1RpdGxlIChKb2JseSBRQSAtIENWIGZpY3RpZikgL1RyYXBwZWQgL0ZhbHNlCj4+CmVuZG9iago2IDAgb2JqCjw8Ci9Db3VudCAxIC9LaWRzIFsgMyAwIFIgXSAvVHlwZSAvUGFnZXMKPj4KZW5kb2JqCjcgMCBvYmoKPDwKL0ZpbHRlciBbIC9BU0NJSTg1RGVjb2RlIC9GbGF0ZURlY29kZSBdIC9MZW5ndGggMjA0Cj4+CnN0cmVhbQpHYXJvOl8kWWNaJ0xoYkZgRWNNSDM/aClfOVBSTGFLKGZCLDRDUSpwJlNMXDMpbXIqR0VUJkslbWk4SnEmZ0hKbUJdKTsyP05gYihDKkJsZyMuaWJlOzxaIV5bN0YsaSN0U1BwRmlWTV47Lj5IYDJIJVpOXkJURidHXW5ORkhAZSZpSSIjMm1dNjBdIi5gWExRQl1SSjQ0bVUzbSlFQ25HcyIhWS87LURfXUJARidtTmlWaUQxLDVaVzNmYEFAbVJyL3ElR3Uualk1fj5lbmRzdHJlYW0KZW5kb2JqCnhyZWYKMCA4CjAwMDAwMDAwMDAgNjU1MzUgZiAKMDAwMDAwMDA2MSAwMDAwMCBuIAowMDAwMDAwMDkyIDAwMDAwIG4gCjAwMDAwMDAxOTkgMDAwMDAgbiAKMDAwMDAwMDQwMiAwMDAwMCBuIAowMDAwMDAwNDcwIDAwMDAwIG4gCjAwMDAwMDA3NDMgMDAwMDAgbiAKMDAwMDAwMDgwMiAwMDAwMCBuIAp0cmFpbGVyCjw8Ci9JRCAKWzxlZjFkMDk5Nzg4NjQxY2VhNjAxZjRiZTdmMGU4MWEyYT48ZWYxZDA5OTc4ODY0MWNlYTYwMWY0YmU3ZjBlODFhMmE+XQolIFJlcG9ydExhYiBnZW5lcmF0ZWQgUERGIGRvY3VtZW50IC0tIGRpZ2VzdCAob3BlbnNvdXJjZSkKCi9JbmZvIDUgMCBSCi9Sb290IDQgMCBSCi9TaXplIDgKPj4Kc3RhcnR4cmVmCjEwOTYKJSVFT0YK';
 second_owner uuid:=gen_random_uuid();
 t uuid:=gen_random_uuid(); r uuid:=gen_random_uuid(); j uuid:=gen_random_uuid(); a uuid:=gen_random_uuid(); other_job uuid:=gen_random_uuid(); other_actor uuid:=gen_random_uuid(); rev text; result jsonb;
begin
 insert into public."User"(id,role,"cvOriginalStoragePath") values(t::text,'TALENT','qa-only.pdf'),(r::text,'RECRUITER',null);
 insert into public."RecruiterJob"(id,"recruiterUserId",title,description,status,"applicationReady","applicationProfile") values(j,r,'QA transaction','Test','published',true,'{"channel":"JOBLY","adapterKey":"JOBLY_ATS_CV_ONLY"}') returning "updatedAt"::text into rev;
 insert into public."User"(id,role) values(second_owner::text,'RECRUITER');
 if exists(select from jobly_release_probe.jobly_view_counts(second_owner) where offer_id=j) then raise exception 'other recruiter visibility'; end if;
 if jobly_release_probe.jobly_android_offer(r,j,'render',rev,null,null,0,a)->>'state' is distinct from 'FORBIDDEN' then raise exception 'wrong role'; end if;
 if jobly_release_probe.jobly_android_offer(t,j,'render','2020-01-01',null,null,0,a)->>'state' is distinct from 'STALE' then raise exception 'revision'; end if;
 if jobly_release_probe.jobly_android_offer(t,j,'apply',rev,'other.pdf',cv_pdf,1,a)->>'state' is distinct from 'INELIGIBLE' then raise exception 'wrong file'; end if;
 if jobly_release_probe.jobly_android_offer(t,j,'apply',rev,'qa-only.pdf',cv_pdf,0,a)->>'state' is distinct from 'INELIGIBLE' then raise exception 'zero allowance'; end if;
 if jobly_release_probe.jobly_android_offer(t,j,'apply',rev,'qa-only.pdf','bad',1,a)->>'state' is distinct from 'INELIGIBLE' then raise exception 'invalid pdf header'; end if;
 if exists(select from jobly_release_probe.jobly_detail_views where offer=j) or exists(select from public."Application" where "recruiterJobId"=j) then raise exception 'premature write'; end if;
 if (select views from jobly_release_probe.jobly_view_counts(r) where offer_id=j) is distinct from 0 then raise exception 'initial zero'; end if;
 update public."RecruiterJob" set "createdAt"=now()-interval '61 days' where id=j returning "updatedAt"::text into rev;
 if jobly_release_probe.jobly_android_offer(t,j,'apply',rev,'qa-only.pdf',cv_pdf,1,a)->>'state' is distinct from 'STALE' then raise exception 'expired'; end if;
 update public."RecruiterJob" set "createdAt"=now(),"applicationReady"=false where id=j returning "updatedAt"::text into rev;
 if jobly_release_probe.jobly_android_offer(t,j,'apply',rev,'qa-only.pdf',cv_pdf,1,a)->>'state' is distinct from 'INELIGIBLE' then raise exception 'not ready'; end if;
 update public."RecruiterJob" set "applicationReady"=true,"applicationProfile"='{"channel":"JOBLY","adapterKey":"JOBLY_ATS_CV_ONLY","letter":true}' where id=j returning "updatedAt"::text into rev;
 if jobly_release_probe.jobly_android_offer(t,j,'apply',rev,'qa-only.pdf',cv_pdf,1,a)->>'state' is distinct from 'INELIGIBLE' then raise exception 'letter required'; end if;
 update public."RecruiterJob" set "applicationProfile"='{"channel":"JOBLY","adapterKey":"JOBLY_ATS_CV_ONLY"}' where id=j returning "updatedAt"::text into rev;
 update public."RecruiterJob" set status='closed' where id=j returning "updatedAt"::text into rev;
 if jobly_release_probe.jobly_android_offer(t,j,'apply',rev,'qa-only.pdf',cv_pdf,1,a)->>'state' is distinct from 'STALE' then raise exception 'closed job'; end if;
 update public."RecruiterJob" set status='published' where id=j returning "updatedAt"::text into rev;
 for i in 1..2 loop
 result:=jobly_release_probe.jobly_android_offer(t,j,'render',rev,null,null,0,a); if result->>'state' is distinct from 'RECORDED' then raise exception 'render %',result; end if;
 end loop;
 if (select views from jobly_release_probe.jobly_view_counts(r) where offer_id=j) is distinct from 1 then raise exception 'view count'; end if;
 if exists(select from jobly_release_probe.jobly_view_counts(t) where offer_id=j) then raise exception 'visibility'; end if;
 for i in 1..2 loop
 result:=jobly_release_probe.jobly_android_offer(t,j,'apply',rev,'qa-only.pdf',cv_pdf,1,a);
 if result->>'reference' is distinct from a::text then raise exception 'receipt %',result; end if;
 end loop;
 if (select count(*) from public."Application" where "recruiterJobId"=j and "userId"=t and status='SUBMITTED')<>1 then raise exception 'duplicates'; end if;
 if jobly_release_probe.jobly_android_offer(t,j,'apply',rev,'qa-only.pdf',cv_pdf,1,gen_random_uuid())->>'reference' is distinct from a::text then raise exception 'retry with new request id'; end if;
 if (select count(*) from jobly_release_probe.jobly_direct_receipts where application=a)<>1 then raise exception 'receipt count'; end if;
 if not exists(select from public."Application" app join public."RecruiterJob" job on job.id=app."recruiterJobId" join jobly_release_probe.jobly_direct_receipts rec on rec.application=app.id where app.id=a and app."userId"=t and job."recruiterUserId"=r and rec.recruiter=r and rec.document=decode(cv_pdf,'base64') and rec.sent_at is not null) then raise exception 'receipt not associated'; end if;
 update public."Application" set "viewedAt"=now() where id=a;
 if (select views from jobly_release_probe.jobly_view_counts(r) where offer_id=j) is distinct from 1 then raise exception 'application view polluted metric'; end if;
 insert into public."User"(id,role,"cvOriginalStoragePath") values(other_actor::text,'TALENT','qa-second.pdf');
 if jobly_release_probe.jobly_android_offer(other_actor,j,'render',rev,null,null,0,gen_random_uuid())->>'state' is distinct from 'RECORDED' then raise exception 'second actor'; end if;
 if (select views from jobly_release_probe.jobly_view_counts(r) where offer_id=j) is distinct from 2 then raise exception 'different actors'; end if;
 if jobly_release_probe.jobly_android_offer(other_actor,j,'apply',rev,'qa-only.pdf',cv_pdf,1,gen_random_uuid())->>'state' is distinct from 'INELIGIBLE' then raise exception 'other receipt or file'; end if;
 insert into public."RecruiterJob"(id,"recruiterUserId",title,description,status,"applicationReady","applicationProfile") values(other_job,r,'QA second job','Test','published',true,'{"channel":"JOBLY","adapterKey":"JOBLY_ATS_CV_ONLY"}') returning "updatedAt"::text into rev;
 begin
   result:=jobly_release_probe.jobly_android_offer(t,other_job,'apply',rev,'qa-only.pdf',cv_pdf,1,gen_random_uuid());
   raise exception 'quota bypassed %',result;
 exception when others then
   if position('QUOTA_EXCEEDED' in sqlerrm)=0 then raise; end if;
 end;
 if exists(select from public."Application" where "recruiterJobId"=other_job) then raise exception 'quota side effect'; end if;
 if (select views from jobly_release_probe.jobly_view_counts(r) where offer_id=other_job) is distinct from 0 then raise exception 'cross offer view'; end if;
 -- Seed one previous interval, keeping the current interval untouched.
 insert into jobly_release_probe.jobly_detail_views(offer,viewer,bucket,seen_at) values(j,t,floor(extract(epoch from now())/1800)::bigint-1,now()-interval '30 minutes');
 if (select views from jobly_release_probe.jobly_view_counts(r) where offer_id=j) is distinct from 3 then raise exception 'previous interval'; end if;
 if exists(select from jobly_release_probe.jobly_view_counts(second_owner) where offer_id=j) then raise exception 'leaked counts'; end if;
 if exists(select from jobly_release_probe.jobly_direct_receipts where application=a and recruiter=second_owner) then raise exception 'leaked receipt'; end if;
 if has_function_privilege('authenticated','jobly_release_probe.jobly_view_counts(uuid)','execute') or
    has_table_privilege('anon','jobly_release_probe.jobly_direct_receipts','select') or
    has_table_privilege('authenticated','jobly_release_probe.jobly_direct_receipts','select') then raise exception 'unexpected direct privileges'; end if;
end $test$;
select 'OK' as qa;
rollback;
