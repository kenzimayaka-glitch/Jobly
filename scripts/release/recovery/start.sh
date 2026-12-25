#!/usr/bin/env bash
set -euo pipefail
[[ "$GITHUB_ACTIONS" == true && "$RUNNER_ENVIRONMENT" == github-hosted ]]
src=scripts/release/fullstack
export JOBLY_RECOVERY_TEST_DIR="$PWD/scripts/release/recovery"
sed -e '/^node scripts\/release\/fullstack\/bootstrap.mjs bucket/,$d' \
 -e '/^ supabase start /i\ source "$JOBLY_RECOVERY_TEST_DIR/mail.sh"' \
 "$src/start.sh" >"$RUNNER_TEMP/isolated-recovery.sh"
source "$RUNNER_TEMP/isolated-recovery.sh"
dir="$JOBLY_RECOVERY_TEST_DIR"
# A sibling of the runner's GoTrue serves only the recovery email. This keeps
# the same disposable PG17, issuer and mailbox while fixing the SMTP template.
source "$dir/template-server.sh"
pg <<'SQL'
alter table public."User" add "username" text;
notify pgrst,'reload schema';
SQL
sleep 2
# Reuse the runner's restricted SDK. Only the external password exposure range is synthetic.
sed -e '/^const {getAuthUser}/,$d' -e '/^const offlineRange=/d' \
 -e '/^  return fetch(req,/i\  if (req.method==="POST" \&\& new URL(req.url).pathname==="/auth/v1/recover") return recoveryEmail(req);' "$src/bootstrap.mjs" >"$dir/check.mjs"
cat "$dir/cases.inc.mjs" >>"$dir/check.mjs"
node "$dir/check.mjs" cases
