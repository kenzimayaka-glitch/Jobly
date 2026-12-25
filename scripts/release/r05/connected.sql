-- Only used in the isolated R05 runner.
do $$ begin
 if current_database() <> 'jobly_r02_ci' or inet_server_addr() is not null then raise exception 'Requires disposable R05 DB'; end if;
end $$;
create role ci_rest login noinherit password 'demo-internal';
grant service_role to ci_rest;
alter table public."User" add "authUserId" uuid unique not null default gen_random_uuid(),
  add "cvOriginalFileName" text, add "cvOriginalUploadedAt" timestamptz;
insert into public."User"(id,role) values (gen_random_uuid()::text,'TALENT'),(gen_random_uuid()::text,'RECRUITER'),(gen_random_uuid()::text,'RECRUITER');
update public."User" set "cvOriginalFileName"='CV-QA.pdf', "cvOriginalStoragePath"="authUserId"::text||'/'||gen_random_uuid()::text||'.pdf',
 "cvOriginalUploadedAt"=now() where role='TALENT';
insert into public."RecruiterJob"("recruiterUserId",title,description,status,"applicationProfile")
 select id::uuid,'Analyste QA','Contrat mobile de test','published','{"channel":"JOBLY","adapterKey":"JOBLY_ATS_CV_ONLY"}' from public."User" where role='RECRUITER' order by id limit 1;
