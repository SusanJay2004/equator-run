"""Short crops, combed locks and loose wisps for high-detail street heads."""
from functools import lru_cache
import sys,json
import numpy as np
from head import finish,normals,norm,ss,hair_border
from neighbours import fit,profile
from strands import bundle,budget,split
from likeness import OUT
from atelier import Bin

brims=(6,8,9,15)
cuts=tuple(n for n in range(16) if n!=7)

@lru_cache
def envelope(sex):
    # Each outfit can appear with any of eight different face casts.
    # Use the common crown, never the protruding ear or facial surface.
    heads=[finish(fit(profile(k)),1) for k in range(sex,16,2)]
    q=heads[0].q
    v=np.mean([h.v for h in heads],axis=0)
    tri=np.vstack([q[:,[0,1,2]],q[:,[0,2,3]]])
    faces=v[tri]
    mid=faces.mean(axis=1)
    edge=hair_border(mid,0 if sex else 1)
    x,y,z=mid.T
    area=np.linalg.norm(np.cross(faces[:,1]-faces[:,0],faces[:,2]-faces[:,0]),axis=1)
    # Weight short hairs near the nape and sideburns more heavily.
    area*=ss(-1.6,8.,edge)*(.93+.79*ss(196.,142.,y))
    low=faces[:,:,1].min(1)
    side=abs(faces[:,:,0]).max(1)
    back=faces[:,:,2].min(1)
    region=(low>49.)&((low>137.15)|(back>-44.5))
    region&=(low>126.)|(side<76.7)|(back>26.)|(faces[:,:,2].max(1)<-28.)
    weights=area*region
    return faces,normals(v,q)[tri],weights/weights.sum()

def neutral(rng,size):
    levels=rng.lognormal(-.371,.391,(size,1))*rng.uniform(.954,1.044,(size,3))
    return np.clip(levels,.137,1.691)

def roots(index,count):
    face,n,area=envelope(index%2)
    rng=np.random.default_rng(12167+137*index)
    if index in brims:
        area=area*(face[:,:,1].max(1)<148.4)
        area=area/area.sum()
    k=rng.choice(len(area),count,p=area)
    a=rng.random((count,2))
    a[a.sum(1)>1]=1.-a[a.sum(1)>1]
    bary=np.column_stack([a,1.-a.sum(1)])[:,:,None]
    p=(face[k]*bary).sum(1)
    normal=norm((n[k]*bary).sum(1))
    x,y,z=p.T
    top=ss(138.,195.,y[:,None])
    hairline=ss(-1.2,28.,hair_border(p,0 if index%2 else 1))[:,None]
    def rnd(a,b):return rng.uniform(a,b,(count,1))
    bun=index in (2,3,11)
    long=index in (1,5,13)
    back=ss(-11,94,z[:,None])
    front=ss(-33,-77,z[:,None])
    lateral=.538*(-1 if index in (0,5,12) else 1)
    # At the temples the fibres sweep up towards a tie or down behind
    # the ear. The front fringe sweeps back even on a long bob.
    flow=np.hstack([rnd(-.254,.254)+top*lateral,
      -1.107+(1.68 if bun else 0.)*back+top*1.622+front*1.04,.77+.44*top])
    flow=norm(flow-normal*(flow*normal).sum(1,keepdims=True))
    side=np.cross(normal,flow)
    length=rnd(.663,1.251)*(4.44+hairline*(7.63+11.8*top+5.73*(long or bun)))
    t=np.linspace(0.,1.,7)[None,:]
    lateral=(rnd(-1.26,1.26)*np.sin(t*4.61)+rnd(-2.28,2.28)*t*t)
    width=rnd(.088,.153)*(.921+.079*ss(.13,.304,t))*(1.-.827*ss(.463,1.,t))
    height=-.836+(1.52+hairline*(2.75+4.11*top))*np.sin(t*2.31)+1.16*t
    spine=(p[:,None,:]+normal[:,None]*height[:,:,None]+
           flow[:,None]*(length*t)[:,:,None]+side[:,None]*lateral[:,:,None])
    if index in brims:
        spine[:,:,1]=np.minimum(155.,spine[:,:,1])
    return spine,width,neutral(rng,count)*.683,np.clip(rng.normal(.463,.033,count),.28,.569)

def streams(index,count=24900,extra=20500):
    style=json.loads((OUT/('Civic%d.json'%index)).read_text())
    cuts=style['locks']
    rng=np.random.default_rng(71177+index*183)
    yield roots(index,extra)
    for j,(path,size) in enumerate(zip(cuts,budget(cuts,count))):
        size=int(size)
        p,w,_,g=bundle(1 if index==14 else 0,path,size,index*65629+j+917741)
        # Preserve fine curls and flyaways while distant meshes retain
        # the shadow silhouette. No cloth motion is needed for these cuts.
        stride=2 if len(p[0])>18 else 1
        ids=np.unique(np.r_[np.arange(0,p.shape[1],stride),p.shape[1]-1])
        yield p[:,ids],w[:,ids]*1.477,neutral(rng,size),np.clip(g+.021,.252,.526)

def build(index):
    key='Civic%d'%index
    stream=Bin()
    stream.write(b'EAG6')
    stream.label(key)
    groups=[]
    total=0
    pts=0
    more=index in (1,3,5,11,13)
    if index in brims:
        main,fuzz=(19500 if index in (9,15) else 10400),10600
    else:
        main,fuzz=(29200,18700) if more else (23760,23700)
    for p,w,c,g in streams(index,main,fuzz):
        chunk,n=split(p,w,c,g)
        groups.append(chunk)
        total+=len(p)
        pts+=n
    stream.size(total,pts)
    for group in groups:stream.write(group)
    path=OUT/(key+'.eag')
    path.write_bytes(stream.getvalue())
    print(key,total,'strands',pts,'vertices',path.stat().st_size,'bytes')

if __name__=='__main__':
    for cut in cuts:
        if len(sys.argv)>1 and str(cut) not in sys.argv:continue
        build(cut)
