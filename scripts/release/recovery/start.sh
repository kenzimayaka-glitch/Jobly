#!/usr/bin/env bash
set -euo pipefail
[[ "$GITHUB_ACTIONS" == true && "$RUNNER_ENVIRONMENT" == github-hosted ]]
src=scripts/release/fullstack
export JOBLY_RECOVERY_TEST_DIR="$PWD/scripts/release/recovery"
sed -e '/^node scripts\/release\/fullstack\/bootstrap.mjs bucket/,$d' \
 -e 's/,studio,postgres-meta,/,/' \
 -e '/^ supabase start /i\ source "$JOBLY_RECOVERY_TEST_DIR/mail.sh"' \
 "$src/start.sh" >"$RUNNER_TEMP/isolated-recovery.sh"
source "$RUNNER_TEMP/isolated-recovery.sh"
dir="$JOBLY_RECOVERY_TEST_DIR"
docker exec supabase_auth_jobly_ci env 2>/dev/null | cut -d= -f1 | grep -E '^GOTRUE_MAILER_(SUBJECTS|TEMPLATES)_RECOVERY
pg <<'SQL'
alter table public."User" add "username" text;
notify pgrst,'reload schema';
SQL
sleep 2
# Reuse the runner's restricted SDK. Only the external password exposure range is synthetic.
sed -e '/^const {getAuthUser}/,$d' -e '/^const offlineRange=/d' "$src/bootstrap.mjs" >"$dir/check.mjs"
cat "$dir/cases.inc.mjs" >>"$dir/check.mjs"
node "$dir/check.mjs" cases
 || true
pg <<'SQL'
alter table public."User" add "username" text;
notify pgrst,'reload schema';
SQL
sleep 2
# Reuse the runner's restricted SDK. Only the external password exposure range is synthetic.
sed -e '/^const {getAuthUser}/,$d' -e '/^const offlineRange=/d' "$src/bootstrap.mjs" >"$dir/check.mjs"
cat "$dir/cases.inc.mjs" >>"$dir/check.mjs"
node "$dir/check.mjs" cases
