"""End-to-end updater tests. Only QA builds have a loopback feed or failpoints."""
import contextlib
import hashlib
import http.server
import os
from pathlib import Path
import shutil
import subprocess
import sys
import tempfile
import threading
import time
import unittest

sys.path.insert(0,str(Path(__file__).parent))
import delta
from delta_test import manifest

HERE=Path(__file__).resolve().parent


def powershell(script,*args):
    subprocess.run(['powershell.exe','-NoProfile','-NonInteractive','-File',str(HERE/script),*map(str,args)],check=True)


@unittest.skipUnless(os.name=='nt','Windows .NET Framework launch tests')
class Upgrade(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        tmp=tempfile.TemporaryDirectory(prefix='eq8_test_')
        cls.addClassCleanup(tmp.cleanup)
        cls.top=Path(tmp.name)
        key=cls.top/'sign'
        pub=key/'public.xml'
        powershell('SignChannel.ps1','-Initialize','-KeyFolder',key,'-PublicKey',pub)
        cls.app=cls.top/'EquatorRun-Upgrade.exe'
        powershell('BuildLauncher.ps1','-Output',cls.app,'-PublicKey',pub,'-TestMode')
        src=cls.top/'Stub.cs'
        src.write_text('''using System;
using System.IO;
using System.Threading;
class Game {
 static void Main(string[] args) {
  File.WriteAllLines(Environment.GetEnvironmentVariable("EQUATOR_TEST_LOG"),args);
  if(Array.IndexOf(args,"-hold")>=0)Thread.Sleep(45000);
 }
}''',encoding='ascii')
        game=cls.top/'Stub.exe'
        csc=Path(os.environ['WINDIR'])/'Microsoft.NET/Framework64/v4.0.30319/csc.exe'
        subprocess.run([csc,'/nologo','/target:winexe','/out:'+str(game),src],check=True)
        cls.bin='Equator/Binaries/Win64/Equator-Win64-Shipping.exe'
        cls.level='Equator/Content/IsleData/encoded.bin'
        raw=hashlib.shake_256(b'city data').digest(560000)
        cls.old={'Equator.exe':cls.app.read_bytes(),delta.SCRIPT:b'before',
                 cls.bin:game.read_bytes(),cls.level:raw,'remove.dat':b'old',
                 'keep.dat':b'map','replaced.txt':b'1'}
        # Appending a PE overlay changes the launcher's actual hash. The
        # running executable must be replaced last and still be executable.
        cls.new={**cls.old, 'Equator.exe':cls.app.read_bytes()+b'new build',
                 delta.SCRIPT:b'after',cls.level:b'abc'+raw[:221111]+b'xyz'+raw[221111:],
                 'replaced.txt':b'2','新增/空白.txt':b'','new.dat':hashlib.shake_256(b'literals').digest(74144)}
        cls.new.pop('remove.dat')
        cls.feed=cls.top/'assets'
        a=manifest(cls.top/'old','8.0.0',cls.old)
        b=manifest(cls.top/'new','8.0.1',cls.new)
        basis=cls.top/'data.eqbase'
        delta.fingerprint(cls.top/'old',a,basis)
        delta.build(cls.top/'new',b,cls.feed,[basis],32768)
        powershell('SignChannel.ps1','-KeyFolder',key,'-PublicKey',pub,'-Folder',cls.feed)
        cls.requests=[]
        setup=cls.top/'setup'
        setup.mkdir()
        shutil.copyfile(b,setup/'install.txt')
        powershell('BuildSetup.ps1','-Folder',setup,'-TestMode','-Version','8.0.1','-PublicKey',pub)
        cls.setup=setup/'EquatorRun-8.0.1-Setup.exe'

        class Server(http.server.BaseHTTPRequestHandler):
            def log_message(self,*a):
                pass
            def do_GET(self):
                name=self.path.rsplit('/',1)[-1]
                cls.requests.append((name,self.headers.get('Range')))
                if cls.sluggish and name==delta.CHANNEL:
                    time.sleep(10)
                if cls.offline:
                    self.send_error(503)
                    return
                p=cls.feed/name
                if not p.is_file():
                    self.send_error(404)
                    return
                buf=p.read_bytes()
                if name==cls.corrupt:
                    buf=buf[:12]+bytes([buf[12]^1])+buf[13:]
                start=int(self.headers['Range'][6:-1]) if self.headers.get('Range') else 0
                self.send_response(206 if start else 200)
                if start:
                    self.send_header('Content-Range','bytes %d-%d/%d'%(start,len(buf)-1,len(buf)))
                self.send_header('Content-Length',str(len(buf)-start))
                self.end_headers()
                with contextlib.suppress(OSError):
                    if cls.drop and not start and '.eqd.' in name:
                        cls.drop=False
                        self.wfile.write(buf[:3072])
                        self.close_connection=True
                    else:
                        self.wfile.write(buf[start:])

        server=http.server.ThreadingHTTPServer(('127.0.0.1',0),Server)
        thread=threading.Thread(target=server.serve_forever,daemon=True)
        thread.start()
        cls.addClassCleanup(server.server_close)
        cls.addClassCleanup(server.shutdown)
        cls.origin='http://127.0.0.1:%d/'%server.server_port

    def setUp(self):
        type(self).corrupt=''
        type(self).offline=False
        type(self).drop=False
        type(self).sluggish=False
        self.requests.clear()
        tmp=tempfile.TemporaryDirectory(prefix='玩家 A ',dir=self.top)
        self.addCleanup(tmp.cleanup)
        self.root=Path(tmp.name)/'Equator Run 2070'
        shutil.copytree(self.top/'old',self.root)
        self.log=Path(tmp.name)/'game.txt'
        self.env={**os.environ,'EQUATOR_TEST_ORIGIN':self.origin,'EQUATOR_TEST_LOG':str(self.log)}
        self.save=self.root/'Equator/Saved/SaveGames/user.sav'
        self.save.parent.mkdir(parents=True)
        self.save.write_bytes(b'progress')
        (self.root/'photo.jpg').write_bytes(b'photo')
        self.exe=self.root/'Equator.exe'

    def run_app(self,*args,ok=0,**variables):
        cmd=[self.exe,*args] if args else [self.app,'--upgrade',self.root]
        r=subprocess.run(cmd,env={**self.env,**variables},capture_output=True,timeout=60)
        self.assertEqual(r.returncode,ok,r.stdout+r.stderr)

    def started(self):
        for _ in range(160):
            if self.log.is_file() and self.log.stat().st_size:
                return self.log.read_text(encoding='utf-8-sig').splitlines()
            time.sleep(.03)
        self.fail('no game start')

    def check(self,files):
        for path,data in files.items():
            self.assertEqual(hashlib.sha256((self.root/path).read_bytes()).digest(),hashlib.sha256(data).digest(),path)
        for path in (set(self.old)|set(self.new))-set(files):
            self.assertFalse((self.root/path).exists(),path)
        self.assertEqual(self.save.read_bytes(),b'progress')
        self.assertEqual((self.root/'photo.jpg').read_bytes(),b'photo')

    def test_auto_upgrade_then_launch_once(self):
        args=['-dx11','-UserDir=测试 path\\','-title=a "b" c','']
        self.run_app(*args)
        self.assertEqual(self.started(),args)
        self.check(self.new)
        self.assertFalse(any('Windows.zip' in name for name,_ in self.requests))
        self.requests.clear()
        self.log.unlink()
        self.run_app('-dx12')
        self.assertEqual(self.started(),['-dx12'])
        self.assertEqual(self.requests,[(delta.CHANNEL,None)])
        self.assertFalse((self.root/'.equator-update').exists())

    def test_setup_reuses_the_signed_route_and_leaves_saves_alone(self):
        args=[self.setup,'--install',self.root]
        offline=subprocess.run([self.setup,'--unpack',self.root],env=self.env,capture_output=True,timeout=20)
        self.assertNotEqual(offline.returncode,0)
        self.assertEqual(self.requests,[])
        self.assertEqual(self.exe.read_bytes(),self.old['Equator.exe'])
        subprocess.run(args,env=self.env,check=True,timeout=20)
        self.assertEqual(self.save.read_bytes(),b'progress')
        self.assertEqual(self.exe.read_bytes(),self.new['Equator.exe'])
        self.assertTrue(self.requests)
        self.assertFalse(any(n.endswith('dummy.001') for n,r in self.requests))
        self.requests.clear()
        subprocess.run(args,env=self.env,check=True,timeout=20)
        self.assertEqual(self.requests,[])

    def test_update_dialog(self):
        target=Path(os.environ.get("EQUATOR_QA_PICTURE",self.root/'view.png'))
        self.run_app(EQUATOR_TEST_CAPTURE=str(target))
        self.assertEqual(target.read_bytes()[:8],b'\x89PNG\r\n\x1a\n')
        self.assertEqual(self.requests,[(delta.CHANNEL,None)])
        self.check(self.old)

    def test_legacy_upgrade_explicit(self):
        self.run_app()
        self.check(self.new)
        self.assertFalse(self.log.exists())

    def test_offline_does_not_block_launch(self):
        type(self).offline=True
        self.run_app('-dx11')
        self.assertEqual(self.started(),['-dx11'])
        self.check(self.old)

    def test_no_check_or_change_while_running(self):
        game=subprocess.Popen([self.root/self.bin,'-hold'],env=self.env)
        try:
            self.assertEqual(self.started(),['-hold'])
            self.run_app('-dx12')
            self.check(self.old)
            self.assertEqual([],self.requests)
            self.assertIsNone(game.poll())
        finally:
            game.terminate()
            game.wait(timeout=5)

    def test_bad_signature_cannot_start_a_transfer(self):
        type(self).corrupt=delta.CHANNEL
        self.run_app(ok=1)
        self.assertEqual(self.requests,[(delta.CHANNEL,None)])
        self.check(self.old)

    def test_corrupt_payload_never_commits(self):
        type(self).corrupt=sorted(self.feed.glob('*.eqd.*'))[-1].name
        self.run_app(ok=1)
        self.check(self.old)
        type(self).corrupt=''
        self.run_app()
        self.check(self.new)

    def test_rollback_and_power_loss_recovery(self):
        self.run_app(ok=1,EQUATOR_TEST_THROW_AFTER='3')
        self.check(self.old)
        self.run_app(ok=74,EQUATOR_TEST_CRASH_AFTER='3')
        type(self).offline=True
        self.run_app('-dx11')
        self.check(self.old)
        self.assertEqual(self.started(),['-dx11'])

    def test_partial_file_is_resumed(self):
        part=sorted(self.feed.glob('*.eqd.*'))[0]
        cache=self.root/'.equator-update'
        cache.mkdir()
        (cache/(part.name+'.partial')).write_bytes(part.read_bytes()[:2049])
        self.run_app()
        self.assertIn((part.name,'bytes=2049-'),self.requests)
        self.check(self.new)

    def test_hung_channel_is_bounded(self):
        type(self).sluggish=True
        t=time.monotonic()
        self.run_app('-dx11')
        self.assertEqual(self.started(),['-dx11'])
        self.assertLess(time.monotonic()-t,9.5)
        self.check(self.old)

    def test_lost_transfer_is_resumed_without_relaunch(self):
        type(self).drop=True
        self.run_app()
        self.assertTrue(any(r=='bytes=3072-' for n,r in self.requests))
        self.check(self.new)

    def test_resume_does_not_write_through_an_existing_hard_link(self):
        part=sorted(self.feed.glob('*.eqd.*'))[0]
        cache=self.root/'.equator-update'
        cache.mkdir()
        prior=part.read_bytes()[:1453]
        photo=self.root/'outside.bin'
        photo.write_bytes(prior)
        os.link(photo,cache/(part.name+'.partial'))
        self.run_app()
        self.assertEqual(len(photo.read_bytes()),len(prior))
        self.assertEqual(photo.read_bytes(),prior)
        self.check(self.new)

    def test_power_loss_after_launcher_swap_is_recovered_offline(self):
        changed=sum(self.old.get(p)!=self.new.get(p) for p in set(self.old)|set(self.new))
        self.run_app(ok=74,EQUATOR_TEST_CRASH_AFTER=str(changed))
        type(self).offline=True
        self.run_app('-dx12')
        self.assertEqual(self.started(),['-dx12'])
        self.check(self.old)
        type(self).offline=False
        self.run_app()
        self.check(self.new)

    def test_foreign_existing_file_does_not_get_overwritten(self):
        (self.root/'new.dat').write_bytes(b'personal')
        self.run_app(ok=1)
        self.assertEqual((self.root/'new.dat').read_bytes(),b'personal')
        (self.root/'new.dat').unlink()
        self.check(self.old)

    def test_unexpected_old_content_is_untouched(self):
        (self.root/'keep.dat').write_bytes(b'bad')
        self.run_app(ok=1)
        self.assertEqual((self.root/'keep.dat').read_bytes(),b'bad')
        (self.root/'keep.dat').write_bytes(self.old['keep.dat'])
        self.check(self.old)


if __name__=='__main__':
    unittest.main()
