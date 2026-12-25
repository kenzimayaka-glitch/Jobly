#!/usr/bin/env bash
set -euo pipefail
[[ "$GITHUB_ACTIONS" == true && "$RUNNER_ENVIRONMENT" == github-hosted && "$GITHUB_REPOSITORY" == kenzimayaka-glitch/Jobly ]]
# Reuse the publication schema but do not execute the existing API or R05 suites.
sed '/^# The isolated SDK/,$d' scripts/release/publication/start.sh >"$RUNNER_TEMP/publication-platform.sh"
grep -q 'create table public."RecruiterProfile"' "$RUNNER_TEMP/publication-platform.sh"
! grep -q '^node .*check.mjs' "$RUNNER_TEMP/publication-platform.sh" || exit 1
source "$RUNNER_TEMP/publication-platform.sh"
pg <<'SQL'
alter table public."User" add column if not exists country text;
notify pgrst,'reload schema';
SQL
sleep 2
dir=scripts/release/publication-wire
sed '/^const job=await read/,$d' scripts/release/fullstack/bootstrap.mjs >"$dir/wire.mjs"
sed '/^const draft=/,$d' scripts/release/publication/cases.inc.mjs >>"$dir/wire.mjs"
! grep -qE '^const (job=await read|draft=)' "$dir/wire.mjs" || exit 1
cat "$dir/server.inc.mjs" >>"$dir/wire.mjs"
node --check "$dir/wire.mjs"
nohup node "$dir/wire.mjs" android </dev/null >"$RUNNER_TEMP/publication.log" 2>&1 &
echo $! >"$RUNNER_TEMP/publication.pid"
curl --cacert "$RUNNER_TEMP/wire.pem" --max-time 4 -fs --retry-all-errors --retry 15 --retry-delay 1 https://127.0.0.1:18777/ready >/dev/null
