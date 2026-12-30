"""Fibre generator for the four signature cuts. Millimetres, root first."""
from functools import lru_cache
from pathlib import Path
import sys
import json
import numpy as np
from scipy.interpolate import CubicSpline
from head import ss, norm
from likeness import OUT,NAMES
from atelier import Bin,vector

DENSITY=[93800,78600,105400,78100]

def paths(index):
    return json.loads((OUT/(NAMES[index]+'.curves.json')).read_text(encoding='utf8'))

def budget(base,total):
    # Apportion by cross-section, preserving the authored wisp guides.
    area=np.array([(g['spread']*(g['depth']+.56))**.865*(.64 if g['under'] else 1.) for g in base])
    target=(total-len(base))*area/area.sum()
    rounded=np.floor(target).astype(int)+1
    top=np.argsort(-(target-np.floor(target)))
    rounded[top[:total-rounded.sum()]]+=1
    return rounded

def pigment(index,key):
    srgb=np.array([(key>>16)&255,(key>>8)&255,key&255],dtype=float)/255.
    # Darken the root hue and remove painted highlights from old lock
    # pigments. UE will supply the two real longitudinal highlight lobes.
    if index==0:
        c=srgb*np.array([.71,.77,.774])+np.array([.026,.021,.017])
        if srgb[2]-srgb[0]>.16:c=srgb*[.86,.97,1.09]
    elif index==1:
        c=srgb*np.array([.829,.915,.831])+[.018,.012,.019]
    elif index==2:
        c=srgb*np.array([.74,1.11,.79])+[.012,.018,.01]
        if srgb[0]>.55:c=srgb*np.array([.92,.93,.75])
    else:
        c=srgb*np.array([.821,.87,.929])
    return np.maximum(.032,c)**2.13

@lru_cache(maxsize=1)
def scalp(index):
    from head import finish,sculpt,normals,cKDTree
    a=finish(sculpt(index),2)
    return a.v,normals(a.v,a.q),cKDTree(a.v)

def anchor(index,rib,width):
    """Fit the root, then let the lock return to its authored silhouette."""
    from head import hair_border
    x,y,z=rib[:,0].T
    selected=(z<-26)&(abs(x)<65)&(y>133)
    if not selected.any():return
    v,n,kd=scalp(index)
    p=rib[selected].copy()
    # Trace through the skin, including locks that begin inside the head.
    # The tangent of the first exposed segment identifies the hairline.
    count=min(9,p.shape[1])
    near=p[:,:count]
    ix=kd.query(near)[1]
    lift=((near-v[ix])*n[ix]).sum(2)
    row=np.arange(len(p))
    along=np.cumsum(np.linalg.norm(np.diff(p,axis=1,prepend=p[:,:1]),axis=2),axis=1)
    seen=lift>0.
    j=seen.argmax(1)
    j0=np.maximum(j-1,0)
    a=lift[row,j0]
    u=np.clip(-a/np.maximum(.01,lift[row,j]-a),0.,1.)
    crossing=p[row,j0]*(1.-u[:,None])+p[row,j]*u[:,None]
    gap=hair_border(crossing,index)
    leading=ss(64,46,abs(x[selected]))*ss(-26,-39,z[selected])*ss(133,153,y[selected])
    edge=leading*seen.any(1)*ss(14.,0.,gap)
    # Move the denser, thick guard hairs up behind the shorter wisps.
    # Do not remove an overhanging fringe by clamping every vertex.
    move=np.clip(5.3-gap,0.,12.6)*edge
    shift=1.-ss(0.,32.,along-along[row,j0,None])
    p[:,:,1]+=move[:,None]*shift
    w=width[selected]
    w*=1.-(.423*edge[:,None])*(1.-ss(0.,19.,along-along[row,j0,None]))
    width[selected]=w
    # Spread the correction into the guide, keeping the end of each
    # flyaway free. A second projection handles a change of nearest face.
    for _ in range(2):
        ix=kd.query(p[:,0])[1]
        distance=((p[:,0]-v[ix])*n[ix]).sum(1)
        inward=np.maximum(0.,distance+.59)*leading
        p-=n[ix,None,:]*(inward[:,None]*(1.-ss(0.,16.,along)))[:,:,None]
    rib[selected]=p

