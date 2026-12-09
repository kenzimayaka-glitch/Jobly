"""Recover lip contact on the stabilized draft jaw; geometry constraints stay fixed.
Only the authored mouthClose target is optimized. No measured expression is
replaced, and no claim about actual lip contact or visual likeness is made.
"""
import numpy as np
from anatomical_morphs import UPPER_LIP,LOWER_LIP,CHIN,NOSE,CORNERS,LEFT_UPPER,LEFT_LOWER,RIGHT_UPPER,RIGHT_LOWER,LEFT_BROW,RIGHT_BROW,graph,spread
from morph_geometry import AreaGuard,MARGIN

PAIRS=tuple(zip(UPPER_LIP[1:-1],LOWER_LIP[1:-1]))
PINS=set(CHIN+NOSE+CORNERS+LEFT_UPPER+LEFT_LOWER+RIGHT_UPPER+RIGHT_LOWER+LEFT_BROW+RIGHT_BROW+(78,308,61,291))
def gap_stats(vertices,pairs=PAIRS):
    gaps=np.array([np.linalg.norm(vertices[a]-vertices[b]) for a,b in pairs])
    return {"rms":float(np.sqrt(np.mean(gaps*gaps))),"max":float(gaps.max()),"min":float(gaps.min())}

def gap_improves(candidate, baseline, eps=1e-8):
    """Pareto guard: never worsen worst gap or RMS; improve at least one."""
    return (candidate["rms"] <= baseline["rms"] and
            candidate["max"] <= baseline["max"] and
            (candidate["rms"] < baseline["rms"]-eps or
             candidate["max"] < baseline["max"]-eps))

def pair_directions(current,a,b):
    """Alternative meeting positions, preserving observed neutral geometry."""
    delta=current[b]-current[a]
    for fraction in (.5,.25,.75,0.,1.):
        yield {a:delta*fraction,b:-delta*(1.-fraction)}

def aperture_topology(faces,pairs=PAIRS):
    """Distinguish directly bridged lip edges from adjacent support faces."""
    upper={a for a,b in pairs};lower={b for a,b in pairs}
    edges={tuple(sorted((int(a),int(b)))) for face in faces for a,b in zip(face,np.roll(face,-1))}
    direct=sum(tuple(sorted(pair)) in edges for pair in pairs)
    cross=sum((a in upper and b in lower) or (a in lower and b in upper) for a,b in edges)
    mixed=sum(bool(set(f)&upper) and bool(set(f)&lower) for f in faces)
    return {"pairedEdges":int(direct),"crossLipEdges":int(cross),"mixedLipTriangles":int(mixed)}

def constraint_diagnostics(guard,morphs,pairs=PAIRS,threshold=.11):
    """Aggregate the active constraints, not private vertex coordinates."""
    handles={i for pair in pairs for i in pair}
    def summary(values):
        ids=np.flatnonzero(values<=threshold)
        affected=guard.vertices_for(ids)
        return {"minimum":float(np.min(values)),"nearMarginTriangles":int(len(ids)),
                "nearMarginLipHandles":int(len(handles.intersection(affected.tolist())))}
    return {"apertureTopology":aperture_topology(guard.f,pairs),"diagnosticThreshold":threshold,"closurePath":summary(guard.path_min(morphs["mouthClose"])),
            "speechHull":summary(guard.speech_min(morphs))}

def support_relief(guard,trial,closure,handles,pins,feasible,threshold=.12):
    """Free local area margin without moving lip handles or the neutral face.
    Accept only feasible candidates with lower summed near-margin deficit.
    """
    def metrics(c):
        return np.concatenate((guard.path_min(c),guard.speech_min({**trial,"mouthClose":c})))
    def score(values):
        return float(np.square(np.maximum(threshold-values,0.)).sum())
    best=closure.copy();values=metrics(best);initial=score(values);cost=initial;accepted=0
    for _ in range(2):
        affected=guard.vertices_for(np.flatnonzero(np.minimum(values[:len(guard.f)],values[len(guard.f):])<threshold))
        support=sorted(set(affected.tolist())-set(handles)-set(pins))
        if not support:break
        for i in support:
            neighbors=np.unique(guard.f[np.any(guard.f==i,axis=1)])
            neighbors=neighbors[neighbors!=i]
            if not len(neighbors):continue
            direction=best[neighbors].mean(axis=0)-best[i]
            for factor in (.5,-.5,.25,-.25):
                candidate=best.copy();candidate[i]+=direction*factor
                if not feasible(candidate):continue
                val=metrics(candidate);new=score(val)
                if new<cost-1e-10:
                    best=candidate;values=val;cost=new;accepted+=1;break
    return best,{"initialDeficit":initial,"finalDeficit":cost,"acceptedSteps":accepted}

