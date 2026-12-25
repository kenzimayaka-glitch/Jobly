"""Drive only this CI job's local Android emulator through its authenticated touch API."""
import os
import base64
import struct
from pathlib import Path
import re
import subprocess
import sys
import time
import grpc
from touch_pb2 import Touch, TouchEvent


def adb(*args):
    return subprocess.check_output(['adb', '-s', 'emulator-5554', *args], timeout=8,
                                   stderr=subprocess.STDOUT, text=True).strip()


def connection():
    # Android Emulator writes a private discovery file per running AVD.
    roots = [Path('/run/user') / str(os.getuid()), Path.home() / '.android',
             Path('/tmp') / ('android-' + os.environ.get('USER', 'runner'))]
    for name in ('ANDROID_USER_HOME', 'ANDROID_EMULATOR_HOME', 'TMPDIR', 'XDG_RUNTIME_DIR'):
        if os.getenv(name):
            roots.insert(0, Path(os.environ[name]))
    for root in roots:
        for f in (root / 'avd/running').glob('pid_*.ini'):
            if f.is_symlink() or f.stat().st_uid != os.getuid():
                continue
            d = {}
            for line in f.read_text().splitlines():
                k, _, v = line.partition('=')
                d[k.strip()] = v.strip()
            print('AVD controller metadata present, local port:', bool(d.get('grpc.port')),
                  'authenticated:', bool(d.get('grpc.token')))
            if d.get('avd.name', 'test') != 'test' or d.get('port.serial', '5554') != '5554':
                continue
            if d.get('grpc.port', '').isdigit() and d.get('grpc.token'):
                return d['grpc.port'], d['grpc.token']
    raise RuntimeError('No authenticated local touch interface')


def gesture(mode, x, y):
    port, token = connection()
    with grpc.insecure_channel('127.0.0.1:' + port) as channel:
        send = channel.unary_unary('/android.emulation.control.EmulatorController/sendTouch')

        def contact(pressure):
            event = TouchEvent(touches=[Touch(x=x, y=y, identifier=1, pressure=pressure)])
            send(event.SerializeToString(), timeout=4,
                 metadata=(('authorization', 'Bearer ' + token),))

        for i in range(2 if mode == 'double' else 1):
            if i:
                time.sleep(.075)
            contact(64)
            try:
                time.sleep(.065 if mode == 'double' else .75)
            finally:
                contact(0)


def panel_touch(mode, x, y):
    # Use the primary AVD's virtual multitouch panel, ahead of Android's
    # accessibility input filter on the runner’s disposable API 35 AVD.
    w, h = map(int, re.findall(r'(\d+)x(\d+)', adb('shell', 'wm', 'size'))[-1])
    if not (0 < x < w and 0 < y < h):
        raise ValueError('Target outside display')
    if mode not in ('explore', 'double'):
        raise ValueError('Invalid mode')
    candidates = []
    mapper = re.split(r'^\s*Device \d+:\s*', adb('shell','dumpsys','input'), flags=re.M)
    for device in adb('shell', 'getevent', '-lp').split('add device '):
        path = re.search(r'(/dev/input/event\d+)\b', device)
        name = re.search(r'name:\s*"([a-zA-Z0-9 _.-]+)"', device)
        mx = re.search(r'ABS_MT_POSITION_X[^\n]*max (\d+)', device)
        my = re.search(r'ABS_MT_POSITION_Y[^\n]*max (\d+)', device)
        if not (path and name and mx and my and 'ABS_MT_TRACKING_ID' in device):
            continue
        label = name.group(1)
        if 'touch' not in label.lower() or 'pad' in label.lower():
            continue
        primary = any(section.splitlines()[0].strip() == label and
                      re.search(r'Viewport[^\n]*\bdisplayId=0\b', section, re.I)
                      for section in mapper if section)
        print('AVD multitouch:', label, path.group(1), 'display0:', primary,
              'pressure:', 'ABS_MT_PRESSURE' in device)
        if primary or label in ('virtio_input_multi_touch_1', 'virtio_input_multi_touch'):
            candidates.append((primary, label, path.group(1), device, int(mx.group(1)), int(my.group(1))))
    if not candidates:
        raise RuntimeError('No primary virtual touchscreen')
    _, label, panel, props, xmax, ymax = max(candidates, key=lambda c: (c[1]=='virtio_input_multi_touch_1',c[0]))
    x, y = round(x*xmax/(w-1)), round(y*ymax/(h-1))
    print('Primary AVD panel', label, panel, 'raw point', x, y)
    commands = ['set -e']
    # On a slow emulator, spawning a command per axis makes two taps look like
    # separate holds. Batch a complete input frame for each press and release.
    frame=bytearray()
    prepared=[]
    if mode=='double':
        assert adb('shell','getprop','ro.product.cpu.abi') == 'x86_64'
        assert adb('shell','id','-u')=='0' and adb('shell','getprop','ro.debuggable')=='1'
        prepared=['set -e', 'd=$(mktemp -d /data/local/tmp/jobly-screen.XXXXXX)', 'trap \'rm -rf "$d"\' EXIT']
    def ev(event, code, value):
        if mode!='double':
            commands.append(f'sendevent {panel} {event} {code} {value}')
            return
        frame.extend(struct.pack('<qqHHi',0,0,event,code,value))
        if event==0:
            name='f'+str(len(prepared))
            encoded=base64.b64encode(frame).decode('ascii')
            prepared.append(f'echo {encoded} | base64 -d > "$d/{name}"')
            commands.append(f'cat "$d/{name}" > {panel}')
            frame.clear()
    for i in range(2 if mode == 'double' else 1):
        if i:
            commands.append('sleep 0.045')
        if 'ABS_MT_SLOT' in props:
            ev(3,47,0)
        ev(3,57,10+i)
        ev(3,53,x)
        ev(3,54,y)
        if 'ABS_MT_PRESSURE' in props:
            ev(3,58,64)
        if 'ABS_MT_TOUCH_MAJOR' in props:
            ev(3,48,8)
        if 'BTN_TOUCH' in props:
            ev(1,330,1)
        ev(0,0,0)
        commands.append('sleep 0.04' if mode=='double' else 'sleep 0.75')
        if 'ABS_MT_PRESSURE' in props:
            ev(3,58,0)
        ev(3,57,-1)
        if 'BTN_TOUCH' in props:
            ev(1,330,0)
        ev(0,0,0)
    try:
        adb('shell', '; '.join(prepared+commands))
    except subprocess.CalledProcessError as error:
        for reason in ['Permission denied', 'Read-only', 'not found', 'Invalid argument']:
            if reason in (error.output or ''):
                print('AVD input error:', reason)
        raise


if (os.getenv('GITHUB_ACTIONS') != 'true' or
        '1' not in (adb('shell', 'getprop', 'ro.kernel.qemu'), adb('shell', 'getprop', 'ro.boot.qemu')) or
        adb('shell', 'getprop', 'ro.build.version.sdk') != '35' or
        'test' not in adb('emu', 'avd', 'name').splitlines()):
    sys.exit('Expected the temporary test AVD on API 35')
mode, x, y = sys.argv[1], int(sys.argv[2]), int(sys.argv[3])
try:
    panel_touch(mode, x, y)
    print('Primary Android AVD touch ·', mode)
except (RuntimeError, subprocess.CalledProcessError) as exc:
    print('AVD panel unavailable:', type(exc).__name__)
    gesture(mode, x, y)
    print('Android EmulatorController ·', mode)
