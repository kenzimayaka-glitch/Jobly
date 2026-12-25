#!/bin/bash
set -euo pipefail
adb wait-for-device
adb install --no-incremental "$RUNNER_TEMP/smoke.apk"
adb shell svc wifi disable
adb shell svc data disable
pkg=com.jobly.android
check_screen(){
  echo "Checking native screen: $1"
  adb shell wm dismiss-keyguard
  adb shell cmd statusbar collapse
  adb shell dumpsys window | grep -E 'mCurrentFocus|mFocusedApp' || true
  for n in {1..15}; do
    adb shell rm -f /sdcard/window.xml
    adb shell uiautomator dump /sdcard/window.xml >/dev/null || continue
    adb exec-out cat /sdcard/window.xml > "$RUNNER_TEMP/window.xml" || continue
    grep -Fq "package=\"$pkg\"" "$RUNNER_TEMP/window.xml" || { sleep 1; continue; }
    if grep -q 'android.webkit.WebView' "$RUNNER_TEMP/window.xml"; then echo "::error::WebView found in native release"; exit 1; fi
    if grep -Eq "$1" "$RUNNER_TEMP/window.xml"; then return 0; fi
    sleep 1
  done
  echo '::error::Failed to confirm expected Jobly text on active screen'
  adb shell dumpsys window | grep -E 'mCurrentFocus|mFocusedApp' || true
  grep -oE '(package|class)="[^"]+"' "$RUNNER_TEMP/window.xml" | sort -u | head -30 || true
  adb shell dumpsys activity activities | grep 'mResumedActivity' || true
  adb logcat -b crash -d | tail -35
  exit 1
}
adb shell pm path "$pkg"
adb shell cmd package resolve-activity --brief --user 0 -a android.intent.action.MAIN -c android.intent.category.LAUNCHER -p "$pkg" | grep 'JoblyDeskActivity'
adb shell am start -W --user 0 -a android.intent.action.MAIN -c android.intent.category.LAUNCHER -n "$pkg/.JoblyDeskActivity"
check_screen 'Sign in with your username|Connexion par identifiant'
adb shell am start -W --user 0 -a android.intent.action.VIEW -d https://jobly-c0651.vercel.app/cv/share/TEST-ONLY -p "$pkg"
check_screen 'TEST-ONLY'
adb shell am start -W --user 0 -a android.intent.action.VIEW -d https://jobly-c0651.vercel.app/join?ref=QA-ONLY -p "$pkg"
check_screen 'QA-ONLY'