def bundle(index,guide,count,seed):
    rng=np.random.default_rng(seed)
    p=np.array(guide['p'],float)
    spans=np.linalg.norm(np.diff(p,axis=0),axis=1)
    arc=np.r_[0.,np.cumsum(np.maximum(spans,.001))]
    total=arc[-1]
    spl=CubicSpline(arc/total,p,bc_type='natural')
    k=int(np.clip(max(len(p)*2,10+total/9.7,(guide['steps'] or 10)+1),10,61))
    t=np.linspace(0,1,k)
    spine=spl(t)
    tangent=norm(spl(t,1))
    root=np.cross(tangent[0],spine[0]-[0,123.,14.])
    if np.linalg.norm(root)<.001:root=np.cross(tangent[0],[.821,.031,-.449])
    x=np.empty_like(tangent)
    prev=norm(root)
    for j,d in enumerate(tangent):
        proj=prev-np.dot(d,prev)*d
        if np.linalg.norm(proj)<.0001:proj=np.cross(d,[.15,.932,.432])
        x[j]=prev=norm(proj)
    z=norm(np.cross(tangent,x))
    # Blended clumps. Small neighbouring fibres share a curving guide
    # yet keep individual kink phase, lengths, cuticle and pigmentation.
    def rnd(a=0.,b=1.):return rng.uniform(a,b,(count,1))
    fly=rnd()<(.032 if guide['spread']>3 else .078)
    loose=rnd()<.139
    phase=rnd(0.,2*np.pi)
    stretch=rnd(.929,1.038)+fly*rnd(-.142,.091)
    times=t+t**1.84*(stretch-1.)
    # End extrapolation is linear and never overshoots a short curl.
    path=spl(np.minimum(times,1.))+np.maximum(0,times-1.)[:,:,None]*tangent[-1]*total
    turn=phase+t*(guide['twist']*.846+rnd(-.247,.248))+.082*np.sin(rnd(3.8,8.9)*t+phase)
    r=rnd(.006,1.)**.543
    flow=np.sin(np.pi*(.08+.92*t**1.08))**.712
    taper=(.34+.66*flow)*(.703+.297*ss(1.,.71,t))
    envelope=r*taper*(1.104+loose*.233)
    # Slightly different lock breaks for the loose, lacquered and tightly
    # curled styles. A handful of sub-locks travel together into the tips.
    bundles=max(3,int(np.sqrt(count)*.789))
    primary=rng.integers(0,bundles,size=(count,1))
    branch=rng.uniform(0,2*np.pi,bundles)[primary]
    driftLock=rng.uniform(3.72,7.41,bundles)[primary]
    gain=ss(.117,.704,t)*(1-loose*.57)*(1-.8*fly)
    strength=np.minimum(1.53,.198+guide['spread']*.17)
    shared=strength*gain*np.sin(t*driftLock+branch)
    oscillate=rnd(4.,12.)
    amplitude=np.minimum(1.04,total*.009)*(.415+loose*.88+fly*2.81)
    direction=rnd(0.,2.*np.pi)
    curl=np.sin(oscillate*t+direction)*amplitude*np.sin(np.pi*t*.819)+shared
    curl+=np.sin(t*(oscillate*2.243)+phase)*loose*.344*ss(0,.362,t)
    drift=rnd(-1,1)*(1.24+fly*4.4+loose*1.31)
    bend=ss(.38,1.,t)*drift*np.minimum(1.08,total*.0075)
    u=envelope*guide['spread']*np.cos(turn)+curl+bend*np.cos(direction)
    v=envelope*guide['depth']*np.sin(turn)+np.cos(oscillate*t+direction)*amplitude*.73+bend*np.sin(direction)
    rib=path+u[:,:,None]*x+v[:,:,None]*z
    # Loft a sparse set of flyaways above the main silhouette. Base and
    # end return to the guide, keeping the strand anchored when simulated.
    outward=norm(spine-[0,121,9])
    tuft=fly*rnd(1.1,11.4)*np.minimum(1,total/100.)
    height=tuft*np.sin(t*np.pi)**1.53
    rib+=height[:,:,None]*outward
    waves=rng.normal(0,.112,size=rib.shape)
    waves[:,1:-1]=(waves[:,:-2]+2*waves[:,1:-1]+waves[:,2:])*.25
    rib+=waves*(.81+.72*loose[:,:,None])
    thick=[.078,.086,.074,.081][index]*rnd(.841,1.211)*(1.-.204*fly)
    width=thick*(.83+.17*ss(0,.073,t))*(1.-.871*ss(.631,1.,t))
    anchor(index,rib,width)
    tone=pigment(index,int(guide['pigment']))*(rng.lognormal(-.098,.449,(count,1)))
    tone=np.clip(tone*rng.uniform(.949,1.047,(count,3)),.0018,.708)
    gloss=np.clip(rng.normal([.354,.455,.392,.386][index],.039,count),.247,.561)
    return rib,width,tone,gloss

