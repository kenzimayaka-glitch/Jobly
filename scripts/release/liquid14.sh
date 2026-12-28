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
  adb shell settings put global airplane_mode_on 1
  adb shell am broadcast -a android.intent.action.AIRPLANE_MODE --ez state true
  adb emu gsm data off
  adb shell svc wifi disable || echo 'Waiting for offline state'
  adb shell svc data disable || echo 'Waiting for offline state'
  for turn in {1..60}; do
    if ((turn%5 == 0)); then adb shell svc wifi disable || true; adb shell svc data disable || true; fi
    adb shell dumpsys connectivity > "$RUNNER_TEMP/net"
    if grep -Ei "Active default network: (none|null|-1)" "$RUNNER_TEMP/net"; then break; fi
    sleep 1
  done
  grep -Ei "Active default network: (none|null|-1)" "$RUNNER_TEMP/net"
fi
adb shell settings get secure default_input_method

pkg=com.jobly.android
for kind in baseline current; do
  adb shell settings put global animator_duration_scale 0
  adb install -r -t "$RUNNER_TEMP/$kind.apk"
  adb install -r -t "$RUNNER_TEMP/$kind-test.apk"
  if [[ "$1" == 26 ]]; then
    sleep 4
    if adb shell dumpsys window windows | grep -F 'Application Error: com.android.statementservice}' >/dev/null; then adb shell input keyevent KEYCODE_BACK; sleep 2; fi
  fi
  run(){
    adb shell am instrument -w -r -e edition "$kind" -e class "$pkg.${2:-LiquidTest}#$1" "$pkg.test/androidx.test.runner.AndroidJUnitRunner" > "$RUNNER_TEMP/proof"
    echo "CASE $kind $1"
    grep -E '(^INSTRUMENTATION_STATUS: stack=|^java.lang.|LiquidTest.kt:|^INSTRUMENTATION_RESULT: shortMsg=|^OK )' "$RUNNER_TEMP/proof" | cut -c1-215 || true
    grep -Eq '^OK \(1 tests?\)' "$RUNNER_TEMP/proof" || failed=1
  }
  failed=${failed:-0}
  sleep 2
  run stable
  run lateIntent Return14Test
  if [[ $kind == current ]]; then
    adb shell settings put global animator_duration_scale 1
    sleep 2
    run french
    run english
    run arabicLarge
    run timing
    run closedBrowser Return14Test
    run accessAfterCancel Return14Test
    adb shell settings put secure show_ime_with_hard_keyboard 1
    sleep 2
    run reverseAndType
  fi
  mkdir "$kind"
  adb exec-out run-as "$pkg" tar cf - files/motion > "$RUNNER_TEMP/$kind.tar"
  tar xf "$RUNNER_TEMP/$kind.tar" --strip-components=2 -C "$kind"
  adb shell run-as "$pkg" rm -r files/motion
done
python3 scripts/release/liquid14.py
test "$failed" = 0
