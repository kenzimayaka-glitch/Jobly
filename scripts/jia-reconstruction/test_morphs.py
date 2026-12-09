import unittest
import json
import numpy as np
from morphs import NAMES,fit_morphs,refine
class MorphTests(unittest.TestCase):
    def test_shared_midpoints_and_uv_seams(self):
        v=np.array([[0,0,0],[1,0,0],[0,1,0],[1,1,0]],float)
        f=[[0,1,2],[1,3,2]]
        u=np.array([[[0,0],[1,0],[0,1]],[[0,0],[1,1],[0,1]]],float)
        a,b,c,d=refine(v,f,u,{"test":np.ones_like(v)})
        self.assertEqual(len(a),9);self.assertEqual(len(b),8)
        np.testing.assert_equal(a[:4],v);np.testing.assert_equal(d["test"],np.ones_like(a))
        self.assertEqual(c.shape,(8,3,2))
    def test_no_evidence_no_targets(self):
        m,r,e=fit_morphs({},np.zeros((468,3)))
        self.assertEqual(m,{});self.assertIsNone(e);self.assertEqual(len(r),13)
    def test_one_source_is_not_enough(self):
        v=np.random.default_rng(5).normal(size=(468,3))
        frames=[]
        for t in np.linspace(0,1,12):
            s=np.zeros(13);s[2]=t; p=v.copy();p[152,1]+=t*.1;frames.append((s,p))
        m,r,_=fit_morphs({"00000001":frames},v)
        self.assertEqual(m,{});self.assertEqual(r["jawOpen"]["trainSources"],1)
    def test_two_sources_observed_morph(self):
        v=np.random.default_rng(6).normal(size=(468,3))
        frames=[]
        for t in np.linspace(0,1,12):
            s=np.zeros(13);s[2]=t;p=v.copy();p[152,1]+=t*.2;frames.append((s,p))
        m,r,_=fit_morphs({"00000001":frames,"00000002":frames},v)
        self.assertIn("jawOpen",m);self.assertEqual(len(m),1);self.assertEqual(r["jawOpen"]["trainSources"],2)
    def test_constant_high_channel_not_a_neutrality_veto(self):
        v=np.random.default_rng(9).normal(size=(468,3))
        frames=[]
        for t in np.linspace(0,1,12):
            s=np.zeros(13);s[2]=t;s[12]=.8;p=v.copy();p[152,1]+=t*.2;frames.append((s,p))
        m,r,e=fit_morphs({"00000001":frames,"00000002":frames,"00000005":frames},v)
        self.assertIn("jawOpen",m)
        self.assertEqual(r["jawOpen"]["trainSources"],2)
        self.assertEqual(r["jawOpen"]["holdoutSources"],1)
        self.assertTrue(r["jawOpen"]["independentEvidence"])
        self.assertNotIn("mouthClose",m)
    def test_expression_report_serializes_with_nonempty_train_and_holdout(self):
        v=np.random.default_rng(12).normal(size=(468,3))
        frames=[]
        for weight in np.linspace(0,1,12):
            s=np.zeros(13);s[2]=weight
            points=v.copy();points[152,1]+=weight*.2
            frames.append((s,points))
        morphs,report,residual=fit_morphs({"00000001":frames,"00000002":frames,"00000005":frames},v)
        encoded=json.dumps({"expressionEvidence":report,"holdoutExpressionResidual":residual,"fittedMorphs":list(morphs)},allow_nan=False)
        decoded=json.loads(encoded)
        self.assertEqual(decoded["expressionEvidence"]["jawOpen"]["trainSources"],2)
        self.assertEqual(decoded["expressionEvidence"]["jawOpen"]["holdoutSources"],1)
        self.assertIs(decoded["expressionEvidence"]["jawOpen"]["independentEvidence"],True)
        self.assertIs(type(report["jawOpen"]["trainSources"]),int)
        self.assertIs(type(report["jawOpen"]["holdoutSources"]),int)
        self.assertIs(type(report["jawOpen"]["independentEvidence"]),bool)
        self.assertIsNotNone(residual)
if __name__=="__main__":unittest.main()
