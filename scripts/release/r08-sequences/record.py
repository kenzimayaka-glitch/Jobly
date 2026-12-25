"""Isolated account-free Android screen recordings. Capture only the marked part of each test."""
from pathlib import Path
import subprocess as sp
import re
import time

PACKAGE = 'com.jobly.android'
OUT = Path('motion-evidence')
OUT.mkdir(exist_ok=True)
SESSION = 'com.jobly.android.test/androidx.test.runner.AndroidJUnitRunner'

def adb(*args, check=True):
    return sp.run(['adb', *args], stdout=sp.PIPE, stderr=sp.STDOUT, text=True, timeout=18, check=check).stdout.strip()

def app(*args, **kwargs):
    return adb('shell','run-as',PACKAGE,*args,**kwargs)

def wait_file(process, name, limit):
    until = time.monotonic() + limit
    while time.monotonic() < until and process.poll() is None:
        if app('cat','files/'+name, check=False) == 'ready':
            return
        time.sleep(0.20)
    raise RuntimeError('Instrumentation stopped before '+name+' or timed out')

def record(name):
    print('Recording:', name, flush=True)
    app('rm', '-f', *['files/movie'+s for s in ('Ready','Done','Go','Stop')])
    target = '/sdcard/jobly-'+name+'.mp4'
    adb('shell','rm','-f',target)
    output = Path('/tmp/jobly-'+name+'.log')
    with output.open('w') as log:
        proc = sp.Popen(['adb','shell','am','instrument','-w','-e','class',
            PACKAGE+'.JoblyMoreSequencesTest#'+name, SESSION], stdout=log, stderr=sp.STDOUT)
        child = None
        pid = None
        try:
            wait_file(proc, 'movieReady', 65)
            child = sp.Popen(['adb','shell','screenrecord','--size','576x1280','--bit-rate','1500000',
                '--time-limit','30',target])
            time.sleep(1.25)
            pid = adb('shell','pidof','screenrecord',check=False)
            if child.poll() is not None or not re.fullmatch('[0-9]+',pid):
                raise RuntimeError('Recorder did not start')
            app('touch','files/movieGo')
            wait_file(proc,'movieDone',26)
            adb('shell','kill','-2',pid)
            child.wait(timeout=12)
            pid = None
            app('touch','files/movieStop')
            proc.wait(timeout=30)
            report = output.read_text()
            if 'OK (1 test)' not in report and 'OK (1 tests)' not in report:
                raise RuntimeError('A complete pass was required for '+name)
            if 'FAILURES!!!' in report or 'INSTRUMENTATION_FAILED' in report:
                raise RuntimeError('Instrumentation failure')
            adb('pull',target,str(OUT/(name+'.mp4')))
        except Exception:
            if pid and re.fullmatch('[0-9]+',pid) and child is not None and child.poll() is None:
                adb('shell','kill','-2',pid,check=False)
            print(output.read_text()[-4200:],flush=True)
            raise
        finally:
            if child is not None and child.poll() is None:
                child.terminate()
            if proc.poll() is None:
                adb('shell','am','force-stop',PACKAGE,check=False)
                proc.terminate()
            adb('shell','rm','-f',target,check=False)

if adb('shell','settings','get','global','airplane_mode_on') != '1':
    raise SystemExit("Airplane mode is required")
failed = []
for name in ('profiles','otp','workspace','referral','activation','portrait','mobility','career'):
    try:
        record(name)
    except Exception as error:
        print('::error::'+name+' failed: '+str(error),flush=True)
        failed.append(name)
if failed:
    raise SystemExit('Failed sequences: '+', '.join(failed))
