#!/usr/bin/env bash
set -euo pipefail
[[ "$GITHUB_ACTIONS" == true && "$RUNNER_ENVIRONMENT" == github-hosted && "$GITHUB_REPOSITORY" == kenzimayaka-glitch/Jobly ]]
dir=scripts/release/partner
project="jobly-partner-${GITHUB_RUN_ID:?}-${GITHUB_RUN_ATTEMPT:?}"
stack=(docker compose --env-file /dev/null -p "$project" -f scripts/release/r01/compose.yaml -f scripts/release/referral/overlay.yaml -f "$dir/overlay.yaml")
trap '"${stack[@]}" down --volumes --remove-orphans --timeout 3 >/dev/null' EXIT
# Download in parallel. No container runs with repository credentials.
"${stack[@]}" pull --quiet &
pull=$!
pnpm install --frozen-lockfile --ignore-scripts
wait "$pull"
"${stack[@]}" up -d db mailbox template auth rest
[[ "$(docker network inspect "${project}_default" --format '{{.Internal}}')" == true ]]
# Import the private R01 SDK and only the J091 OTP bootstrap. No registration or Android tests.
python3 - <<'PY'
from pathlib import Path
from os import environ
src=Path("scripts/release")
def prefix(file,marker):
    base,sep,_=(src/file).read_text().partition(marker)
    if not sep: raise SystemExit("Unexpected R01 or J091 source")
    return base
loader=prefix("r01/signup.test.mjs","async function request(")
assert loader.count('path.startsWith(root+"/app/api/auth/")')==1
loader=loader.replace('path.startsWith(root+"/app/api/auth/")',
    '["native-referral","commissions","profile","ba-onboarding"].some(p=>path===root+"/app/api/partner/"+p+"/route.ts")')
assert loader.count('const to = admin ?')==1
loader=loader.replace('const to = admin ?', '''if (admin && !["GET","HEAD"].includes(req.method)) {
      const p=from.pathname.slice(prefix.length);
      if (p==="/rpc/register_jobly_device_session" && req.method==="POST") sessionCalls++;
      else if (seeding && p==="/User" && req.method==="PATCH") bindings++;
      else if (!seeding && p==="/Partner" && req.method==="PATCH") edits++;
      else { unexpectedWrite=true; throw Error("Unexpected API mutation"); }
    }
    const to = admin ?''')
otp=prefix("referral/bridge.inc.mjs","  const id=randomUUID();")
assert "async function partner(label)" in otp and "session?.access_token" in otp
otp+='''
  const bound=await db.from("User").update({authUserId:user.id}).eq("email",email)
    .eq("username","JB-"+label).select("id").single();
  assert.ok(!bound.error && bound.data?.id);
  return session.access_token;
}
'''
(Path(environ["RUNNER_TEMP"])/"partner.mjs").write_text(loader+otp+(src/"partner/cases.inc.mjs").read_text())
PY
"${stack[@]}" run --rm --no-deps -T -v "$RUNNER_TEMP/partner.mjs:/jobly/partner.mjs:ro" verify node /jobly/partner.mjs
"${stack[@]}" exec -T db psql -X -U postgres -d jobly -v ON_ERROR_STOP=1 <"$dir/proof.sql"
