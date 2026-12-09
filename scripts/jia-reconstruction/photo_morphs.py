"""Experimental recovery of missing expression channels using original stills.
No new geometry is invented. A still is compared to a fixed training reference;
camera and expression confounding remain possible. Never a visual approval.
"""
import numpy as np
from multiview import similarity_align
from morphs import NAMES,samples
THRESHOLD=0.25

def photo_groups(photos,reference_sha,reference_scores,neutral,holdout=False):
    groups=[]
    if reference_scores is None:return groups
    for sha,(scores,points) in photos.items():
        if sha==reference_sha or (int(sha[:8],16)%5==0)!=holdout:continue
        if not np.isfinite(scores).all():continue
        try:aligned,error=similarity_align(points,neutral)
        except (ValueError,np.linalg.LinAlgError):continue
        if error>0.12:continue
        groups.append(((scores-reference_scores)[None,:],(aligned-neutral).reshape(1,-1)))
    return groups

def recover_missing(clips,photos,reference_sha,reference_scores,neutral,existing):
    train=photo_groups(photos,reference_sha,reference_scores,neutral)
    hold=photo_groups(photos,reference_sha,reference_scores,neutral,True)
    videos=samples(clips,neutral)
    video_hold=samples(clips,neutral,True)
    result=dict(existing);report={}
    scale=float(np.linalg.norm(neutral[33]-neutral[263]))
    if scale<=1e-8:raise ValueError("Degenerate face")
    for k,n in enumerate(NAMES):
        if n in existing:continue
        tc=sum(1 for x,_ in train if abs(x[0,k])>=THRESHOLD)
        hc=sum(1 for x,_ in hold if abs(x[0,k])>=THRESHOLD)
        vc=sum(1 for x,_ in videos if np.ptp(x[:,k])>=THRESHOLD)
        vh=sum(1 for x,_ in video_hold if np.ptp(x[:,k])>=THRESHOLD)
        report[n]={"photoTrainSources":tc,"photoHoldoutSources":hc,"videoTrainSources":vc,"videoHoldoutSources":vh,"fitted":False,"method":"photo_augmented_relative","holdoutResidual":None}
    if not train:return result,report,{"alignedTrainPhotos":0,"alignedHoldoutPhotos":len(hold)}
    # Each still has the same influence as a whole video; each clip weighted equally.
    groups=videos+train
    x=np.concatenate([a/np.sqrt(len(a)) for a,_ in groups])
    y=np.concatenate([b/np.sqrt(len(b)) for _,b in groups])
    beta=np.linalg.solve(x.T@x+0.08*np.eye(len(NAMES)),x.T@y)
    for k,n in enumerate(NAMES):
        if n in existing:continue
        r=report[n]
        if r["photoTrainSources"]<1 or r["photoTrainSources"]+r["videoTrainSources"]<2:continue
        d=beta[k].reshape(468,3)/scale
        norms=np.linalg.norm(d,axis=1)
        if not np.isfinite(d).all() or np.max(norms)<0.002:continue
        d*=np.minimum(1,0.20/np.maximum(norms,1e-12))[:,None]
        d[:,1:]*=-1
        result[n]=d.tolist();r["fitted"]=True
    # Compare joint candidate prediction on held-out stills, not used for fitting.
    active=[k for k,n in enumerate(NAMES) if n in result]
    if active:
        used=np.array([result[NAMES[k]] for k in active]);used[:,:,1:]*=-1
        weights=used.reshape(len(active),-1)*scale
        for k,n in enumerate(NAMES):
            if n not in report or not report[n]["fitted"]:continue
            relevant=[(x,y) for x,y in hold if abs(x[0,k])>=THRESHOLD]
            if relevant:report[n]["holdoutResidual"]=float(np.mean([np.sqrt(np.mean((x[:,active]@weights-y)**2))/scale for x,y in relevant]))
    return result,report,{"alignedTrainPhotos":len(train),"alignedHoldoutPhotos":len(hold)}
