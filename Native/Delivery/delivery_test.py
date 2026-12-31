"""The split image must be a normal ZIP64 file when concatenated."""
import hashlib
import io
import tempfile
import unittest
import zipfile
from pathlib import Path
from os import urandom

if __package__:
    from .pack import portable, publish
else:
    from pack import portable, publish

class ReleaseImage(unittest.TestCase):
    def test_roundtrip(self):
        with tempfile.TemporaryDirectory() as base:
            root=Path(base)/'Unpacked';root.mkdir()
            dest=Path(base)/'release'
            samples={'Equator.exe':urandom(77249),'Engine/Binaries/Win64/example.dll':urandom(96082),
                     'Equator/Content/IsleData/Chart/赤道.json':b'{}',
                     'Equator/Content/Runtime/sample.cjs':b'test\n'*51963,'empty.dat':b''}
            for n,data in samples.items():
                p=root/n;p.parent.mkdir(exist_ok=True,parents=True);p.write_bytes(data)
            (root/'Equator'/'Saved').mkdir()
            (root/'Equator'/'Saved'/'Private.json').write_text('do not publish')
            (root/'Debug.pdb').write_text('local only')
            for name in ['.equator-update','SaveGames','Screenshots','Crashes']:
                (root/name).mkdir()
                (root/name/'temporary.bin').write_bytes(b'never publish')
            manifest=publish(root,dest,'8.0.0',50000)
            chunks=[];seen=set()
            for rec in manifest.read_text(encoding='utf8').splitlines():
                kind,size,h,name=rec.split('\t')
                if kind=='version':continue
                if kind=='part':
                    data=(dest/name).read_bytes()
                    self.assertLessEqual(len(data),50000)
                    chunks.append(data)
                else:
                    self.assertEqual(kind,'file')
                    data=samples[name]
                    seen.add(name)
                self.assertEqual(hashlib.sha256(data).hexdigest(),h)
                self.assertEqual(len(data),int(size))
            self.assertEqual(set(samples),seen)
            self.assertGreater(len(chunks),3)
            with zipfile.ZipFile(io.BytesIO(b''.join(chunks))) as z:
                self.assertEqual(set(z.namelist()),set(samples))
                for k,p in samples.items():self.assertEqual(z.read(k),p)
    def test_path_guards(self):
        for p in ('../auto','/absolute','C:/folder','bad.exe:stream','foo/../a','NUL','a/CON.dat','part.','foo\\b','a//b','dir/','x\ny'):
            with self.subTest(p=p):self.assertFalse(portable(p))
        self.assertTrue(portable('Equator/Content/地名.txt'))
if __name__=='__main__':unittest.main(verbosity=2)
