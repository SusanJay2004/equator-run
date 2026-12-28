"""Build the neutral cage for distant residents from the same identity.

The nearest face has a separate cornea, tear duct, teeth and tongue.
They fit inside a pixel at the distances this file addresses. Close both
eye loops and carry one continuous copy of the reference projection.
"""
from neighbours import profile,fit
from features import mask_skin
from atelier import Rig,Bin
from likeness import OUT
import numpy as np

def close_loop(top,bottom):
    i=0;j=0
    while i+1<len(top) or j+1<len(bottom):
        if (i+1)*(len(bottom)-1)<=(j+1)*(len(top)-1):
            tri=(top[i],bottom[j],top[i+1])
            i+=1
        else:
            tri=(top[i],bottom[j],bottom[j+1])
            j+=1
        if len(set(tri))==3:yield tri

def cage(index):
    t=profile(index)
    raw=fit(t)
    rig=Rig('Cameo')
    mask_skin(raw,t.i,rig,t)
    v,f,_=rig.parts['Skin'][0]
    v['c'][:,3]=47
    for top,bottom in raw.rims:
        assert top[0]==bottom[0] and top[-1]==bottom[-1]
        tris=np.array(list(close_loop(top,bottom)),dtype='<i4')
        p=raw.v[tris]
        front=np.cross(p[:,1]-p[:,0],p[:,2]-p[:,0])[:,2]
        tris[front>0]=tris[front>0,::-1]
        f=np.vstack((f,tris))
        ring=np.r_[top,bottom]
        v['c'][ring,0]=255
        v['n'][ring]=np.array([.982,0,.064])+v['n'][ring]*.113
        v['n'][ring]/=np.linalg.norm(v['n'][ring],axis=1)[:,None]
    return raw.v,v,f

def write(index):
    pos,v,f=cage(index)
    buf=Bin()
    buf.size(len(v),f.size)
    buf.write((pos*.001).astype('<f4').tobytes())
    buf.write(v['uv'][:,0].copy().tobytes())
    buf.write(np.rint(v['n'][:,[1,2,0]]*[127,127,-127]).astype('i1').tobytes())
    buf.write(v['c'].tobytes())
    buf.write(f.astype('<u4').tobytes())
    (OUT/('Cameo%d.cage'%index)).write_bytes(buf.getvalue())

if __name__=='__main__':
    for i in range(16):write(i)
    print('16 resident face cages')