def recover_closure(vertices,faces,morphs,pairs=PAIRS,pins=PINS):
    v=np.asarray(vertices,dtype=float)
    guard=AreaGuard(v,faces);g=graph(v,faces)
    result={n:np.asarray(d,dtype=float).copy() for n,d in morphs.items()}
    j=result["jawOpen"];original=result["mouthClose"].copy()
    opened=v+j
    start=gap_stats(opened+original,pairs)
    best=original.copy();best_gap=start;accepted=0
    # Keep exact previously approved safety domain, including all combinations.
    def feasible(candidate):
        if not np.isfinite(candidate).all() or np.max(np.linalg.norm(candidate,axis=1))>.20+1e-12:return False
        if pins and np.any(np.abs(candidate[list(pins)])>1e-10):return False
        if len(guard.bad(guard.path_min(candidate))):return False
        trial={**result,"mouthClose":candidate}
        return not len(guard.bad(guard.speech_min(trial)))
    if not feasible(best):raise ValueError("Prior stabilized closure is not feasible")
    # First try smooth, globally rebuilt target based on the actual stabilized jaw.
    seeds={}
    for a,b in pairs:
        mid=(opened[a]+opened[b])/2
        seeds[a]=mid-opened[a];seeds[b]=mid-opened[b]
    def improve(direction):
        nonlocal best,best_gap,accepted
        for weight in (1.,.5,.25,.125,.0625,.03125,.015625,.0078125,.00390625,.001953125):
            candidate=best+direction*weight
            gap=gap_stats(opened+candidate,pairs)
            if not gap_improves(gap,best_gap):continue
            if feasible(candidate):
                best=candidate;best_gap=gap;accepted+=1;return True
        return False
    for radius in (.20,.14,.09,.05):
        candidate=spread(g,seeds,radius,pins)
        improve(candidate-best)
    # Local paired handles: recover residual gap without moving unrelated regions.
    handles={i for pair in pairs for i in pair}
    for _ in range(4):
        changed=False
        for a,b in sorted(pairs,key=lambda pair:-np.linalg.norm((opened+best)[pair[0]]-(opened+best)[pair[1]])):
            current=opened+best
            moved=False
            for seeds in pair_directions(current,a,b):
                for radius in (.10,.05,.025):
                    direction=spread(g,seeds,radius,pins|(handles-{a,b}))
                    if improve(direction):changed=True;moved=True;break
                if moved:break
        if not changed:break
    # Rebalance neighboring support vertices near active constraints, then
    # retry contact. Lip handles remain identical during the relief pass.
    best,relief=support_relief(guard,result,best,handles,pins,feasible)
    for a,b in sorted(pairs,key=lambda pair:-np.linalg.norm((opened+best)[pair[0]]-(opened+best)[pair[1]])):
        current=opened+best
        for seeds in pair_directions(current,a,b):
            if improve(spread(g,seeds,.05,pins|(handles-{a,b}))):break
    result["mouthClose"]=best
    after=gap_stats(opened+best,pairs)
    if not feasible(best) or (after["rms"]>start["rms"]+1e-7 or after["max"]>start["max"]+1e-7):raise ValueError("Closure recovery regressed")
    open_gap=gap_stats(opened,pairs)
    # Functional metric, not the magnitude of the displacement field.
    return result,{"supportRelief":relief,"constraints":constraint_diagnostics(guard,result,pairs),"method":"stabilized_jaw_pair_contact_search","pairs":len(pairs),"neutralGap":gap_stats(v,pairs),"openGap":open_gap,"beforeRecovery":start,"afterRecovery":after,"relativeGapReduction":float(1-after["rms"]/max(start["rms"],1e-12)),"acceptedSteps":accepted,"maxDisplacement":float(np.max(np.linalg.norm(best,axis=1))),"rmsDisplacementChange":float(np.linalg.norm(best)/max(np.linalg.norm(original),1e-12)),"speechMinProjectedAreaRatio":float(np.min(guard.speech_min(result))),"contactTolerance":.005,"contactWithinTolerance":bool(after["max"]<=.005),"visualReview":False}
