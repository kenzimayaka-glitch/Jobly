"""Offline Android 15 UI evidence with the real on-screen keyboard visible."""
import hashlib
import json
import os
import subprocess
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont, ImageStat

package = "com.jobly.android"
out = Path("r08-ime-evidence")
out.mkdir()
desk = ["DeskRenderTest#homeSearchRequestsAllJobsAndResetsPreviousPage",
        "DeskRenderTest#publicPassActionsAreReachableInShortViewportAtDoubleFontScale"]
scenes = ["JoblyImeTest#homeKeyboard", "JoblyImeTest#paymentKeyboard", "JoblyImeTest#cvKeyboard"]
labels = ["01-accueil-clavier", "02-recherche", "03-paiement-clavier", "04-paiement-lu", "05-cv-clavier"]
checks = {}


def adb(*args):
    return subprocess.run(["adb", *args], stdout=subprocess.PIPE, timeout=25, check=True).stdout


# Choose an installed software keyboard. No application or external package is downloaded.
installed = adb("shell", "ime", "list", "-a", "-s").decode().splitlines()
latin = next((entry.strip() for entry in installed if "latinime" in entry.lower()), None)
print("Installed IMEs", installed, flush=True)
if latin:
    adb("shell", "ime", "enable", latin)
    adb("shell", "ime", "set", latin)
selected = adb("shell", "settings", "get", "secure", "default_input_method").decode().strip()
print("Selected IME", selected, flush=True)
assert selected and selected != "null"
for keyboard, tests in [(0, desk), (1, scenes)]:
    adb("shell", "settings", "put", "secure", "show_ime_with_hard_keyboard", str(keyboard))
    assert adb("shell", "settings", "get", "secure", "show_ime_with_hard_keyboard").strip() == str(keyboard).encode()
    for test in tests:
        adb("logcat", "-c")
        cmd = ["adb", "shell", "am", "instrument", "-w", "-e", "class", package+"."+test,
               package+".test/androidx.test.runner.AndroidJUnitRunner"]
        result = subprocess.run(cmd, text=True, stdout=subprocess.PIPE, stderr=subprocess.STDOUT, timeout=110)
        print(test, result.stdout, flush=True)
        if keyboard:
            log = adb("logcat", "-d", "-s", "JoblyIme:I").decode(errors="replace")
            print(log[-900:], flush=True)
        checks[test] = result.returncode == 0 and "OK (1 test)" in result.stdout and "FAILURES!!!" not in result.stdout

records = []
board = Image.new("RGB", (1800, 815), "#f1f4fa")
draw = ImageDraw.Draw(board)
font = ImageFont.load_default(size=17)
for i, label in enumerate(labels):
    try:
        for ext in (".png", ".json"):
            raw = adb("exec-out", "run-as", package, "cat", "files/r08-ime/"+label+ext)
            if ext == ".png" and raw.startswith(b"\x89PNG") or ext == ".json" and raw.startswith(b"{"):
                (out/(label+ext)).write_bytes(raw)
        path = out/(label+".png")
        m = json.loads((out/(label+".json")).read_text())
        print(label, m, flush=True)
        with Image.open(path) as image:
            image.load()
            img = image.convert("RGB")
        w, h = img.size
        assert w >= 720 and h > w and h == m["height"]
        assert max(ImageStat.Stat(img.crop((0,h//12,w,11*h//12))).stddev) > 5
        assert m["keyboard"] == label.endswith("-clavier")
        if m["keyboard"]:
            assert m["imeBottom"] > m["density"] * 120
        else:
            assert m["imeBottom"] == 0
        assert m["barTop"] - 2 <= m["nodeTop"] < m["nodeBottom"] <= h-max(m["imeBottom"],m["barBottom"])+2
        records.append(dict(file=path.name, sha256=hashlib.sha256(path.read_bytes()).hexdigest(), **m))
        img.thumbnail((336,760), Image.Resampling.LANCZOS)
        x = i * 360
        board.paste(img,(x+(360-img.width)//2,10))
        draw.text((x+12,782),label,fill="#132c4b",font=font)
    except (ValueError, OSError, AssertionError, subprocess.CalledProcessError) as exc:
        print(label, type(exc).__name__, flush=True)
board.save(out/"planche-ime.jpg", quality=94, subsampling=0)
passed = len(checks)==5 and all(checks.values()) and len(records)==5
report = dict(commit=os.environ["GITHUB_SHA"], ime=selected, api=35, synthetic=True, passed=passed,
              checks=checks, files=records)
(out/"manifest.json").write_text(json.dumps(report, indent=2)+"\n")
assert passed, "Five tests, five screenshots and valid safe bounds are required"
print("5/5 tests, 5/5 screen captures, 3/3 software keyboard checks")
