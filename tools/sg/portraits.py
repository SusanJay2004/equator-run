"""Build the face and glove meshes only. Data from MPFB2 (CC0-1.0).
Usage: python tools/sg/portraits.py [mpfb.zip]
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
groups={}
for line in obj:
 if line.startswith('g '):
  name=line[2:]
  groups[name]=[]
 elif line.startswith('f '): groups[name].append([int(s.split('/')[0])-1 for s in line.split()[1:]])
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
    near=np.exp(-((np.abs(x)-31)/19.6)**4-(y/15.4)**4)*smooth((-z-68)/14)
    q[:,0]+=(x-(30.8+male*.88)*np.sign(x))*near*(.191-.07*male)
    q[:,1]+=near*(y*(.157-.084*male)+.086*(np.abs(x)-30))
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
    hands=[glove(v) for v in raw[:2]]
    jx,palm=select(hands[0],lambda q:(q[:,1]<23)&(q[:,1]>-234)&(np.abs(q[:,0])<145)&(np.abs(q[:,2])<122))
    print('head and glove vertices',len(ix),len(jx))
    for h in hands:
        print('Glove range',h[jx].min(0).round(),h[jx].max(0).round())
    data=Path('assets/sg/portraits.mesh')
    with data.open('wb') as out:
        out.write(b'MH08')
        compact(out,ix,faces,heads,[rimU,rimD])
        compact(out,jx,palm,hands)
    print(data, data.stat().st_size)
if __name__=='__main__':
    main()
