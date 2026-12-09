"""Artist-review-only anatomical controls on the actual draft facial surface.
These are authored deformations, NOT recovered expressions or independent likeness
evidence. Preserve the base and all measured targets. Nothing is release-ready.
"""
import heapq
import numpy as np

UPPER_LIP=(78,191,80,81,82,13,312,311,310,415,308)
LOWER_LIP=(78,95,88,178,87,14,317,402,318,324,308)
UPPER_OUTER=(61,185,40,39,37,0,267,269,270,409,291)
LOWER_OUTER=(61,146,91,181,84,17,314,405,321,375,291)
RIGHT_UPPER=(246,161,160,159,158,157,173)
RIGHT_LOWER=(7,163,144,145,153,154,155)
LEFT_UPPER=(466,388,387,386,385,384,398)
LEFT_LOWER=(249,390,373,374,380,381,382)
RIGHT_BROW=(46,53,52,65,55,70,63,105,66,107)
LEFT_BROW=(276,283,282,295,285,300,293,334,296,336)
NOSE=(1,2,4,5,6,168,197)
CORNERS=(33,133,263,362)
CHIN=(152,148,176,149,150,136,172,377,400,378,379,365,397)
NAMES=("jawOpen","mouthClose","browDownLeft","browDownRight","eyeWideRight")

def unit(v):
    n=float(np.linalg.norm(v))
    if n<1e-8:raise ValueError("Degenerate facial axis")
    return v/n

def axes(v):
    side=unit(v[263]-v[33])
    up=v[10]-v[152];up=unit(up-side*np.dot(up,side))
    return side,up,unit(np.cross(side,up))

def graph(v,faces):
    g=[{} for _ in v]
    for a,b,c in faces:
        for i,j in ((a,b),(b,c),(c,a)):
            i,j=int(i),int(j)
            d=float(np.linalg.norm(v[i]-v[j]))
            g[i][j]=d;g[j][i]=d
    return g

def distances(g,start,radius,blocked):
    d={start:0.};queue=[(0.,start)]
    while queue:
        distance,i=heapq.heappop(queue)
        if distance>d[i]:continue
        for j,length in g[i].items():
            if j in blocked:continue
            n=distance+length
            if n<radius and n<d.get(j,float("inf")):
                d[j]=n;heapq.heappush(queue,(n,j))
    return d

def spread(g,seeds,radius,pins=()):
    """Local compact geodesic support; exact authored handles; no motion at pins."""
    pins=set(pins)-set(seeds)
    out=np.zeros((len(g),3));weight=np.zeros(len(g));envelope=np.zeros(len(g))
    for i,delta in seeds.items():
        for j,d in distances(g,i,radius,pins).items():
            t=d/radius;w=(1-t*t)**2
            out[j]+=w*delta;weight[j]+=w;envelope[j]=max(envelope[j],w)
    active=weight>0
    out[active]*=(envelope[active]/weight[active])[:,None]
    for i,delta in seeds.items():out[i]=delta
    return out

def bounded(d,limit):
    norms=np.linalg.norm(d,axis=1)
    return d*np.minimum(1,limit/np.maximum(norms,1e-12))[:,None]

def complete_anatomical(vertices,faces,existing):
    v=np.asarray(vertices,dtype=float)
    if v.shape!=(468,3) or not np.isfinite(v).all():raise ValueError("Invalid draft face")
    before=v.copy();g=graph(v,faces);side,up,front=axes(v)
    result=dict(existing);report={}
    def add(name,d,pins=()):
        if name in result:return
        d=bounded(d,.20)
        if not np.isfinite(d).all() or float(np.max(np.linalg.norm(d,axis=1)))<.002:raise ValueError("Degenerate anatomical target: "+name)
        if any(np.linalg.norm(d[i])>1e-9 for i in pins):raise ValueError("Pinned region moved: "+name)
        result[name]=d.tolist()
        report[name]={"method":"authored_anatomical_draft","observed":False,"independentEvidence":False,"visualReview":False,"maxDisplacement":float(np.max(np.linalg.norm(d,axis=1))),"affectedVertices":int(np.count_nonzero(np.linalg.norm(d,axis=1)>1e-6))}
    # Opening: lower lip and jaw follow a bounded downward/backward movement.
    # This is a surface approximation, not a reconstructed mandibular joint.
    jaw_pins=set(UPPER_LIP+UPPER_OUTER+NOSE+CORNERS+LEFT_UPPER+LEFT_LOWER+RIGHT_UPPER+RIGHT_LOWER+LEFT_BROW+RIGHT_BROW)
    jaw_seeds={i:-up*.075-front*.018 for i in LOWER_LIP[1:-1]+LOWER_OUTER[1:-1]}
    jaw_seeds.update({i:-up*.11-front*.03 for i in CHIN})
    jaw=spread(g,jaw_seeds,.30,jaw_pins)
    add("jawOpen",jaw,jaw_pins)
    # ARKit-style lip closure is a corrective used WITH jawOpen. The jaw stays
    # lowered while paired inner lip handles meet. Do not close the teeth/jaw.
    opened=v+np.asarray(result["jawOpen"])
    closure={}
    for a,b in zip(UPPER_LIP[1:-1],LOWER_LIP[1:-1]):
        midpoint=(opened[a]+opened[b])/2
        closure[a]=midpoint-opened[a];closure[b]=midpoint-opened[b]
    closure_pins=set(CHIN+NOSE+CORNERS+LEFT_UPPER+LEFT_LOWER+RIGHT_UPPER+RIGHT_LOWER+LEFT_BROW+RIGHT_BROW+ (78,308,61,291))
    add("mouthClose",spread(g,closure,.14,closure_pins),closure_pins)
    for name,brow,other,eye in (("browDownLeft",LEFT_BROW,RIGHT_BROW,LEFT_UPPER+LEFT_LOWER),("browDownRight",RIGHT_BROW,LEFT_BROW,RIGHT_UPPER+RIGHT_LOWER)):
        pins=set(other+eye+NOSE+CORNERS+UPPER_LIP+LOWER_LIP)
        center=v[list(brow)].mean(0);direction=-side if np.dot(center-v[168],side)>0 else side
        add(name,spread(g,{i:-up*.026+direction*.007 for i in brow},.14,pins),pins)
    # Anatomical right is the 33/133 eye. Open its upper and lower eyelids
    # around the actual eye contour; corners and the opposite eye remain fixed.
    pins=set(CORNERS+LEFT_UPPER+LEFT_LOWER+LEFT_BROW+RIGHT_BROW+NOSE+UPPER_LIP+LOWER_LIP)
    eye_seeds={i:up*.023 for i in RIGHT_UPPER}
    eye_seeds.update({i:-up*.009 for i in RIGHT_LOWER})
    add("eyeWideRight",spread(g,eye_seeds,.11,pins),pins)
    if not np.array_equal(v,before):raise ValueError("Base face mutated")
    return result,report
