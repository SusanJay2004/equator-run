"""Incremental Windows releases. A basis retains digests and offsets only.

The channel must be signed by SignChannel.ps1 after generation. Files in the
output directory are never selected by pattern when signing. Each part is
named and hashed in the channel, and every reconstructed file in the recipe.
"""
import argparse
import gzip
import hashlib
import json
from pathlib import Path
import re
import struct
import sys

try:
    from .pack import Spool, portable
except ImportError:
    from pack import Spool, portable

SCRIPT = 'Equator/Content/Runtime/equator.cjs'
LAUNCH = 'Equator.exe'
CHANNEL = 'EquatorRun-Windows.channel'
RESERVED = {'saved','savegames','logs','crashes','screenshots','intermediate',
            'deriveddatacache','debugfiles','.equator-update'}
MAX_PLAN = 48 << 20
HEX = re.compile(r'[0-9a-f]{64}')
VERSION = re.compile(r'(?:0|[1-9]\d*)\.(?:0|[1-9]\d*)\.(?:0|[1-9]\d*)', re.ASCII)


def check_path(name):
    if not portable(name) or RESERVED.intersection(name.casefold().split('/')):
        raise ValueError('unsafe path '+repr(name))
    if len(name) > 224 or name.startswith('/'):
        raise ValueError('unexpected path '+repr(name))


def version_id(value):
    if not VERSION.fullmatch(value):
        raise ValueError('bad release version')
    return tuple(map(int,value.split('.')))


def catalog(path):
    head, *rows = path.read_text(encoding='utf-8-sig').splitlines()
    kind, version, _, entry = head.split('\t')
    version_id(version)
    if kind!='version' or entry!=LAUNCH:
        raise ValueError('bad Windows catalog')
    files, used = {}, set()
    for line in rows:
        tag, count, sha, name = line.split('\t')
        if tag=='part':
            continue
        check_path(name)
        if tag!='file' or name.casefold() in used or int(count)<0 or not HEX.fullmatch(sha):
            raise ValueError('bad record '+name)
        files[name]=(int(count),sha)
        used.add(name.casefold())
    if LAUNCH not in files or SCRIPT not in files:
        raise ValueError('missing launcher or simulation')
    return version,files


# Keep the original map boundaries even when an earlier region changes size.
def _regions(path):
    index = path.with_suffix('.eix').read_bytes()
    if len(index)<8:
        raise ValueError('short region index')
    magic, count = struct.unpack_from('<II',index)
    if magic!=0x36584745 or len(index)!=8+count*48:
        raise ValueError('invalid region index')
    expected = 0
    for start, length, _ in struct.iter_unpack('<32xQII',memoryview(index)[8:]):
        if start!=expected or length<=0 or length>128<<20:
            raise ValueError('invalid region offsets')
        yield length
        expected+=length
    if path.stat().st_size!=expected:
        raise ValueError('region length mismatch')


# Content anchors are for resynchronisation only. SHA-256 covers both
# the spans and the complete file. Bounded windows avoid mapping huge
# archives or accumulating their literals in memory.
ANCHORS = (b'\xb7\xe1', b'\xa3\x65', b'\x6d\x93', b'\x41\x87')
MIN, MAX = 6144, 160 << 10


def _chunks(path,file):
    if path.suffix=='.edb' and path.with_suffix('.eix').is_file():
        for size in _regions(path):
            b=file.read(size)
            if len(b)!=size:
                raise ValueError('truncated region')
            yield b
        return
    if path.stat().st_size<=64<<10:
        block=file.read()
        if block:
            yield block
        return
    pending=b''
    while True:
        more=file.read(4<<20)
        window=pending+more
        end=len(window)
        start=0
        while start<end and (not more or end-start>=MAX):
            stop=min(end,start+MAX)
            for marker in ANCHORS:
                k=window.find(marker,start+MIN-2,stop)
                if k>=0:
                    stop=k+2
            yield window[start:stop]
            start=stop
        if not more:
            break
        pending=window[start:]


def blocks(path, expected=None):
    whole=hashlib.sha256()
    offset=0
    with path.open('rb') as src:
        for data in _chunks(path,src):
            whole.update(data)
            yield offset,len(data),hashlib.sha256(data).hexdigest()
            offset+=len(data)
    if expected is not None and (offset,whole.hexdigest())!=tuple(expected):
        raise ValueError('file differs from manifest: '+path.name)


def fingerprint(root,manifest,target):
    version,files=catalog(manifest)
    data={}
    for name, info in files.items():
        data[name]=[*info,[[size,h] for _,size,h in blocks(root/name,info)]]
    packed=json.dumps(dict(schema=1,version=version,files=data),ensure_ascii=False,separators=(',',':'))
    target.parent.mkdir(parents=True,exist_ok=True)
    with target.open('xb') as out:
        out.write(gzip.compress(packed.encode('utf8'),compresslevel=4,mtime=0))
    print('basis', version, len(files), 'files, bytes', target.stat().st_size,flush=True)


