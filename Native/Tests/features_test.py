"""Sculpted attachments in millimetres, before engine import."""
import sys
import unittest
from pathlib import Path
import numpy as np
sys.path.insert(0,str(Path(__file__).resolve().parents[1]/'Forge'))
from features import teeth,mask_skin,sculpt,finish,Rig
from head import hair_border

def select(rig,k):
    return [(p,d) for p,_,d in rig.parts['Feature'] if p['uv'][0,1,1]==k]
def rest(p):
    return p['p'][:,[1,2,0]]*[10.,10.,-10.]

class AttachmentTest(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.actors=[finish(sculpt(n),2) for n in range(4)]

    def test_enamel(self):
        for i,h in enumerate(self.actors):
            with self.subTest(i=i):
                rig=Rig('Face',shapes=h.shapes.keys())
                teeth(i,rig,h)
                arch=select(rig,4)
                self.assertEqual(len(arch),16)
                self.assertEqual(len(select(rig,5)),1)
                self.assertEqual(len(select(rig,6)),1)
                fixed=np.vstack([rest(p) for p,d in arch if not d])-h.v[520]
                lower=np.vstack([rest(p) for p,d in arch if d])-h.v[520]
                self.assertGreater(np.min(lower[:,2]),np.min(fixed[:,2])+1.75)
                self.assertGreater(np.min(fixed[:,2]),2.5)
                self.assertLess(np.max(lower[:,1]),-.72)
                for p,d in arch:
                    self.assertGreater(np.ptp(p['uv'][:,0,0]),.95)
                    self.assertGreater(np.ptp(p['uv'][:,0,1]),.95)
                    f=rest(p)-h.v[520]
                    if d:
                        self.assertLess(np.max((f+d['Open'])[:,1]),-6.5)
                    else:self.assertGreater(np.min(f[:,1]),-4.26)
                tongue,move=select(rig,6)[0]
                self.assertGreater(np.min((rest(tongue)-h.v[520])[:,2]),9.)
                self.assertLess(np.max((rest(tongue)-h.v[520]+move['Open'])[:,1]),-4.3)

    def test_graft_and_lips(self):
        for i,h in enumerate(self.actors):
            with self.subTest(i=i):
                rig=Rig('Face',shapes=h.shapes.keys())
                mask_skin(h,i,rig)
                p=rig.parts['Skin'][0][0]
                mask=p['uv'][:,3,1]
                area=hair_border(h.v,i)
                self.assertGreater(np.count_nonzero(mask<-.77),900)
                self.assertLess(np.max(abs(mask[h.lip>.02]-h.lip[h.lip>.02])),.001)
                self.assertGreaterEqual(np.min(mask[area<-.01]),0.)
                self.assertGreater(np.max(mask),.99)
                self.assertGreaterEqual(np.min(mask),-1.)

if __name__=='__main__':
    unittest.main(verbosity=2)
