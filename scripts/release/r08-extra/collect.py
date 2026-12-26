"""Preserve original screenshots and produce three proportional contact sheets on the isolated runner."""
from pathlib import Path
import hashlib
import json
import os
import re
import subprocess

from PIL import Image, ImageDraw, ImageFont, ImageStat

package = 'com.jobly.android'
out = Path('r08-evidence')
out.mkdir()
source = Path(__file__).with_name('JoblyR08ExtraTest.kt').read_text()
expected = re.findall(r'capture\("([0-9]{2}-[a-z0-9-]+)"\)', source)
assert len(expected) == 24 and [s[:2] for s in expected] == [f'{i:02}' for i in range(1, 25)]
assert source.count('@Test fun ') == 11
result = subprocess.run(['adb', 'shell', 'am', 'instrument', '-w', '-e', 'class',
                         package + '.JoblyR08ExtraTest', package + '.test/androidx.test.runner.AndroidJUnitRunner'],
                        text=True, stdout=subprocess.PIPE, stderr=subprocess.STDOUT, timeout=420)
print(result.stdout, flush=True)
verified = result.returncode == 0 and 'OK (11 tests)' in result.stdout and 'FAILURES!!!' not in result.stdout
records = []
font = ImageFont.load_default(size=17)
for group in range(3):
    board = Image.new('RGB', ((1800 if group < 2 else 1440), (1630 if group < 2 else 815)), '#f1f4fa')
    pen = ImageDraw.Draw(board)
    for index, label in enumerate(expected[group * 10:group * 10 + 10]):
        name = label + '.png'
        blob = subprocess.run(['adb','exec-out','run-as',package,'cat','files/r08-extra/' + name],
                              stdout=subprocess.PIPE, timeout=15).stdout
        if not blob.startswith(b'\x89PNG\r\n\x1a\n'):
            print('Missing:',name)
            continue
        (out / name).write_bytes(blob)
        with Image.open(out / name) as raw:
            img = raw.convert('RGB')
        w,h = img.size
        assert w >= 720 and h > w and max(ImageStat.Stat(img.crop((0,h//15,w,14*h//15))).stddev) > 5, name
        records.append(dict(name=name, width=w, height=h, sha256=hashlib.sha256(blob).hexdigest()))
        img.thumbnail((336,760),Image.Resampling.LANCZOS)
        x,y = (index % 5)*360, (index // 5)*815
        board.paste(img, (x+(360-img.width)//2,y+10))
        pen.text((x+12,y+782),label,fill='#132c4b',font=font)
    board.save(out / f'planche-{group + 1}.jpg', quality=94, subsampling=0)
passed = verified and len(records)==24 and records[22]["sha256"]!=records[23]["sha256"]
(out / 'manifest.json').write_text(json.dumps(dict(commit=os.environ['GITHUB_SHA'],api=35,
    synthetic=True,passed=passed,files=records),indent=2)+'\n')
assert passed, 'Require eleven successful tests and all twenty-four PNGs'
print('11/11 Android scenarios, 24/24 full-size PNGs, 3 scaled contact sheets')
