"""Experimental partial face atlas. Piecewise affine projection of actual source pixels.
Not calibrated, not de-lit, no invented coverage outside reference surface.
"""
import cv2
import numpy as np

def read_topology(path):
    n=0; uv=[]; faces=[]; loops=[]
    for line in path.read_text().splitlines():
        if line.startswith("v "): n+=1
        elif line.startswith("vt "): uv.append([float(x) for x in line.split()[1:3]])
        elif line.startswith("f "):
            v=[]; t=[]
            for token in line.split()[1:]:
                a=token.split("/")
                if len(a)<2 or not a[1]: raise ValueError("Missing canonical UV")
                v.append(int(a[0])-1); t.append(int(a[1])-1)
            if len(v)!=3 or min(v)<0 or max(v)>=468: raise ValueError("Invalid topology")
            faces.append(v); loops.append(t)
    uv=np.asarray(uv,dtype=float); loops=np.asarray(loops,dtype=int)
    if n!=468 or not len(faces) or not len(uv) or loops.min()<0 or loops.max()>=len(uv): raise ValueError("Invalid UV topology")
    if not np.isfinite(uv).all() or uv.min()<0 or uv.max()>1: raise ValueError("UV out of range")
    return np.asarray(faces,dtype=int),uv[loops]

def signed_area(p):
    a,b,c=p
    return float((b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]))*.5

def bake_atlas(faces,loop_uv,views,size=1024):
    """views: front first, then accepted oblique/profile views.
    Prefer front on ties; use projected triangle area normalized by whole face area.
    Ignore triangles reversing projected winding vs front. No true occlusion model.
    """
    if not views or not 64<=size<=2048: raise ValueError("Invalid atlas input")
    acc=np.zeros((size,size,3),np.float32); weight=np.zeros((size,size),np.float32)
    usage={key:0 for key,_,_ in views}
    scales={}
    for key,xyz,rgb in views:
        if xyz.shape!=(468,3) or rgb.ndim!=3 or rgb.shape[2]!=3: raise ValueError("Invalid view")
        span=np.ptp(xyz[:,:2],axis=0)
        scales[key]=max(1.,float(span[0]*span[1]))
    for ids,uv in zip(faces,loop_uv):
        dst=np.column_stack((uv[:,0]*(size-1),(1-uv[:,1])*(size-1))).astype(np.float32)
        if abs(signed_area(dst))<0.05: continue
        fa=signed_area(views[0][1][ids,:2])
        scores=[]
        for key,xyz,rgb in views:
            src=xyz[ids,:2].astype(np.float32)
            area=signed_area(src)
            if area*fa<=0 or abs(area)<0.5: continue
            h,w=rgb.shape[:2]
            if (src<0).any() or (src[:,0]>=w).any() or (src[:,1]>=h).any(): continue
            score=abs(area)/scales[key]
            if key=="front": score*=1.15
            scores.append((score,key,src,rgb))
        if not scores: continue
        _,key,src,rgb=max(scores,key=lambda x:x[0])
        x,y,w,h=cv2.boundingRect(dst)
        x=max(0,x); y=max(0,y); w=min(w,size-x); h=min(h,size-y)
        if w<=0 or h<=0: continue
        local=dst-np.array([x,y],np.float32)
        transform=cv2.getAffineTransform(src,local)
        patch=cv2.warpAffine(rgb,transform,(w,h),flags=cv2.INTER_LINEAR,borderMode=cv2.BORDER_REFLECT_101)
        mask=np.zeros((h,w),np.uint8)
        cv2.fillConvexPoly(mask,np.rint(local*16).astype(np.int32),255,lineType=cv2.LINE_8,shift=4)
        m=(mask>0).astype(np.float32)
        acc[y:y+h,x:x+w]+=patch.astype(np.float32)*m[...,None]
        weight[y:y+h,x:x+w]+=m
        usage[key]+=1
    covered=weight>0
    if not covered.any(): raise ValueError("Empty atlas")
    atlas=np.zeros((size,size,3),np.uint8)
    atlas[covered]=np.clip(acc[covered]/weight[covered,None],0,255).astype(np.uint8)
    # Pad only 4 pixels around charts to prevent black sampling seams, not fill holes.
    valid=covered.astype(np.uint8)
    for _ in range(4):
        grown=cv2.dilate(valid,np.ones((3,3),np.uint8))
        border=(grown>0)&(valid==0)
        counts=cv2.boxFilter(valid.astype(np.float32),-1,(3,3),normalize=False)
        sums=cv2.boxFilter(atlas.astype(np.float32)*valid[...,None],-1,(3,3),normalize=False)
        atlas[border]=(sums[border]/counts[border,None]).astype(np.uint8)
        valid=grown
    return atlas,usage,int(covered.sum())
