"""Geometry gates for all four playable adult characters."""
import sys
import unittest
from pathlib import Path
import numpy as np
sys.path.insert(0,str(Path(__file__).resolve().parents[1]/'Forge'))

class FigureTest(unittest.TestCase):
    def test_tracking(self):
        import likeness as f
        for n in range(4):
            with self.subTest(n=n):
                track=f.track(n)
                self.assertEqual(track.pix.shape,(478,3))
                self.assertTrue(np.all(np.isfinite(track.pix)))
                self.assertGreater(track.pix[473,0]-track.pix[468,0],210.)
                self.assertTrue(85.<track.xy[468,1]-track.xy[152,1]<138.)
                self.assertLess(abs(track.xy[468,1]-track.xy[473,1]),.01)
                self.assertGreater(track.xy[468,0]-track.xy[473,0],59.)
                repro=track.uv(track.xy)
                self.assertLess(np.max(abs(repro*track.size-track.pix[:,:2])),.001)

    def test_form(self):
        import head as h
        for n in range(4):
            with self.subTest(n=n):
                a=h.sculpt(n)
                self.assertTrue(np.isfinite(a.v).all())
                self.assertEqual(a.v.shape,(4314,3))
                self.assertLess(abs(a.v[1710,1]-(7-n%2*3)),.25)
                self.assertLess(np.max(np.abs(a.v-a.neutral)),12.)
                for up,lo in a.rims:
                    self.assertLess(np.max(abs(a.v[up,:2]-a.goal[up,:2])),.45)
                    self.assertLess(np.max(abs(a.v[lo,:2]-a.goal[lo,:2])),.45)
                self.assertGreater(np.min(a.seal[:,1]),.05)
                self.assertGreater(a.seal[len(a.seal)//2,1],.25)
                self.assertLess(a.seal[len(a.seal)//2,1],1.65)
                self.assertGreater(len(a.mouth),8)
                self.assertGreater(np.max(-a.shapes['Open'][:,1]),6.)
                self.assertLess(np.min(a.shapes['Blink'][:,1]),-5.65)
                self.assertLess(np.max(a.shapes['Blink'][:,1]),2.85)
                self.assertGreater(np.max(a.shapes['Smile'][:,1]),2.25)

    def test_surface(self):
        import head as h
        for i in range(4):
            a=h.sculpt(i)
            b=h.finish(a,2)
            self.assertEqual(len(b.q),len(a.q)*16)
            norm=h.normals(b.v,b.q)
            self.assertTrue(np.isfinite(norm).all())
            self.assertGreater((np.linalg.norm(norm,axis=1)>.998).mean(),.9999)
            self.assertLess(b.v[:,2].min(),-117)
            self.assertTrue(np.isfinite(b.uv).all())
            for up,lo in b.rims:
                self.assertEqual(len(up),49)
                self.assertEqual(len(lo),65)
                self.assertEqual(up[0],lo[0])
                self.assertEqual(up[-1],lo[-1])
                for amount in [0.,.5,1.]:
                    v=b.v+b.shapes['Blink']*amount
                    a1,a2=h.aperture(v,up,lo,81)
                    gap=a1[:,1]-a2[:,1]
                    if amount<1:
                        self.assertGreater(gap.max(),6.*(1-amount))
                    else:
                        self.assertLess(np.abs(gap[5:-5]).mean(),.08)
                        self.assertLess(gap[3:-3].max(),.095)
                        self.assertLess(np.max(np.abs(a1[5:-5,2]-a2[5:-5,2])),.138)

if __name__=='__main__':
    unittest.main(verbosity=2)
