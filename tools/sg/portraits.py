"""Build the face and glove meshes only. Data from MPFB2 (CC0-1.0).
Usage: python tools/sg/portraits.py [mpfb.zip] [output.mesh]
The Blender plug-in is never imported or redistributed.
"""
import sys
import hashlib
import io
from pathlib import Path
from urllib.request import urlopen
import zipfile
import gzip
import numpy as np

sha = '30c159e4632ce72a6c0c6ec9650987cf432608cc'
expected = 'baf69086f830150770a4ff4cad5e57adaf5b8be35def8daf9b962b9528acb72a'
source = Path(sys.argv[1]) if len(sys.argv)>1 else Path('output/sg2070/figures/mpfb.zip')
if not source.exists():
    source.parent.mkdir(parents=True, exist_ok=True)
    data=urlopen('https://codeload.github.com/makehumancommunity/mpfb2/zip/'+sha, timeout=120).read()
    source.write_bytes(data)
if hashlib.sha256(source.read_bytes()).hexdigest()!=expected:
    raise ValueError('Unexpected MPFB data archive')
f=zipfile.ZipFile(source)
root=f.namelist()[0]+'src/mpfb/data/'
read=lambda p:f.read(root+p)
obj=read('3dobjs/base.obj').decode().splitlines()
target=lambda p:gzip.decompress(read('targets/'+p+'.target.gz')).decode()
V=np.array([list(map(float,s.split()[1:])) for s in obj if s.startswith('v ')])
uv=np.array([list(map(float,s.split()[1:3])) for s in obj if s.startswith('vt ')])
groups={}
body_uv=[]
for line in obj:
 if line.startswith('g '):
  name=line[2:]
  groups[name]=[]
 elif line.startswith('f '):
  groups[name].append([int(s.split('/')[0])-1 for s in line.split()[1:]])
  if name=='body':body_uv.append([int(s.split('/')[1])-1 for s in line.split()[1:]])
G={k:np.unique(np.ravel(v)).astype(int) for k,v in groups.items() if k.startswith('joint')}
def off(q,p,k=1):
 t=np.fromstring(target(p), dtype=float, sep=' ').reshape(-1,4)
 q[t[:,0].astype(int)]+=t[:,1:]*k
 return q
F=np.array(groups['body'])
def joint(v,n):return v[G['joint-'+n]].mean(axis=0)

# Eye contours from the hm08 basemesh. They also anchor the lashes,
# so that the cornea and the lid can close without leaving a gap.
upper=[4868,4872,4867,4866,4865,4847,4848,4849,4850,4851,4852,4853,4854]
lower=[4868,4869,4870,4871,4864,4863,4862,4861,4860,4859,4858,4857,5127,4856,4855,4854]
def mirror(j):
    return np.argmin(np.linalg.norm(V-V[j]*[-1,1,1],axis=1))
