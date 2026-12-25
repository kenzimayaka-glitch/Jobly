#!/usr/bin/env bash
set -euo pipefail
umask 077
result=$(mktemp)
pkg=com.jobly.android
cleanup() {
  adb reverse --remove tcp:18776 >/dev/null 2>&1 || true
  adb uninstall "$pkg.test" >/dev/null || true
  adb uninstall "$pkg" >/dev/null || true
  rm -f "$result"
}
trap cleanup EXIT
adb shell cmd connectivity airplane-mode enable
adb shell svc wifi disable
adb shell svc data disable
adb install apps/android/app/build/outputs/apk/debug/app-debug.apk >/dev/null
adb install apps/android/app/build/outputs/apk/androidTest/debug/app-debug-androidTest.apk >/dev/null
adb reverse tcp:18776 tcp:18776 >/dev/null
adb shell am instrument -w -r -e class "$pkg.JoblyReferralConnectedTest#officialLinkAndCodeSurviveNewSessions" \
  "$pkg.test/androidx.test.runner.AndroidJUnitRunner" >"$result" 2>&1
for stage in OFFICIAL_LINK_AND_CODE LINK_CONFIRMED CODE_CONFIRMED SUBSTITUTION_REFUSED UNKNOWN_CODE_REFUSED DISTINCT_TALENT_SESSIONS NO_COMMISSION; do
  if ! grep -q "^INSTRUMENTATION_STATUS: jobly_check=$stage" "$result"; then
    grep -oE 'JoblyReferralConnectedTest.kt:[0-9]+' "$result" | head -n 4 || true
    echo "::error::Missing J091 stage $stage"; exit 1
  fi
  echo "Verified $stage"
done
grep -q 'OK (1 test)' "$result"
if grep -qE 'FAILURES!!!|shortMsg=|INSTRUMENTATION_FAILED|INSTRUMENTATION_STATUS_CODE: -[1234]' "$result"; then exit 1; fi
