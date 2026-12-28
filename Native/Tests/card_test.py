"""Coverage and orientation of ribbon fallback on low power GPUs."""
import unittest
from pathlib import Path
import sys
import numpy as np
sys.path.insert(0,str(Path(__file__).resolve().parents[1]/'Forge'))

class RibbonTest(unittest.TestCase):
    def test_frame_is_continuous_even_for_a_lock_pointing_outwards(self):
        from carding import tuft
        t=np.linspace(0.,1.,14)
        data=np.array([np.column_stack((t*76,120.+3*np.sin(t*7),21+43*t)),
                       np.column_stack((0*t,110.+80*t,6+0*t)),
                       np.column_stack((22.+15*np.sin(t*4),177.-74*t,76+12*np.cos(t*7)))])
        tone=np.eye(3)*.4+.04
        v,f=tuft(data,tone,np.array([.21,.5,.83]),14,1.62,0)
        row=v.reshape(3,14,2)
        self.assertEqual(len(v),84)
        self.assertEqual(f.shape,(78,3))
        self.assertEqual(len(np.unique(f)),84)
        self.assertEqual(v.dtype.itemsize,28)
        self.assertTrue(np.isfinite(v['p']).all())
        self.assertLess(np.max(abs(1000*row['p'].mean(2)-data)),.001)
        gap=1000*np.linalg.norm(row['p'][:,:,1]-row['p'][:,:,0],axis=2)
        self.assertTrue((gap[:,-1]<gap[:,3]*.22).all())
        self.assertTrue((gap[:,3]>.94).all())
        self.assertGreater(np.linalg.norm(v['n'][:,:3],axis=1).min(),125)
        span=row['p'][:,:,1]-row['p'][:,:,0]
        self.assertTrue((np.sum(span[:,1:]*span[:,:-1],axis=2)>0).all())
        self.assertTrue(np.all((v['uv']>=0)&(v['uv']<=1)))
        self.assertGreater(v['c'][:,0].max(),141)
    def test_zero_length_does_not_create_nan(self):
        from carding import tuft
        with self.assertRaises(ValueError):
            tuft(np.ones((3,11,3)),np.ones((3,3)),np.ones(3),9,1.1,0)
    def test_sparse_curves_are_the_original_hair_and_not_a_new_style(self):
        from carding import sample,source
        import likeness
        for index,name in enumerate(likeness.NAMES):
            f=likeness.OUT/(name+'.eag')
            if not f.is_file():self.skipTest('Build strands.py first')
            groups=source(f)
            self.assertGreater(sum(len(p) for p,c in groups),80000)
            chosen=sample(groups,317,index)
            self.assertEqual(sum(len(p) for p,c,s in chosen),317)
            for p,c,s in chosen:
                self.assertLess(np.max(abs(p)),590.)
                self.assertEqual(p.ndim,3)
                self.assertTrue(np.isfinite(p).all())
                self.assertGreaterEqual(c.min(),0)
                self.assertTrue((s>=0).all() and (s<=1).all())
if __name__=='__main__':unittest.main()
