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
if [[ "$1" == 26 ]]; then
  sleep 5
  for i in 1 2; do
    focus=$(adb shell dumpsys window windows | grep 'mCurrentFocus=' || true)
    if [[ "$focus" != *"Application Error: com.android.statementservice}"* ]]; then break; fi
    echo 'AVD only: dismiss OS statementservice crash dialog before opening the probe'
    adb shell uiautomator dump /sdcard/system.xml >/dev/null
    adb exec-out cat /sdcard/system.xml > "$RUNNER_TEMP/system.xml"
    xy=$(python3 - "$RUNNER_TEMP/system.xml" <<'PY'
import re,sys,xml.etree.ElementTree as E
nodes=[n for n in E.parse(sys.argv[1]).iter("node") if n.get("package")=="android" and (n.get("resource-id")=="android:id/aerr_close" or n.get("text","").lower()=="close app")]
assert len(nodes)==1
a,b,c,d=map(int,re.findall(r"\d+",nodes[0].get("bounds")))
print((a+c)//2,(b+d)//2)
PY
)
    adb shell dumpsys window windows | grep 'mCurrentFocus=.*Application Error: com.android.statementservice}'
    adb shell input tap $xy
    sleep 3
  done
fi
adb shell am start -W -n org.jobly.imeprobe/.Seed >/dev/null
sleep 6
adb shell dumpsys window windows | grep 'mCurrentFocus=.*org.jobly.imeprobe/.Seed'
adb shell input tap 540 880
sleep 6
adb shell dumpsys window windows | grep 'mCurrentFocus=.*com.jobly.android/.JoblyDeskActivity'
adb shell dumpsys input_method | grep -E 'mInputShown=|mShowRequested=' | cut -c1-120
adb shell dumpsys input_method | grep 'mInputShown=false' || { echo 'Keyboard initially open before instrumentation'; exit 22; }
echo 'Touch launch before instrumentation: keyboard hidden'
sleep 1
adb shell pidof com.jobly.android || echo 'process missing'
adb shell dumpsys window windows | grep -E 'mCurrentFocus=|mFocusedApp=' | cut -c1-140 || true
adb logcat -b crash -d -v raw | grep -E '^(Process: com.jobly|[a-z.]+[A-Za-z]+(Error|Exception):|Caused by: )' | cut -d: -f1-2 | tail -12 || true
echo 'Running isolated observer'
timeout 420 adb shell am instrument -w -r org.jobly.imeprobe/.Probe | tee "$RUNNER_TEMP/result" | grep --line-buffered -E '^(INSTRUMENTATION_STATUS: probe=|INSTRUMENTATION_RESULT: probe=|INSTRUMENTATION_CODE:|INSTRUMENTATION_FAILED)'
grep -q 'INSTRUMENTATION_RESULT: probe=PASS cold launch touch 26' "$RUNNER_TEMP/result"
