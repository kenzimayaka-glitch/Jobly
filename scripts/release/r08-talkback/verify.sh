#!/usr/bin/env bash
set -euo pipefail
umask 077
app=com.jobly.android
reader=com.android.talkback
component=$reader/com.google.android.marvin.talkback.TalkBackService
proof="$RUNNER_TEMP/speech-proof.txt"
: > "$proof"
report(){ printf '%s\n' "$*" | tee -a "$proof"; }
markers(){ adb logcat -b main -d -v raw -s JoblyTB:I '*:S' | tr -d '\r'; }
diagnose(){
  markers | grep -E '^(READY (fr|en)|CALLER_VALID|OTHER_CALLER|READER_PACKAGE_MISSING|ENGINE_STARTED|HOVER_ENTER|DIRECT_TOUCH|FOCUS [0-9 ]+|REQUEST (emplois|carrière|candidatures|jobs|career|applications|comptable|accountant|envoyée|submitted|justificatif|voucher)|TARGETS (fr|en) [0-9 ]+|PANEL (fr|en) [0-9 ]+|FILES (fr|en)|OPENED (fr|en))$' | tail -18 || true
}
gesture(){
  local mode=$1 x=$2
  if [[ "$method" == panel ]]; then
    "$RUNNER_TEMP/input/bin/python" scripts/release/r08-talkback/gesture.py "$mode" "$x" "$y"
  else
    python3 scripts/release/r08-talkback/window.py "$mode" "$x" "$y"
  fi
}
cleanup(){
  result=$?
  set +e
  if (( result )); then
    echo '::error::TalkBack, speech request or gesture could not be confirmed.'
    diagnose
    adb shell dumpsys window | grep -m1 'mCurrentFocus=' | cut -c1-130
    adb shell dumpsys activity services com.jobly.android | grep -E 'SpeechProbe|com.android.talkback' | cut -c1-140 | head -8
    adb logcat -d -b crash -v raw | grep -E '^(Process: (com.android.talkback|com.jobly.android)|[a-z.]+[A-Za-z]+(Error|Exception):|Caused by: )' | cut -d: -f1-2 | tail -10
  fi
  adb shell settings put secure accessibility_enabled 0 >/dev/null
  adb shell settings delete secure enabled_accessibility_services >/dev/null
  adb shell settings delete secure tts_default_synth >/dev/null
  if [[ ${debug_adb:-0} == 1 ]]; then
    adb -s emulator-5554 unroot >/dev/null
    adb -s emulator-5554 wait-for-device
  fi
  adb uninstall "$reader" >/dev/null
  adb uninstall "$app" >/dev/null
  exit "$result"
}
trap cleanup EXIT
await_line(){
  local label=$1
  local n
  for ((n=0; n<${2:-50}; n++)); do
    if markers | grep -Fx "$label" >/dev/null; then return 0; fi
    sleep .3
  done
  echo "Missing verified signal: $label"
  return 1
}
focused(){
  adb shell dumpsys window | awk -v component="$1" '/mCurrentFocus=/ && index($0,component) {found=1} END {exit !found}'
}
show_fixture(){
  local attempt
  for attempt in 1 2 3; do
    adb shell input keyevent KEYCODE_HOME
    sleep 2
    adb logcat -b main -c
    adb shell am start -W -f 0x10008000 -n "$app/.TalkBackSurface" --es lang "$lang" --ez journey true
    if await_line "READY $lang"; then
      sleep 3
      if focused "$app/$app.TalkBackSurface" || focused "$app/.TalkBackSurface"; then return 0; fi
    fi
    echo 'Test screen did not keep focus during reader onboarding.'
  done
  return 1
}
focus_tab(){
  local x=$1 label=$2
  adb logcat -b main -c
  if ! gesture explore "$x" || ! await_line "REQUEST $label"; then
    diagnose
    [[ "$method" == panel && -n "${DISPLAY:-}" ]] || return 1
    if markers | grep -E '^(OPENED |DIRECT_TOUCH|HOVER_ENTER|REQUEST )' >/dev/null; then return 1; fi
    method=window
    adb logcat -b main -c
    gesture explore "$x"
    await_line "REQUEST $label"
  fi
  diagnose
  markers | grep -Fx CALLER_VALID >/dev/null
  if markers | grep -Fx DIRECT_TOUCH >/dev/null; then
    echo 'Direct input bypassed touch exploration'
    exit 1
  fi
  if markers | grep -Fx "OPENED $lang" >/dev/null; then
    echo 'Unexpected activation during single-touch exploration'
    exit 1
  fi
  report "TalkBack → TTS | $lang | $label"
  sleep .8
}
# Probe a small set of positions relative to the measured content rectangle.
# Position alone never qualifies an item. Only the screen reader's actual TTS
# requests for fixture words, made after a new exploration, count as evidence.
read_content(){
  local label=$1 status=$2 offset trace
  shift 2
  for offset in "$@"; do
    y=$((top + unit * offset / 100))
    (( y>top && y<top+height )) || return 1
    adb logcat -b main -c
    gesture explore "$column"
    sleep 1
    trace=$(markers)
    if grep -Fx DIRECT_TOUCH <<<"$trace" >/dev/null; then
      echo 'Direct touch detected instead of accessibility exploration.'
      return 1
    fi
    grep -Fx "REQUEST $label" <<<"$trace" >/dev/null || continue
    grep -Fx CALLER_VALID <<<"$trace" >/dev/null
    if [[ -n "$status" ]]; then
      await_line "REQUEST $status" 12
      report "Loaded application · $lang · $label · $status"
    else
      report "Opened detail · $lang · $label"
    fi
    return 0
  done
  echo "Missing contextual speech request for $label"
  return 1
}
method=panel
# sys.boot_completed can precede both telephony registration and connectivity.
for _ in {1..90}; do
  if adb shell service check phone | grep -F 'phone: found' >/dev/null &&
    adb shell service check connectivity | grep -F 'connectivity: found' >/dev/null; then break; fi
  sleep 1
