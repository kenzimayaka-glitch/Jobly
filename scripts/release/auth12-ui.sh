set -euo pipefail
test "$(adb shell getprop ro.kernel.qemu | tr -d '\r')" = 1
trap 'echo "Failure at $LINENO"' ERR
sleep 10
set -- "$(adb shell getprop ro.build.version.sdk | tr -d '\r')"
adb shell wm size 1080x2160
adb shell wm density 480
adb shell input keyevent KEYCODE_WAKEUP
adb shell wm dismiss-keyguard
adb shell input keyevent KEYCODE_WAKEUP
adb shell wm dismiss-keyguard
adb shell settings put secure show_ime_with_hard_keyboard 0
adb shell settings put system screen_off_timeout 1800000
if [[ "$1" == 35 ]]; then
  adb shell cmd connectivity airplane-mode enable
  adb shell svc wifi disable
  adb shell svc data disable
else
  adb emu gsm data off
  adb shell svc wifi disable || echo 'Waiting for offline state'
  adb shell svc data disable || echo 'Waiting for offline state'
  for turn in {1..25}; do
    adb shell dumpsys connectivity > "$RUNNER_TEMP/net"
    if grep -Ei "Active default network: (none|null|-1)" "$RUNNER_TEMP/net"; then break; fi
    sleep 1
  done
  grep -Ei "Active default network: (none|null|-1)" "$RUNNER_TEMP/net"
fi
adb shell settings get secure default_input_method

adb install -r -t apps/android/app/build/outputs/apk/debug/app-debug.apk
adb install -r -t apps/android/app/build/outputs/apk/androidTest/debug/app-debug-androidTest.apk
pkg=com.jobly.android
if [[ "$1" == 26 ]]; then
  sleep 5
  for i in 1 2; do
    if adb shell dumpsys window windows | grep -F 'Application Error: com.android.statementservice}' >/dev/null; then adb shell input keyevent KEYCODE_BACK; sleep 2; fi
  done
fi
adb shell am instrument -w -r -e class "$pkg.Auth12Test,$pkg.GoogleSession12Test,$pkg.EnrolmentRecoveryTest,$pkg.NativeRecoveryFlowTest" "$pkg.test/androidx.test.runner.AndroidJUnitRunner" > "$RUNNER_TEMP/proof"
grep -E '(^INSTRUMENTATION_STATUS: stack=|^java.lang.AssertionError|^java.lang.IllegalStateException)' "$RUNNER_TEMP/proof" | cut -c1-125 || true
grep -E '(^INSTRUMENTATION_STATUS: (test=|current=|numtests=)|^OK |^Tests run|^INSTRUMENTATION_STATUS_CODE:|Auth12Test.kt:|GoogleSession12Test.kt:)' "$RUNNER_TEMP/proof" | cut -c1-140
for f in fr en ar large wide join; do
  if adb shell run-as "$pkg" test -e files/$f.jpg; then
    adb exec-out run-as "$pkg" cat files/$f.jpg > "$RUNNER_TEMP/$f.jpg"
    test "$(stat -c%s "$RUNNER_TEMP/$f.jpg")" -gt 2048
    base64 -w 2500 "$RUNNER_TEMP/$f.jpg" | sed "s/^/SCREEN-$f /"
  fi
done
grep -E '^OK \([0-9]+ tests\)' "$RUNNER_TEMP/proof"
