from PIL import Image,ImageChops
from pathlib import Path
import base64, statistics, json
def read(k,d='current'):
    return Image.open(f'{d}/{k}.png').convert('RGB')
def top(k,d='current'):
    return int(float(Path(f'{d}/{k}.txt').read_text().split()[1]))
def change(a,b):
    return ImageChops.difference(a,b).getbbox()
def crop(a,y):return a.crop((0,0,a.width,y))
def proof(name,frames):
    out=Image.new('RGB',(4*188,((len(frames)+3)//4)*376))
    for i,img in enumerate(frames):out.paste(img.resize((188,376)),((i%4)*188,(i//4)*376))
    out.save(name+'.jpg',quality=88)
    data=base64.b64encode(Path(name+'.jpg').read_bytes()).decode()
    for i in range(0,len(data),2200):print('SCREEN-'+name,data[i:i+2200])
ok=True
for k in ['login','signup','return']:
    a=read(k,'baseline');b=read(k)
    y=top(k,'baseline');z=top(k)
    box=change(a,b)
    print('REST',k,y,z,box)
    ok &= not box or (k=='signup' and not change(a.crop((0,y+85,a.width,a.height)),b.crop((0,y+85,a.width,a.height))))
proof('before',[read(k,d) for k in ['login','signup'] for d in ['baseline','current']])
for label in ['frL','enD','arD']:
    frames=[]
    for side in ['in','out']:
        k=label+side
        paths=sorted(Path('current').glob(k+'*.png'))
        if not paths:ok=False;continue
        y=[top(p.stem) for p in paths]
        ims=[read(p.stem) for p in paths]
        outside=[change(crop(ims[0],min(y)),crop(im,min(y))) for im in ims]
        for j,bounds in enumerate(outside):
            if bounds:
                import PIL.ImageStat
                stat=PIL.ImageStat.Stat(ImageChops.difference(crop(ims[0],min(y)),crop(ims[j],min(y))))
                print('DIFF',k,j,bounds,stat.extrema,stat.sum)
        mid=change(ims[len(ims)//2],ims[-1])
        print('SWEEP',k,len(ims),min(y),max(y),'outer',sum(bool(r) for r in outside),next((r for r in outside if r),None),'inner',mid)
        ok &= len(ims)==(18 if label=='frL' else 6) and min(y)==max(y) and not any(outside) and bool(mid)
        frames.extend(ims[::3] if label=='frL' else ims)
        if label=='frL':
            for i,im in enumerate(ims):im.resize((540,1080)).save(f'{k}{i:02}.jpg',quality=93)
    if frames:proof(label,frames)
if Path('current/timing.txt').exists():
    ts=sorted(int(n)/1000 for n in Path('current/timing.txt').read_text().split())
    print('WINDOW_METRICS_MS',len(ts),statistics.median(ts),ts[int(len(ts)*.95)],max(ts))
for lang in ['fr','en','ar']:
    frames=[]
    for side in (['Launch','Back','Verify','Reset','Done','Exit'] if lang=='fr' else ['Launch','Back']):
        k='rec'+lang+side
        paths=sorted(Path('current').glob(k+'*.png'))
        if len(paths)!=4:
            ok=False
            print('MISSING',k,len(paths))
            continue
        ims=[read(p.stem) for p in paths]
        y=[top(p.stem) for p in paths]
        outside=[change(crop(ims[0],min(y)),crop(im,min(y))) for im in ims]
        for j,bounds in enumerate(outside):
            if bounds:
                import PIL.ImageStat
                stat=PIL.ImageStat.Stat(ImageChops.difference(crop(ims[0],min(y)),crop(ims[j],min(y))))
                print('DIFF',k,j,bounds,stat.extrema,stat.sum)
        mid=change(ims[1],ims[-1])
        print('RECOVERY',k,min(y),max(y),'outer',sum(bool(r) for r in outside),'inner',mid)
        ok &= min(y)==max(y) and not any(outside) and bool(mid)
        frames.extend(ims)
    if frames:proof("rec"+lang,frames)
    if Path('current/resumed'+lang+'.png').exists():
        raw=read('rec'+lang+'Launch00')
        cut=top('rec'+lang+'Launch00')
        resumed=change(crop(read("resumed"+lang),cut),crop(raw,cut))
        print('RESUMED',lang,resumed)
        ok &= bool(resumed)
    else:ok=False
assert ok
