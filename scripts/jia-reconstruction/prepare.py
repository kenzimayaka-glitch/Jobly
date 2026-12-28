"""Local-only draft geometry from authorized J'IA references; no identity matching.
Run from repository root. Output must be a fresh directory outside the repository.
The result is a partial facial surface, NOT a qualified digital human.
"""
import argparse, hashlib, json, math, os, pathlib
import cv2
import mediapipe as mp
import numpy as np
from PIL import Image, ImageOps
from multiview import BINS,pose_bin,pose_yaw,fuse,similarity_align
from profile_coverage import lateral_class,choose_distinct,evidence_gate
from atlas import read_topology,bake_atlas
from morphs import NAMES,fit_morphs,refine
from photo_morphs import recover_missing
from anatomical_morphs import complete_anatomical
from morph_geometry import regularize,AreaGuard
from lip_recovery import recover_closure
from joint_lip import joint_recovery
from aperture_lab import aperture_trial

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
    expression_clips={}
    expression_photos={}
    frontal_scores={}
    lateral_keys=("lateral_negative","lateral_positive","near_profile_negative","near_profile_positive")
    lateral_frames={k:0 for k in lateral_keys}
    lateral_sources={k:set() for k in lateral_keys}
    lateral_train={k:set() for k in lateral_keys}
    lateral_holdout={k:set() for k in lateral_keys}
    baseline_profiles={k:0 for k in BINS[3:]}
    decoded_video_frames=0
    candidates={b:{} for b in BINS}
    holdout={b:0 for b in BINS}
    coverage={b:0 for b in BINS}
    options=mp.tasks.vision.FaceLandmarkerOptions(
        base_options=mp.tasks.BaseOptions(model_asset_path=str(a.model.resolve())),
        running_mode=mp.tasks.vision.RunningMode.IMAGE,
        num_faces=2, min_face_detection_confidence=0.65,
        min_face_presence_confidence=0.65, output_face_blendshapes=True, output_facial_transformation_matrixes=True)
    with mp.tasks.vision.FaceLandmarker.create_from_options(options) as detector:
        def assess(rgb, sha, timestamp, baseline_sample=False):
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
            yaw=pose_yaw(transforms[0]) if transforms else None
            label=pose_bin(transforms[0]) if transforms else None
            if yaw is not None and abs(yaw)<=15 and all(n in scores for n in NAMES):
                weights=np.array([scores[n] for n in NAMES],dtype=float)
                if np.isfinite(weights).all():
                    frontal_scores[(sha,timestamp)]=weights
                    if timestamp is None: expression_photos[sha]=(weights,xyz.copy())
                    else: expression_clips.setdefault(sha,[]).append((weights,xyz.copy()))
            lateral=lateral_class(yaw) if yaw is not None else None
            reserved=int(sha[:8],16)%5==0
            if lateral:
                lateral_frames[lateral]+=1
                lateral_sources[lateral].add(sha)
                if expression<=1.0:
                    (lateral_holdout if reserved else lateral_train)[lateral].add(sha)
            if baseline_sample and label in baseline_profiles:
                baseline_profiles[label]+=1
            if label is not None:
                coverage[label]+=1
                # Entire source held out, not individual adjacent video frames.
                if reserved:
                    holdout[label]+=1
                    return
                if expression<=1.0:
                    bucket=candidates[label]
                    old=bucket.get(sha)
                    rank=lambda c: (abs(c[7])>=70,c[0]) if label.startswith("profile_") else (False,c[0])
                    candidate=(score,xyz.copy(),sha,timestamp,w,h,rgb.copy(),yaw)
                    if old is None or rank(candidate)>rank(old):
                        bucket[sha]=candidate
                    if len(bucket)>6:
                        del bucket[min(bucket,key=lambda k:rank(bucket[k]))]
            # Fallback selection remains training-only.
            if int(sha[:8],16)%5!=0 and (best is None or score>best[0]):
                best=(score,xyz.copy(),sha,timestamp,w,h,rgb.copy(),yaw if yaw is not None else 0.)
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
                with Image.open(source) as im: assess(np.asarray(ImageOps.exif_transpose(im).convert("RGB")),sha,None,True)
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
                        baseline=index/fps+1e-6>=next_sample
                        if baseline: next_sample+=.5
                        assess(cv2.cvtColor(bgr,cv2.COLOR_BGR2RGB),sha,index/fps,baseline)
                        index+=1
                        decoded_video_frames+=1
                    if decoded==0: raise ValueError("Empty video")
                finally: cap.release()
    if counts["photos"]!=manifest["counts"]["uniquePhoto"] or counts["videos"]!=manifest["counts"]["uniqueVideo"]: raise ValueError("Incomplete corpus")
    if best is None: raise RuntimeError("No usable training frame")
    front=sorted(candidates["front"].values(),key=lambda x:x[0],reverse=True)
    if front: best=front[0]
    _,xyz,sha,timestamp,w,h,rgb,_=best
    selection=choose_distinct(best,candidates) if front else {}
    chosen={k:v[1] for k,v in selection.items()}
    chosen_images={k:v[6] for k,v in selection.items()}
    # Verify actual source coverage, not repeated frames from a single clip.
    profile_gate=evidence_gate(lateral_train,lateral_holdout)
    if decoded_video_frames!=2500 or counts["frames"]!=2596:
        raise ValueError("Full frame corpus differs from verified video audit")
    faces,loop_uv=read_topology(a.topology)
    source_xyz=xyz.copy()
    xyz,accepted,fused=fuse(xyz,chosen)
    views=[("front",source_xyz,rgb)]
    if fused:
        views.extend((label,chosen[label],chosen_images[label]) for label in accepted)
    texture,usage,covered=bake_atlas(faces,loop_uv,views,size=2048)
    Image.fromarray(texture).save(out/"draft-face-color.png")
    morphs,expression_report,holdout_residual=fit_morphs(expression_clips,source_xyz)
    morphs,photo_report,photo_diagnostics=recover_missing(expression_clips,expression_photos,sha,frontal_scores.get((sha,timestamp)),source_xyz,morphs)
    center=xyz.mean(axis=0); xyz-=center
    scale=float(np.linalg.norm(xyz[33]-xyz[263]))
    xyz/=scale
    xyz[:,1:]*=-1
    observed_morphs=list(morphs)
    morphs,anatomical_report=complete_anatomical(xyz,faces,morphs)
    morphs,geometry_report,speech_geometry=regularize(xyz,faces,morphs)
    # Keep prior stabilization as baseline; optimize only the authored corrective.
    lip_recovery=None
    joint_report=None
    aperture_report=None
    if "mouthClose" in anatomical_report:
        morphs,lip_recovery=recover_closure(xyz,faces,morphs)
        morphs,lip_recovery,joint_report=joint_recovery(xyz,faces,morphs,lip_recovery)
        faces,loop_uv,morphs,lip_recovery,aperture_report=aperture_trial(xyz,faces,loop_uv,morphs,lip_recovery)
        g=AreaGuard(xyz,faces)
        geometry_report["mouthClose"]["postRecoveryMaxDisplacement"]=lip_recovery["maxDisplacement"]
        geometry_report["mouthClose"]["postRecoveryMinProjectedAreaRatio"]=float(np.min(g.path_min(morphs["mouthClose"])))
        geometry_report["mouthClose"]["postRecoveryRmsRetention"]=geometry_report["mouthClose"]["rmsRetention"]*lip_recovery["rmsDisplacementChange"]
        speech_geometry["postRecoveryMinProjectedAreaRatio"]=lip_recovery["speechMinProjectedAreaRatio"]
    xyz,faces,loop_uv,morphs=refine(xyz,faces,loop_uv,morphs)
    draft=dict(status="UNQUALIFIED_PARTIAL_FACE_SURFACE",observedMorphs=observed_morphs,anatomicalMorphs=list(anatomical_report),geometryGuard=geometry_report,speechGeometryGuard=speech_geometry,lipRecovery=lip_recovery,jointLipRecovery=joint_report,apertureTrial=aperture_report,morphs={n:d.tolist() for n,d in morphs.items()},vertices=xyz.tolist(),triangles=faces.tolist(),loopUV=loop_uv.tolist(),atlasUsage=usage,atlasCoveredPixels=covered,
               referenceSha=sha,timestamp=timestamp,experimentalFusion=fused,acceptedPoseBins=accepted,manifestSha256=hashlib.sha256(manifest_bytes).hexdigest(),
               modelSha256=hashlib.sha256(a.model.read_bytes()).hexdigest(),topologySha256=hashlib.sha256(a.topology.read_bytes()).hexdigest())
    (out/"draft.json").write_text(json.dumps(draft,allow_nan=False))
    # Only aggregate numbers in CI logs; no landmarks, source IDs or media.
    print(json.dumps(dict(counts=counts,vertices=len(xyz),triangles=len(faces),status=draft["status"],visualReview="pending",poseCoverage=coverage,holdoutCoverage=holdout,trainingPoseSources={k:len(v) for k,v in candidates.items()},acceptedPoseBins=accepted,experimentalFusion=fused,atlasUsage=usage,atlasCoveredPixels=covered,atlasSize=2048,decodedVideoFrames=decoded_video_frames,baselineProfileFrames=baseline_profiles,lateralFrameCounts=lateral_frames,lateralDistinctSources={k:len(v) for k,v in lateral_sources.items()},lateralTrainingSources={k:len(v) for k,v in lateral_train.items()},lateralHoldoutSources={k:len(v) for k,v in lateral_holdout.items()},selectedNearProfileBins=[k for k,v in selection.items() if k in accepted and abs(v[7])>=70],profileEvidenceGate=profile_gate,expressionClipCount=len(expression_clips),expressionFrameCount=sum(len(v) for v in expression_clips.values()),expressionEvidence=expression_report,photoExpressionEvidence=photo_report,photoExpressionDiagnostics=photo_diagnostics,preGuardHoldoutExpressionResidual=holdout_residual,geometryGuard=geometry_report,speechGeometryGuard=speech_geometry,lipRecovery=lip_recovery,jointLipRecovery=joint_report,apertureTrial=aperture_report,fittedMorphs=observed_morphs,anatomicalMorphEvidence=anatomical_report,exportCandidateMorphs=list(morphs)),allow_nan=False))
if __name__=="__main__": main()
