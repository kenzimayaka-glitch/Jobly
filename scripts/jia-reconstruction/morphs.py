"""Experimental expression deformation from original clip observations only.
No fabricated morphs, no identity comparison. Each complete clip stays in its
existing training or holdout partition. Fit relative to its own neutral frame.
"""
import numpy as np
from multiview import similarity_align
NAMES=("eyeBlinkLeft","eyeBlinkRight","jawOpen","mouthSmileLeft","mouthSmileRight","mouthFunnel","mouthPucker","browInnerUp","browDownLeft","browDownRight","eyeWideLeft","eyeWideRight","mouthClose")

def samples(clips,neutral,holdout=False):
    groups=[]
    for sha,frames in clips.items():
        if (int(sha[:8],16)%5==0)!=holdout or len(frames)<8: continue
        # Relative within-clip reference, not a certified absolute neutral pose.
        # A constant high detector score (e.g. mouthClose) must not veto other channels.
        rest=min(frames,key=lambda f:float(np.sum(f[0])))
        try: base,error=similarity_align(rest[1],neutral)
        except (ValueError,np.linalg.LinAlgError): continue
        if error>0.12: continue
        x=[];y=[]
        for scores,points in frames:
            try: aligned,err=similarity_align(points,neutral)
            except (ValueError,np.linalg.LinAlgError): continue
            if err>0.12: continue
            x.append(scores-rest[0]);y.append((aligned-base).ravel())
        if len(x)>=8: groups.append((np.array(x),np.array(y)))
    return groups

def fit_morphs(clips,neutral):
    train=samples(clips,neutral); hold=samples(clips,neutral,True)
    report={n:{"trainSources":0,"holdoutSources":0,"fitted":False,"independentEvidence":False} for n in NAMES}
    for k,n in enumerate(NAMES):
        for group,key in [(train,"trainSources"),(hold,"holdoutSources")]:
            report[n][key]=sum(1 for x,_ in group if np.ptp(x[:,k])>=0.25)
    if not train: return {},report,None
    # Equal total influence per clip; ridge stabilizes correlated expression scores.
    x=np.concatenate([x/np.sqrt(len(x)) for x,_ in train])
    y=np.concatenate([y/np.sqrt(len(y)) for _,y in train])
    beta=np.linalg.solve(x.T@x+0.08*np.eye(len(NAMES)),x.T@y)
    scale=float(np.linalg.norm(neutral[33]-neutral[263]))
    if scale<1e-8: raise ValueError("Degenerate face")
    morphs={}
    for k,n in enumerate(NAMES):
        d=beta[k].reshape(468,3)/scale
        norms=np.linalg.norm(d,axis=1)
        if report[n]["trainSources"]<2 or not np.isfinite(d).all() or np.max(norms)<0.002: continue
        # Bound the exploratory deformation, not a guarantee of anatomy.
        d*=np.minimum(1,0.20/np.maximum(norms,1e-12))[:,None]
        d[:,1:]*=-1
        morphs[n]=d.tolist();report[n]["fitted"]=True
        report[n]["independentEvidence"]=bool(report[n]["holdoutSources"]>=1)
    residual=None
    if hold and morphs:
        active=[k for k,n in enumerate(NAMES) if n in morphs]
        used=np.array([morphs[NAMES[k]] for k in active])
        used[:,:,1:]*=-1
        weights=used.reshape(len(active),-1)*scale
        residual=float(np.mean([np.sqrt(np.mean((x[:,active]@weights-y)**2))/scale for x,y in hold]))
    return morphs,report,residual

def refine(vertices,faces,uvs,morphs):
    """One shared-edge midpoint subdivision, retaining source positions and UV seams."""
    v=list(np.asarray(vertices,dtype=float)); ds={n:list(np.asarray(d,dtype=float)) for n,d in morphs.items()}
    edges={}; out=[]; uvout=[]
    def mid(a,b):
        key=tuple(sorted((int(a),int(b))))
        if key not in edges:
            edges[key]=len(v);v.append((v[a]+v[b])/2)
            for d in ds.values(): d.append((d[a]+d[b])/2)
        return edges[key]
    for (a,b,c),u in zip(faces,uvs):
        ab,bc,ca=mid(a,b),mid(b,c),mid(c,a)
        u0,u1,u2=np.asarray(u);u01=(u0+u1)/2;u12=(u1+u2)/2;u20=(u2+u0)/2
        out.extend([(a,ab,ca),(ab,b,bc),(ca,bc,c),(ab,bc,ca)])
        uvout.extend([(u0,u01,u20),(u01,u1,u12),(u20,u12,u2),(u01,u12,u20)])
    return np.asarray(v),np.asarray(out),np.asarray(uvout),{n:np.asarray(d) for n,d in ds.items()}
