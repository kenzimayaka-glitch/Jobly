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
cleanup(){
  result=$?
  set +e
  if (( result )); then
    echo '::error::TalkBack, speech request or gesture could not be confirmed.'
    markers | grep -E '^(READY (fr|en)|CALLER_VALID|REQUEST (emplois|carrière|candidatures|jobs|career|applications)|TARGETS (fr|en) [0-9 ]+|OPENED (fr|en))$' | tail -14
    adb shell dumpsys window windows | grep -m1 'mCurrentFocus=' | cut -c1-130
    adb logcat -d -b crash -v raw | grep -E '^(Process: (com.android.talkback|com.jobly.android)|[a-z.]+[A-Za-z]+(Error|Exception):|Caused by: )' | cut -d: -f1-2 | tail -10
  fi
  adb shell settings put secure accessibility_enabled 0 >/dev/null
  adb shell settings delete secure enabled_accessibility_services >/dev/null
  adb shell settings delete secure tts_default_synth >/dev/null
  adb uninstall "$reader" >/dev/null
  adb uninstall "$app" >/dev/null
  exit "$result"
}
trap cleanup EXIT
await_line(){
  local label=$1
  for _ in {1..50}; do
    if markers | grep -Fx "$label" >/dev/null; then return 0; fi
    sleep .3
  done
  echo "Missing verified signal: $label"
  return 1
}
focus_tab(){
  local x=$1 label=$2
  adb logcat -b main -c
  adb shell input touchscreen tap "$x" "$y"
  await_line "REQUEST $label"
  markers | grep -Fx CALLER_VALID >/dev/null
  if markers | grep -Fx "OPENED $lang" >/dev/null; then
    echo 'Unexpected activation during single-touch exploration'
    exit 1
  fi
  report "TalkBack → TTS | $lang | $label"
  sleep .8
}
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
# A newly installed package starts stopped. Bring up the isolated surface once
# so the framework can bind its TTS service before enabling the screen reader.
adb shell am start -W -f 0x10008000 -n "$app/.TalkBackSurface" --es lang fr
adb shell input keyevent KEYCODE_HOME
adb shell settings put secure tts_default_synth "$app"
adb shell settings put secure enabled_accessibility_services "$component"
adb shell settings put secure accessibility_enabled 1
# Let Google finish its first-run onboarding before bringing our isolated fixture forward.
sleep 15
adb shell input keyevent KEYCODE_HOME
sleep 2
report "Google TalkBack 229212fdf5842191d0a93fc95d9ca1423b346866 · API 35 · trace of synthesis requests only"
for lang in fr en; do
  adb logcat -b main -c
  adb shell am start -W -f 0x10008000 -n "$app/.TalkBackSurface" --es lang "$lang"
  await_line "READY $lang"
  sleep 3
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
  adb shell "cmd input tap $files $y; cmd input tap $files $y"
  await_line "OPENED $lang"
  [[ $(markers | grep -Fxc "OPENED $lang") == 1 ]]
  report "Double tap · /candidatures · $lang"
done
[[ $(grep -c '^TalkBack → TTS' "$proof") == 6 ]]
[[ $(grep -c '^Double tap' "$proof") == 2 ]]
