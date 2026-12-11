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
# Screenshots contain synthetic data from NativeCareerWaveQualificationTest only.
visual="${RUNNER_TEMP:-/tmp}/jobly-career-visual"
mkdir -p "$visual"
adb pull /data/local/tmp/jobly-career-visual/. "$visual/" || true
if [ "$rc" -eq 0 ]; then
  for page in gps gap readiness radar journey; do
    for view in fr-light en-dark-large; do
      test -s "$visual/$page-$view.png" || { echo "::error::Missing fixture visual proof: $page-$view"; rc=1; }
    done
  done
  for name in readiness-evidence journey-evidence; do
    test -s "$visual/$name.png" || { echo "::error::Missing detail proof: $name"; rc=1; }
  done
  printf 'commit=%s\nfixture_only=true\nphysical_device=false\nhosted_e2e=false\nvisual_review=PENDING\n' "${GITHUB_SHA:-local}" > "$visual/provenance.txt"
fi
exit "$rc"
