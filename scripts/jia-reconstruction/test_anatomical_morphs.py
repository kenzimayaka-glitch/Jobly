import unittest,json
import numpy as np
from anatomical_morphs import complete_anatomical,NAMES,UPPER_LIP,LOWER_LIP,RIGHT_UPPER,RIGHT_LOWER,LEFT_UPPER,LEFT_LOWER,LEFT_BROW,RIGHT_BROW,CHIN,NOSE,CORNERS
class AnatomicalTests(unittest.TestCase):
    def fixture(self):
        rng=np.random.default_rng(31);v=rng.uniform(-.45,.45,(468,3));v[:,2]*=.2
        v[33]=[-.5,.2,0];v[263]=[.5,.2,0];v[10]=[0,.6,0];v[152]=[0,-.6,0];v[168]=[0,.2,.05]
        for a,b in zip(UPPER_LIP[1:-1],LOWER_LIP[1:-1]):
            v[a]=[0,-.25,.1];v[b]=[0,-.28,.1]
        faces=np.array([(i,i+1,i+2) for i in range(466)])
        return v,faces
    def test_five_authored_nonzero_targets_and_provenance(self):
        v,f=self.fixture();before=v.copy()
        out,report=complete_anatomical(v,f,{})
        self.assertEqual(set(out),set(NAMES));np.testing.assert_array_equal(v,before)
        for n,d in out.items():
            self.assertLessEqual(np.linalg.norm(d,axis=1).max(),.200000001)
            self.assertGreater(np.linalg.norm(d,axis=1).max(),.002)
            self.assertFalse(report[n]["observed"]);self.assertFalse(report[n]["visualReview"])
        json.dumps(report,allow_nan=False)
    def test_preserve_observed_targets(self):
        v,f=self.fixture();old=np.ones_like(v).tolist()
        out,report=complete_anatomical(v,f,{"browDownLeft":old,"mouthSmileLeft":old})
        self.assertIs(out["browDownLeft"],old);self.assertIs(out["mouthSmileLeft"],old)
        self.assertNotIn("browDownLeft",report)
    def test_closure_meets_inner_lips_without_raising_jaw(self):
        v,f=self.fixture();out,_=complete_anatomical(v,f,{})
        close=v+np.asarray(out["jawOpen"])+np.asarray(out["mouthClose"])
        for a,b in zip(UPPER_LIP[1:-1],LOWER_LIP[1:-1]):np.testing.assert_allclose(close[a],close[b],atol=1e-8)
        np.testing.assert_array_equal(np.asarray(out["mouthClose"])[list(CHIN)],0)
    def test_isolated_eye_and_brow_controls(self):
        v,f=self.fixture();out,_=complete_anatomical(v,f,{})
        np.testing.assert_array_equal(np.asarray(out["eyeWideRight"])[list(LEFT_UPPER+LEFT_LOWER+CORNERS)],0)
        np.testing.assert_array_equal(np.asarray(out["browDownLeft"])[list(RIGHT_BROW+NOSE)],0)
        np.testing.assert_array_equal(np.asarray(out["browDownRight"])[list(LEFT_BROW+NOSE)],0)
if __name__=="__main__":unittest.main()
