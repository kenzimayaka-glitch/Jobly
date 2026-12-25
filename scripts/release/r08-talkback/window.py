"""Click the visible Android emulator on this disposable X server only."""
import os,re,sys,subprocess as sp
assert os.getenv('GITHUB_ACTIONS')=='true' and os.getenv('DISPLAY')==':85'
def cmd(*args):
    return sp.check_output(args, text=True, timeout=8).strip()
assert cmd('adb','get-serialno')=='emulator-5554'
assert 'test' in cmd('adb','emu','avd','name').splitlines()
w,h=map(int,re.findall(r'(\d+)x(\d+)',cmd('adb','shell','wm','size'))[-1])
mode,x,y=sys.argv[1],int(sys.argv[2]),int(sys.argv[3])
assert 0<x<w and 0<y<h and mode in ('explore','double')
def xdo(*args):return cmd('xdotool',*args)
panels=[]
for wid in xdo('search','--onlyvisible','--name','.*').splitlines():
    args=dict(line.split('=',1) for line in xdo('getwindowgeometry','--shell',wid).splitlines() if '=' in line)
    W,H=int(args['WIDTH']),int(args['HEIGHT'])
    if W>190 and H>=360 and abs(W/H-w/h)<.08:
        if not re.search('emulator|test:5554',xdo('getwindowname',wid),re.I):continue
        panels.append((W*H,wid,W,H))
assert panels,"Visible emulator screen missing"
_,wid,W,H=max(panels)
scale=min(W/w,H/h)
cx,cy=round((W-scale*w)/2+x*scale),round((H-scale*h)/2+y*scale)
print("AVD display and target",W,H,cx,cy)
xdo('windowraise',wid,'windowfocus',wid,'mousemove','--window',wid,str(cx),str(cy))
if mode=='explore':
    xdo('mousedown','1','sleep','.75','mouseup','1')
else:
    xdo('mousedown','1','sleep','.06','mouseup','1','sleep','.06','mousedown','1','sleep','.06','mouseup','1')
