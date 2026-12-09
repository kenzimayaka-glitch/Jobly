"""Experimental opening of the canonical lip bridge, without moving the rest face.
Keep the original draft if topology, stability or functional gain fails.
No claim of collision freedom, anatomical completion or visual approval.
"""
import numpy as np
from collections import Counter
from lip_recovery import PAIRS, gap_stats, recover_closure, gap_improves
from morph_geometry import AreaGuard

def topology(faces,n):
    edges=Counter(tuple(sorted((int(a),int(b)))) for f in faces for a,b in zip(f,np.roll(f,-1)))
    used=set(np.asarray(faces).ravel().tolist())
    graph=[set() for _ in range(n)]
    for a,b in edges:graph[a].add(b);graph[b].add(a)
    seen=set();stack=[0]
    while stack:
        i=stack.pop()
        if i in seen:continue
        seen.add(i);stack.extend(graph[i]-seen)
    boundary=Counter(x for edge,k in edges.items() if k==1 for x in edge)
    return {"allVerticesUsed":len(used)==n,"connected":len(seen)==n,"nonManifoldEdges":sum(k>2 for k in edges.values()),"boundaryEdges":sum(k==1 for k in edges.values()),"irregularBoundaryVertices":sum(k!=2 for k in boundary.values())}

def bridge_mask(faces,pairs=PAIRS):
    upper={a for a,b in pairs};lower={b for a,b in pairs}
    return np.array([bool(set(f)&upper) and bool(set(f)&lower) for f in faces],dtype=bool)

def aperture_trial(v,faces,uv,morphs,prior):
    mask=bridge_mask(faces);candidate_faces=faces[~mask];candidate_uv=uv[~mask]
    baseline=gap_stats(v+morphs["jawOpen"]+morphs["mouthClose"])
    report={"removedBridgeTriangles":int(mask.sum()),"baselineGap":baseline,"selected":False,"visualReview":False}
    before=topology(faces,len(v));after=topology(candidate_faces,len(v));report["beforeTopology"]=before;report["candidateTopology"]=after
    if not mask.any() or not after["allVerticesUsed"] or not after["connected"] or after["nonManifoldEdges"] or after["irregularBoundaryVertices"]>before["irregularBoundaryVertices"]:
        report["reason"]="topology_guard";return faces,uv,morphs,prior,report
    trial,r=recover_closure(v,candidate_faces,morphs)
    gap=r["afterRecovery"];report["candidateGap"]=gap
    guard=AreaGuard(v,candidate_faces)
    if any(len(guard.bad(guard.path_min(d))) for d in trial.values()) or len(guard.bad(guard.speech_min(trial))):
        report["reason"]="geometry_guard";return faces,uv,morphs,prior,report
    if not gap_improves(gap,baseline) or gap["max"]>baseline["max"]*.95:
        report["reason"]="insufficient_worst_gap_gain";return faces,uv,morphs,prior,report
    report["selected"]=True;report["reason"]="experimental_open_aperture_improved";return candidate_faces,candidate_uv,trial,r,report