def fade(index,count):
    # Select follicles by triangle area on the actual fitted scalp. The
    # sideburn follows the narrow strip in front of the ear, not the ear.
    from head import finish,sculpt,normals
    rng=np.random.default_rng(index*379+115)
    a=finish(sculpt(index),2)
    tri=np.vstack([a.q[:,[0,1,2]],a.q[:,[0,2,3]]])
    faces=a.v[tri]
    mid=faces.mean(axis=1)
    x,y,z=mid.T
    area=np.linalg.norm(np.cross(faces[:,1]-faces[:,0],faces[:,2]-faces[:,0]),axis=1)
    angle=np.arctan2(abs(x),6.-z)
    line=np.interp(angle,[0,.34,.64,.81,.906,1.026,1.083,1.134,1.177,1.216,1.32,1.48,1.683,1.831,1.914,2.13,2.5,3.142],
                    [171,172,169,164,154,148,135,109,102,107,127,132,130,119,86,65,57,53])
    line+=np.sin(x*.157)*1.1+np.sin(z*.459)*.526
    lift=y-line
    rear=ss(1.842,2.639,angle)
    limit=66+rear*(88 if index==1 else 42)
    density=ss(-1,9,lift)*ss(limit,limit-32,lift)*ss(213,175,y)
    in_band=density*(1.+.34*rear*ss(87,134,y))
    # Protect temple and pinna including the full triangle footprint.
    fy=faces[:,:,1].min(1)
    fx=abs(faces[:,:,0]).max(1)
    fz=faces[:,:,2].min(1)
    ok=((fy>139)|(fz>-46))&(fy>46)&((fy>126)|(fx<76.5)|((fz>23)|(faces[:,:,2].max(1)<-26)))
    weights=np.maximum(0,area*in_band*ok)
    sample=rng.choice(len(weights),count,p=weights/weights.sum())
    alpha=rng.random((count,2))
    alpha[alpha.sum(1)>1]=1.-alpha[alpha.sum(1)>1]
    bary=np.column_stack([alpha,1.-alpha.sum(1)])
    surface=(faces[sample]*bary[:,:,None]).sum(1)
    n=norm((normals(a.v,a.q)[tri[sample]]*bary[:,:,None]).sum(1))
    # Silk-smooth clipper transition, broken up by subtly angular tufts.
    t=np.linspace(0,1,6)[None,:]
    def rnd(lo,hi):return rng.uniform(lo,hi,(count,1))
    top=ss(125,180,surface[:,1,None])
    bangs=ss(1.286,.688,angle[sample,None])
    amount=ss(-2.,28.,lift[sample,None])
    thick=amount*(.421+.579*top)
    travel=np.hstack([rnd(-.28,.28),-1.16+1.9*top+.5*bangs,.81+top])
    travel=norm(travel-(travel*n).sum(1,keepdims=True)*n)
    bitangent=np.cross(travel,n)
    body=(2.4+8.2*thick+2.29*bangs)*rnd(.71,1.28)
    shift=rnd(-1.83,1.83)*t**1.77
    tip=np.sin(t*2.414)*(.35+thick*2.84)+.82*t-.41
    s=surface[:,None]+travel[:,None]*(body*t)[:,:,None]+bitangent[:,None]*shift[:,:,None]+n[:,None]*tip[:,:,None]
    width=rnd(.051,.089)*(.92+.08*ss(0,.118,t))*(1.-.83*ss(.496,1,t))
    base=np.array([.014,.008,.006]) if index==1 else np.array([.027,.023,.028])
    silver=top**3*amount*rnd(.031,.25) if index==3 else 0
    c=(base[None,:]+silver)*rng.lognormal(-.15,.468,(count,1))
    return s,width,np.clip(c,.0015,.7),rnd(.411,.582).ravel()

