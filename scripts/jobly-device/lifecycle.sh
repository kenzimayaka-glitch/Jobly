#!/bin/bash
set -euo pipefail
source scripts/native-rc/smoke.sh
restart(){
  adb shell am force-stop "$pkg"
  adb shell am start -W --user 0 -a android.intent.action.MAIN -c android.intent.category.LAUNCHER -n "$pkg/.JoblyDeskActivity"
  check_screen 'Sign in with your username|Connexion par identifiant'
  if grep -Eq 'QA-ONLY|TEST-ONLY|/cv/share/|FOREIGN-LINK' "$RUNNER_TEMP/window.xml"; then exit 1; fi
  echo 'JOBLY_RC signed-out clean restart'
}
restart
adb shell wm size 720x1280
adb shell wm density 320
adb shell settings put system font_scale 1.5
adb shell cmd uimode night yes
test "$(adb shell settings get system font_scale | tr -d '\r')" = '1.5'
adb shell cmd uimode night | grep -i 'yes'
restart
adb shell am start -W -a android.intent.action.VIEW -d https://jobly-c0651.vercel.app/cv/share/TEST-ONLY -p "$pkg"
check_screen 'TEST-ONLY'
echo 'JOBLY_RC large type shared link'
adb shell input keyevent KEYCODE_BACK
check_screen 'Sign in with your username|Connexion par identifiant'
adb shell am start -W -n "$pkg/.JoblyDeskActivity" -a android.intent.action.VIEW -d https://untrusted.invalid/cv/share/FOREIGN-LINK
check_screen 'Sign in with your username|Connexion par identifiant'
if grep -q FOREIGN-LINK "$RUNNER_TEMP/window.xml"; then exit 1; fi
echo 'JOBLY_RC rejected foreign origin'
adb shell cmd uimode night no
adb shell cmd uimode night | grep -i 'no'
restart
adb shell am start -W -a android.intent.action.VIEW -d https://jobly-c0651.vercel.app/join?ref=QA-ONLY -p "$pkg"
check_screen 'QA-ONLY'
echo 'JOBLY_RC large type referral'
restart
