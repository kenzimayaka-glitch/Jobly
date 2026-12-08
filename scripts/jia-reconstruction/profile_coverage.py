"""Profile evidence accounting. Never synthesize, mirror, or identify faces."""
import itertools
import numpy as np
from multiview import BINS,similarity_align

def lateral_class(yaw):
    if not np.isfinite(yaw) or abs(yaw)>85 or abs(yaw)<45: return None
    return ("near_profile_" if abs(yaw)>=70 else "lateral_")+("negative" if yaw<0 else "positive")

def choose_distinct(front,buckets):
    """Find compatible distinct source assignments; maximize paired obliques then
    accepted profiles, preferring genuine high-yaw candidates when available.
    Candidate: score, xyz, source, time, w, h, rgb, yaw.
    """
    options=[]
    for label in BINS[1:]:
        eligible=[]
        for candidate in buckets[label].values():
            if candidate[2]==front[2]: continue
            try: _,error=similarity_align(candidate[1],front[1])
            except (ValueError,np.linalg.LinAlgError): continue
            if error<=0.12: eligible.append(candidate)
        options.append([None,*eligible])
    best=None; best_key=None
    for group in itertools.product(*options):
        selected=[x for x in group if x is not None]
        sources=[x[2] for x in selected]
        if len(set(sources))!=len(sources): continue
        paired=group[0] is not None and group[1] is not None
        profiles=sum(x is not None for x in group[2:])
        true_profiles=sum(x is not None and abs(x[7])>=70 for x in group[2:])
        key=(paired,true_profiles,profiles,len(selected),sum(x[0] for x in selected))
        if best_key is None or key>best_key: best_key=key; best=group
    return {label:c for label,c in zip(BINS[1:],best or []) if c is not None}

def evidence_gate(train,holdout):
    # Source counts, not frames: at least two separate training sources
    # and one separate holdout source for each near-profile direction.
    keys=("near_profile_negative","near_profile_positive")
    return all(len(train[k])>=2 and len(holdout[k])>=1 and not(train[k]&holdout[k]) for k in keys)
