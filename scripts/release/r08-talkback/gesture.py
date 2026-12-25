"""Drive only this CI job's local Android emulator through its authenticated touch API."""
import os
from pathlib import Path
import sys
import time
import grpc
from touch_pb2 import Touch, TouchEvent


def connection():
    # Android Emulator writes a private discovery file per running AVD.
    roots = [Path('/run/user') / str(os.getuid()), Path.home() / '.android',
             Path('/tmp') / ('android-' + os.environ.get('USER', 'runner'))]
    if os.getenv('XDG_RUNTIME_DIR'):
        roots.insert(0, Path(os.environ['XDG_RUNTIME_DIR']))
    for root in roots:
        for f in (root / 'avd/running').glob('pid_*.ini'):
            d = {}
            for line in f.read_text().splitlines():
                k, _, v = line.partition('=')
                d[k.strip()] = v.strip()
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


try:
    gesture(sys.argv[1], int(sys.argv[2]), int(sys.argv[3]))
except grpc.RpcError as exc:
    sys.exit('Local virtual touch unavailable: ' + exc.code().name)
except Exception as exc:
    sys.exit('Local virtual touch unavailable: ' + type(exc).__name__)
