import unittest,json
import numpy as np
from photo_morphs import recover_missing
class PhotoMorphTests(unittest.TestCase):
    def fixture(self):
        neutral=np.random.default_rng(21).normal(size=(468,3))
        scores=np.zeros(13);samples={}
        for sha,w in [("00000001",.6),("00000002",.8),("00000005",.7)]:
            s=scores.copy();s[2]=w;p=neutral.copy();p[152,1]+=w*.4;samples[sha]=(s,p)
        return neutral,scores,samples
    def test_recover_with_two_independent_training_stills(self):
        n,s,p=self.fixture()
        result,report,diag=recover_missing({},p,"00000003",s,n,{})
        self.assertIn("jawOpen",result);self.assertEqual(report["jawOpen"]["photoTrainSources"],2)
        self.assertEqual(report["jawOpen"]["photoHoldoutSources"],1)
        self.assertIsNotNone(report["jawOpen"]["holdoutResidual"])
        json.dumps(report,allow_nan=False)
    def test_holdout_does_not_create_morph_or_override_existing(self):
        n,s,p=self.fixture();del p["00000002"]
        result,report,_=recover_missing({},p,"00000003",s,n,{"mouthSmileLeft":np.zeros((468,3)).tolist()})
        self.assertNotIn("jawOpen",result)
        self.assertIn("mouthSmileLeft",result)
        self.assertNotIn("mouthSmileLeft",report)
    def test_reference_never_counts_as_training_source(self):
        n,s,p=self.fixture()
        result,report,_=recover_missing({},p,"00000001",s,n,{})
        self.assertNotIn("jawOpen",result);self.assertEqual(report["jawOpen"]["photoTrainSources"],1)
    def test_missing_reference_scores_no_fabrication(self):
        n,s,p=self.fixture()
        result,report,_=recover_missing({},p,"00000003",None,n,{})
        self.assertEqual(result,{})
if __name__=="__main__":unittest.main()
