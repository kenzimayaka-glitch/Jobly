import unittest
import numpy as np
from joint_lip import joint_recovery
from lip_recovery import PAIRS,gap_stats
class JointLipTests(unittest.TestCase):
    def test_no_regression_when_no_safe_alternative(self):
        rng=np.random.default_rng(31);v=rng.uniform(-.5,.5,(468,3))
        f=np.array([(i,i+1,i+2) for i in range(466)])
        j=np.zeros_like(v);c=np.zeros_like(v)
        original={"jawOpen":j,"mouthClose":c}
        # A zero jaw produces no meaningful additional opening; the search
        # still may improve lips, but it must not alter the base or other keys.
        before=v.copy()
        result,_,report=joint_recovery(v,f,original,{"afterRecovery":gap_stats(v)})
        np.testing.assert_array_equal(v,before)
        self.assertLessEqual(report["finalGap"]["rms"],report["priorGap"]["rms"]+1e-9)
        self.assertGreaterEqual(report["finalOpenGap"],report["minimumOpenGap"]-1e-9)
if __name__=="__main__":unittest.main()
