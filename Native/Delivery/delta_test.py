"""Exercise the producer independently from the live release."""
import gzip
import hashlib
import struct
import sys
import tempfile
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parent))
import delta

def digest(data):
    return hashlib.sha256(data).hexdigest()

def manifest(root, version, files):
    root.mkdir(exist_ok=True)
    rows = ['version\t%s\t1\tEquator.exe' % version, 'part\t1\t'+'1'*64+'\tdummy.001']
    for name, data in files.items():
        file = root / name
        file.parent.mkdir(parents=True, exist_ok=True)
        file.write_bytes(data)
        rows.append('file\t%d\t%s\t%s' % (len(data), digest(data), name))
    result = root.parent / (version + '.txt')
    result.write_text('\n'.join(rows)+'\n', encoding='utf-8')
    return result

class Delta(unittest.TestCase):
    def setUp(self):
        tmp = tempfile.TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        self.dir = Path(tmp.name)
        self.a, self.b, self.out = (self.dir/k for k in ['起点', '目标', 'patch'])
        self.old = {'Equator.exe': b'pe1', delta.SCRIPT: b'code1',
                    'Equator/Content/plain.bin': hashlib.shake_256(b'static').digest(300000),
                    '旧文件一': b'retired', 'NOTICES.txt': b''}
        raw = hashlib.shake_256(b'street textures').digest(3145728)
        self.old['Equator/Content/Paks/Equator-Windows.ucas'] = raw
        self.new = {**self.old, 'Equator.exe': b'pe2', delta.SCRIPT: b'code2',
                    'Equator/Content/音效.dat': hashlib.shake_256(b'new').digest(71014),
                    'Equator/Content/Paks/Equator-Windows.ucas': b'prefix'+raw[:524288]+b'added'+raw[524288:],
                    '空白': b''}
        self.new.pop('旧文件一')
        self.base = self.dir/'origin.eqbase'

    def test_roundtrip_and_reuse_after_insertion(self):
        before = manifest(self.a, '7.0.0', self.old)
        after = manifest(self.b, '8.0.0', self.new)
        delta.fingerprint(self.a, before, self.base)
        # Patches for old clients require hashes and offsets, never their files.
        self.a.rename(self.dir/'elsewhere')
        channel = delta.build(self.b, after, self.out, [self.base], 32768)
        self.assertIn('7.0.0',channel.read_text(encoding='utf-8'))
        pieces = sorted(self.out.glob('*.eqd.*'))
        self.assertGreater(len(pieces), 2)
        self.assertLess(sum(p.stat().st_size for p in pieces), 500000)
        patch = gzip.decompress(b''.join(p.read_bytes() for p in pieces))
        n, = struct.unpack_from('<I',patch)
        plan = patch[4:n+4].decode('utf-8').splitlines()
        here = 4+n
        self.assertEqual(plan.pop(0),'EQD1\t7.0.0\t8.0.0')
        output = dict(self.old)
        while plan:
            row = plan.pop(0).split('\t')
            if row[0]=='K':
                self.assertEqual(digest(output[row[3]]),row[2])
            elif row[0]=='D':
                self.assertEqual(digest(output.pop(row[3])),row[2])
            else:
                self.assertEqual(row[0],'F')
                _, size, sha, length, wanted, count, key = row
                buf = bytearray()
                for _ in range(int(count)):
                    op, start, total = plan.pop(0).split('\t')
                    start, total = int(start), int(total)
                    if op=='L':
                        buf.extend(patch[here:here+total])
                        here += total
                    else:
                        self.assertEqual(op,'C')
                        buf.extend(self.old[key][start:start+total])
                self.assertEqual(len(buf),int(length))
                self.assertEqual(digest(buf),wanted)
                output[key]=bytes(buf)
        self.assertEqual(output,self.new)
        self.assertEqual(here,len(patch))

    def test_edb_respects_exact_region_seams(self):
        data = [b'a'*13421,b'b'*14235,b'c'*346]
        path = self.dir/'ground.edb'
        path.write_bytes(b''.join(data))
        rows = b''.join(struct.pack('<32xQII',sum(map(len,data[:i])),len(d),len(d)) for i,d in enumerate(data))
        path.with_suffix('.eix').write_bytes(struct.pack('<II',0x36584745,len(data))+rows)
        self.assertEqual([v[1] for v in delta.blocks(path)],list(map(len,data)))
        path.with_suffix('.eix').write_bytes(b'broken')
        with self.assertRaises(ValueError):
            list(delta.blocks(path))

    def test_mismatch_rejected_before_publication(self):
        before = manifest(self.a, '7.0.0', self.old)
        (self.a/'Equator.exe').write_bytes(b'changed')
        with self.assertRaises(ValueError):
            delta.fingerprint(self.a, before, self.base)
        self.assertFalse(self.base.exists())

    def test_never_rewrite_user_data(self):
        for name in ('../outside','Equator/Saved/SaveGames/player.sav','CON','Engine/../foo','.equator-update/tmp','a:b'):
            with self.subTest(name=name), self.assertRaises(ValueError):
                delta.check_path(name)

if __name__=='__main__':
    unittest.main()