both=lambda arr:arr+[mirror(j) for j in arr]
rimU=np.array(both(upper))
rimD=np.array(both(lower))
# Retain a shared topology for the four heads.
profiles=[
 ('female',[.92,.06,.02],.24,.11, [
    ('head/head-oval',.24),('head/head-fat-decr',.33),('chin/chin-triangle',.43),
    ('nose/nose-point-width-decr',.47),('nose/nose-scale-horiz-decr',.22),('nose/nose-scale-depth-incr',.29),
    ('eyes/*-eye-scale-incr',.44),('eyes/*-eye-corner2-up',.18),
    ('cheek/*-cheek-bones-incr',.35),('cheek/*-cheek-volume-decr',.18),
    ('mouth/mouth-angles-up',.36),('mouth/mouth-lowerlip-volume-incr',.23),
    ('mouth/mouth-upperlip-height-incr',.14),('eyebrows/eyebrows-angle-up',.31)]),
 ('male',[.47,.29,.24],.79,.12, [
    ('head/head-square',.31),('head/head-fat-decr',.48),('chin/chin-prominent-incr',.29),
    ('nose/nose-width2-decr',.41),('nose/nose-greek-incr',.129),('cheek/*-cheek-volume-decr',.32),
    ('mouth/mouth-angles-up',.23),('mouth/mouth-upperlip-volume-incr',.31),
    ('eyebrows/eyebrows-trans-down',.24),('eyebrows/eyebrows-angle-up',.38)]),
 ('female',[.16,.43,.41],.48,.0, [
    ('head/head-invertedtriangular',.23),('head/head-fat-decr',.29),('chin/chin-width-decr',.14),
    ('eyes/*-eye-scale-incr',.33),('nose/nose-trans-up',.107),('nose/nose-width1-decr',.22),
    ('cheek/*-cheek-bones-incr',.42),('mouth/mouth-angles-up',.58),('mouth/mouth-dimples-in',.28),
    ('eyebrows/eyebrows-angle-up',.41),('eyebrows/eyebrows-trans-up',.195)]),
 ('male',[.812,.17,.018],.68,.16, [
    ('head/head-rectangular',.19),('head/head-fat-decr',.51),('chin/chin-width-decr',.06),
    ('chin/chin-triangle',.33),('nose/nose-scale-depth-incr',.27),('nose/nose-hump-incr',.17),
    ('nose/nose-width3-decr',.34),('cheek/*-cheek-volume-decr',.38),
    ('mouth/mouth-scale-horiz-incr',.17),('mouth/mouth-angles-up',.122),
    ('eyebrows/eyebrows-trans-down',.157),('eyebrows/eyebrows-angle-up',.474)])]

def sculpt(i):
    sex,blend,mass,slim,shapes=profiles[i]
    v=V.copy()
    for ancestry,w in zip(['asian','caucasian','african'],blend):
        off(v,'macrodetails/'+ancestry+'-'+sex+'-young',w)
    for muscle,part in [('average',1-mass),('max',mass)]:
        for bulk,k in [('average',1-slim),('min',slim)]:
            off(v,'macrodetails/universal-'+sex+'-young-'+muscle+'muscle-'+bulk+'weight',part*k)
    for path,k in shapes:
        for h in ['l','r'] if '*' in path else ['']:
            off(v,path.replace('*',h),k)
    return v

def smooth(y):
    t=np.clip(y,0,1)
    return t*t*(3-2*t)

def surface_uv(ix,faces):
    # The visible scalp, ears, lips and outer eyelids form one unbroken
    # island. Carry boundary UVs inward on the concealed socket, throat
    # and back of the collar to avoid duplicate normals at UV seams.
    outer=np.zeros((len(V),2))
    coords=uv[np.array(body_uv)].reshape(-1,2)
    select=(coords[:,0]>.63)&(coords[:,1]>.14)&(coords[:,1]<.83)
    outer[F.ravel()[select]]=coords[select]
    dst=outer[ix]
    for _ in range(32):
        empty=dst[:,0]==0
        if not empty.any():break
        n=np.zeros(len(dst))
        total=np.zeros_like(dst)
        for a,b in [(faces,np.roll(faces,1,axis=1)),(faces,np.roll(faces,-1,axis=1))]:
            np.add.at(total,a,dst[b])
            np.add.at(n,a,dst[b,0]>0)
        ok=empty&(n>0)
        dst[ok]=total[ok]/n[ok,None]
    assert not np.any(dst[:,0]==0)
    st=(dst*2048-[1280,256])/[768,1472]
    assert np.all(st>0) and np.all(st<1)
    return np.round(st*65535).astype('<u2')

def cavity(v,faces):
    """Cosine-weighted form factors between vertices and oriented surface
    disks. Work in millimetres. The outer kernel catches cast shadow from
    the bridge, the inner one picks up the lip seam and nostrils."""
    pos=v[faces]
    centre=pos.mean(axis=1)
    discs=np.cross(pos[:,2]-pos[:,0],pos[:,3]-pos[:,1])*.5
    area=np.linalg.norm(discs,axis=1)
    normals=np.zeros_like(v)
    for col in faces.T:np.add.at(normals,col,discs)
    normals/=np.maximum(np.linalg.norm(normals,axis=1)[:,None],.0001)
    shadow=np.zeros(len(v))
    for i in range(0,len(v),128):
        span=slice(i,i+128)
        d=centre[None,:,:]-v[span,None,:]
        d2=np.einsum('ijk,ijk->ij',d,d)
        valid=d2<48.**2
        receive=np.maximum(0,np.einsum('ijk,ik->ij',d,normals[span])-.025)
        onto=np.maximum(0,-np.einsum('ijk,jk->ij',d,discs))
        obscured=receive*onto/((.021+d2)*(np.pi*d2+.71*area+.017))
        obscured*=valid*(1.-np.minimum(1,d2/(48.**2)))**2
        shadow[span]=obscured.sum(axis=1)
    return np.round((1.-np.exp(-2.2*shadow))*65535).astype('<u2')

