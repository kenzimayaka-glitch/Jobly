#!/bin/bash
set -euo pipefail
adb wait-for-device
# This is the actual optimized APK with the official Jobly signature.
adb shell cmd connectivity airplane-mode enable
adb shell svc wifi disable
adb shell svc data disable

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

uid(){ adb shell pm list packages -U "$pkg" | tr -d '\r' | sed -nE 's/^package:com[.]jobly[.]android uid:([0-9]+).*$/\1/p'; }
launch(){ adb shell am start -W -n "$pkg/.JoblyDeskActivity" >/dev/null; }
before=$(uid)
[[ "$before" =~ ^[0-9]+$ ]]
launch
check_screen 'Sign in with your username|Connexion par identifiant'
if grep -q 'Sign in with your username' "$RUNNER_TEMP/window.xml"; then
  tap_label 'Français'
  check_screen 'Connexion par identifiant'
fi
tap_label 'English'
check_screen 'Sign in with your username'
sleep 1
adb shell am force-stop "$pkg"
apk="$RUNNER_TEMP/Jobly-0.1.11-12-Public.apk"
adb install --no-incremental -r "$apk"
adb shell dumpsys package "$pkg" | grep 'versionCode=12 '
test "$(uid)" = "$before"
launch
check_screen 'Email address'
grep -F 'Continue with Google' "$RUNNER_TEMP/window.xml" >/dev/null
echo '11 to 12 retained UID and explicit English preference'
adb shell pm path "$pkg" | head -1 | cut -d: -f2 | tr -d '\r' > "$RUNNER_TEMP/location"
adb pull "$(cat "$RUNNER_TEMP/location")" "$RUNNER_TEMP/installed.apk"
cmp "$RUNNER_TEMP/installed.apk" "$apk"
echo 'Installed signed bytes identical'
