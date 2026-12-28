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
echo "Default AVD hardware keyboard IME policy"
adb shell settings get secure show_ime_with_hard_keyboard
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
adb shell dumpsys window windows | grep -E 'mCurrentFocus=.*org[.]jobly[.]imeprobe/(org[.]jobly[.]imeprobe)?[.]Seed[}]'
adb shell input tap 540 880
sleep 6
adb shell dumpsys window windows | grep -E 'mCurrentFocus=.*com[.]jobly[.]android/(com[.]jobly[.]android)?[.]JoblyDeskActivity[}]'
adb shell dumpsys input_method | grep -E 'mInputShown=|mShowRequested=' | cut -c1-120
adb shell dumpsys input_method | grep 'mInputShown=false' || { echo 'Keyboard initially open before instrumentation'; exit 22; }
echo 'Touch launch before instrumentation: keyboard hidden'
adb shell uiautomator dump /sdcard/launch.xml >/dev/null
adb exec-out cat /sdcard/launch.xml > "$RUNNER_TEMP/launch.xml"
adb shell rm -f /sdcard/launch.xml
python3 - "$RUNNER_TEMP/launch.xml" <<'PY'
import re, sys, xml.etree.ElementTree as ET
nodes=[n for n in ET.parse(sys.argv[1]).iter("node") if n.get("package")=="com.jobly.android"]
for label in ["Activer le mode sombre","Langue","Accessibilité Android et TalkBack","Connexion","Talent","Recruteur","Mot de passe oublié ?","Se connecter","Continuer avec Google","Créer un compte"]:
    hits=[n for n in nodes if any(label in (n.get(k) or "") for k in ("text","content-desc"))]
    print("Initial semantics",label,len(hits))
    assert hits
    for n in hits:
        a,b,c,d=map(int,re.findall(r"-?\d+",n.get("bounds")))
        assert c>a>=0 and 1920>=d>b>=0
assert len([n for n in nodes if n.get('class')=='android.widget.EditText'])==2
print('PASS touch launch controls and both inputs')
PY
adb shell dumpsys input_method | grep 'mInputShown=false'
sleep 1
adb shell pidof com.jobly.android || echo 'process missing'
adb shell dumpsys window windows | grep -E 'mCurrentFocus=|mFocusedApp=' | cut -c1-140 || true
adb logcat -b crash -d -v raw | grep -E '^(Process: com.jobly|[a-z.]+[A-Za-z]+(Error|Exception):|Caused by: )' | cut -d: -f1-2 | tail -12 || true
echo 'Running isolated observer'
timeout 420 adb shell am instrument -w -r org.jobly.imeprobe/.Probe | tee "$RUNNER_TEMP/result" | grep --line-buffered -E '^(INSTRUMENTATION_STATUS: probe=|INSTRUMENTATION_RESULT: probe=|INSTRUMENTATION_CODE:|INSTRUMENTATION_FAILED)'
grep -q 'INSTRUMENTATION_RESULT: probe=PASS cold launch touch 26' "$RUNNER_TEMP/result"
