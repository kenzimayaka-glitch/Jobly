"""Conservative projected triangle-area guard for private expression drafts.
Preserves neutral vertices and topology. This is not a collision, anatomy,
likeness or visual certification. Log the strength lost by every correction.
"""
import itertools
import numpy as np

MARGIN=.10
SPEECH=("jawOpen","mouthClose","mouthFunnel","mouthPucker")

class AreaGuard:
    def __init__(self,vertices,faces):
        self.v=np.asarray(vertices,dtype=float)
        self.f=np.asarray(faces,dtype=int)
        a,b,c=self.v[self.f].transpose(1,0,2)
        self.e=b-a;self.h=c-a;self.n=np.cross(self.e,self.h)
        self.den=np.sum(self.n*self.n,axis=1)
        if not np.isfinite(self.den).all() or np.any(self.den<=1e-20):raise ValueError("Degenerate baseline")
    def project(self,a,b):
        return np.sum(np.cross(a,b)*self.n,axis=1)/self.den
    def coefficients(self,d):
        a,b,c=np.asarray(d)[self.f].transpose(1,0,2)
        e=b-a;h=c-a
        return self.project(e,self.h)+self.project(self.e,h),self.project(e,h),e,h
    def path_min(self,d):
        l,q,_,_=self.coefficients(d)
        t=np.clip(-l/(2*np.where(q>0,q,1)),0,1)
        return np.minimum(np.minimum(np.ones_like(l),1+l+q),np.where(q>0,1+l*t+q*t*t,1.))
    def speech_min(self,morphs):
        # Feasible cue polytope: 0<=close<=jaw<=1, independent funnel/pucker in [0,1].
        # A quadratic on its convex hull is bounded by the minimum of its
        # degree-two Bernstein coefficients (all vertex and pair coefficients).
        zero=np.zeros_like(self.v)
        j,c,f,p=(np.asarray(morphs.get(n,zero)) for n in SPEECH)
        corners=[a+b*u+d*v for a in (zero,j,j+c) for u,v in itertools.product((0,1),repeat=2) for b,d in [(f,p)]]
        cs=[self.coefficients(x) for x in corners]
        minimum=np.ones(len(self.f))
        for l,q,_,_ in cs:minimum=np.minimum(minimum,1+l+q)
        for (l,_,e,h),(l2,_,e2,h2) in itertools.combinations(cs,2):
            minimum=np.minimum(minimum,1+(l+l2+self.project(e,h2)+self.project(e2,h))/2)
        return minimum
    def bad(self,values,margin=MARGIN):
        return np.flatnonzero(~np.isfinite(values)|(values<margin))
    def vertices_for(self,bad):
        return np.unique(self.f[bad].ravel())

def regularize(vertices,faces,morphs):
    guard=AreaGuard(vertices,faces)
    originals={n:np.asarray(d,dtype=float).copy() for n,d in morphs.items()}
    if any(d.shape!=guard.v.shape or not np.isfinite(d).all() for d in originals.values()):raise ValueError("Invalid morph")
    corrected={n:d.copy() for n,d in originals.items()}
    report={}
    def repair(names,metric):
        # Local attenuation only on vertices of offending triangles; preserve
        # zero displacement at pinned vertices and the sign of each delta.
        for _ in range(32):
            bad=guard.bad(metric())
            if not len(bad):return
            ids=guard.vertices_for(bad)
            for n in names:corrected[n][ids]*=.8
        # Last resort: uniform line search; never silently erase a target.
        before={n:corrected[n].copy() for n in names}
        lo,hi=0.,1.
        for _ in range(32):
            mid=(lo+hi)/2
            for n in names:corrected[n]=before[n]*mid
            if len(guard.bad(metric())):hi=mid
            else:lo=mid
        for n in names:corrected[n]=before[n]*(lo*.999)
        if len(guard.bad(metric())):raise ValueError("Unable to guard deformation")
    for n in corrected:
        repair([n],lambda:guard.path_min(corrected[n]))
    speech=[n for n in SPEECH if n in corrected]
    if speech:repair(speech,lambda:guard.speech_min(corrected))
    for n,d in corrected.items():
        a=originals[n];initial=float(np.max(np.linalg.norm(a,axis=1)));final=float(np.max(np.linalg.norm(d,axis=1)))
        if initial<.002 or final<.002:raise ValueError("Morph too weak after guard: "+n)
        if len(guard.bad(guard.path_min(d))):raise ValueError("Invalid single path: "+n)
        report[n]={"originalBadTriangles":int(len(guard.bad(guard.path_min(a)))),"finalBadTriangles":0,"originalMaxDisplacement":initial,"finalMaxDisplacement":final,"rmsRetention":float(np.linalg.norm(d)/np.linalg.norm(a)),"minProjectedAreaRatio":float(np.min(guard.path_min(d))),"visualReview":False}
    return corrected,report,{"originalBadTriangles":int(len(guard.bad(guard.speech_min(originals)))),"finalBadTriangles":int(len(guard.bad(guard.speech_min(corrected)))),"minProjectedAreaRatio":float(np.min(guard.speech_min(corrected))),"margin":MARGIN,"scope":"speech_convex_hull_only"}