def frizz(index,count):
    # Fine growth at the nape and temples. Surface normals and hairline
    # follow the fitted anatomy rather than an ellipsoid over the ears.
    from head import finish,sculpt,normals,hair_border
    rng=np.random.default_rng(71782+151*index)
    a=finish(sculpt(index),2)
    tri=np.vstack([a.q[:,[0,1,2]],a.q[:,[0,2,3]]])
    faces=a.v[tri]
    mid=faces.mean(1)
    x,y,z=mid.T
    area=np.linalg.norm(np.cross(faces[:,1]-faces[:,0],faces[:,2]-faces[:,0]),axis=1)
    delta=hair_border(mid,index)
    weight=ss(-8.,1.,delta)*ss(19.,4.,delta)
    fx=abs(faces[:,:,0]).max(1)
    fy=faces[:,:,1].min(1)
    fz=faces[:,:,2].min(1)
    safe=((fy>137)|(fz>-45))&(fy>47)&((fy>129)|(fx<75)|((fz>24)|(faces[:,:,2].max(1)<-26)))
    weights=area*weight*safe
    sample=rng.choice(len(weights),count,p=weights/weights.sum())
    alpha=rng.dirichlet([1,1,1],count)
    follicle=(faces[sample]*alpha[:,:,None]).sum(1)
    n=norm((normals(a.v,a.q)[tri[sample]]*alpha[:,:,None]).sum(1))
    def rnd(lo,hi):return rng.uniform(lo,hi,(count,1))
    x,y,z=follicle.T
    lift=ss(102,168,y[:,None])
    back=ss(56,-45,z[:,None])
    if index==2:
        axis=np.hstack([-.003*x[:,None],1.09-.42*lift,.851+back])
    else:
        axis=np.hstack([rnd(-.41,.41),-1.38+2.14*lift,.397+back])
    tangent=norm(axis-(axis*n).sum(1,keepdims=True)*n)
    transverse=np.cross(n,tangent)
    span=rnd(8,33)*(.631+.369*lift)
    t=np.linspace(0,1,12)[None,:]
    arc=rnd(1.72,5.8)*np.sin(np.pi*t)*(.44+.56*lift)+.886*t-.34
    sway=rnd(-6.,6.)*t**1.76+rnd(.39,1.92)*np.sin(rnd(5.,12.)*t)*t
    p=follicle[:,None]+tangent[:,None]*(t*span)[:,:,None]+transverse[:,None]*sway[:,:,None]+n[:,None]*arc[:,:,None]
    width=rnd(.038,.071)*(1.-.876*ss(.346,1.,t))
    # Thin the sparse first row along the forehead. Preserve full thickness
    # at the temples and nape, where these hairs also cover the undercut.
    soft=(lift*back)*(1.-ss(-4.,9.,hair_border(follicle,index)[:,None]))
    width*=1.-.527*soft
    tone=np.array([[.028,.022,.034],[.013,.008,.007],[.082,.023,.018],[.048,.044,.049]])[index]
    colour=tone*rng.lognormal(.01,.412,(count,1))
    # Short pale strands tie the silver part into the roots of the quiff.
    if index==3:
        colour+=lift*back*rnd(.018,.226)*np.array([.961,.952,1.])
    return p,width,np.clip(colour,.003,.421),rng.uniform(.381,.529,count)

def split(p,w,c,g):
    size,length=p.shape[:2]
    root=norm(p[:,0,:]-[0,116,6])
    rh=np.column_stack([np.arctan2(root[:,0],root[:,2])/(np.pi*2)+.5,.5+np.arcsin(np.clip(root[:,1],-1,1))/np.pi])
    buf=np.zeros((size,7+length*4),dtype='<f4')
    buf[:,0].view('<i4')[:]=length
    buf[:,1:3]=rh
    buf[:,3:6]=c
    buf[:,6]=g
    f=buf[:,7:].reshape(size,length,4)
    f[:,:,:3]=vector(p)*.1
    f[:,:,3]=w*.1
    if not np.isfinite(f).all():raise ValueError('bundle')
    return buf.tobytes(),size*length

def prepare(index,count=None):
    cls=NAMES[index]
    guides=paths(index)
    amount=budget(guides,count or DENSITY[index])
    batch=[]
    num=0
    for k,(guide,size) in enumerate(zip(guides,amount)):
        p,w,c,g=bundle(index,guide,int(size),index*7031+k+51667)
        packed,points=split(p,w,c,g)
        batch.append(packed)
        num+=points
    extra=[0,79700,0,40300][index]
    if extra:
        packed,points=split(*fade(index,extra))
        batch.append(packed)
        num+=points
    fringe=[8310,6120,10900,8230][index]
    packed,points=split(*frizz(index,fringe))
    batch.append(packed)
    num+=points
    extra+=fringe
    stream=Bin()
    stream.write(b'EAG6')
    stream.label(cls)
    stream.size(int((amount.sum()+extra)),num)
    for b in batch:stream.write(b)
    file=OUT/(cls+'.eag')
    file.write_bytes(stream.getvalue())
    print(cls, 'guides',len(guides),'strands',(amount.sum()+extra),'points',num,'bytes',file.stat().st_size)
    return file

if __name__=='__main__':
    for i,tag in enumerate(NAMES):
        if len(sys.argv)>1 and tag not in sys.argv:continue
        prepare(i)
