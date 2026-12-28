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
for kind in baseline current; do
  adb shell settings put global animator_duration_scale 1
  if [[ "$kind" == current ]]; then
    adb shell am force-stop "$pkg"
    adb shell am force-stop "$pkg.test"
  fi
  adb install -r -t "$RUNNER_TEMP/$kind.apk"
  adb install -r -t "$RUNNER_TEMP/$kind-test.apk"
  if [[ "$1" == 26 ]]; then
    sleep 4
    if adb shell dumpsys window windows | grep -F 'Application Error: com.android.statementservice}' >/dev/null; then adb shell input keyevent KEYCODE_BACK; sleep 2; fi
  fi
  run(){
    timeout 130 adb shell am instrument -w -r -e edition "$kind" -e class "$pkg.${2:-JiaAccessTest}#$1" "$pkg.test/androidx.test.runner.AndroidJUnitRunner" > "$RUNNER_TEMP/proof"
    echo "CASE $kind $1"
    grep -E '(^INSTRUMENTATION_STATUS: stack=|^java.lang.|TalentProofTest.kt:|JoblyPortraitMotionTest.kt:|JiaAccessTest.kt:|TalentOfferPresentationTest.kt:|Recovery14Test.kt:|NativeRecoveryFlowTest.kt:|^INSTRUMENTATION_RESULT: shortMsg=|^OK )' "$RUNNER_TEMP/proof" | cut -c1-215 || true
    grep -Eq '^OK \(1 tests?\)' "$RUNNER_TEMP/proof" || failed=1
  }
  failed=${failed:-0}
  sleep 2
  adb shell run-as "$pkg" rm -rf files/proof
  for m in light night rtl offers; do run "$m" TalentProofTest; done
  mkdir -p "renders/$kind"
  adb exec-out run-as "$pkg" tar cf - files/proof > "$RUNNER_TEMP/$kind.tar"
  tar xf "$RUNNER_TEMP/$kind.tar" --strip-components=2 -C "renders/$kind"
  if [[ "$kind" == current ]]; then
    run animatedPortrait JoblyPortraitMotionTest
    run reducedPortrait JoblyPortraitMotionTest
    adb logcat -d -s JoblyPortrait:I | grep motion= || true
    run compactArabicLargeTextKeepsActions NativeTalentHomeTest
    run countryChoicesAreExplicitAndReversible TalentOfferPresentationTest
    run sixLanguagesHaveCompleteCopy NativeTalentHomeTest
    run nativeHomeUsesRealZeroAndExplicitActions NativeTalentHomeTest
  fi
done
python3 - <<'PY'
from pathlib import Path
from PIL import Image
import base64
for name in ['fr','en','ar','listing','detail','fr-absent','scrolled']:
    sheet=Image.new('RGB',(640,640))
    for i,d in enumerate(['baseline','current']):
        p=Path('renders')/d/(name+'.png')
        if p.exists():sheet.paste(Image.open(p).resize((320,640)),(i*320,0))
    path=Path('renders')/(name+'.jpg')
    sheet.save(path,quality=89)
    b=base64.b64encode(path.read_bytes()).decode()
    for i in range(0,len(b),2100):print("REVIEW-"+name,b[i:i+2100])
for d in ['baseline','current']:
    frames=[Image.open(p).resize((360,720)) for p in sorted((Path('renders')/d).glob('frame*.png'))]
    assert len(frames)==11
    frames[0].save('renders/'+d+'.gif',save_all=True,append_images=frames[1:],duration=100,loop=0)
PY
test "$failed" = 0
