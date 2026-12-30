"""The same physical checks apply to every near-field adult background actor."""
import sys
import unittest
from pathlib import Path
import numpy as np
sys.path.insert(0,str(Path(__file__).resolve().parents[1]/'Forge'))

class NeighbourTest(unittest.TestCase):
    def test_individual_profiles(self):
        import neighbours as n
        # Neighbours sharing a body template also used to share the exact
        # bridge, nose and chin depth. Check side views, not just frontal UVs.
        families={}
        for k in range(16):
            tr=n.profile(k)
            h=n.fit(tr)
            profile=-h.v[[132,294,520,1576],2]
            self.assertTrue(12. < profile[1]-profile[0] < 27.)
            self.assertTrue(-5. < profile[2]-profile[3] < 12.)
            families.setdefault(tr.i,[]).append(profile)
        for family in families.values():
            values=np.array(family)
            self.assertGreater(np.ptp(values[:,1]),.45)
            self.assertGreater(np.ptp(values[:,3]),.42)
            self.assertEqual(len(np.unique(np.round(values,1),axis=0)),len(values))

    def test_heads(self):
        import neighbours as n
        from head import aperture,finish
        for k in range(16):
            with self.subTest(n=k):
                tr=n.profile(k)
                self.assertEqual(tr.pix.shape,(478,3))
                uv=tr.uv(tr.xy)
                self.assertLess(np.max(abs(uv*tr.size-tr.pix[:,:2])),.001)
                self.assertTrue(np.all(np.floor(uv*2)==np.array([k%2,k%4//2])))
                a=n.fit(tr)
                self.assertTrue(np.isfinite(a.v).all())
                self.assertLess(np.max(abs(a.v-a.neutral)),17.)
                self.assertGreater(a.seal[2,1],.12)
                self.assertLess(a.seal[2,1],1.7)
                h=finish(a,1)
                for u,d in h.rims:
                    up,lo=aperture(h.v,u,d)
                    self.assertGreater((up[:,1]-lo[:,1]).max(),3.25)
                    up,lo=aperture(h.v+h.shapes['Blink'],u,d)
                    self.assertLess(abs(up[4:-4,1]-lo[4:-4,1]).mean(),1.1)
if __name__=='__main__':unittest.main(verbosity=2)
