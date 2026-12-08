"""Experimental fusion of MediaPipe surfaces, not calibrated photogrammetry.
No identification, no comparison to other people, no publication of measurements.
"""
import numpy as np

ANCHORS=np.array([1,4,6,10,33,133,168,263,362,127,356,234,454])
BINS=("front","oblique_negative","oblique_positive","profile_negative","profile_positive")

def pose_yaw(matrix):
    m=np.asarray(matrix,dtype=float)
    if m.shape!=(4,4) or not np.isfinite(m).all(): return None
    # Head transform, not anatomical left/right certification; degrees of yaw.
    u,_,vt=np.linalg.svd(m[:3,:3])
    r=u@vt
    if np.linalg.det(r)<0: return None
    yaw=float(np.degrees(np.arctan2(r[0,2],r[2,2])))
    pitch=float(np.degrees(np.arctan2(-r[1,2],np.hypot(r[0,2],r[2,2]))))
    roll=float(np.degrees(np.arctan2(r[1,0],r[1,1])))
    if abs(pitch)>30 or abs(roll)>30 or abs(yaw)>85: return None
    return yaw

def pose_bin(matrix):
    yaw=pose_yaw(matrix)
    if yaw is None: return None
    if abs(yaw)<15: return "front"
    side="negative" if yaw<0 else "positive"
    return ("oblique_" if abs(yaw)<45 else "profile_")+side

def similarity_align(source,target):
    source=np.asarray(source,dtype=float); target=np.asarray(target,dtype=float)
    if source.shape!=(468,3) or target.shape!=source.shape: raise ValueError("landmark shape")
    if not np.isfinite(source).all() or not np.isfinite(target).all(): raise ValueError("nonfinite")
    a=source[ANCHORS]; b=target[ANCHORS]
    ac=a.mean(0); bc=b.mean(0); x=a-ac; y=b-bc
    u,s,vt=np.linalg.svd(x.T@y)
    d=np.ones(3)
    if np.linalg.det(u@vt)<0: d[-1]=-1
    r=u@np.diag(d)@vt
    den=float(np.sum(x*x))
    if den<=1e-10: raise ValueError("degenerate")
    scale=float(np.dot(s,d)/den)
    if not np.isfinite(scale) or scale<=0: raise ValueError("bad scale")
    aligned=(source-ac)@r*scale+bc
    baseline=float(np.linalg.norm(target[33]-target[263]))
    if baseline<=1e-8: raise ValueError("degenerate target")
    error=float(np.sqrt(np.mean(np.sum((aligned[ANCHORS]-b)**2,axis=1)))/baseline)
    return aligned,error

def fuse(front,views):
    """Equal weight per pose bin; cap changes to preserve original frontal geometry.
    If both oblique bins lack suitable distinct source inputs, retain front only.
    """
    original=np.asarray(front,dtype=float)
    accepted={}
    for label,xyz in views.items():
        if label not in BINS[1:]: continue
        aligned,error=similarity_align(xyz,original)
        if error<=0.12: accepted[label]=aligned
    if not all(b in accepted for b in ("oblique_negative","oblique_positive")):
        return original.copy(),list(accepted),False
    stack=np.stack([original,*accepted.values()])
    delta=np.median(stack,axis=0)-original
    limit=0.04*np.linalg.norm(original[33]-original[263])
    norms=np.linalg.norm(delta,axis=1,keepdims=True)
    delta*=np.minimum(1,limit/np.maximum(norms,1e-12))
    return original+delta,list(accepted),True
