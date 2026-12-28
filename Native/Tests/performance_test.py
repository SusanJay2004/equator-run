"""Independent, additive facial controls in the player's bind space."""
from pathlib import Path
import unittest,sys
import numpy as np
sys.path.insert(0,str(Path(__file__).resolve().parents[1]/'Forge'))
from head import sculpt,finish,aperture
from performance import articulate

class ExpressionTest(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.all=[articulate(sculpt(i)) for i in range(4)]

    def test_neutral_and_masks(self):
        for i,h in enumerate(self.all):
            a=sculpt(i)
            self.assertEqual(len(a.shapes),4)
            self.assertEqual(len(h.shapes),13)
            self.assertTrue(np.array_equal(a.v,h.v))
            x,y,z=h.v.T
            for name,delta in h.shapes.items():
                if name in a.shapes:continue
                self.assertTrue(np.isfinite(delta).all(),name)
                self.assertLess(np.max(abs(delta)),5.5,name)
                self.assertLess(np.max(abs(delta[y<0])),.02,name)
                self.assertLess(np.max(abs(delta[z>0])),.02,name)
                self.assertGreater(np.max(abs(delta)),.58,name)
            for axis in ['Brow','Dimple']:
                for sign,suffix in ((-1,'L'),(1,'R')):
                    d=h.shapes[axis+suffix]
                    self.assertGreater(d[:,1].max(),1.18)
                    self.assertLess(abs(d[x*sign<0]).max(),.037)
            purse=h.shapes['Pucker']
            self.assertLess(purse[520,2],-1.65)
            self.assertLess(purse[:,0].min(),-1.36)
            self.assertGreater(purse[:,0].max(),1.36)

    def test_eyelids_follow_gaze_without_inversion(self):
        for raw in self.all:
            h=finish(raw,1)
            for up,lo in h.rims:
                def sample(point):
                    a,b=aperture(point,up,lo,81)
                    return a[:,1]-b[:,1],a[:,1]
                gap,t=sample(h.v)
                for direction in ['LookUp','LookDown','Squint']:
                    d=h.shapes[direction]
                    shifted,top=sample(h.v+d)
                    if direction=='LookUp':self.assertGreater((top-t).max(),.53)
                    if direction=='LookDown':self.assertLess((top-t).min(),-.83)
                    if direction=='Squint':self.assertLess(np.max(shifted)-np.max(gap),-.99)
                    self.assertGreater(shifted[9:72].min(),.08)
                    for a in (0.,.38,.73,1.):
                        p=h.v+a*h.shapes['Blink']+(1.-a)*(.7*d+.21*h.shapes['Squint'])
                        opening,_=sample(p)
                        self.assertGreater(np.min(opening[9:72]),-.23)
                        if a==1:self.assertLess(opening[9:72].max(),.21)

    def test_mix_and_seal(self):
        for h in self.all:
            knot=[472,473,520,474,473]
            opposed=[488,487,523,493,487]
            s=h.shapes
            for level in [0.,.12,.38,.71,1.]:
                d=s['Smile']*.58+s['Open']*level+s['Pucker']*.56+s['DimpleR']*.37
                a=h.v+d
                gap=a[knot,1]-a[opposed,1]
                self.assertGreater(gap.min(),.015)
                self.assertLess(gap.max(),12.)
                if level>.7:self.assertGreater(gap[2],4.)
if __name__=='__main__':unittest.main(verbosity=2)
