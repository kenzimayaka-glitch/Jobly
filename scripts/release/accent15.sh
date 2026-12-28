set -euo pipefail
test "$(adb shell getprop ro.kernel.qemu | tr -d '\r')" = 1
trap 'echo "Failure at $LINENO"' ERR
sleep 10
set -- "$(adb shell getprop ro.build.version.sdk | tr -d '\r')"
adb shell wm size 1080x2160
adb shell wm density 480
adb shell input keyevent KEYCODE_WAKEUP
adb shell wm dismiss-keyguard
adb shell input keyevent KEYCODE_WAKEUP
adb shell wm dismiss-keyguard
adb shell settings put secure show_ime_with_hard_keyboard 0
adb shell settings put system screen_off_timeout 1800000
if [[ "$1" == 35 ]]; then
  adb shell cmd connectivity airplane-mode enable
  adb shell svc wifi disable
  adb shell svc data disable
else
  adb emu gsm data off
  adb shell svc wifi disable || echo 'Waiting for offline state'
  adb shell svc data disable || echo 'Waiting for offline state'
  for turn in {1..40}; do
    if ((turn%5 == 0)); then adb shell svc wifi disable || true; adb shell svc data disable || true; fi
    adb shell dumpsys connectivity > "$RUNNER_TEMP/net"
    if grep -Ei "Active default network: (none|null|-1)" "$RUNNER_TEMP/net"; then break; fi
    sleep 1
  done
  if ! grep -Ei "Active default network: (none|null|-1)" "$RUNNER_TEMP/net"; then
    # Toggle the dedicated AVD's normal airplane-mode UI, never send a protected broadcast.
    adb shell am start -a android.settings.AIRPLANE_MODE_SETTINGS
    sleep 2
    adb shell uiautomator dump /sdcard/settings.xml >/dev/null
    adb exec-out cat /sdcard/settings.xml > "$RUNNER_TEMP/settings.xml"
    xy=$(python3 - "$RUNNER_TEMP/settings.xml" <<'PY'
import xml.etree.ElementTree as ET,re,sys
for n in ET.parse(sys.argv[1]).iter('node'):
 if n.get('package')=='com.android.settings' and (n.get('text') or '').lower() in ('airplane mode','aeroplane mode'):
  x,y,a,b=map(int,re.findall(r'\d+',n.get("bounds")))
  print((x+a)//2,(y+b)//2)
  break
PY
)
    if [[ -n "$xy" ]]; then adb shell input tap $xy; sleep 5; fi
    adb shell input keyevent KEYCODE_HOME
    adb shell dumpsys connectivity | grep 'Active default network:' || true
  fi
fi
adb shell settings get secure default_input_method

pkg=com.jobly.android
kind=current
  adb shell settings put global animator_duration_scale 0
  adb install -r -t "$RUNNER_TEMP/$kind.apk"
  adb install -r -t "$RUNNER_TEMP/$kind-test.apk"
  if [[ "$1" == 26 ]]; then
    sleep 4
    if adb shell dumpsys window windows | grep -F 'Application Error: com.android.statementservice}' >/dev/null; then adb shell input keyevent KEYCODE_BACK; sleep 2; fi
  fi
  run(){
    timeout 130 adb shell am instrument -w -r -e edition "$kind" -e class "$pkg.${2:-Accent15Test}#$1" "$pkg.test/androidx.test.runner.AndroidJUnitRunner" > "$RUNNER_TEMP/proof"
    echo "CASE $kind $1"
    grep -E '(^INSTRUMENTATION_STATUS: stack=|^java.lang.|Accent15Test.kt:|Recovery14Test.kt:|NativeRecoveryFlowTest.kt:|^INSTRUMENTATION_RESULT: shortMsg=|^OK )' "$RUNNER_TEMP/proof" | cut -c1-215 || true
    grep -Eq '^OK \(1 tests?\)' "$RUNNER_TEMP/proof" || failed=1
  }
  failed=${failed:-0}
  sleep 2
  run day
  run night
  mkdir accents
  adb exec-out run-as "$pkg" tar cf - files/accents > "$RUNNER_TEMP/images.tar"
  tar xf "$RUNNER_TEMP/images.tar" --strip-components=2 -C accents
  python3 - <<'PY'
from pathlib import Path
from PIL import Image
import base64
for form in ['login','join','next','recover']:
    output=Image.new("RGB",(900,450))
    for i,p in enumerate(sorted(Path("accents").glob("*-"+form+".png"))):
        output.paste(Image.open(p).resize((225,450)),(225*i,0))
    output.save(form+".jpg",quality=90)
    data=base64.b64encode(Path(form+".jpg").read_bytes()).decode()
    for j in range(0,len(data),2200):print("SCREEN-"+form,data[j:j+2200])
assert len(list(Path("accents").glob("*.png")))==16
PY
test "$failed" = 0
