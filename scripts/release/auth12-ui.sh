set -euo pipefail
test "$(adb shell getprop ro.kernel.qemu | tr -d '\r')" = 1
adb shell wm size 1080x2160
adb shell wm density 480
adb shell input keyevent KEYCODE_WAKEUP
adb shell wm dismiss-keyguard
adb shell svc wifi disable
adb shell svc data disable
adb install -r -t apps/android/app/build/outputs/apk/debug/app-debug.apk
adb install -r -t apps/android/app/build/outputs/apk/androidTest/debug/app-debug-androidTest.apk
pkg=com.jobly.android
adb shell am instrument -w -r -e class "$pkg.Auth12Test,$pkg.GoogleSession12Test,$pkg.EnrolmentRecoveryTest,$pkg.NativeRecoveryFlowTest" "$pkg.test/androidx.test.runner.AndroidJUnitRunner" > "$RUNNER_TEMP/proof"
grep -E '(^INSTRUMENTATION_STATUS: (test=|current=|numtests=)|^OK |^Tests run|^INSTRUMENTATION_STATUS_CODE:|Auth12Test.kt:|GoogleSession12Test.kt:)' "$RUNNER_TEMP/proof" | cut -c1-140
for f in fr en ar large wide join; do
  if adb shell run-as "$pkg" test -e files/$f.jpg; then
    adb exec-out run-as "$pkg" cat files/$f.jpg > "$RUNNER_TEMP/$f.jpg"
    test "$(stat -c%s "$RUNNER_TEMP/$f.jpg")" -gt 2048
    base64 -w 2500 "$RUNNER_TEMP/$f.jpg" | sed "s/^/SCREEN-$f /"
  fi
done
grep -E '^OK \([0-9]+ tests\)' "$RUNNER_TEMP/proof"
