"""Search joint opening/closure alternatives without lowering geometry margins.
Only authored jaw and closure are varied; measured channels remain untouched.
"""
import numpy as np
from lip_recovery import recover_closure,gap_stats,gap_improves,PAIRS
from morph_geometry import AreaGuard

def joint_recovery(v,faces,morphs,prior):
    g=AreaGuard(v,faces)
    original={n:np.asarray(d).copy() for n,d in morphs.items()}
    best=original;best_report=prior
    start=gap_stats(v+original["jawOpen"]+original["mouthClose"])
    # Reduce jaw travel only to a degree that preserves at least 85% of its
    # measured opening above neutral; compare actual gaps rather than norm.
    neutral=gap_stats(v)["rms"]
    open0=gap_stats(v+original["jawOpen"])["rms"]
    required_open=neutral+.85*max(0.,open0-neutral)
    tried=[];best_gap=start
    for factor in (1.,.975,.95,.925,.90,.875,.85,.825,.80):
        trial={n:d.copy() for n,d in original.items()}
        trial["jawOpen"]*=factor
        if gap_stats(v+trial["jawOpen"])["rms"]<required_open:continue
        if len(g.bad(g.speech_min(trial))):continue
        candidate,report=recover_closure(v,faces,trial)
        gap=report["afterRecovery"]
        tried.append({"jawFactor":factor,"gap":gap["rms"],"maxGap":gap["max"]})
        if gap_improves(gap,best_gap):
            best=candidate;best_report=report;best_gap=gap
    # Every candidate remains subject to the same guard and preserves the
    # measured opening range; no fabricated success if contact is unreachable.
    if len(g.bad(g.speech_min(best))) or any(len(g.bad(g.path_min(d))) for d in best.values()):raise ValueError("Joint recovery invalid")
    final_open=gap_stats(v+best["jawOpen"])["rms"]
    if final_open<required_open-1e-9:raise ValueError("Opening lost")
    final_gap=gap_stats(v+best["jawOpen"]+best["mouthClose"])
    if final_gap["rms"]>start["rms"]+1e-7 or final_gap["max"]>start["max"]+1e-7:raise ValueError("Joint recovery regressed")
    return best,best_report,{"priorGap":start,"finalGap":gap_stats(v+best["jawOpen"]+best["mouthClose"]),"priorOpenGap":open0,"finalOpenGap":final_open,"minimumOpenGap":required_open,"trials":tried,"speechMargin":float(g.speech_min(best).min()),"visualReview":False}
