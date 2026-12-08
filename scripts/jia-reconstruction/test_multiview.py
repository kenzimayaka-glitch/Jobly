import unittest
import numpy as np
from multiview import pose_bin,similarity_align,fuse

class GeometryTests(unittest.TestCase):
    def test_pose(self):
        for yaw,expected in [(0,"front"),(-30,"oblique_negative"),(30,"oblique_positive"),(-55,"profile_negative"),(55,"profile_positive")]:
            a=np.radians(yaw); m=np.eye(4)
            m[:3,:3]=[[np.cos(a),0,np.sin(a)],[0,1,0],[-np.sin(a),0,np.cos(a)]]
            self.assertEqual(pose_bin(m),expected)
    def test_similarity(self):
        rng=np.random.default_rng(3); p=rng.normal(size=(468,3))
        r=np.array([[0,-1,0],[1,0,0],[0,0,1]])
        result,e=similarity_align(p@r*2+5,p)
        self.assertLess(e,1e-10)
        np.testing.assert_allclose(result,p,atol=1e-10)
    def test_fuse_requires_both_sides(self):
        p=np.random.default_rng(4).normal(size=(468,3))
        out,_,used=fuse(p,{"oblique_negative":p})
        self.assertFalse(used); np.testing.assert_array_equal(out,p)
        out,_,used=fuse(p,{"oblique_negative":p,"oblique_positive":p})
        self.assertTrue(used); np.testing.assert_allclose(out,p,atol=1e-10)
    def test_invalid(self):
        self.assertIsNone(pose_bin(np.zeros((3,3))))
        with self.assertRaises(ValueError): similarity_align(np.zeros((468,3)),np.zeros((468,3)))

if __name__=="__main__": unittest.main()