done
adb shell service check phone | grep -F 'phone: found'
# Use only the emulator's supported engineering mode for physical touch input.
# Both apps continue to run with their ordinary application UIDs.
[[ "$RUNNER_ENVIRONMENT" == github-hosted && "$GITHUB_ACTIONS" == true ]]
[[ $(adb get-serialno) == emulator-5554 ]]
[[ $(adb shell getprop ro.build.version.sdk | tr -d '\r') == 35 ]]
[[ $(adb shell getprop ro.kernel.qemu | tr -d '\r') == 1 ]]
adb emu avd name | tr -d '\r' | grep -Fx test
if [[ $(adb shell getprop ro.debuggable | tr -d '\r') == 1 ]]; then
  adb -s emulator-5554 root
  adb -s emulator-5554 wait-for-device
  debug_adb=1
fi
adb shell input keyevent KEYCODE_WAKEUP
adb shell wm dismiss-keyguard
adb shell cmd statusbar collapse
adb shell cmd connectivity airplane-mode enable
adb shell svc wifi disable
adb shell svc data disable
adb shell settings put system screen_off_timeout 1800000
adb shell getprop ro.product.cpu.abilist
adb install "$RUNNER_TEMP/reader.apk"
adb install apps/android/app/build/outputs/apk/debug/app-debug.apk
adb logcat -b main -c
# A newly installed package starts stopped. Bring up the isolated surface once
# so the framework can bind its TTS service before enabling the screen reader.
adb shell am start -W -f 0x10008000 -n "$app/.TalkBackSurface" --es lang fr
adb shell input keyevent KEYCODE_HOME
adb shell settings put secure tts_default_synth "$app"
adb shell settings get secure tts_default_synth | tr -d '\r' | grep -Fx "$app"
adb shell cmd package query-services --brief -a android.intent.action.TTS_SERVICE | grep 'com.jobly.android'
adb shell settings put secure enabled_accessibility_services "$component"
adb shell settings put secure accessibility_enabled 1
# Cold starts can put TrainingActivity above the app long after TTS binds.
# First require the reader's actual TTS handshake, then leave the tutorial.
await_line ENGINE_STARTED 240
await_line CALLER_VALID 240
for _ in {1..30}; do
  if focused 'com.android.talkback/com.google.android.accessibility.talkback.trainingcommon.TrainingActivity'; then
    echo 'TalkBack first-run tutorial has focus.'
    break
  fi
  sleep .5
done
sleep 3
diagnose
report "Google TalkBack 229212fdf5842191d0a93fc95d9ca1423b346866 · API 35 · trace of synthesis requests only"
for lang in fr en; do
  show_fixture
  diagnose
  read -r jobs career files y < <(markers | awk -v lang="$lang" '$1=="TARGETS" && $2==lang {print $3,$4,$5,$6}' | tail -1)
  [[ "$jobs $career $files $y" =~ ^[0-9]+\ [0-9]+\ [0-9]+\ [0-9]+$ ]]
  report "Google TalkBack active · touch exploration enabled · $lang"
  if [[ $lang == fr ]]; then
    focus_tab "$jobs" emplois
    focus_tab "$career" carrière
    focus_tab "$files" candidatures
  else
    focus_tab "$jobs" jobs
    focus_tab "$career" career
    focus_tab "$files" applications
  fi
  gesture double "$files"
  await_line "OPENED $lang"
  [[ $(markers | grep -Fxc "OPENED $lang") == 1 ]]
  report "Double tap · /candidatures · $lang"
  await_line "FILES $lang"
  await_line_marker=$(markers | awk -v lang="$lang" '$1=="PANEL" && $2==lang {print $3,$4,$5,$6}' | tail -1)
  for attempt in {1..30}; do
    if [[ -n "$await_line_marker" ]]; then break; fi
    sleep .3
    await_line_marker=$(markers | awk -v lang="$lang" '$1=="PANEL" && $2==lang {print $3,$4,$5,$6}' | tail -1)
  done
  [[ "$await_line_marker" =~ ^[0-9]+\ [0-9]+\ [0-9]+\ [0-9]+$ ]]
  read -r column top unit height <<<"$await_line_marker"
  sleep 1.5
  if [[ $lang == fr ]]; then
    read_content comptable envoyée 230 200 262 185 285
  else
    read_content accountant submitted 255 216 290 195 320
  fi
  # The selected row is opened by a second real double-tap. Letter text does
  # not appear on the list and differs between the two application records.
  gesture double "$column"
  sleep 1.5
  if [[ $lang == fr ]]; then
    read_content justificatif '' 246 232 258 220 270 282 294 306 318 330 342 354
  else
    read_content voucher '' 306 288 324 270 342 252 360 378 396 414 432 450
  fi
done
[[ $(grep -c '^TalkBack → TTS' "$proof") == 6 ]]
[[ $(grep -c '^Double tap' "$proof") == 2 ]]
[[ $(grep -c '^Loaded application' "$proof") == 2 ]]
[[ $(grep -c '^Opened detail' "$proof") == 2 ]]
