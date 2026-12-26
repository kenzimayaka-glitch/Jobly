"""Inject synthetic texts on the runner's emulator only. No SMS transmission APIs."""
import json, os, ssl, subprocess as sp, time, urllib.request
from pathlib import Path

assert os.environ['GITHUB_ACTIONS']=='true' and os.environ['RUNNER_ENVIRONMENT']=='github-hosted'
tmp=Path(os.environ['RUNNER_TEMP'])
ctx=ssl.create_default_context(cafile=str(tmp/'wire.pem'))
def read(path):
    with urllib.request.urlopen('https://127.0.0.1:18777/'+path,context=ctx,timeout=18) as response:
        return json.load(response)
def adb(*args):
    return sp.run(['adb',*args],stdout=sp.PIPE,stderr=sp.STDOUT,text=True,timeout=75,check=True).stdout.strip()
def instrument(case):
    result=adb('shell','am','instrument','-w','-e','class','com.jobly.android.MerchantSmsWireTest#'+case,
               'com.jobly.android.test/androidx.test.runner.AndroidJUnitRunner')
    if 'OK (1 test)' not in result:
        print([s.strip()[:160] for s in result.splitlines() if 'MerchantSmsWireTest.kt:' in s or 'JoblyFailure:' in s][:5])
        raise RuntimeError('Instrumentation '+case+' failed')
def inject(sender,body):
    assert sender in ['55570','55571','55572'] and len(body)<160
    result=adb('emu','sms','send',sender,body)
    assert 'OK' in result
def check_progress(label,condition,limit):
    until=time.monotonic()+limit
    while time.monotonic()<until:
        data=read('progress')
        assert not data['failed'],label
        if condition(data): return
        time.sleep(.6)
    raise RuntimeError(label+' timeout '+str(data))

assert adb('get-serialno').startswith('emulator-') and adb('shell','getprop','ro.kernel.qemu')=='1'
instrument('register')
print('PASS ADMIN session configured two operators and paired both receivers over private HTTPS using Android Keystore',flush=True)
texts=read('inbound')
assert len(texts)==2
inject('55570',texts[0][1])
time.sleep(4)
assert read('progress')['tries']==[0,0]
print('PASS no upload for unknown sender',flush=True)
inject(*texts[0])
check_progress('first Android delivery',lambda d:d['tries']==[1,0],85)
queue=adb('shell','run-as','com.jobly.android','ls','no_backup/payment_sms_queue')
names=[s for s in queue.splitlines() if s.endswith('.enc')]
assert len(names)==1
encrypted=adb('shell','run-as','com.jobly.android','cat','no_backup/payment_sms_queue/'+names[0])
assert encrypted and texts[0][1] not in encrypted and '98111111131' not in encrypted
print('PASS encrypted queue retained after HTTP 503',flush=True)
check_progress('WorkManager retry',lambda d:d['matches']==[True,False],120)
print('PASS MTN retry completed through WorkManager',flush=True)
inject(*texts[1])
check_progress('second Android delivery',lambda d:all(d['matches']),100)
time.sleep(3)
assert read('result')['ok'] is True
instrument('dispose')
assert read('complete')['ok'] is True
print('PASS both products, queue cleared, temporary profiles removed')
