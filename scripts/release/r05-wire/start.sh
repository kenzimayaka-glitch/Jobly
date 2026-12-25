#!/usr/bin/env bash
set -euo pipefail
[[ "$GITHUB_ACTIONS" == true && "$RUNNER_ENVIRONMENT" == github-hosted ]]
src=scripts/release/fullstack
sed '/^node scripts\/release\/fullstack\/bootstrap.mjs cases/,$d' "$src/start.sh" >"$RUNNER_TEMP/start-wire.sh"
source "$RUNNER_TEMP/start-wire.sh"
dir=scripts/release/r05-wire
sed '/^const common=/,$d' "$src/bootstrap.mjs" >"$dir/wire.mjs"
cat "$dir/server.inc.mjs" >>"$dir/wire.mjs"
node --check "$dir/wire.mjs"
nohup node "$dir/wire.mjs" android </dev/null >"$RUNNER_TEMP/r05.log" 2>&1 &
echo $! >"$RUNNER_TEMP/r05.pid"
curl --cacert "$RUNNER_TEMP/wire.pem" --max-time 3 -fs --retry-all-errors --retry 15 --retry-delay 1 https://127.0.0.1:18777/ready >/dev/null
