import unittest,json
import numpy as np
from morph_geometry import AreaGuard,regularize,MARGIN
class GeometryGuardTests(unittest.TestCase):
    def fixture(self):
        v=np.array([[0.,0,0],[1,0,0],[0,1,0],[2,1,0]])
        return v,np.array([[0,1,2],[1,3,2]])
    def test_endpoint_reversal_repaired_without_neutral_mutation(self):
        v,f=self.fixture();before=v.copy();d=np.zeros_like(v);d[2,1]=-1.5
        result,report,_=regularize(v,f,{"test":d})
        np.testing.assert_array_equal(v,before);np.testing.assert_array_equal(result["test"][0],0)
        self.assertEqual(report["test"]["finalBadTriangles"],0)
        self.assertLess(report["test"]["rmsRetention"],1)
        self.assertGreaterEqual(AreaGuard(v,f).path_min(result["test"]).min(),MARGIN)
        json.dumps(report,allow_nan=False)
    def test_midpath_collapse_even_if_endpoint_positive(self):
        v=np.array([[0.,0,0],[1,0,0],[0,1,0]]);f=np.array([[0,1,2]])
        d=-2*v
        self.assertAlmostEqual(AreaGuard(v,f).path_min(d)[0],0)
        out,_,_=regularize(v,f,{"test":d})
        self.assertGreaterEqual(AreaGuard(v,f).path_min(out["test"])[0],MARGIN)
    def test_combined_visemes_safe_continuous_domain(self):
        v,f=self.fixture();d=np.zeros_like(v);d[2,1]=-.65
        out,_,joint=regularize(v,f,{"jawOpen":d,"mouthClose":d,"mouthPucker":d})
        self.assertEqual(joint["finalBadTriangles"],0)
        g=AreaGuard(v,f)
        for j in np.linspace(0,1,5):
            for c in np.linspace(0,j,5):
                for p in np.linspace(0,1,5):
                    self.assertGreaterEqual(g.path_min(j*out["jawOpen"]+c*out["mouthClose"]+p*out["mouthPucker"]).min(),MARGIN-1e-9)
    def test_unaffected_target_is_identical(self):
        v,f=self.fixture();d=np.tile([.01,0,0],(len(v),1))
        out,report,_=regularize(v,f,{"test":d})
        np.testing.assert_array_equal(out["test"],d);self.assertEqual(report["test"]["rmsRetention"],1.)
if __name__=="__main__":unittest.main()
