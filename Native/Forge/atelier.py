"""Transfer animated geometry to UE's editor-only StreetCast commandlet."""
import io
from pathlib import Path
import struct
import re
import numpy as np
from likeness import OUT

VERT=np.dtype([('p','<f4',3),('n','<f4',3),('uv','<f4',(4,2)),('c','u1',4),('i','<u2',4),('w','<f4',4)])
DELTA=np.dtype([('k','<i4'),('d','<f4',3)])
assert VERT.itemsize==84 and DELTA.itemsize==16

def vector(x):
    return np.asarray(x)[...,[2,0,1]]*[-1,1,1]

class Bin(io.BytesIO):
    def size(self,*counts):
        self.write(struct.pack('<'+'i'*len(counts),*counts))
    def label(self,name):
        assert re.fullmatch('[A-Za-z0-9_]{1,88}',name),name
        self.size(len(name))
        self.write(name.encode('ascii'))

class Rig:
    def __init__(self,key,bones=None,shapes=()):
        self.key=key
        self.bones=bones or [('Crown',-1,[0,0,0])]
        self.shapes=list(shapes)
        self.parts={}
    def add(self,name,p,f,n,coords=(),rgba=(1,1,1,1),shapes=None,bones=None):
        p=np.asarray(p)
        point=np.zeros(len(p),dtype=VERT)
        point['p']=vector(p)*.1
        point['n']=vector(n)
        for k,coord in enumerate(coords):
            point['uv'][:,k]=np.asarray(coord)
        point['c']=np.rint(np.clip(np.asarray(rgba),0,1)*255)
        if bones is None:
            point['w'][:,0]=1
        else:
            point['i']=bones[0]
            point['w']=bones[1]
        for key in ('p','n','uv','w'):assert np.isfinite(point[key]).all(),(key,name)
        assert np.max(abs(point['w'].sum(1)-1))<.01
        assert np.max(point['i'])<len(self.bones)
        f=np.asarray(f).astype('<i4')
        if f.shape[1]==4:f=np.vstack([f[:,[0,1,2]],f[:,[0,2,3]]])
        assert f.ndim==2 and f.shape[1]==3 and f.min()>=0 and f.max()<len(point)
        part=self.parts.setdefault(name,[])
        part.append((point,f,shapes or {}))
    def bytes(self):
        buf=Bin()
        buf.write(b'EAR6')
        buf.label(self.key)
        buf.size(len(self.bones),len(self.shapes),len(self.parts))
        for name,parent,pos in self.bones:
            buf.label(name)
            buf.size(parent)
            buf.write((vector(pos)*.1).astype('<f4').tobytes())
        for name in self.shapes:buf.label(name)
        for slot,chunks in self.parts.items():
            buf.label(slot)
            sizes=[len(p) for p,_,_ in chunks]
            counts=sum(len(f) for _,f,_ in chunks)
            buf.size(sum(sizes),counts)
            for p,_,_ in chunks:buf.write(p.tobytes())
            base=0
            for p,f,_ in chunks:
                buf.write((base+f).astype('<i4').tobytes())
                base+=len(p)
            for name in self.shapes:
                pieces=[]
                base=0
                for p,_,shapes in chunks:
                    if name in shapes:
                        move=np.array(shapes[name])
                        assert move.shape==(len(p),3) and np.isfinite(move).all()
                        k=np.where(np.sum(move**2,axis=1)>.001**2)[0]
                        delta=np.zeros(len(k),dtype=DELTA)
                        delta['k']=k+base
                        delta['d']=vector(move[k])*.1
                        pieces.append(delta.tobytes())
                    base+=len(p)
                buf.size(sum(map(len,pieces))//DELTA.itemsize)
                for item in pieces:buf.write(item)
        return buf.getvalue()
    def save(self):
        OUT.mkdir(parents=True,exist_ok=True)
        data=self.bytes()
        path=OUT/(self.key+'.era')
        path.write_bytes(data)
        print(self.key, 'bones',len(self.bones),'bytes',len(data),'sections',[(k,sum(len(f) for p,f,d in v)) for k,v in self.parts.items()])
        return path
