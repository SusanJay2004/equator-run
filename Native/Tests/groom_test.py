"""Test the bundle builder without loading an editor or a GPU."""
import unittest
import sys
import numpy as np
from pathlib import Path
sys.path.insert(0,str(Path(__file__).resolve().parents[1]/'Forge'))

class SalonTest(unittest.TestCase):
    def test_distribution(self):
        import strands as h
        for index in range(4):
            basis=h.paths(index)
            self.assertGreater(len(basis),300)
            counts=h.budget(basis,50000)
            self.assertEqual(sum(counts),50000)
            self.assertGreater(min(counts),0)
            self.assertLess(max(counts),2400)
            for curve in basis[::15]:
                p,width,tone,sheen=h.bundle(index,curve,83,1001)
                self.assertTrue(np.isfinite(p).all())
                self.assertTrue(np.isfinite(width).all())
                self.assertGreater(np.min(width),.004)
                self.assertLess(np.max(width),.157)
                self.assertTrue((width[:,-1]<.32*width[:,1]).all())
                self.assertLess(np.max(np.abs(p)),660)
                self.assertGreaterEqual(p.shape[1],10)
                self.assertLessEqual(p.shape[1],64)
                self.assertEqual(tone.shape,(83,3))
                self.assertLess(np.max(np.abs(np.diff(p,axis=1))),48)
                self.assertTrue((sheen>.2).all())

    def test_fade_is_not_a_separate_band_under_the_curls(self):
        import strands as h
        points,_,_,_=h.fade(1,26000)
        x,y,z=points[:,0].T
        for low,high in [(78,98),(98,118),(118,138),(138,158),(158,178)]:
            self.assertGreater(np.count_nonzero((y>=low)&(y<high)&(z>47)),240,(low,high))
        self.assertGreater(np.count_nonzero((z>30)&(y>128)&(y<161)&(abs(x)>36)),650)

    def test_fine_strands_have_roots_and_arcs(self):
        import strands as h
        for i in [0,2,3]:
            point,width,colour,gloss=h.frizz(i,3800)
            self.assertTrue(np.isfinite(point).all())
            self.assertGreater(point.shape[1],8)
            self.assertTrue((width[:,0]>width[:,-1]*3).all())
            self.assertGreater(np.percentile(np.linalg.norm(point[:,-1]-point[:,0],axis=1),75),14.)
            self.assertLess(np.max(width),.091)
            self.assertTrue(np.isfinite(gloss).all())

    def test_hairline_is_rooted_in_the_fitted_scalp(self):
        from head import sculpt,finish,normals,cKDTree
        import strands as h
        for i in [0,2,3]:
            a=finish(sculpt(i),2)
            tree=cKDTree(a.v)
            n=normals(a.v,a.q)
            values=[]
            for g in h.paths(i)[::3]:
                x,y,z=g['p'][0]
                if not (z<-36 and y>143 and abs(x)<55):continue
                p,w,*_=h.bundle(i,g,38,631)
                root=p[:,0]
                ix=tree.query(root)[1]
                lift=((root-a.v[ix])*n[ix]).sum(1)
                values.extend(lift[(root[:,2]<-35)&(root[:,1]>143)&(abs(root[:,0])<56)])
                self.assertTrue(np.isfinite(p).all())
                self.assertLess(np.max(np.linalg.norm(np.diff(p,axis=1),axis=2)),48)
            self.assertGreater(len(values),145)
            self.assertLess(np.max(values),.19,(i,np.max(values)))

    def test_close_crop(self):
        import strands as h
        for index in (1,3):
            p,w,c,r=h.fade(index,12000)
            self.assertEqual(p.shape,(12000,6,3))
            self.assertGreater((p[:,0,0]>55).sum(),1200)
            self.assertGreater((p[:,0,0]<-55).sum(),1200)
            self.assertTrue(np.isfinite(p).all())
            lengths=np.linalg.norm(np.diff(p,axis=1),axis=2).sum(1)
            self.assertGreater(lengths.min(),1.1)
            self.assertLess(lengths.max(),23.)
            self.assertTrue((p[:,0,1]>41).all())
            # Never plant on the eye / ear rim.
            root=p[:,0,:]
            self.assertTrue(((root[:,1]>138)|(root[:,2]>-48)).all())
            self.assertFalse(((root[:,1]<124)&(abs(root[:,0])>78)&(abs(root[:,2]+4)<20)).any())

if __name__=='__main__':unittest.main(verbosity=2)
