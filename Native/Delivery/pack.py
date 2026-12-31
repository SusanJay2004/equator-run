"""Make verifiable GitHub release parts without a second large archive."""
import argparse
import hashlib
from pathlib import Path
import re
import zipfile

def portable(name):
    for part in name.split('/'):
        if not part or part.endswith(('.', ' ')):return False
        if re.search(r'[:<>\\|?*"\x00-\x1f]',part):return False
        if re.match(r'^(?:CON|AUX|PRN|NUL|COM[0-9]|LPT[0-9])(?:\.|$)',part,re.I):return False
    return True

class Spool:
    def __init__(self,out,stem,limit):
        self.out=out
        self.stem=stem
        self.target=None
        self.total=0
        self.used=0
        self.limit=limit
        self.parts=[]
    def tell(self):return self.total
    def flush(self):
        if self.target is not None:self.target.flush()
    def close(self):
        if self.target is None:return
        self.target.close()
        self.parts.append(('part',self.used,self.sha.hexdigest(),Path(self.target.name).name))
        self.target=None
        self.used=0
    def write(self,block):
        n=len(block)
        left=memoryview(block)
        while len(left):
            if self.target is None:
                name=self.stem+'.%03d'%(len(self.parts)+1)
                self.target=(self.out/name).open('xb')
                self.sha=hashlib.sha256()
            chunk=left[:self.limit-self.used]
            self.target.write(chunk)
            self.sha.update(chunk)
            self.total+=len(chunk)
            self.used+=len(chunk)
            left=left[len(chunk):]
            if self.used==self.limit:self.close()
        return n

def publish(root,out,version,limit=320*1024*1024):
    root=root.resolve()
    out=out.resolve()
    if root in out.parents or root==out or not root.is_dir():raise ValueError('Choose a separate release directory')
    if limit<16384 or limit>=2**31:raise ValueError('part size')
    if not re.fullmatch(r'\d+\.\d+\.\d+',version):raise ValueError('version')
    if not (root/'Equator.exe').is_file():raise FileNotFoundError(root/'Equator.exe')
    out.mkdir(parents=True,exist_ok=True)
    manifest=out/'install.txt'
    if manifest.exists():raise FileExistsError(manifest)
    stream=Spool(out,'EquatorRun-'+version+'-Windows.zip',limit)
    records=[]
    names=set()
    paths=sorted(root.rglob('*'),key=lambda p:p.as_posix().lower())
    try:
        with zipfile.ZipFile(stream,'w',zipfile.ZIP_DEFLATED,allowZip64=True) as z:
            for path in paths:
                if not path.is_file():continue
                rel=path.relative_to(root)
                name=rel.as_posix()
                if root not in path.resolve().parents or not portable(name):raise ValueError(name)
                if any(k.casefold() in {'saved','logs','crashes','intermediate','deriveddatacache','debugfiles','screenshots','savegames','.equator-update'} for k in rel.parts):continue
                if path.suffix.lower() in ('.pdb','.log','.obj','.ilk','.tmp','.dmp','.user','.bak','.suo','.old','.pyc','.map','.mdmp'):continue
                if path.name.lower() in ('.ds_store','desktop.ini','thumbs.db'):continue
                if path.parent==root and re.fullmatch(r'Manifest_(?:NonUFSFiles|UFSFiles|DebugFiles)_Win64\.txt',name):continue
                if name.casefold() in names:raise ValueError('Repeated path '+name)
                names.add(name.casefold())
                raw=path.stat().st_size
                digest=hashlib.sha256()
                info=zipfile.ZipInfo(name,(2026,1,1,0,0,0))
                info.create_system=0
                info.external_attr=0x20
                info.file_size=raw
                info.compress_type=zipfile.ZIP_DEFLATED
                info._compresslevel=4
                size=0
                with path.open('rb') as src,z.open(info,'w',force_zip64=raw>=2**30) as dest:
                    while block:=src.read(2**20):
                        digest.update(block)
                        dest.write(block)
                        size+=len(block)
                if size!=raw:raise IOError('File changed while writing '+name)
                if size>90*2**20:print('packed',name,round(size/2**20),'MiB',flush=True)
                records.append(('file',size,digest.hexdigest(),name))
    finally:stream.close()
    header=('version',version,stream.total,'Equator.exe')
    manifest.write_text(''.join('%s\t%s\t%s\t%s\n'%r for r in [header]+stream.parts+records),encoding='utf8')
    print('packed',len(records),'files',sum(s for _,s,_,_ in records),'->',len(stream.parts),'parts',stream.total)
    return manifest

if __name__=='__main__':
    parser=argparse.ArgumentParser()
    parser.add_argument('root',type=Path)
    parser.add_argument('output',type=Path)
    parser.add_argument('--version',required=True)
    parser.add_argument('--mib',type=int,default=320)
    args=parser.parse_args()
    publish(args.root,args.output,args.version,args.mib*2**20)
