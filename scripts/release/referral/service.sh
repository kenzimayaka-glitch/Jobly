#!/usr/bin/env bash
set -euo pipefail
[[ "$GITHUB_ACTIONS" == true && "$RUNNER_ENVIRONMENT" == github-hosted && "$GITHUB_REPOSITORY" == kenzimayaka-glitch/Jobly ]]
# Keep R01's project lifecycle, internal network, TypeScript SDK, private socket
# and loopback forwarder. Run only this bridge and its own SQL assertions.
python3 - <<'PY'
import os
from pathlib import Path
release=Path("scripts/release")
private=Path(os.environ["RUNNER_TEMP"])
def change(src,old,new):
    if src.count(old)!=1:
        raise SystemExit("R01 source changed; review the J091 adapter")
    return src.replace(old,new)
loader=(release/"r01/signup.test.mjs").read_text()
loader=change(loader,'path.startsWith(root+"/app/api/auth/")',
    'path.startsWith(root+"/app/api/auth/") || ["me","partner/native-referral","partner/commissions"].some(p=>path===root+"/app/api/"+p+"/route.ts")')
loader=change(loader,'const to = admin ?', '''if(admin && !["GET","HEAD"].includes(req.method)) {
      const path=from.pathname.slice(prefix.length);
      if (!["/User","/Profile","/rpc/consume_jobly_rate_limit","/rpc/register_jobly_device_session"].includes(path)
          && !(seeding && path==="/Partner")) {
        unexpectedWrite=true;
        throw Error("Unexpected write in referral test");
      }
    }
    const to = admin ?''')
(private/"referral-loader.mjs").write_text(loader)
service=(release/"connected-signup/service.sh").read_text()
service=change(service,'-f scripts/release/r01/compose.yaml','-f scripts/release/r01/compose.yaml -f scripts/release/referral/overlay.yaml')
service=change(service,'scripts/release/r01/signup.test.mjs','"$RUNNER_TEMP/referral-loader.mjs"')
service=change(service,'scripts/release/connected-signup/bridge.inc.mjs','scripts/release/referral/bridge.inc.mjs')
before,marker,after=service.partition("  sed -n '/^# Independent persisted evidence")
if not marker or '  source "$dir/evidence.sh"' not in after:
    raise SystemExit("R01 evidence section not found")
service=before+'''  "${stack[@]}" exec -T db psql -X -U postgres -d jobly -v ON_ERROR_STOP=1 <scripts/release/referral/evidence.sql'''+after.split('  source "$dir/evidence.sh"',1)[1]
(private/"referral-service.sh").write_text(service)
PY
exec bash "$RUNNER_TEMP/referral-service.sh" "$1"
