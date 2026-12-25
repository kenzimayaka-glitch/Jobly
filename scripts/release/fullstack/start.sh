#!/usr/bin/env bash
# This script never links the CLI to an existing project. All SQL is piped
# directly into the newly created disposable PG17 container, over a Unix socket.
set -euo pipefail
umask 077
[[ "$GITHUB_ACTIONS" == true && "$RUNNER_ENVIRONMENT" == github-hosted && "$GITHUB_REPOSITORY" == kenzimayaka-glitch/Jobly ]]
dir="$RUNNER_TEMP/jobly_ci"
mkdir "$dir"
(
 cd "$dir"
 supabase init
 sed -i -E 's/^project_id = .*/project_id = "jobly_ci"/;s/^major_version = .*/major_version = 17/' supabase/config.toml
 supabase start -x realtime,imgproxy,edge-runtime,studio,postgres-meta,logflare,vector,supavisor >start.log 2>&1 || {
   grep -Ei 'error|unhealthy|failed|denied|not found' start.log | grep -Eiv 'token|secret|key|password|bearer|postgres://' | tail -12 || :
   exit 1
 }
 supabase status -o env >services.env
)
pg(){ docker exec -i supabase_db_jobly_ci psql -X -qAt -U postgres -d postgres -v ON_ERROR_STOP=1; }
pg <<'SQL'
do $$ begin
 if current_database()<>'postgres' or inet_server_addr() is not null or
    current_setting('server_version_num')::int/10000 <> 17 or
    to_regclass('public."User"') is not null or exists(select from auth.users) or exists(select from storage.buckets)
 then raise exception 'Runner requires an empty PostgreSQL 17 container'; end if;
end $$;
alter default privileges in schema public grant all on tables to service_role;
alter default privileges in schema public grant execute on functions to service_role;
SQL
sed -n '/^create type public."ApplicationStatus"/,$p' scripts/release/r02/fixture.sql | pg
pg <<'SQL'
alter table public."User" add "authUserId" text unique not null,
 add "cvOriginalFileName" text, add "cvOriginalUploadedAt" timestamptz,
 add "firstName" text, add "lastName" text, add "displayName" text,
 add "profilePhotoUrl" text, add "pitchVideoUrl" text, add "pitchVideoDurationMs" integer;
SQL
for path in supabase/migrations/20261106*device_session*.sql; do pg <"$path"; done
sed -n '1,/^grant execute on function public.consume_jobly_rate_limit/p' supabase/migrations/20261106091500_jobly_security_core.sql | pg
node scripts/release/fullstack/bootstrap.mjs bucket
pg <supabase/release/jobly-native-offers.sql
echo "notify pgrst, 'reload schema';" | pg
sleep 2
node scripts/release/fullstack/bootstrap.mjs cases
pg <<'SQL'
truncate public."User", public."RecruiterJob", public."Application", public."Notification" cascade;
SQL
# Android runs against another offer and three fresh logins in this same instance.
nohup node scripts/release/fullstack/bootstrap.mjs android </dev/null >"$RUNNER_TEMP/r05.log" 2>&1 &
echo $! >"$RUNNER_TEMP/r05.pid"
curl --max-time 3 -fs --retry-all-errors --retry 15 --retry-delay 1 http://127.0.0.1:18777/session >/dev/null
