#!/bin/bash
set -euo pipefail
[[ "$RUNNER_ENVIRONMENT" == github-hosted && "$GITHUB_REPOSITORY" == kenzimayaka-glitch/Jobly ]]
[[ "$(adb get-serialno)" == emulator-5554 ]]
[[ "$(adb shell getprop ro.kernel.qemu | tr -d '\r')" == 1 ]]
[[ "$(adb shell getprop ro.build.version.sdk | tr -d '\r')" == "$1" ]]
adb shell input keyevent KEYCODE_WAKEUP
adb shell wm dismiss-keyguard
adb shell settings put secure show_ime_with_hard_keyboard 1
adb shell settings put system screen_off_timeout 1800000
adb shell svc wifi disable
adb shell svc data disable
if [[ "$1" == 35 ]]; then adb shell cmd connectivity airplane-mode enable; fi
adb shell settings get secure default_input_method
adb install "$RUNNER_TEMP/Jobly.apk"
adb install "$RUNNER_TEMP/observer.apk"
adb shell am start -W -n org.jobly.imeprobe/.Seed >/dev/null
sleep 6
adb shell am start -W -n com.jobly.android/.JoblyDeskActivity >/dev/null
sleep 3
timeout 420 adb shell am instrument -w -r org.jobly.imeprobe/.Probe > "$RUNNER_TEMP/result"
grep -E '^(INSTRUMENTATION_STATUS: probe=|INSTRUMENTATION_RESULT: probe=|INSTRUMENTATION_CODE:)' "$RUNNER_TEMP/result"
grep -q 'INSTRUMENTATION_RESULT: probe=PASS 12' "$RUNNER_TEMP/result"
