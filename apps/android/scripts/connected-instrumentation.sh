#!/usr/bin/env bash
set -euo pipefail
adb devices -l
# A dedicated emulator only: never accept stale fixture images from another run.
adb shell rm -rf /data/local/tmp/jobly-career-visual
trap 'adb logcat -d -t 500 || true' EXIT
# The emulator action executes its input line by line; keep control flow in this file.
# Retry dependency throttling only; never retry away an assertion failure.
log="${RUNNER_TEMP:-/tmp}/jobly-instrumentation.log"
rc=1
for attempt in 1 2 3; do
  if timeout 12m gradle -p apps/android --no-daemon --console=plain --max-workers=2 -PjoblyBaseUrl=https://jobly.test -Pandroid.testInstrumentationRunnerArguments.notClass=com.jobly.android.NativeCareerSystemGestureTest :app:connectedDebugAndroidTest --stacktrace > "$log" 2>&1; then
    cat "$log"
    rc=0
    break
  else
    rc=$?
    cat "$log"
  fi
  if [ "$attempt" -eq 3 ] || ! grep -Eq 'Received status code 429|HTTP[^[:digit:]]+429|429 Too Many Requests' "$log" || grep -Eq 'There (was|were) [0-9]+ failure|tests completed, [1-9][0-9]* failed|ComposeTimeoutException' "$log"; then
    break
  fi
  sleep $((attempt * 30))
done
# Screenshots contain synthetic data from NativeCareerWaveQualificationTest only.
visual="${RUNNER_TEMP:-/tmp}/jobly-career-visual"
mkdir -p "$visual"
if ! adb pull /data/local/tmp/jobly-career-visual/. "$visual/"; then
  echo "::warning::Unable to retrieve Career fixture PNGs"
  if [ "$rc" -eq 0 ]; then rc=1; fi
fi
# Validate PNG structure, CRCs, dimensions and exact expected names. Preserve
# the original instrumentation failure and any partial evidence for diagnosis.
if ! python3 - "$visual" <<'PY'
import pathlib, struct, sys, zlib
directory = pathlib.Path(sys.argv[1])
expected = {f"{page}-{view}.png" for page in ("gps","gap","readiness","radar","journey")
            for view in ("fr-light","en-dark-large")}
expected.update(("readiness-evidence.png","journey-evidence.png"))
actual = {p.name for p in directory.glob("*.png")}
errors = []
if actual != expected:
    errors.append(f"Missing: {sorted(expected-actual)}; unexpected: {sorted(actual-expected)}")
for name in sorted(expected & actual):
    try:
        data = (directory/name).read_bytes()
        assert len(data)>1000 and data[:8]==b"\x89PNG\r\n\x1a\n"
        cursor=8
        seen_header=seen_data=seen_end=False
        while cursor < len(data):
            length, kind = struct.unpack_from(">I4s",data,cursor)
            end=cursor+12+length
            assert end<=len(data)
            payload=data[cursor+8:cursor+8+length]
            assert zlib.crc32(kind+payload)&0xffffffff==struct.unpack_from(">I",data,end-4)[0]
            if kind==b"IHDR":
                assert cursor==8 and length==13
                width,height=struct.unpack_from(">II",payload)
                assert width>100 and height>100
                seen_header=True
            elif kind==b"IDAT":
                seen_data=True
            elif kind==b"IEND":
                assert length==0 and end==len(data)
                seen_end=True
            cursor=end
        assert seen_header and seen_data and seen_end
    except (AssertionError, OSError, struct.error) as exc:
        errors.append(f"{name}: invalid PNG ({type(exc).__name__})")
if errors:
    print("::error::" + "; ".join(errors))
    sys.exit(1)
print("12/12 structurally valid fixture PNGs")
PY
then
  if [ "$rc" -eq 0 ]; then rc=1; fi
fi

# Dedicated offline API 35 lane on the same APKs. Preserve the normal suite above untouched.
# The 201-test run leaves instrumented activities/IME state on the device.
# Start with a fresh Android boot before exercising real system edge input.
gesture_class=com.jobly.android.NativeCareerSystemGestureTest
if [ "$rc" -eq 0 ]; then
  adb shell am force-stop com.jobly.android
  adb shell am force-stop com.jobly.android.test
  adb reboot
  timeout 120s adb wait-for-device
  boot=""
  for attempt in {1..120}; do
    boot="$(adb shell getprop sys.boot_completed 2>/dev/null | tr -d '\r' || true)"
    [ "$boot" = 1 ] && break
    sleep 1
  done
  test "$boot" = 1
  adb shell cmd connectivity airplane-mode enable
  adb shell svc wifi disable
  adb shell svc data disable
  adb shell cmd connectivity airplane-mode | tr -d '\r' | grep -Fxq enabled
  adb shell cmd overlay enable-exclusive --user 0 --category com.android.internal.systemui.navbar.gestural
  for attempt in {1..20}; do
    mode="$(adb shell settings get secure navigation_mode | tr -d '\r')"
    [ "$mode" = 2 ] && break
    sleep 1
  done
  test "$mode" = 2
  adb shell settings put global enable_back_animation 1
  back="$(adb shell settings get global enable_back_animation | tr -d '\r')"
  test "$back" = 1
  adb shell settings put global animator_duration_scale 1
  adb shell input keyevent KEYCODE_WAKEUP
  adb shell wm dismiss-keyguard
  adb install -r apps/android/app/build/outputs/apk/debug/app-debug.apk
  test_apk="$(find apps/android/app/build/outputs/apk/androidTest/debug -maxdepth 1 -name '*.apk' -size +0 -print -quit)"
  test -n "$test_apk"
  adb install -r "$test_apk"
  # Keep Quickstep running; this is a real OS-dispatched gesture.
  # Mirror the green isolated Android QA system-back preparation, including
  # the test package and launcher focus, without retrying a test assertion.
  adb shell am force-stop com.jobly.android
  adb shell am force-stop com.jobly.android.test
  timeout 60s adb shell am wait-for-broadcast-idle
  adb shell input keyevent KEYCODE_HOME
  sleep 25
  adb shell wm dismiss-keyguard
  adb shell cmd statusbar collapse
  adb shell dumpsys window > "$visual/career-system-preflight-window.log"
  adb logcat -c
  if timeout 90s adb shell am instrument -w -r -e class "$gesture_class" \
      com.jobly.android.test/androidx.test.runner.AndroidJUnitRunner | tee "$visual/career-system-gesture.log"; then
    # println in the test process is routed to Android's System.out log, not the shell stream.
    adb logcat -d -s System.out:I > "$visual/career-system-markers.log"
    if ! tr -d '\r' < "$visual/career-system-gesture.log" | grep -Fxq 'OK (1 test)' ||
       ! grep -Fq JOBLY_CAREER_CANCEL_KEEPS_CONTEXT=true "$visual/career-system-markers.log" ||
       ! grep -Fq JOBLY_CAREER_COMMIT_ONCE=true "$visual/career-system-markers.log"; then rc=1; fi
  else rc=$?; fi
  adb logcat -d -s BackNavigationController BackAnimationController EdgeBackGestureHandler WindowOnBackDispatcher \
    > "$visual/career-system-diagnostics.log" || true
fi

printf 'commit=%s\nfixture_only=true\nphysical_device=false\nhosted_e2e=false\nvisual_review=PENDING\ncampaign_exit=%s\n' "${GITHUB_SHA:-local}" "$rc" > "$visual/provenance.txt"
exit "$rc"
