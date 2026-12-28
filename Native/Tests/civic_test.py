"""Quality gates for dense street portraits. All values in millimetres."""
import sys
import unittest
from pathlib import Path
import numpy as np
sys.path.insert(0,str(Path(__file__).resolve().parents[1]/'Forge'))
from civic import roots,streams,cuts

class CrowdFibreTest(unittest.TestCase):
    def test_underlying_crop(self):
        for n in (0,1,3,14):
            with self.subTest(n=n):
                p,w,c,g=roots(n,3800)
                self.assertEqual(p.shape,(3800,7,3))
                x,y,z=p[:,0].T
                self.assertGreater((x< -54).sum(),465)
                self.assertGreater((x>54).sum(),465)
                self.assertGreater((z>42).sum(),750)
                self.assertFalse(((y<135)&(z<-47)).any())
                self.assertFalse(((y<123)&(abs(x)>79)&(abs(z)<23)).any())
                self.assertGreater((w[:,0]-w[:,-1]).min(),.031)
                self.assertTrue(np.isfinite(c).all())

    def test_brims_do_not_sprout_hair(self):
        for model in (6,8,9,15):
            self.assertIn(model,cuts)
            p,*_=roots(model,3250)
            self.assertLess(p[:,0,1].max(),152.)
            self.assertLess(p[:,:,1].max(),163.)

    def test_strands(self):
        for n in cuts:
            with self.subTest(n=n):
                a=0
                total=0
                for p,w,c,g in streams(n,2400,1500):
                    self.assertTrue(np.isfinite(p).all())
                    self.assertGreater(w.min(),.0012)
                    self.assertLess(w.max(),.33)
                    self.assertLess(np.max(abs(p)),377)
                    self.assertGreaterEqual(g.min(),.249)
                    self.assertEqual(c.shape,(len(p),3))
                    total+=len(p)
                    a+=p.shape[0]*p.shape[1]
                self.assertEqual(total,3900)
                self.assertLess(a,86000)

if __name__=='__main__':unittest.main(verbosity=2)
