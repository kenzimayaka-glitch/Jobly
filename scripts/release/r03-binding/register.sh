#!/usr/bin/env bash
set -euo pipefail
umask 077
pkg=com.jobly.android
result=$(mktemp)
cleanup() {
  grep -E '^R03_STAGE (GET_PREFERENCES|PATCH_PREFERENCES|POST_DEVICE|DELETE_DEVICE|SECOND_ACCOUNT)$' "$RUNNER_TEMP/r03.private" || true
  adb reverse --remove tcp:18779 >/dev/null 2>&1 || true
  adb uninstall "$pkg.test" >/dev/null || true
  adb uninstall "$pkg" >/dev/null || true
  rm -f "$result"
}
trap cleanup EXIT
adb shell pm path com.google.android.gms | grep -q '^package:'
adb shell pm path com.android.vending | grep -q '^package:'
adb install apps/android/app/build/outputs/apk/debug/app-debug.apk >/dev/null
adb install apps/android/app/build/outputs/apk/androidTest/debug/app-debug-androidTest.apk >/dev/null
adb reverse tcp:18779 tcp:18779 >/dev/null
adb shell pm grant "$pkg" android.permission.POST_NOTIFICATIONS
adb shell am instrument -w -r -e class "$pkg.JoblyFcmBindingTest" \
  "$pkg.test/androidx.test.runner.AndroidJUnitRunner" >"$result" 2>&1
# Never print instrumentation exceptions, logcat, FIDs or Firebase responses.
for step in FIREBASE_OPT_IN_ONLY GOTRUE_SESSION PREFERENCES_REREAD REGISTERED_WITH_FCM SESSION_BINDING_ISOLATED DEVICE_REVOKED FCM_UNREGISTERED INSTALLATION_DELETED; do
  grep -q "^INSTRUMENTATION_STATUS: jobly_check=$step" "$result" || { echo "::error::Missing stage $step"; exit 1; }
  echo "Verified $step"
done
grep -q 'OK (1 test)' "$result"
if grep -qE 'FAILURES!!!|shortMsg=|INSTRUMENTATION_FAILED|INSTRUMENTATION_STATUS_CODE: -[1234]' "$result"; then exit 1; fi
curl -fs --max-time 15 http://127.0.0.1:18779/result | jq -e '.ok == true' >/dev/null
echo "Verified GoTrue owner binding, cross-account isolation, preferences, revocation, empty delivery queue and Firebase cleanup."
