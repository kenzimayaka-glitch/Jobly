import unittest
import numpy as np
from finish_maps import make_maps
class FinishMapsTests(unittest.TestCase):
    def test_flat_atlas_is_neutral_normal(self):
        rgb=np.full((32,32,3),100,dtype=np.uint8);before=rgb.copy()
        n,r=make_maps(rgb)
        np.testing.assert_array_equal(rgb,before)
        self.assertTrue(np.all(n==[128,128,255]))
        self.assertEqual(r.shape,(32,32));self.assertTrue(np.all(r==158))
    def test_unobserved_border_is_not_detail(self):
        rgb=np.zeros((64,64,3),dtype=np.uint8);rgb[12:52,12:52]=120
        n,r=make_maps(rgb)
        self.assertTrue(np.all(n[:8]==[128,128,255]))
        self.assertTrue(np.isfinite(n).all());self.assertGreaterEqual(int(r.min()),140);self.assertLessEqual(int(r.max()),176)
    def test_empty_atlas_rejected(self):
        with self.assertRaises(ValueError):make_maps(np.zeros((32,32,3),dtype=np.uint8))
