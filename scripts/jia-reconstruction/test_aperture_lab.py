import unittest
import numpy as np
from aperture_lab import topology,bridge_mask
class ApertureTests(unittest.TestCase):
    def test_mask_removes_only_faces_spanning_lips(self):
        f=np.array([[0,1,4],[2,3,5],[0,1,2],[1,2,3]])
        np.testing.assert_array_equal(bridge_mask(f,((0,2),(1,3))),[False,False,True,True])
    def test_disconnected_is_not_acceptable(self):
        t=topology(np.array([[0,1,2],[3,4,5]]),6)
        self.assertTrue(t["allVerticesUsed"]);self.assertFalse(t["connected"])
    def test_closed_tetrahedron(self):
        t=topology(np.array([[0,1,2],[0,3,1],[1,3,2],[2,3,0]]),4)
        self.assertTrue(t["connected"]);self.assertEqual(t["boundaryEdges"],0);self.assertEqual(t["nonManifoldEdges"],0)
