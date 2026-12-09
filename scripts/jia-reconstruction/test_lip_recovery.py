import unittest,json
import numpy as np
from lip_recovery import recover_closure,gap_stats,gap_improves
from morph_geometry import AreaGuard,MARGIN
class LipRecoveryTests(unittest.TestCase):
    def test_worst_gap_cannot_be_hidden_by_average(self):
        baseline={"rms":.02,"max":.03}
        self.assertFalse(gap_improves({"rms":.019,"max":.031},baseline))
        self.assertFalse(gap_improves({"rms":.021,"max":.029},baseline))
        self.assertTrue(gap_improves({"rms":.02,"max":.029},baseline))
        self.assertTrue(gap_improves({"rms":.019,"max":.03},baseline))
        self.assertFalse(gap_improves(baseline,baseline))
    def fixture(self):
        # Two lip strips, no faces across the aperture. Actual facial graph is
        # much more complex; this tests invariants, not likeness.
        v=np.array([[-1.,.3,0],[0,.3,0],[1,.3,0],[-1.,.6,0],[0,.6,0],[1,.6,0],[-1.,-.3,0],[0,-.3,0],[1,-.3,0],[-1.,-.6,0],[0,-.6,0],[1,-.6,0]])
        f=np.array([[0,1,3],[1,4,3],[1,2,4],[2,5,4],[6,9,7],[7,9,10],[7,10,8],[8,10,11]])
        j=np.zeros_like(v);j[6:,1]=-.05
        c=np.zeros_like(v);c[1,1]=-.01;c[7,1]=.01
        return v,f,{"jawOpen":j,"mouthClose":c,"mouthPucker":np.zeros_like(v)}
    def test_gap_improves_without_changing_jaw_or_base(self):
        v,f,m=self.fixture();base=v.copy()
        out,r=recover_closure(v,f,m,pairs=((1,7),),pins={0,2,3,4,5,6,8,9,10,11})
        self.assertLess(r["afterRecovery"]["rms"],r["beforeRecovery"]["rms"])
        self.assertGreater(r["acceptedSteps"],0)
        np.testing.assert_array_equal(v,base);np.testing.assert_array_equal(out["jawOpen"],m["jawOpen"])
        np.testing.assert_array_equal(out["mouthPucker"],m["mouthPucker"])
        self.assertGreaterEqual(AreaGuard(v,f).speech_min(out).min(),MARGIN)
        json.dumps(r,allow_nan=False)
    def test_existing_perfect_contact_not_made_worse(self):
        v,f,m=self.fixture()
        self.assertEqual(gap_stats(v,((1,1),))["rms"],0.)
    def test_fail_closed_if_initial_morph_is_unsafe(self):
        v,f,m=self.fixture();m["mouthClose"][1,1]=2
        with self.assertRaises(ValueError):recover_closure(v,f,m,pairs=((1,7),),pins={0,2,3,4,5,6,8,9,10,11})
if __name__=="__main__":unittest.main()
