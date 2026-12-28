"""Survey winding versus authored lighting, in native SG metre space."""
from pathlib import Path
import os
import zlib
import struct
import numpy as np

WORK=Path(os.environ.get('EQUATOR_WORK','D:/EquatorStudio/Work'))
REGIONS=WORK.parent/'Equator/Content/IsleData/Regions'
dtype=np.dtype([('p','<f4',3),('uv','<f4',2),('n','i1',3),('s','u1'),('c','u1',3),('group','u1')])
def parts(x,z,r):
    for table in REGIONS.glob('*.eix'):
        if table.stem=='forest':continue
        data=table.read_bytes()
        with table.with_suffix('.edb').open('rb') as fp:
            for X,Z,*rest in struct.iter_unpack('<7fIQII',data[8:]):
                if (X-x)**2+(Z-z)**2>r*r:continue
                fp.seek(rest[-3])
                raw=zlib.decompress(fp.read(rest[-2]))
                mag,n,ni=struct.unpack_from('<III',raw)
                if mag!=0x36544745:raise ValueError(mag)
                if ni: yield table.stem,np.frombuffer(raw,dtype,offset=20,count=n),np.frombuffer(raw,'<u4',offset=20+28*n,count=ni).reshape(-1,3)

def measure(x,z,r):
    all=np.zeros(256,int);flip=np.zeros(256,int)
    for group,v,t in parts(x,z,r):
        p=v['p'][t]
        fn=np.cross(p[:,1]-p[:,0],p[:,2]-p[:,0])
        n=v['n'][t].sum(1)
        bad=np.einsum('ij,ij->i',fn,n)<-1e-6
        codes=v['s'][t[:,0]]
        all+=np.bincount(codes,minlength=256)
        flip+=np.bincount(codes[bad],minlength=256)
        fn[bad]*=-1
        assert (np.einsum('ij,ij->i',fn,n)>=-1e-6).all()
    print('within',r,'metres:',all.sum(),'flipped',flip.sum(),'curb',flip[50],'/',all[50])
    print([(int(k),int(flip[k]),int(all[k])) for k in np.argsort(-flip)[:18] if flip[k]>0])
if __name__=='__main__':
    measure(-412.46,887.1,309)
