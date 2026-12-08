"""Local-only draft geometry from authorized J'IA references; no identity matching.
Run from repository root. Output must be a fresh directory outside the repository.
The result is a partial facial surface, NOT a qualified digital human.
"""
import argparse, hashlib, json, math, os, pathlib
import cv2
import mediapipe as mp
import numpy as np
from PIL import Image, ImageOps
from multiview import BINS,pose_bin,fuse,similarity_align

def main():
    p=argparse.ArgumentParser()
    p.add_argument("--model",required=True,type=pathlib.Path)
    p.add_argument("--topology",required=True,type=pathlib.Path)
    p.add_argument("--out",required=True,type=pathlib.Path)
    a=p.parse_args()
    root=pathlib.Path.cwd().resolve()
    out=a.out.resolve()
    if out==root or root in out.parents or out.exists():
        raise ValueError("Use fresh private output outside repository")
    out.mkdir(mode=0o700,parents=True)
    os.umask(0o077)
    manifest_bytes=(root/"assets/jia/ultra/reference-manifest.json").read_bytes()
    manifest=json.loads(manifest_bytes)
    refs=manifest["files"]
    unique=set()
    counts=dict(photos=0,videos=0,frames=0,usable=0,rejected=0)
    best=None
    candidates={b:{} for b in BINS}
    holdout={b:0 for b in BINS}
    coverage={b:0 for b in BINS}
    options=mp.tasks.vision.FaceLandmarkerOptions(
        base_options=mp.tasks.BaseOptions(model_asset_path=str(a.model.resolve())),
        running_mode=mp.tasks.vision.RunningMode.IMAGE,
        num_faces=2, min_face_detection_confidence=0.65,
        min_face_presence_confidence=0.65, output_face_blendshapes=True, output_facial_transformation_matrixes=True)
    with mp.tasks.vision.FaceLandmarker.create_from_options(options) as detector:
        def assess(rgb, sha, timestamp):
            nonlocal best
            counts["frames"]+=1
            h,w=rgb.shape[:2]
            result=detector.detect(mp.Image(image_format=mp.ImageFormat.SRGB,data=np.ascontiguousarray(rgb)))
            if len(result.face_landmarks)!=1 or len(result.face_landmarks[0])!=478:
                counts["rejected"]+=1
                return
            xyz=np.array([(q.x*w,q.y*h,q.z*w) for q in result.face_landmarks[0][:468]],dtype=float)
            if not np.isfinite(xyz).all():
                counts["rejected"]+=1
                return
            lo=xyz[:,:2].min(axis=0); hi=xyz[:,:2].max(axis=0)
            x0,y0=np.floor(lo).astype(int); x1,y1=np.ceil(hi).astype(int)
            if x0<0 or y0<0 or x1>=w or y1>=h or min(x1-x0,y1-y0)<90:
                counts["rejected"]+=1
                return
            crop=cv2.cvtColor(rgb[y0:y1,x0:x1],cv2.COLOR_RGB2GRAY)
            sharp=float(cv2.Laplacian(cv2.resize(crop,(256,256)),cv2.CV_64F).var())
            if sharp<20:
                counts["rejected"]+=1
                return
            scores={s.category_name:s.score for s in result.face_blendshapes[0]} if result.face_blendshapes else {}
            left,right,nose=xyz[33],xyz[263],xyz[1]
            baseline=float(np.linalg.norm(left-right))
            if baseline<1:
                counts["rejected"]+=1
                return
            symmetry=abs(float(np.linalg.norm(nose-left)-np.linalg.norm(nose-right)))/baseline
            tilt=abs(float(left[1]-right[1]))/baseline
            expression=sum(float(scores.get(k,0)) for k in ("jawOpen","mouthSmileLeft","mouthSmileRight","eyeBlinkLeft","eyeBlinkRight","mouthPucker"))
            score=math.log1p(sharp)+math.log1p(min(x1-x0,y1-y0))-4*symmetry-3*tilt-3*expression
            counts["usable"]+=1
            transforms=result.facial_transformation_matrixes
            label=pose_bin(transforms[0]) if transforms else None
            if label is not None:
                coverage[label]+=1
                # Entire source held out, not individual adjacent video frames.
                if int(sha[:8],16)%5==0:
                    holdout[label]+=1
                    return
                if expression<=1.0:
                    bucket=candidates[label]
                    old=bucket.get(sha)
                    if old is None or score>old[0]:
                        bucket[sha]=(score,xyz.copy(),sha,timestamp,w,h,rgb.copy() if label=="front" else None)
                    if len(bucket)>6:
                        del bucket[min(bucket,key=lambda k:bucket[k][0])]
            # Fallback selection remains training-only.
            if int(sha[:8],16)%5!=0 and (best is None or score>best[0]):
                best=(score,xyz.copy(),sha,timestamp,w,h,rgb.copy())
        for f in refs:
            source=(root/f["path"]).resolve()
            if root/"assets/jia/reference-photos" not in source.parents: raise ValueError("Invalid path")
            raw=source.read_bytes()
            sha=hashlib.sha1(("blob "+str(len(raw))+"\0").encode()+raw).hexdigest()
            if len(raw)!=f["bytes"] or sha!=f["gitBlobSha1"]: raise ValueError("Reference integrity mismatch")
            if sha in unique: continue
            unique.add(sha)
            if f["kind"]=="photo":
                counts["photos"]+=1
                with Image.open(source) as im: assess(np.asarray(ImageOps.exif_transpose(im).convert("RGB")),sha,None)
            elif f["kind"]=="video":
                counts["videos"]+=1
                cap=cv2.VideoCapture(str(source))
                try:
                    fps=cap.get(cv2.CAP_PROP_FPS)
                    if not cap.isOpened() or not math.isfinite(fps) or fps<=0: raise ValueError("Invalid video")
                    index=0; next_sample=0.; decoded=0
                    while True:
                        ok,bgr=cap.read()
                        if not ok: break
                        decoded+=1
                        if index/fps+1e-6>=next_sample:
                            assess(cv2.cvtColor(bgr,cv2.COLOR_BGR2RGB),sha,index/fps)
                            next_sample+=.5
                        index+=1
                    if decoded==0: raise ValueError("Empty video")
                finally: cap.release()
    if counts["photos"]!=manifest["counts"]["uniquePhoto"] or counts["videos"]!=manifest["counts"]["uniqueVideo"]: raise ValueError("Incomplete corpus")
    if best is None: raise RuntimeError("No usable training frame")
    front=sorted(candidates["front"].values(),key=lambda x:x[0],reverse=True)
    if front: best=front[0]
    _,xyz,sha,timestamp,w,h,rgb=best
    # Distinct source per selected pose; never mix adjacent frames of one video.
    chosen={}; used_sources={sha}
    if front:
        for label in BINS[1:]:
            for candidate in sorted(candidates[label].values(),key=lambda x:x[0],reverse=True):
                if candidate[2] not in used_sources:
                    chosen[label]=candidate[1]; used_sources.add(candidate[2]); break
    # Project only the visible face from the selected frame, not a complete skin atlas.
    lo=np.floor(xyz[:,:2].min(axis=0)).astype(int); hi=np.ceil(xyz[:,:2].max(axis=0)).astype(int)
    x0,y0=lo; x1,y1=hi
    crop=rgb[y0:y1+1,x0:x1+1]
    if crop.size==0: raise ValueError("Empty texture crop")
    uv=np.column_stack(((xyz[:,0]-x0)/max(1,x1-x0),1-(xyz[:,1]-y0)/max(1,y1-y0)))
    Image.fromarray(crop).save(out/"draft-face-color.png")
    # MediaPipe canonical connectivity only: not a calibrated multi-view reconstruction.
    faces=[]; canonical_vertices=0
    for line in a.topology.read_text().splitlines():
        if line.startswith("v "): canonical_vertices+=1
        elif line.startswith("f "):
            face=[int(v.split("/")[0])-1 for v in line.split()[1:]]
            if len(face)!=3 or min(face)<0 or max(face)>=468: raise ValueError("Invalid topology")
            faces.append(face)
    if canonical_vertices!=468 or not faces: raise ValueError("Unexpected canonical topology")
    # UVs still reference the single frontal texture. The geometry fusion is
    # experimental, not a complete skin atlas or reconstruction of occluded areas.
    xyz,accepted,fused=fuse(xyz,chosen)
    center=xyz.mean(axis=0); xyz-=center
    scale=float(np.linalg.norm(xyz[33]-xyz[263]))
    xyz/=scale
    xyz[:,1:]*=-1
    draft=dict(status="UNQUALIFIED_PARTIAL_FACE_SURFACE",vertices=xyz.tolist(),triangles=faces,uv=uv.tolist(),
               referenceSha=sha,timestamp=timestamp,experimentalFusion=fused,acceptedPoseBins=accepted,manifestSha256=hashlib.sha256(manifest_bytes).hexdigest(),
               modelSha256=hashlib.sha256(a.model.read_bytes()).hexdigest(),topologySha256=hashlib.sha256(a.topology.read_bytes()).hexdigest())
    (out/"draft.json").write_text(json.dumps(draft))
    # Only aggregate numbers in CI logs; no landmarks, source IDs or media.
    print(json.dumps(dict(counts=counts,vertices=len(xyz),triangles=len(faces),status=draft["status"],visualReview="pending",poseCoverage=coverage,holdoutCoverage=holdout,trainingPoseSources={k:len(v) for k,v in candidates.items()},acceptedPoseBins=accepted,experimentalFusion=fused)))
if __name__=="__main__": main()
