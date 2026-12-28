#!/bin/bash
set -euo pipefail
adb wait-for-device
# This is the actual optimized APK with an ephemeral emulator signature.
adb shell cmd connectivity airplane-mode enable
adb shell svc wifi disable
adb shell svc data disable
adb install --no-incremental "$RUNNER_TEMP/smoke.apk"
trap 'adb shell wm user-rotation free >/dev/null || true; adb shell rm -f /sdcard/window.xml || true; rm -f "$RUNNER_TEMP/window.xml"' EXIT
adb shell wm user-rotation lock 0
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
    if grep -Eq "$1" "$RUNNER_TEMP/window.xml" &&
       { [[ -z "${2:-}" ]] || grep -Fq "hierarchy rotation=\"$2\"" "$RUNNER_TEMP/window.xml"; }; then
      echo "Native hierarchy confirmed${2:+, rotation $2}"
      return 0
    fi
    sleep 1
  done
  echo '::error::Failed to confirm expected Jobly text on active screen'
  adb shell dumpsys window | grep -E 'mCurrentFocus|mFocusedApp' || true
  grep -oE '(package|class)="[^"]+"' "$RUNNER_TEMP/window.xml" | sort -u | head -30 || true
  adb shell dumpsys activity activities | grep 'mResumedActivity' || true
  adb logcat -b crash -d | tail -35
  exit 1
}
# Derive the touch location from the current native semantics tree, never
# from screen proportions. Only a visible node in this package is eligible.
tap_label(){
  local xy
  xy=$(python3 - "$RUNNER_TEMP/window.xml" "$pkg" "$@" <<'PY'
import re,sys,xml.etree.ElementTree as ET
tree,pkg,*labels=sys.argv[1:]
points=set()
for node in ET.parse(tree).iter("node"):
    if node.get("package")!=pkg or node.get("enabled")!="true":
        continue
    if not any(node.get(k) in labels for k in ("text","content-desc")):
        continue
    x1,y1,x2,y2=map(int,re.findall(r"-?\d+",node.get("bounds")))
    if x2>x1 and y2>y1:
        points.add(((x1+x2)//2,(y1+y2)//2))
if len(points)!=1:
    raise SystemExit("Expected exactly one visible native control: "+str(labels))
print(*points.pop())
PY
  )
  local x y
  read -r x y <<< "$xy"
  adb shell input tap "$x" "$y"
}
login='Email address|Adresse mail'
adb shell pm path "$pkg"
adb shell cmd package resolve-activity --brief --user 0 -a android.intent.action.MAIN -c android.intent.category.LAUNCHER -p "$pkg" | grep 'JoblyDeskActivity'
adb shell am start -W --user 0 -a android.intent.action.MAIN -c android.intent.category.LAUNCHER -n "$pkg/.JoblyDeskActivity"
check_screen 'Email address|Adresse mail' 0

# Change an in-memory preference, not the system language. A new default
# sign-in screen would not satisfy the assertion on return from Home.
if grep -q 'Email address' "$RUNNER_TEMP/window.xml"; then
  tap_label 'Language'
  check_screen 'Français'
  tap_label 'Français'
  changed='Adresse mail'
else
  tap_label 'Langue'
  check_screen 'English'
  tap_label 'English'
  changed='Email address'
fi
check_screen "$changed"
pid=$(adb shell pidof "$pkg" | tr -d '\r')
test -n "$pid"
adb shell input keyevent KEYCODE_HOME
for i in {1..15}; do
  focus=$(adb shell dumpsys window | grep 'mCurrentFocus=' || true)
  if [[ "$focus" == *'Window{'* && "$focus" != *"$pkg"* ]]; then break; fi
  sleep 1
done
[[ "$focus" == *'Window{'* && "$focus" != *"$pkg"* ]] || { echo '::error::Home did not take focus'; exit 1; }
adb shell am start -W --user 0 -a android.intent.action.MAIN -c android.intent.category.LAUNCHER -f 0x10200000 -n "$pkg/.JoblyDeskActivity"
check_screen "$changed"
test "$(adb shell pidof "$pkg" | tr -d '\r')" = "$pid"
echo 'Home and warm resume confirmed with same process and selected language'
adb shell wm user-rotation lock 1
check_screen "$changed" 1
adb shell wm user-rotation lock 0
check_screen "$changed" 0
echo 'Language retained across portrait, landscape and portrait'

# Explicit package selection exercises the app, not Android domain verification.
adb shell am start -W --user 0 -a android.intent.action.VIEW -d https://jobly-c0651.vercel.app/cv/share/TEST-ONLY -p "$pkg"
check_screen 'TEST-ONLY'
adb shell am start -W --user 0 -a android.intent.action.VIEW -d https://jobly-c0651.vercel.app/join?ref=QA-ONLY -p "$pkg"
check_screen 'Last name|Nom'
tap_label 'By continuing, I accept the terms of use' 'En continuant, j’accepte les conditions générales d’utilisation'
check_screen 'Back to JOBLY|Retour à JOBLY'
grep -Eq "Terms of use|Conditions d.utilisation" "$RUNNER_TEMP/window.xml"
adb shell input keyevent KEYCODE_BACK
check_screen 'Last name|Nom'
for pair in 'Last name|Nom|Test' 'First name|Prénom|Jobly' 'Phone number|Contact|650000000' 'Email address|Adresse mail|probe@example.org'; do
  IFS='|' read -r en fr val <<< "$pair"
  tap_label "$en" "$fr"
  sleep .45
  adb shell input text "$val"
  sleep .45
  if adb shell dumpsys input_method | grep -q 'mInputShown=true'; then adb shell input keyevent KEYCODE_BACK; fi
  check_screen "$val"
done
tap_label 'Continue' 'Continuer'
check_screen 'QA-ONLY'
tap_label 'Read privacy policy' 'Lire la politique de confidentialité'
check_screen 'Back to JOBLY|Retour à JOBLY'
grep -Eq 'Privacy policy|Politique de confidentialité' "$RUNNER_TEMP/window.xml"
adb shell input keyevent KEYCODE_BACK
check_screen 'QA-ONLY'
adb shell input keyevent KEYCODE_BACK
check_screen "$login"
echo 'Both legal pages, referral retention and system Back confirmed'

adb shell am force-stop "$pkg"
adb shell am start -W --user 0 -a android.intent.action.MAIN -c android.intent.category.LAUNCHER -n "$pkg/.JoblyDeskActivity"
check_screen "$login"
if grep -Eq 'QA-ONLY|TEST-ONLY' "$RUNNER_TEMP/window.xml"; then
  echo '::error::A previous link was replayed after cold launch'
  exit 1
fi
echo 'Fresh start confirmed without either previous link'
check_screen "$changed"
echo 'Selected language confirmed after cold process start'
