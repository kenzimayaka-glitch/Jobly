import json,hashlib,sys,pathlib,cv2
import numpy as np
from PIL import Image
out=pathlib.Path(sys.argv[1]).resolve()
assert pathlib.Path.cwd() not in out.parents
review=json.loads((out/'review.json').read_text())
def load(n):
    a=Image.open(out/(n+'.png')).convert("RGBA")
    assert a.size==(1080,1440)
    return a
def diff(a,b):
    # Ignore small differences caused by ray sampling.
    return round(float(np.mean(np.max(np.abs(np.array(a.resize((135,180)),float)-np.array(b.resize((135,180)),float)),axis=2)>20)),6)
for name,rec in review.items():
    result={}
    for angle in [-15,0,15]:
        key=name+"_"+str(angle)
        a=load(key+"_neutral")
        b=load(key+"_smile")
        result[str(angle)]={"smile":diff(a,b),"turn":diff(a,load(name+"_0_neutral"))}
        if angle==0:result[str(angle)]['gesture']=diff(a,load(key+"_gesture"))
        for state,im in [('neutral',a),('smile',b)]:
            assert im.getchannel('A').getextrema()==(0,255)
            for bg,color in [('light','#f6f7ff'),('dark','#10182d')]:
                frame=Image.new("RGBA",im.size,color);frame.alpha_composite(im)
                frame.convert("RGB").save(out/(key+"_"+state+"_"+bg+".png"))
    rec['measurements']=result
    print("JU_REVIEW",name,json.dumps(result))
review['outfitDelta']=diff(load('P0_0_neutral'),load('P1_0_neutral'))
assert review['outfitDelta']>0.001
print("JU_LOOK_DELTA",review['outfitDelta'])
manifest=json.dumps(review,sort_keys=True,ensure_ascii=False)
(out/'review.json').write_text(manifest)
print("JU_REPORT",hashlib.sha256(manifest.encode()).hexdigest())
