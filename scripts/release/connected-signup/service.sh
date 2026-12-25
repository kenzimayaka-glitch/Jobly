#!/usr/bin/env bash
set -euo pipefail
[[ "$GITHUB_ACTIONS" == true && "$RUNNER_ENVIRONMENT" == github-hosted ]]
project="jobly-signup-${GITHUB_RUN_ID:?}-${GITHUB_RUN_ATTEMPT:?}"
stack=(docker compose --env-file /dev/null -f scripts/release/r01/compose.yaml -p "$project")
dir="$RUNNER_TEMP/auth-ci"
case "$1" in
 start)
  mkdir -m 700 "$dir"
  sed '/^async function request(/,$d' scripts/release/r01/signup.test.mjs >"$dir/auth.mjs"
  cat scripts/release/connected-signup/bridge.inc.mjs >>"$dir/auth.mjs"
  "${stack[@]}" pull --quiet
  "${stack[@]}" up -d db mailbox template auth rest
  [[ "$(docker network inspect "${project}_default" --format '{{.Internal}}')" == true ]]
  cid=$("${stack[@]}" run --no-deps -d --user "$(id -u):$(id -g)" -v "$dir:/bridge" -v "$dir/auth.mjs:/jobly/auth.mjs:ro" verify node /jobly/auth.mjs)
  for i in {1..70}; do
    if [[ -S "$dir/identity.sock" && -w "$dir/identity.sock" ]]; then break; fi
    if [[ "$(docker inspect -f '{{.State.Running}}' "$cid")" != true ]]; then break; fi
    sleep 1
  done
  if [[ ! -S "$dir/identity.sock" || ! -w "$dir/identity.sock" ]]; then
    docker logs "$cid" 2>&1 | grep -Ei "SyntaxError|ERR_|TypeError|Timed out waiting for|EACCES|ENOENT" | head -10 || :
    echo "::error::Registration bridge did not create its private socket"; exit 1
  fi
  nohup node --input-type=module -e '
   import net from "node:net";
   net.createServer(s=>{
    const t=net.createConnection(process.argv[1]);
    t.on("error",()=>s.destroy());s.on("error",()=>t.destroy());
    s.pipe(t);t.pipe(s);
   }).listen(18776,"127.0.0.1");
  ' "$dir/identity.sock" </dev/null >/dev/null 2>&1 &
  echo $! >"$dir/pid"
  curl -fs --max-time 5 --retry 45 --retry-all-errors --retry-delay 1 http://127.0.0.1:18776/health >/dev/null
  ;;
 check)
  curl -fsS http://127.0.0.1:18776/result | jq -e '.ok==true'
  sed -n '/^# Independent persisted evidence/,$p' scripts/release/jobly-r01-auth.sh >"$dir/evidence.sh"
  grep -q 'R01 verified in temporary PostgreSQL' "$dir/evidence.sh"
  source "$dir/evidence.sh"
  ;;
 stop)
  if [[ -f "$dir/pid" ]]; then kill "$(cat "$dir/pid")" || true; fi
  "${stack[@]}" down --volumes --remove-orphans --timeout 5
  ;;
 *) exit 2 ;;
esac