def head(v,i):
    # Rotation by pi around +Y (MPFB has its front at +Z).
    male=i%2
    eye=(v[1]+v[4861])*.5
    anchor=eye.copy();anchor[0]=0
    sy=(106+3*male)/(eye[1]-v[5296,1])
    sx=(30.85+male*.79)/-eye[0]
    sz=(96.5+2.5*male)/(eye[2]-joint(v,'head')[2])
    q=(v-anchor)*[-sx,sy,-sz]
    # Shape eyelids with a localized falloff. Keep the corners aligned.
    x,y,z=q.T.copy()
    # z is still relative to the eye centre at this stage.
    across=np.abs(x)-(30.85+male*.79)
    near=np.exp(-(across/20.2)**4-(y/16.2)**4)*smooth((28-z)/14)
    q[:,0]+=across*np.sign(x)*near*[.061,.072,.046,.099][i]
    # Resting lids sit across the iris. Preserve a hint of sclera at the
    # outer corner and soften the inner canthus for a level gaze.
    q[:,1]+=near*(y*[-.165,-.064,-.183,-.064][i]+.024*across-.45)
    # The upper eyelid follows the peak of the cornea. Keep both canthi
    # in place while opening the centre under the liner on a smile.
    over=np.exp(-((across+1.31)/9.76)**2-(y/9.22)**4)*near
    arch=smooth((y+2.8)/5.83)
    q[:,1]+=over*(arch*[.59,.51,.41,.65][i]-(1.-arch)*[.186,.233,.08,.265][i])
    q[:,2]-=.186*over
    bridge=np.exp(-((across+12)/4.87)**2-((y+2.84)/4.16)**2)*smooth((22-z)/14)
    q[:,1]+=bridge*1.4
    q[:,0]+=bridge*np.sign(x)*(.92-.26*male)
    q[:,2]+=bridge*.43
    q[:,2]-=near*(1.12-.13*male)*np.exp(-(across/9.17)**2-(y/9.)**2)
    # Compress the aperture around the actual oral fissure. Do not use
    # the same mouth plane for all four profiles.
    mid=(q[520,1]+q[523,1])*.5
    line=mid+1.33*(x/22)**2
    lip=y-line
    tissue=np.exp(-(x/20.4)**4-(lip/6.72)**2)*smooth((27-z)/17)
    q[:,1]-=lip*tissue*[.462,.347,.374,.417][i]
    q[:,1]-=np.exp(-((np.abs(x)-20)/6.4)**2-(lip/11.2)**2)*smooth((32-z)/16)*[.63,1.01,.22,1.33][i]
    q[:,1]+=np.exp(-((np.abs(x)-11)/6.8)**2-(lip/7.62)**2)*smooth((28-z)/18)*[.32,.27,.48,.07][i]
    q[:,2]-=tissue*(.86+.29*male)
    # Change in plane from zygoma to mandibular angle.
    outline=smooth((np.abs(x)-31)/37)*smooth((38-z)/42)
    q[:,0]-=np.sign(x)*outline*np.exp(-((y+66)/31)**2)*[2.91,.2,1.8,1.29][i]
    # Convert the remainder to canonical crown / jaw heights.
    q[:,1]*=1+smooth((y-16)/52)*((101+4*male)/q[882,1]-1)
    q[:,1]+=113.
    q[:,2]-=96+male*1.5
    print('head',i,'eyes',q[1].round(2),q[4861].round(2),'jaw',q[5296].round(2),'lip',q[520].round(2),'temple',q[882].round(2))
    print('bounds',q[(q[:,1]>17)&(np.arange(len(q))<13380)].min(0).round(),q[(q[:,1]>17)&(np.arange(len(q))<13380)].max(0).round())
    return q
