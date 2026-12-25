#!/usr/bin/env bash
set -euo pipefail
umask 077
pkg=com.jobly.android
result=$(mktemp)
cleanup() {
  adb uninstall "$pkg.test" >/dev/null || true
  adb uninstall "$pkg" >/dev/null || true
  rm -f "$result"
}
trap cleanup EXIT
adb shell pm path com.google.android.gms | grep -q '^package:'
adb shell pm path com.android.vending | grep -q '^package:'
adb install apps/android/app/build/outputs/apk/debug/app-debug.apk
adb install apps/android/app/build/outputs/apk/androidTest/debug/app-debug-androidTest.apk
adb shell pm grant "$pkg" android.permission.POST_NOTIFICATIONS
adb shell am instrument -w -r -e class "$pkg.JoblyRegistrationOnlyTest" \
  "$pkg.test/androidx.test.runner.AndroidJUnitRunner" >"$result" 2>&1
# Never print instrumentation exceptions, logcat, FIDs or Firebase responses.
grep -oE '^INSTRUMENTATION_STATUS: jobly_check=[A-Z0-9_]+' "$result" || true
for step in FIREBASE_OPT_IN_ONLY REGISTERED_WITH_FCM BINDING_FIXTURE_OK FCM_UNREGISTERED INSTALLATION_DELETED; do
  grep -q "^INSTRUMENTATION_STATUS: jobly_check=$step" "$result"
done
grep -q 'OK (1 test)' "$result"
if grep -qE 'FAILURES!!!|shortMsg=|INSTRUMENTATION_FAILED|INSTRUMENTATION_STATUS_CODE: -[1234]' "$result"; then exit 1; fi
echo "Inscription et désinscription FCM réelles, puis suppression de l’installation. Liaison au compte simulée. Aucun envoi."
