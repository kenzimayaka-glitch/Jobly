"""Drive only this CI job's local Android emulator through its authenticated touch API."""
import os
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


def console_touch(mode, x, y):
    # Official emulator console, not 'adb shell input' which injects events
    # after Android's touch exploration filter. Use the virtual panel's units.
    size = adb('shell', 'wm', 'size')
    w, h = map(int, re.findall(r'(\d+)x(\d+)', size)[-1])
    if not (0 < x < w and 0 < y < h):
        raise ValueError('Target outside display')
    source = adb('shell', 'getevent', '-lp')
    for device in source.split('add device '):
        mx = re.search(r'ABS_MT_POSITION_X[^\n]*max (\d+)', device)
        my = re.search(r'ABS_MT_POSITION_Y[^\n]*max (\d+)', device)
        if mx and my and 'ABS_MT_TRACKING_ID' in device:
            x = round(x * int(mx.group(1)) / (w-1))
            y = round(y * int(my.group(1)) / (h-1))
            print("Virtual panel ranges", mx.group(1), my.group(1))
            break

    def send(*events):
        reply = adb('emu', 'event', 'send', *events, 'EV_SYN:0:0')
        if 'KO' in reply or 'OK' not in reply:
            raise RuntimeError('Emulator rejected touch event')

    for i in range(2 if mode == 'double' else 1):
        if i:
            time.sleep(.06)
        send('EV_ABS:ABS_MT_SLOT:0', 'EV_ABS:ABS_MT_TRACKING_ID:'+str(i+1),
             'EV_ABS:ABS_MT_POSITION_X:'+str(x), 'EV_ABS:ABS_MT_POSITION_Y:'+str(y),
             'EV_KEY:BTN_TOUCH:1')
        try:
            time.sleep(.045 if mode == 'double' else .75)
        finally:
            send('EV_ABS:ABS_MT_TRACKING_ID:-1', 'EV_KEY:BTN_TOUCH:0')


if (os.getenv('GITHUB_ACTIONS') != 'true' or
        '1' not in (adb('shell', 'getprop', 'ro.kernel.qemu'), adb('shell', 'getprop', 'ro.boot.qemu')) or
        adb('shell', 'getprop', 'ro.build.version.sdk') != '35' or
        'test' not in adb('emu', 'avd', 'name').splitlines()):
    sys.exit('Expected the temporary test AVD on API 35')
mode, x, y = sys.argv[1], int(sys.argv[2]), int(sys.argv[3])
try:
    gesture(mode, x, y)
    print('Android EmulatorController ·', mode)
except (grpc.RpcError, RuntimeError) as exc:
    print('Local touch controller unavailable:', exc.code().name if isinstance(exc,grpc.RpcError) else type(exc).__name__)
    console_touch(mode, x, y)
    print('Android emulator console ·', mode)
