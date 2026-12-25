#!/usr/bin/env bash
set -euo pipefail
umask 077
[[ "$GITHUB_ACTIONS" == true && "$RUNNER_ENVIRONMENT" == github-hosted && "$GITHUB_REPOSITORY" == kenzimayaka-glitch/Jobly ]]
src=scripts/release/fullstack
sed '/^node scripts\/release\/fullstack\/bootstrap.mjs bucket/,$d' "$src/start.sh" >"$RUNNER_TEMP/r03-setup.sh"
source "$RUNNER_TEMP/r03-setup.sh"
dir=scripts/release/r03-binding
migration=supabase/migrations/20261224162659_jobly_notifications_360.sql
# Original DDL, RLS, binding and preference routines, followed by the original privilege block.
# The enqueue routine, dispatch helpers, triggers and scheduler are deliberately never installed.
grep -q '^create or replace function public.jobly_enqueue_push()' "$migration"
grep -q '^-- Service-only RPC and trigger helpers' "$migration"
{
  sed '/^create or replace function public.jobly_enqueue_push()/,$d' "$migration"
  sed -n '/^-- Service-only RPC and trigger helpers/,$p' "$migration"
  echo
  echo "notify pgrst,'reload schema';"
} | pg
pg <<'SQL'
do $$ begin
 if to_regprocedure('public.jobly_bind_notification_device(text,uuid,text)') is null
    or to_regprocedure('public.jobly_patch_notification_preferences(text,jsonb)') is null
    or to_regprocedure('public.jobly_enqueue_push()') is not null
    or exists (select 1 from public."JoblyPushDelivery")
 then raise exception 'Unexpected CI notification setup'; end if;
end $$;
SQL
sleep 2
sed -e '/^const {getAuthUser}/,$d' -e '/^const bucket=/,/^}/d' \
  -e 's#path.startsWith(root+"/app/api/auth/")#path.startsWith(root+"/app/api/notifications/") || path===root+"/supabase/functions/_shared/job-freshness.ts"#' \
  "$src/bootstrap.mjs" >"$dir/server.mjs"
cat "$dir/binding.inc.mjs" >>"$dir/server.mjs"
nohup node "$dir/server.mjs" android </dev/null >"$RUNNER_TEMP/r03.private" 2>&1 &
echo $! >"$RUNNER_TEMP/r03.pid"
for n in {1..25}; do
  if curl -fs --max-time 2 http://127.0.0.1:18779/ready >/dev/null; then
    echo "Isolated GoTrue, PostgreSQL, device and preference routes ready"
    exit 0
  fi
  kill -0 "$(cat "$RUNNER_TEMP/r03.pid")" 2>/dev/null || break
  sleep 1
done
grep -E '^R03_STAGE (LOADER|AUTH|PRIVATE_ROUTES|PATCH_REFUSED|SERVER)$' "$RUNNER_TEMP/r03.private" || true
echo "::error::R03 disposable API did not become ready"
exit 1
