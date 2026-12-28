#!/bin/bash
set -euo pipefail
[[ "$RUNNER_ENVIRONMENT" == github-hosted && "$GITHUB_REPOSITORY" == kenzimayaka-glitch/Jobly ]]
[[ "$(adb get-serialno)" == emulator-5554 ]]
[[ "$(adb shell getprop ro.kernel.qemu | tr -d '\r')" == 1 ]]
[[ "$(adb shell getprop ro.build.version.sdk | tr -d '\r')" == "$1" ]]
trap 'echo "observer failed at line $LINENO"' ERR
sleep 8
adb shell input keyevent KEYCODE_WAKEUP
adb shell wm dismiss-keyguard
adb shell settings put secure show_ime_with_hard_keyboard 1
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
adb install --no-incremental "$RUNNER_TEMP/Jobly.apk"
adb install --no-incremental "$RUNNER_TEMP/observer.apk"
adb shell am start -W -n org.jobly.imeprobe/.Seed >/dev/null
sleep 6
adb shell am start -W -n com.jobly.android/.JoblyDeskActivity >/dev/null
sleep 4
adb shell pidof com.jobly.android || echo 'process missing'
adb shell dumpsys window windows | grep -E 'mCurrentFocus=|mFocusedApp=' | cut -c1-140 || true
adb logcat -b crash -d -v raw | grep -E '^(Process: com.jobly|[a-z.]+[A-Za-z]+(Error|Exception):|Caused by: )' | cut -d: -f1-2 | tail -12 || true
echo 'Running isolated observer'
timeout 420 adb shell am instrument -w -r org.jobly.imeprobe/.Probe | tee "$RUNNER_TEMP/result" | grep --line-buffered -E '^(INSTRUMENTATION_STATUS: probe=|INSTRUMENTATION_RESULT: probe=|INSTRUMENTATION_CODE:|INSTRUMENTATION_FAILED)'
grep -q 'INSTRUMENTATION_RESULT: probe=PASS 12' "$RUNNER_TEMP/result"
