#!/usr/bin/env bash
set -euo pipefail
adb devices -l
trap 'adb logcat -d -t 500 || true' EXIT
# The emulator action executes its input line by line; keep control flow in this file.
# Retry dependency throttling only; never retry away an assertion failure.
log="${RUNNER_TEMP:-/tmp}/jobly-instrumentation.log"
rc=1
for attempt in 1 2 3; do
  if timeout 12m gradle -p apps/android --no-daemon --console=plain --max-workers=2 -PjoblyBaseUrl=https://jobly.test :app:connectedDebugAndroidTest --stacktrace > "$log" 2>&1; then
    cat "$log"
    rc=0
    break
  else
    rc=$?
    cat "$log"
  fi
  if [ "$attempt" -eq 3 ] || ! grep -Eq 'Received status code 429|HTTP[^[:digit:]]+429|429 Too Many Requests' "$log" || grep -Eq 'There (was|were) [0-9]+ failure|tests completed, [1-9][0-9]* failed|ComposeTimeoutException' "$log"; then
    break
  fi
  sleep $((attempt * 30))
done
exit "$rc"
