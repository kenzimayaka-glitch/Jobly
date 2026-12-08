import unittest
import numpy as np
from atlas import bake_atlas,signed_area
class AtlasTests(unittest.TestCase):
    def test_source_projection(self):
        xyz=np.zeros((468,3)); xyz[:3,:2]=[[2,2],[25,2],[2,25]]
        image=np.full((32,32,3),[40,100,160],np.uint8)
        faces=np.array([[0,1,2]])
        uv=np.array([[[.2,.8],[.8,.8],[.2,.2]]])
        result,usage,covered=bake_atlas(faces,uv,[("front",xyz,image)],64)
        self.assertEqual(usage["front"],1)
        self.assertGreater(covered,100)
        np.testing.assert_array_equal(result[20,20],[40,100,160])
        np.testing.assert_array_equal(result[0,0],[0,0,0])
    def test_reversed_view_rejected(self):
        xyz=np.zeros((468,3)); xyz[:3,:2]=[[2,2],[25,2],[2,25]]
        rev=xyz.copy(); rev[:,0]=30-rev[:,0]
        img=np.zeros((32,32,3),np.uint8)
        _,use,_=bake_atlas(np.array([[0,1,2]]),np.array([[[.2,.8],[.8,.8],[.2,.2]]]),[("front",xyz,img),("side",rev,img)],64)
        self.assertEqual(use["side"],0)
    def test_area(self):
        self.assertEqual(signed_area(np.array([[0,0],[2,0],[0,2]])),2)
if __name__=="__main__": unittest.main()
