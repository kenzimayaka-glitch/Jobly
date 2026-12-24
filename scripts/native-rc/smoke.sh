#!/bin/bash
set -euo pipefail
adb install "$RUNNER_TEMP/smoke.apk"
adb shell svc wifi disable
adb shell svc data disable
pkg=com.jobly.android
check_screen(){
  for n in {1..10}; do
    adb shell uiautomator dump /sdcard/window.xml >/dev/null || continue
    adb exec-out cat /sdcard/window.xml > "$RUNNER_TEMP/window.xml"
    if grep -q 'android.webkit.WebView' "$RUNNER_TEMP/window.xml"; then exit 1; fi
    if grep -Eq "$1" "$RUNNER_TEMP/window.xml"; then return 0; fi
    sleep 1
  done
  exit 1
}
adb shell am start -W -S -a android.intent.action.MAIN -c android.intent.category.LAUNCHER -p "$pkg"
check_screen 'Sign in with your username|Connexion par identifiant'
adb shell am start -W -S -a android.intent.action.VIEW -d https://jobly-c0651.vercel.app/cv/share/TEST-ONLY -p "$pkg"
check_screen 'TEST-ONLY'
adb shell am start -W -S -a android.intent.action.VIEW -d https://jobly-c0651.vercel.app/join?ref=QA-ONLY -p "$pkg"
check_screen 'QA-ONLY'
