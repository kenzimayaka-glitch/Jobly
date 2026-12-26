"""Single GitHub-hosted emulator. No operator-provided address, device or topic."""
import http.client
import json
import os
from pathlib import Path
import re
import subprocess
import sys
import time


PACKAGE = "com.jobly.android"
TEST = PACKAGE + ".test"
RUN = os.environ.get("GITHUB_RUN_ID", "")
SECRET = os.environ.pop("JOBLY_FCM_EMULATOR_PROBE", "")
APK = Path("apps/android/app/build/outputs/apk")
CLASS = PACKAGE + ".JoblyReceiveOnceTest"
SERIAL = ""
issued = set()


def require(condition):
    if not condition:
        raise RuntimeError("Probe halted")


def adb(*args, data=None, required=True, timeout=30):
    call = ["adb"] + (["-s", SERIAL] if SERIAL else []) + list(args)
    result = subprocess.run(call, input=data, stdout=subprocess.PIPE, stderr=subprocess.DEVNULL,
                            check=False, timeout=timeout)
    require(not required or result.returncode == 0)
    return result.stdout.strip()


def request(step):
    require((step == "topic" and not issued) or (step == "deliver" and issued == {"topic"}))
    issued.add(step)
    conn = http.client.HTTPSConnection("jobly-c0651.vercel.app", timeout=44)
    try:
        # http.client neither redirects nor retries. No request body, query or
        # destination from the guest is accepted. The secret never reaches adb.
        conn.request("POST", "/api/cron/jobly-notifications", body=b"", headers={
            "Authorization": "Bearer " + SECRET, "X-Jobly-Run": RUN, "X-Jobly-Step": step,
        })
        response = conn.getresponse()
        if step == "deliver":
            require(response.status == 204 and not response.read(1))
            return
        require(response.status == 200 and response.headers.get_content_type() == "application/json")
        value = json.loads(response.read(256))
        require(list(value) == ["topic"] and re.fullmatch("jobly-qa-[0-9a-f]{64}", value["topic"]))
        return value["topic"].encode("ascii")
    finally:
        conn.close()


def state():
    return adb("exec-out", "run-as", PACKAGE, "cat", "files/probe.stage", required=False, timeout=8)


def main():
    global SERIAL
    phase = "environment"
    job = None
    passed = False
    installed = []
    try:
        require(len(sys.argv) == 1 and os.environ.get("GITHUB_ACTIONS") == "true"
                and os.environ.get("GITHUB_REPOSITORY") == "kenzimayaka-glitch/Jobly"
                and os.environ.get("RUNNER_ENVIRONMENT") == "github-hosted"
                and os.environ.get("GITHUB_REF") == "refs/heads/qa/jobly-commercial-20261225"
                and os.environ.get("GITHUB_EVENT_NAME") == "push"
                and os.environ.get("GITHUB_RUN_ATTEMPT") == "1")
        require(re.fullmatch(r"[0-9]+", RUN) and len(SECRET) >= 32 and not any(c.isspace() for c in SECRET))
        phase = "emulator"
        devices = adb("devices").decode().splitlines()[1:]
        require(len(devices) == 1 and re.fullmatch(r"emulator-[0-9]+\s+device", devices[0]))
        serial = devices[0].split()[0]
        require(subprocess.run(["adb", "-s", serial, "shell", "getprop", "ro.kernel.qemu"],
                               capture_output=True, timeout=10).stdout.strip() == b"1")
        SERIAL = serial
        require(adb("shell", "getprop", "ro.build.version.sdk") == b"33")
        for pkg in (PACKAGE, TEST):
            require(not adb("shell", "pm", "path", pkg, required=False))
        phase = "installation"
        for folder, pkg in (("debug", PACKAGE), ("androidTest/debug", TEST)):
            apk, = (APK / folder).glob("*.apk")
            installed.append(pkg)
            require(b"Success" in adb("install", "--no-incremental", "-t", str(apk), timeout=90))
        adb("shell", "pm", "grant", PACKAGE, "android.permission.POST_NOTIFICATIONS")
        adb("shell", "settings", "put", "system", "screen_off_timeout", "900000")
        adb("shell", "input", "keyevent", "KEYCODE_WAKEUP")
        adb("shell", "wm", "dismiss-keyguard")
        for tag in ("FirebaseMessaging", "FirebaseMessagingService", "FirebaseInstallations"):
            adb("shell", "setprop", "log.tag." + tag, "S")
        adb("shell", "run-as", PACKAGE, "mkdir", "-p", "files")
        phase = "private channel"
        value = request("topic")
        # No value in argv, logcat commands, test parameters, build output or APK.
        adb("shell", "-T", "run-as", PACKAGE, "dd", "of=files/probe.input", "bs=128", data=value)
        require(adb("exec-out", "run-as", PACKAGE, "wc", "-c", "files/probe.input").split()[0] ==
                str(len(value)).encode("ascii"))
        del value
        phase = "registration"
        job = subprocess.Popen(["adb", "-s", SERIAL, "shell", "am", "instrument", "-w",
                                "-e", "class", CLASS, TEST + "/androidx.test.runner.AndroidJUnitRunner"],
                               stdout=subprocess.PIPE, stderr=subprocess.DEVNULL)
        deadline = time.monotonic() + 210
        while job.poll() is None and time.monotonic() < deadline:
            marker = state()
            if marker == b"ready":
                break
            if marker in {b"initialization", b"registration", b"subscription"}:
                phase = marker.decode()
            time.sleep(1)
        require(job.poll() is None and state() == b"ready")
        phase = "delivery request"
        request("deliver")
        print("One delivery accepted after confirmed isolated subscription.", flush=True)
        phase = "receipt and removal"
        report, _ = job.communicate(timeout=370)
        require(job.returncode == 0 and b"OK (1 test)" in report and state() == b"verified")
        passed = True
    except BaseException:
        pass
    finally:
        if SERIAL:
            if job is not None and job.poll() is None:
                try:
                    adb("shell", "run-as", PACKAGE, "touch", "files/probe.abort", required=False)
                    job.communicate(timeout=270)
                except BaseException:
                    job.kill()
            if job is not None and not passed:
                marker = state()
                if marker in {b"unsubscribe_failed", b"unregister_failed", b"installation_cleanup_failed",
                              b"removal_failed", b"initialization_failed", b"subscription_failed",
                              b"registration_failed", b"display_failed", b"ready_failed"}:
                    print("Device reported " + marker.decode())
            for pkg in reversed(installed):
                adb("uninstall", pkg, required=False, timeout=45)
                require(not adb("shell", "pm", "path", pkg, required=False))
            adb("logcat", "-b", "all", "-c", required=False)
    if not passed:
        print("::error::Isolated FCM check failed during " + phase + ". No retry.")
        return 1
    print("One matching private Android notification, local removal, unsubscribe, unregister, installation deletion and uninstall verified.")
    return 0


if __name__ == "__main__":
    try:
        exit_code = main()
    except BaseException:
        print("::error::Probe cleanup could not be confirmed. No retry.")
        exit_code = 1
    sys.exit(exit_code)
