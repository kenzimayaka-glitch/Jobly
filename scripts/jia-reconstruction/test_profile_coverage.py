import unittest
import numpy as np
from profile_coverage import lateral_class,choose_distinct,evidence_gate
from multiview import BINS
class ProfileTests(unittest.TestCase):
    def test_angle_boundaries(self):
        self.assertIsNone(lateral_class(44.9))
        self.assertEqual(lateral_class(-45),"lateral_negative")
        self.assertEqual(lateral_class(69.9),"lateral_positive")
        self.assertEqual(lateral_class(-70),"near_profile_negative")
        self.assertEqual(lateral_class(85),"near_profile_positive")
        self.assertIsNone(lateral_class(86))
    def test_distinct_selection_keeps_rare_view(self):
        p=np.random.default_rng(2).normal(size=(468,3))
        def c(score,source,yaw): return (score,p,source,None,1,1,None,yaw)
        buckets={k:{} for k in BINS}
        buckets["oblique_negative"]={"rare":c(10,"rare",-30),"other":c(5,"other",-30)}
        buckets["oblique_positive"]={"right":c(10,"right",30)}
        buckets["profile_negative"]={"rare":c(8,"rare",-75)}
        chosen=choose_distinct(c(1,"front",0),buckets)
        self.assertEqual(chosen["oblique_negative"][2],"other")
        self.assertEqual(chosen["profile_negative"][2],"rare")
    def test_source_gate(self):
        train={"near_profile_negative":{"a","b"},"near_profile_positive":{"c","d"}}
        holdout={"near_profile_negative":{"e"},"near_profile_positive":{"f"}}
        self.assertTrue(evidence_gate(train,holdout))
        holdout["near_profile_negative"]={"a"}
        self.assertFalse(evidence_gate(train,holdout))
        holdout["near_profile_negative"]=set()
        self.assertFalse(evidence_gate(train,holdout))
if __name__=="__main__": unittest.main()
