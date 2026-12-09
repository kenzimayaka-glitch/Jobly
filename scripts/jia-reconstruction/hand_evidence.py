"""Private hand landmark coverage on the already authorized reference corpus.
Only counts are logged; no landmarks, source names or images are published.
This is a feasibility assessment, not a hand reconstruction or identity check.
"""
import hashlib,json,math,pathlib,sys
import cv2,mediapipe as mp,numpy as np
from PIL import Image,ImageOps
root=pathlib.Path.cwd().resolve()
manifest=json.loads((root/"assets/jia/ultra/reference-manifest.json").read_text())
seen=set();counts={"photoSources":0,"videoSources":0,"sampledFrames":0,"framesWithHand":0,"framesWithTwoHands":0}
sides={k:{"frames":0,"sources":set(),"holdoutSources":set(),"lengths":{},"holdoutLengths":{}} for k in ("Left","Right")}
with mp.solutions.hands.Hands(static_image_mode=True,max_num_hands=2,min_detection_confidence=.7) as detector:
    def assess(rgb,sha):
        counts["sampledFrames"]+=1
        result=detector.process(np.ascontiguousarray(rgb))
        labels=set()
        for landmarks,classification,world in zip(result.multi_hand_landmarks or [],result.multi_handedness or [],result.multi_hand_world_landmarks or []):
            category=classification.classification[0]
            pts=np.array([(p.x,p.y,p.z) for p in landmarks.landmark],dtype=float)
            if pts.shape!=(21,3) or not np.isfinite(pts).all() or category.score<.7:continue
            if np.any(pts[:,:2]<0) or np.any(pts[:,:2]>1):continue
            h,w=rgb.shape[:2]
            span=np.ptp(pts[:,:2],axis=0)*[w,h]
            if min(span)<45:continue
            # MediaPipe handedness assumes mirrored input. Retain provider
            # labels only; do not claim anatomical side without source review.
            if category.label in sides:
                labels.add(category.label)
                wpts=np.array([(p.x,p.y,p.z) for p in world.landmark],dtype=float)
                chains=((0,1,2,3,4),(0,5,6,7,8),(0,9,10,11,12),(0,13,14,15,16),(0,17,18,19,20))
                if wpts.shape==(21,3) and np.isfinite(wpts).all():
                    palm=float(np.linalg.norm(wpts[9]-wpts[0]))
                    if palm>1e-5:
                        ratios=np.array([np.linalg.norm(wpts[b]-wpts[a])/palm for chain in chains for a,b in zip(chain,chain[1:])])
                        if np.all((ratios>.015)&(ratios<2.5)):
                            s=sides[category.label]
                            bucket=s["holdoutLengths"] if int(sha[:8],16)%5==0 else s["lengths"]
                            bucket.setdefault(sha,[]).append(ratios)
        if labels:counts["framesWithHand"]+=1
        if len(labels)==2:counts["framesWithTwoHands"]+=1
        for label in labels:
            s=sides[label];s["frames"]+=1;s["sources"].add(sha)
            if int(sha[:8],16)%5==0:s["holdoutSources"].add(sha)
    for f in manifest["files"]:
        path=(root/f["path"]).resolve()
        if root/"assets/jia/reference-photos" not in path.parents:raise ValueError("Invalid path")
        raw=path.read_bytes();sha=hashlib.sha1(("blob "+str(len(raw))+"\0").encode()+raw).hexdigest()
        if sha!=f["gitBlobSha1"] or len(raw)!=f["bytes"]:raise ValueError("Reference integrity mismatch")
        if sha in seen:continue
        seen.add(sha)
        if f["kind"]=="photo":
            counts["photoSources"]+=1
            with Image.open(path) as image:assess(np.asarray(ImageOps.exif_transpose(image).convert("RGB")),sha)
        elif f["kind"]=="video":
            counts["videoSources"]+=1
            cap=cv2.VideoCapture(str(path))
            try:
                fps=cap.get(cv2.CAP_PROP_FPS)
                if not cap.isOpened() or not math.isfinite(fps) or fps<=0:raise ValueError("Invalid video")
                i=0;next_sample=0.
                while True:
                    ok,frame=cap.read()
                    if not ok:break
                    if i/fps+1e-6>=next_sample:
                        assess(cv2.cvtColor(frame,cv2.COLOR_BGR2RGB),sha);next_sample+=.5
                    i+=1
                if not i:raise ValueError("Empty video")
            finally:cap.release()
if counts["photoSources"]!=manifest["counts"]["uniquePhoto"] or counts["videoSources"]!=manifest["counts"]["uniqueVideo"]:raise ValueError("Incomplete hand corpus")
def fit_lengths(s):
    train=np.array([np.median(a,axis=0) for a in s["lengths"].values()])
    hold=np.array([np.median(a,axis=0) for a in s["holdoutLengths"].values()])
    if len(train)<2 or not len(hold):return {"fitAvailable":False,"trainSources":len(train),"holdoutSources":len(hold)}
    fit=np.median(train,axis=0)
    error=np.abs(hold-fit)/np.maximum(fit,1e-8)
    return {"fitAvailable":True,"trainSources":len(train),"holdoutSources":len(hold),"segments":len(fit),"medianRelativeHoldoutError":float(np.median(error)),"p90RelativeHoldoutError":float(np.quantile(error,.9)),"anatomicalCalibrationQualified":False}
print("JIA_HAND_EVIDENCE "+json.dumps({"counts":counts,"providerLabels":{k:{"frames":v["frames"],"distinctSources":len(v["sources"]),"holdoutSources":len(v["holdoutSources"])} for k,v in sides.items()},"segmentFit":{k:fit_lengths(v) for k,v in sides.items()},"anatomicalSideVerified":False,"rigQualified":False},allow_nan=False))

# Private fitted segment lengths, never logged or uploaded. Provider labels
# remain unverified anatomical sides.
if len(sys.argv)==2:
    out=pathlib.Path(sys.argv[1]).resolve()
    if out==root or root in out.parents or not out.is_dir():raise ValueError("Private workspace required")
    fitted={}
    for label,s in sides.items():
        if not fit_lengths(s)["fitAvailable"]:raise ValueError("Insufficient independent hand evidence")
        fitted[label]=np.median(np.array([np.median(a,axis=0) for a in s["lengths"].values()]),axis=0).tolist()
    (out/"hand-fit-private.json").write_text(json.dumps(fitted,allow_nan=False))
