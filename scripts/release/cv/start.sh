#!/usr/bin/env bash
set -euo pipefail
[[ "$GITHUB_ACTIONS" == true && "$RUNNER_ENVIRONMENT" == github-hosted ]]
src=scripts/release/fullstack
sed '/^node scripts\/release\/fullstack\/bootstrap.mjs bucket/q' "$src/start.sh" >"$RUNNER_TEMP/isolated-cv.sh"
source "$RUNNER_TEMP/isolated-cv.sh"
dir=scripts/release/cv
pg <<'SQL'
alter table public."User"
 add "username" text, add "cvOriginalPageCount" integer,
 add "updatedAt" timestamptz not null default now();
notify pgrst,'reload schema';
SQL
sleep 2
# Before the outgoing metadata PATCH, optionally complete a second writer's operation.
# Both writes and every read go through the real isolated SDK and service containers.
sed -e '/^const {getAuthUser}/,$d' \
 -e 's/fetch:(input,init)=>/fetch:async(input,init)=>/' \
 -e 's|root+"/app/api/auth/"|root+"/app/api/talent/cv/original/"|' \
 -e '/^  return fetch(req,/i\  if (req.method==="PATCH" \&\& new URL(req.url).pathname==="/rest/v1/User" \&\& beforePatch) { const run=beforePatch; beforePatch=null; await run(); }' \
 "$src/bootstrap.mjs" >"$dir/check.mjs"
cat "$dir/cases.inc.mjs" >>"$dir/check.mjs"
node "$dir/check.mjs" cases
