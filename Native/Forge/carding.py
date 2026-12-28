"""Runtime-independent hair ribbons sampled from the finished strand cache.

Offline generation. Positions are millimetres in the authoring frame until
the final EAS vertex buffer. The static mesh importer switches handedness.
"""
from pathlib import Path
import struct
import sys
import numpy as np
from atelier import Bin
from likeness import NAMES,OUT

SAMPLE=np.dtype([('p','<f4',3),('uv','<f4',2),('n','i1',4),('c','u1',4)])
assert SAMPLE.itemsize==28

def unit(v):
    return v/np.maximum(1e-12,np.linalg.norm(v,axis=-1,keepdims=True))

def source(path):
    buf=path.read_bytes()
    if buf[:4]!=b'EAG6':raise ValueError('groom magic')
    skip,=struct.unpack_from('<I',buf,4)
    n,m=struct.unpack_from('<II',buf,8+skip)
    base=16+skip
    p=base
    batches={}
    total=0
    # A cluster always has the same number of keys, but clusters vary
    # from a short stubble patch to long, curled ponytail tips.
    for i in range(n):
        count,=struct.unpack_from('<I',buf,p)
        if count<2 or count>96:raise ValueError('invalid point count')
        batches.setdefault(count,[]).append((p-base)//4)
        p+=28+16*count
        total+=count
    if p!=len(buf) or total!=m:raise ValueError('truncated strand file')
    cols=np.frombuffer(buf,dtype='<f4',offset=base)
    grouped=[]
    for count,offsets in sorted(batches.items()):
        starts=np.asarray(offsets)[:,None]
        xyz=cols[starts+np.arange(7,7+4*count)].reshape(-1,count,4)[:,:,:3]
        grouped.append((xyz[:,:,[1,2,0]]*np.array([10,10,-10],dtype='f4'),cols[starts+np.arange(3,6)]))
    return grouped

def sample(groups,count,index):
    rng=np.random.default_rng(31846+index*137)
    # Use nested sets at the different detail levels. Longer locks and
    # fine flyaways need more representatives than the dense short fade.
    q=np.concatenate([rng.exponential(size=len(p))/min(1.15,(p.shape[1]/17.)**.91) for p,c in groups])
    chosen=np.argpartition(q,count)[:count]
    salt=rng.random(len(q))
    offset=0;parts=[]
    for p,c in groups:
        which=chosen[(chosen>=offset)&(chosen<offset+len(p))]
        if len(which):
            parts.append((p[which-offset],c[which-offset],salt[which]))
        offset+=len(p)
    return parts

def tuft(points,c,salt,keys,width,index):
    p=np.asarray(points,dtype=float)
    count,steps,_=p.shape
    t=np.linspace(0.,1.,keys)
    at=t*(steps-1)
    whole=np.minimum(steps-2,at.astype(int))
    rib=p[:,whole]+(p[:,whole+1]-p[:,whole])*(at-whole)[None,:,None]
    delta=np.gradient(rib,axis=1)
    if np.min(np.linalg.norm(delta,axis=2))<1.e-7:raise ValueError('empty curve')
    tangent=unit(delta)
    # Start perpendicular to the scalp and the fibre. Transport the
    # width vector along the tangent with minimal twist; a direct cross
    # product at each key flips as a lock bends back on itself.
    radial=unit(rib-[0.,119.,10.])
    root=np.cross(tangent[:,0],radial[:,0])
    pole=np.eye(3)[np.argmin(abs(tangent[:,0]),axis=1)]
    right=unit(np.where(np.linalg.norm(root,axis=1)[:,None]<.038,np.cross(tangent[:,0],pole),root))
    frame=np.empty_like(tangent)
    for k in range(keys):
        d=tangent[:,k]
        candidate=right-d*np.sum(d*right,axis=1,keepdims=True)
        if (np.linalg.norm(candidate,axis=1)<1.e-6).any():raise ValueError('fold')
        right=frame[:,k]=unit(candidate)
    angle=(salt[:,None]-.5)*1.613+.276*np.sin(6.2*salt[:,None]+t*3.428)
    across=frame*np.cos(angle[:,:,None])+np.cross(tangent,frame)*np.sin(angle[:,:,None])
    normal=unit(np.cross(across,tangent))
    flip=np.sum(normal*radial,axis=(1,2))<0
    normal[flip]*=-1
    lighting=unit(.682*normal+.318*radial)
    weight=(.83+.24*np.sin(np.pi*t))*(1.-.931*np.clip((t-.61)/.39,0.,1.)**1.184)
    gauge=width*(.795+.386*salt)*np.clip((steps/18.)**.37,.61,1.24)
    shift=across*(gauge[:,None]*weight)[:,:,None]*.5
    a=np.empty((count,keys,2),dtype=SAMPLE)
    a['p'][:,:,0]=(rib-shift)*.001
    a['p'][:,:,1]=(rib+shift)*.001
    a['uv'][:,:,:,0]=np.array([0.,1.])
    a['uv'][:,:,:,1]=t[None,:,None]
    a['n'][:,:,:,:3]=np.rint(lighting[:,:,None,:]*127.)
    a['n'][:,:,:,3]=0
    a['c'][:,:,:,:3]=np.rint(np.clip(c[:,None,None,:],0.,1.)**(1/2.2)*255.)
    a['c'][:,:,:,3]=np.rint(255*salt[:,None,None])
    idx=np.arange(count*keys*2,dtype='<i4').reshape(count,keys,2)
    faces=idx[:,:-1,:1]+np.array([0,1,3,3,2,0],dtype='<i4')
    return a.ravel(),faces.reshape(-1,3)

def make(index):
    name=NAMES[index]
    groups=source(OUT/(name+'.eag'))
    dest=Bin()
    dest.write(b'EAS6')
    dest.label('Crop'+name)
    dest.size(3,1)
    dest.label('Ribbons')
    for screen,n,keys,gauge in [(1.,8240,17,1.465),(.187,3530,11,2.746),(.069,1430,9,4.739)]:
        vv=[];ff=[];size=0
        for p,c,salt in sample(groups,n,index):
            v,f=tuft(p,c,salt,min(len(p[0]),keys),gauge,index)
            vv.append(v);ff.append(f+size)
            size+=len(v)
        points=np.concatenate(vv)
        faces=np.concatenate(ff).astype('<i4')
        dest.write(struct.pack('<f',screen))
        dest.size(index,len(points),faces.size)
        dest.write(points.tobytes())
        dest.write(faces.tobytes())
        print(name,screen,n,len(faces),'tris')
    (OUT/('Crop'+name+'.eas')).write_bytes(dest.getvalue())

if __name__=='__main__':
    for i,key in enumerate(NAMES):
        if len(sys.argv)==1 or key in sys.argv:make(i)