def _read_basis(file):
    data=json.loads(gzip.decompress(file.read_bytes()))
    if data['schema']!=1:
        raise ValueError('unsupported basis')
    version_id(data['version'])
    known=set()
    for name,(size,sha,spans) in data['files'].items():
        check_path(name)
        if (name.casefold() in known or not HEX.fullmatch(sha)
                or sum(n for n,_ in spans)!=size
                or any(n<1 or not HEX.fullmatch(h) for n,h in spans)):
            raise ValueError('invalid basis '+name)
        known.add(name.casefold())
    return data['version'],data['files']


def _ops(old,spans):
    index={}
    pos=0
    for size,h in old:
        index.setdefault((size,h),pos)
        pos+=size
    # Coalesce adjacent copies. Literal offsets refer to the target only
    # during production, and are not interpreted as source paths.
    last=None
    for offset,size,h in spans:
        source=index.get((size,h))
        op,start=('L',offset) if source is None else ('C',source)
        if last and last[0]==op and last[1]+last[2]==start:
            last[2]+=size
        else:
            if last:
                yield last
            last=[op,start,size]
    if last:
        yield last


def _recipe(root,base,before,version,after,current):
    lines=['EQD1\t%s\t%s\n'%(base,version)]
    newbytes=0
    literals=[]
    names=set(before)|set(after)
    if len({n.casefold() for n in names})!=len(names):
        raise ValueError('case-only rename is not supported')
    for key in sorted(names,key=lambda n:(n==LAUNCH,n)):
        size,sha,old=before.get(key,(-1,'-',[]))
        if key not in after:
            lines.append('D\t%d\t%s\t%s\n'%(size,sha,key))
        elif after[key]==(size,sha):
            lines.append('K\t%d\t%s\t%s\n'%(size,sha,key))
        else:
            length,wanted=after[key]
            newbytes+=length
            if key not in current:
                current[key]=list(blocks(root/key,after[key]))
            ops=list(_ops(old,current[key]))
            lines.append('F\t%d\t%s\t%d\t%s\t%d\t%s\n'%(size,sha,length,wanted,len(ops),key))
            for op,start,count in ops:
                if op=='L':
                    literals.append((key,start,count))
                lines.append('%s\t%d\t%d\n'%(op,start if op=='C' else 0,count))
    plan=''.join(lines).encode('utf8')
    if len(plan)>MAX_PLAN:
        raise ValueError('recipe too large')
    return plan,newbytes,literals


def _emit(root,output,plan,literals):
    with gzip.GzipFile(filename='',mode='wb',compresslevel=5,fileobj=output,mtime=0) as out:
        out.write(struct.pack('<I',len(plan)))
        out.write(plan)
        prev=None
        src=None
        try:
            for key,offset,count in literals:
                if key!=prev:
                    if src:
                        src.close()
                    src=(root/key).open('rb')
                    prev=key
                src.seek(offset)
                while count:
                    data=src.read(min(count,1<<20))
                    if not data:
                        raise ValueError('truncated '+key)
                    out.write(data)
                    count-=len(data)
        finally:
            if src:
                src.close()
    output.close()


def build(root,manifest,out,bases,limit=192<<20):
    if not bases or not 16384<=limit<=512<<20:
        raise ValueError('invalid release inputs')
    version,after=catalog(manifest)
    out.mkdir(parents=True,exist_ok=True)
    channel=out/(CHANNEL+'.unsigned')
    if channel.exists() or (out/CHANNEL).exists():
        raise FileExistsError(channel)
    rows=['EQR1\t%s\t%s\t%s\n'%(version,after[SCRIPT][1],after[LAUNCH][1])]
    current,used={},set()
    for basis in bases:
        base,before=_read_basis(basis)
        if base in used or version_id(base)>=version_id(version):
            raise ValueError('invalid upgrade from '+base)
        used.add(base)
        plan,newbytes,literals=_recipe(root,base,before,version,after,current)
        dest=Spool(out,'EquatorRun-%s-from-%s.eqd'%(version,base),limit)
        _emit(root,dest,plan,literals)
        rows.append('base\t%s\t%s\t%s\t%s\t%d\t%d\n'%(
            base,before[SCRIPT][1],before[LAUNCH][1],hashlib.sha256(plan).hexdigest(),newbytes,len(dest.parts)))
        rows.extend('part\t%d\t%s\t%s\n'%p[1:] for p in dest.parts)
        print('patch',base,'->',version,'stage',newbytes,'literal',sum(t[2] for t in literals),
              'download',dest.total,'parts',len(dest.parts),flush=True)
    body=''.join(rows).encode('ascii')
    if len(body)>240*1024:
        raise ValueError('channel too large')
    with channel.open('xb') as f:
        f.write(body)
    return channel


if __name__=='__main__':
    parser=argparse.ArgumentParser(description=__doc__)
    commands=parser.add_subparsers(dest='action',required=True)
    for verb in ('basis','build'):
        sub=commands.add_parser(verb)
        sub.add_argument('root',type=Path)
        sub.add_argument('manifest',type=Path)
        sub.add_argument('output',type=Path)
        if verb=='build':
            sub.add_argument('bases',nargs='+',type=Path)
    args=parser.parse_args()
    if args.action=='basis':
        fingerprint(args.root,args.manifest,args.output)
    else:
        build(args.root,args.manifest,args.output,args.bases)
