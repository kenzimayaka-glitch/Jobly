#!/usr/bin/env bash
set -euo pipefail
# Reuse the same isolated Supabase setup and client adapters, not the CV scenarios.
[[ "$GITHUB_ACTIONS" == true && "$RUNNER_ENVIRONMENT" == github-hosted ]]
src=scripts/release/fullstack
dir=scripts/release/profile
sed '/^node scripts\/release\/fullstack\/bootstrap.mjs bucket/,$d' "$src/start.sh" >"$RUNNER_TEMP/isolated-pg.sh"
source "$RUNNER_TEMP/isolated-pg.sh"
dir=scripts/release/profile
pg <<'SQL'
alter table public."User"
 add "profilePhotoStoragePath" text,
 add "profilePhotoVisibility" text not null default 'PRIVATE',
 add "profilePhotoConsentAt" timestamptz,
 add "updatedAt" timestamptz not null default now();
notify pgrst,'reload schema';
SQL
sleep 2
sed -e '/^const {getAuthUser}/,$d' -e '/^const bucket=/,/^}/d' -e 's/"node:net","node:crypto"/"node:net","node:crypto","sharp"/' "$src/bootstrap.mjs" >"$dir/check.mjs"
cat "$dir/cases.inc.mjs" >>"$dir/check.mjs"
node "$dir/check.mjs" cases
