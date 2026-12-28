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
import mediapipe as mp
catalog=json.loads(pathlib.Path('assets/jia/ultra/appearance-catalog.json').read_text())["references"]
opt=mp.tasks.vision.FaceLandmarkerOptions(
    base_options=mp.tasks.BaseOptions(model_asset_path=sys.argv[2]),
    running_mode=mp.tasks.vision.RunningMode.IMAGE,num_faces=2,
    min_face_detection_confidence=.65,min_face_presence_confidence=.65)
with mp.tasks.vision.FaceLandmarker.create_from_options(opt) as detector:
    def ratios(rgb):
        rgb=np.ascontiguousarray(rgb)
        r=detector.detect(mp.Image(image_format=mp.ImageFormat.SRGB,data=rgb))
        if len(r.face_landmarks)!=1:return None
        pts=np.array([(p.x*rgb.shape[1],p.y*rgb.shape[0]) for p in r.face_landmarks[0]])
        def dist(i,j):return np.linalg.norm(pts[i]-pts[j])
        w=dist(234,454)
        if w<3:return None
        return np.array([dist(a,b)/w for a,b in [(33,263),(61,291),(10,152),(1,152)]])
    for name in ['P0','P1']:
        src=next(item for item in catalog if item['reviewId']==review[name]['source'])
        ref=ratios(np.array(Image.open(src['paths'][0]).convert('RGB')))
        errors=[];close=[];dark=[]
        for a in [-15,0,15]:
            for expr in ['neutral','smile']:
                im=Image.open(out/(name+'_'+str(a)+'_'+expr+'_light.png')).convert('RGB')
                # Fixed central upper bust crop. No manual annotation or substituted detection.
                r=ratios(np.array(im.crop((210,0,870,760))))
                portrait=Image.open(out/(name+'_'+str(a)+'_'+expr+'_face.png')).convert('RGBA')
                background=Image.new('RGBA',portrait.size,'#f6f7ff');background.alpha_composite(portrait)
                detail=ratios(np.array(background.convert('RGB')))
                close.append(None if ref is None or detail is None else round(float(np.mean(abs(detail-ref))),4))
                black=Image.open(out/(name+'_'+str(a)+'_'+expr+'_dark.png')).convert('RGB')
                rd=ratios(np.array(black.crop((210,0,870,760))))
                dark.append(None if ref is None or rd is None else round(float(np.mean(abs(rd-ref))),4))
                if ref is not None and r is not None:errors.append(round(float(np.mean(abs(r-ref))),4))
                else:errors.append(None)
        print("JU_DETAIL",name,json.dumps(close),"dark",json.dumps(dark))
        review[name]['portraitDiagnostic']=close
        review[name]['dark']=dark
        review[name]['referenceDistances']=errors
        print("JU_COMPARISON",name,"reference",ref is not None,"detected",sum(e is not None for e in errors),"of 6",json.dumps(errors),"review=false")
manifest=json.dumps(review,sort_keys=True,ensure_ascii=False)
(out/'review.json').write_text(manifest)
print("JU_REPORT",hashlib.sha256(manifest.encode()).hexdigest())
