#!/usr/bin/env bash
set -euo pipefail
test "$(adb shell getprop ro.kernel.qemu | tr -d '\r')" = 1
adb shell cmd connectivity airplane-mode enable
adb shell svc wifi disable
adb shell svc data disable
adb shell input keyevent KEYCODE_WAKEUP
adb shell wm dismiss-keyguard
adb install -t apps/android/app/build/outputs/apk/debug/*.apk
adb install -t apps/android/app/build/outputs/apk/androidTest/debug/*.apk
output=$(adb shell am instrument -w -e class com.jobly.android.JoblyAlertDisplayTest com.jobly.android.test/androidx.test.runner.AndroidJUnitRunner)
printf '%s\n' "$output" | grep -E 'jobly_check=|JoblyAlertDisplayTest.kt:|OK \(|FAILURES|AssertionError' || true
grep -Fq 'OK (1 test)' <<<"$output"
test "$(grep -c 'jobly_check=' <<<"$output")" -eq 6