def glove(v):
    # Local wrist, finger axis -Y, palm toward the torso. Build one side,
    # mirror in the runtime. The fingers naturally curl in the rest pose.
    l=joint(v,'l-hand')
    Y=joint(v,'l-finger-3-1')-l;Y=-Y/np.linalg.norm(Y)
    front=joint(v,'l-finger-2-1')-joint(v,'l-finger-5-1')
    X=np.cross(Y,-front);X/=np.linalg.norm(X)
    Z=np.cross(X,Y)
    q=(v-l)@np.stack([X,Y,Z],1)*100
    if X[0]<0:q[:,0]*=-1
    q[:,0]-=7*smooth((-q[:,1]-76)/77)
    return q
def select(arr,test):
    faces=F[test(arr[F].mean(axis=1))]
    ids,new=np.unique(faces,return_inverse=True)
    return ids,new.reshape(-1,4)
def compact(out,ix,faces,positions,rims=[]):
    def u(a):out.write(np.array(a,dtype='<u2').tobytes())
    u([len(ix),len(faces),len(rims),len(positions)])
    u(faces)
    table={v:i for i,v in enumerate(ix)}
    for k in rims:
        u([len(k)]+[table[t] for t in k])
    for q in positions:
        p=np.round(q[ix]*100)
        assert np.max(np.abs(p))<32767
        out.write(p.astype('<i2').tobytes())
def main():
    raw=[sculpt(i) for i in range(4)]
    heads=[head(v,i) for i,v in enumerate(raw)]
    ix,faces=select(heads[0],lambda q:q[:,1]>-22)
    # Keep the same seam topology for all profiles. Bring the open neck
    # edge inside the collar even when the crown is turned and tilted.
    for i,q in enumerate(heads):
        male=i%2
        x,y,z=q[ix].T
        h=smooth((18-y)/29)
        span=np.hypot(x/(43+male*6),(z-16)/(51+male*6))
        ratio=1-h+h/np.maximum(.959,span)
        x=x*ratio
        z=16+(z-16)*ratio
        y=y+np.minimum(y+4,0)*1.72
        # Follow the throat up from the clavicles. Use the same azimuth
        # along each section and leave the mandible / lip rims untouched.
        w=smooth((54-y)/52)*smooth((z+68)/38)
        flare=smooth((-y+5)/49)
        twist=smooth((y+46)/99)
        angle=np.arctan2(x/(43+male*6),(16-z)/(51+male*6))
        scm=np.exp(-((np.abs(angle)-(.461+1.42*twist))/.238)**2)
        tendon=(1.81+.48*male)*scm
        larynx=(1.73+1.51*male)*np.exp(-((y+14)/12)**2-(angle/.276)**2)
        rx=38.62+male*5.81+11.84*flare+2.13*smooth((y+5)/35)
        rz=43.44+male*5.68+8.47*flare
        q[ix,0]=x*(1-w)+w*(rx+tendon)*np.sin(angle)
        q[ix,2]=z*(1-w)+w*(14.6+3.51*flare-(rz+tendon+larynx)*np.cos(angle))
        q[ix,1]=y
    hands=[glove(v) for v in raw[:2]]
    jx,palm=select(hands[0],lambda q:(q[:,1]<23)&(q[:,1]>-234)&(np.abs(q[:,0])<145)&(np.abs(q[:,2])<122))
    print('head and glove vertices',len(ix),len(jx))
    for h in hands:
        print('Glove range',h[jx].min(0).round(),h[jx].max(0).round())
    data=Path(sys.argv[2]) if len(sys.argv)>2 else Path('assets/sg/portraits.mesh')
    with data.open('wb') as out:
        out.write(b'ER05')
        compact(out,ix,faces,heads,[rimU,rimD])
        compact(out,jx,palm,hands)
        out.write(surface_uv(ix,faces).tobytes())
        for q in heads:
            out.write(cavity(q[ix],faces).tobytes())
    print(data, data.stat().st_size)
if __name__=='__main__':
    main()
