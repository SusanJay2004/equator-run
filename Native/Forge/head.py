"""Equator cast atelier. Fit landmarks to the original MPFB head topology.
Topology and positions come from the project's CC0 source meshes.
All modelling operations use millimetres. Curves are sampled in 3D.
"""
from dataclasses import dataclass
from functools import lru_cache
import numpy as np
from scipy import sparse
from scipy.sparse.linalg import splu
from scipy.interpolate import PchipInterpolator, CubicSpline, RBFInterpolator
from scipy.spatial import cKDTree
from likeness import ROOT, OUT, track

def ss(a,b,x):
    y=np.clip((x-a)/(b-a),0,1)
    return y*y*(3.-2.*y)
def norm(v):
    return v/np.maximum(np.linalg.norm(v,axis=-1,keepdims=True),1e-10)
def normals(v,q):
    f=v[q]
    n=np.cross(f[:,2]-f[:,0],f[:,3]-f[:,1])
    s=np.zeros_like(v)
    for a in q.T:np.add.at(s,a,n)
    return norm(s)

@lru_cache
def cast():
    with (ROOT/'assets/sg/portraits.mesh').open('rb') as f:
        assert f.read(4)==b'ER05'
        def take(*size,signed=False):
            return np.frombuffer(f.read(int(np.prod(size))*2),dtype='<i2' if signed else '<u2').astype(int).reshape(size)
        def read():
            nv,nq,nr,nm=take(4)
            q=take(nq,4)
            rims=[take(take(1)[0]) for _ in range(nr)]
            p=take(nm,nv,3,signed=True)*.01
            return q,rims,p
        q,(U,D),p=read()
        read()
        uv=take(p.shape[1],2)/65535
        ao=take(*p.shape[:2])/65535
        assert not f.read()
    # The old eye patch skipped the subdivision edge on the medial
    # lower lid. Include its real vertex on each side before refinement.
    rims=[(u,np.insert(d,5,mid)) for (u,d),mid in zip(zip(np.split(U,2),np.split(D,2)),(1542,3661))]
    assert all(d[4] in (1428,3550) for u,d in rims)
    assert len(p)==4 and len(p[0])==4314 and (p[0,1710,1]==7)
    return p,q,rims,uv,ao

def mouth_loops(q):
    paths=[(467,464),(509,508),(468,465),(474,473),(520,521),(537,538),
           (554,555),(571,572),(588,589),(605,606),(622,623)]
    adj=[[] for _ in range(q.max()+1)]
    for t in q.tolist():
        for a in t:adj[a].append(t)
    rings=[]
    for start,j in paths:
        row=[start]
        while j!=start:
            k=row[-1]
            omit=set(v for face in adj[j] if k in face for v in face)
            row.append(j)
            j=next(t[(t.index(j)+1)%4] for t in adj[j] if t[(t.index(j)+1)%4] not in omit)
            if len(row)>38:raise ValueError('open mouth ring')
        assert len(row)==38
        rings.append(row)
    return np.array(rings)

def laplacian(q,count):
    edges=np.stack([q.ravel(),np.roll(q,-1,axis=1).ravel()],1)
    a=sparse.csr_matrix((np.ones(len(edges)),(edges[:,0],edges[:,1])),shape=(count,count))
    a=a.maximum(a.T)
    return sparse.diags(np.asarray(a.sum(axis=1)).ravel())-a

def smooth_field(q,goal,weight,damping=.001):
    lap=laplacian(q,len(goal))
    mat=lap.T@lap+.11*lap+sparse.diags(weight+damping)
    solver=splu(mat.tocsc())
    return solver.solve(goal*weight[:,None])

# Endocanthion to exocanthion. Hand-traced once on the four art references
# to distinguish the actual wet edge from eyeliner and the lash fringe.
LIDS=[
 ([(433,676),(425,665),(406,647),(380,633),(352,627),(325,630),(302,640),(278,651)],
  [(433,676),(412,676),(389,680),(361,683),(336,681),(312,674),(290,663),(278,651)],
  [(619,677),(631,659),(651,642),(674,631),(695,628),(727,631),(750,639),(772,651)],
  [(619,677),(641,675),(670,680),(694,683),(715,681),(739,674),(760,662),(772,651)]),
 ([(471,652),(456,640),(439,625),(416,617),(391,614),(366,617),(343,624),(322,638)],
  [(471,652),(451,650),(422,655),(395,658),(371,656),(352,651),(336,644),(322,638)],
  [(628,651),(646,634),(664,622),(690,614),(709,612),(732,615),(754,621),(778,636)],
  [(628,651),(649,648),(681,653),(704,655),(729,652),(746,649),(764,643),(778,636)]),
 ([(457,684),(443,671),(425,653),(405,645),(380,638),(351,641),(327,650),(308,663)],
  [(457,684),(441,683),(414,686),(385,689),(353,686),(332,679),(317,670),(308,663)],
  [(645,684),(663,668),(679,654),(701,644),(723,640),(750,644),(772,653),(798,665)],
  [(645,684),(668,685),(696,688),(718,691),(747,688),(768,683),(784,675),(798,665)]),
 ([(465,636),(452,621),(436,610),(419,601),(395,598),(374,600),(354,607),(337,620)],
  [(465,636),(449,635),(426,638),(405,642),(383,639),(366,635),(349,628),(337,620)],
  [(635,636),(648,622),(664,609),(682,602),(701,598),(723,600),(744,607),(765,621)],
  [(635,636),(649,634),(676,638),(701,641),(724,638),(742,633),(754,627),(765,621)])]

def hair_border(surface,index):
    """Signed vertical distance in millimetres from the growth line."""
    x,y,z=surface.T
    angle=np.arctan2(abs(x),6.-z)
    base=np.interp(angle,[0,.34,.64,.81,.906,1.026,1.083,1.134,1.177,1.216,1.32,1.48,1.683,1.831,1.914,2.13,2.5,3.142],
                      [171,172,169,164,154,148,135,109,102,107,127,132,130,119,86,65,57,53])
    region=ss(1.05,.46,angle)
    base+=region*([5.,0.,-1.9,1.2][index]+1.69*np.sin(x*.088))
    base+=np.sin(x*.157)*1.1+np.sin(z*.459)*.526
    return y-base

def ring_target(tr,path,raw):
    points=tr.mm(path)
    dist=np.r_[0,np.cumsum(np.linalg.norm(np.diff(points,axis=0),axis=1))]
    u=np.r_[0,np.cumsum(np.linalg.norm(np.diff(raw[:,:2],axis=0),axis=1))]
    return PchipInterpolator(dist/dist[-1],points)(u/u[-1])

@dataclass
class Head:
    v: np.ndarray
    q: np.ndarray
    rims: list
    neutral: np.ndarray
    goal: np.ndarray
    shapes: dict
    mouth: np.ndarray
    seal: np.ndarray
    throat: np.ndarray
    lip: np.ndarray
    ao: np.ndarray
    uv: np.ndarray

def facial_planes(vertices, tr):
    """Small residuals in millimetres. The third coordinate of a fitted
    landmark is lens dependent. Use local differences, scaled by iris
    distance within each sheet, never the absolute Z of a photograph.
    """
    i=tr.i
    crowd=hasattr(tr,'start')
    k=62.5/np.linalg.norm(tr.pix[473,:2]-tr.pix[468,:2])
    d=tr.pix[:,2]*k
    spread=abs(tr.pix[278,0]-tr.pix[48,0])*k
    width=abs(tr.pix[454,0]-tr.pix[234,0])*k
    profile=.61*(d[6]-d[4]-(18.35 if crowd else 15.))-.15*(spread-37.)
    slope=.38*(d[175]-d[13]-(11. if crowd else 16.))+.08*(width-140.)
    reach=np.clip(profile,-1.67,1.78)
    taper=np.clip(slope,-2.14,1.56)

    x,y,z=vertices.T.copy()
    side=np.abs(x)
    def bell(center,h,w,r):
        return np.exp(-((side-center)/w)**2-((y-h)/r)**2)
    front=ss(-32.,-67.,z)
    # Taper before the tear duct, lower lid, upper lip and ear.
    nose=bell(0.,y[294],10.46,12.1)*ss(109.,97.,y)*ss(57.,68.,y)
    nostril=bell(12.,y[294]-2.6,7.8,7.4)
    amount=(.61 if crowd else [.32,.46,1.39,1.21][i])-reach
    vertices[:,2]+=front*(nose*amount+nostril*amount*.306)
    # Round the turn beneath the cheekbone and widen the mandibular
    # return, without moving the lips or cutting into the neck.
    cheek=bell(43.,69.,19.,25.)*ss(100.,88.,y)*ss(21.,37.,side)
    jaw=bell(34.,37.,23.,27.)*ss(11.,28.,side)
    chin=bell(0.,19.,28.,15.)*ss(y[523]-5.,y[523]-16.,y)
    fullness=np.clip((width-139.)*.071,-.39,.53)
    lift=(1.48+fullness if crowd else [.87,1.27,2.08,1.74][i])
    arc=(.96+fullness if crowd else [.75,.86,1.95,1.37][i])
    envelope=ss(-20.,-49.,z)*ss(3.,17.,y)
    vertices[:,0]+=np.sign(x)*envelope*(.54*cheek*lift+jaw*arc)
    vertices[:,2]-=front*(lift*cheek+.72*arc*jaw)
    vertices[:,2]+=front*chin*((.78 if i==2 else .11)+taper)
    # Protect the scalp, larynx and nose bridge from all residuals.
    return vertices

@lru_cache
def sculpt(index,tr=None):
    p,q,rims,uv,cavity=cast()
    tr=tr or track(index)
    v=p[index]
    male=index%2
    # Unlike a projection onto a generic face, landmarks move actual
    # vertices. Full 3D anchors on the jaw, ear and neck bound the warp.
    pins={}
    def pin(j,target=None,z=None):
        destination=v[j].copy()
        if target is not None: destination[:2]=target
        if z is not None: destination[2]=z
        pins[int(j)]=destination
    for side,(up,lo) in enumerate(rims):
        for j,rim in enumerate((up,lo)):
            target=ring_target(tr,getattr(tr,'lids',LIDS[index])[2*side+j],v[rim])
            for idx,xy in zip(rim,target):pin(idx,xy)
    # The glabella, bridge, tip, lateral alar cartilage and columella.
    pin(132,tr.xy[168])
    pin(131,tr.xy[6]*.42+v[131,:2]*.58)
    pin(294,tr.xy[4],[-120.6,-123.4,-124.6,-124.1][index])
    pin(317,tr.xy[2]+[0,1.5])
    pin(343,tr.xy[2])
    for wing,nose,sign in [(319,48,1),(2510,278,-1)]:
        pin(wing,tr.xy[nose]+[-2.4*sign,-1.4])
    for k in (429,2618):
        pin(k,tr.xy[61 if k==429 else 291]+[-.44 if k==429 else .44,0])
    seam=.5*(tr.xy[13]+tr.xy[14])
    offset=[.24,.35,.32,.32][index]
    recess=[.6,1.6,5.5,.9][index]
    pin(520,seam+[0,offset],v[520,2]+recess)
    pin(523,seam-[0,offset],v[523,2]+recess)
    pin(466,tr.xy[0],v[466,2]+recess)
    pin(492,tr.xy[17],v[492,2]+recess)
    pin(1710,tr.xy[152])
    pin(1576,tr.xy[152]+[0,11.3+male*.5])
    # Keep the asymmetric jaw and zygomatic angles, with a soft return
    # at the mandibular hinge so the neck can turn inside the collar.
    x,y,z=v.T
    for sg,marks in ((1,(150,136,172,58,132,93,234,127)),(-1,(379,365,397,288,361,323,454,356))):
        for b in marks:
            xy=tr.xy[b]
            dist=np.hypot(xy[1]-y,np.maximum(abs(x-xy[0]),1)*.85)
            eligible=np.flatnonzero((z<-23)&(sg*x>27))
            j=eligible[np.argmin(dist[eligible])]
            target=v[j,:2]+(xy-v[j,:2])*.66
            pin(j,target)
    # Stationary scalp, ears and neck. Wide-spaced guard pins prevent
    # the face controls from distorting the hat & grooming attachment.
    guard=np.flatnonzero((z>5)|(y<1)|(y>172)|((abs(x)>69)&(z>-30)))
    boxes=np.floor(v[guard]/24).astype(int)
    for j in guard[np.unique(boxes,axis=0,return_index=True)[1]]:pin(j)
    ids=list(pins)
    goal=v.copy()
    goal[ids]=np.array(list(pins.values()))
    warp=RBFInterpolator(v[ids],goal[ids]-v[ids],smoothing=.61)
    dv=warp(v)
    dv*=ss(-.7,5,y)[:,None]*ss(15,-42,z)[:,None]*ss(200,155,y)[:,None]
    a=facial_planes(v+dv,tr)
    # Occlusion cavity around the lips and jaw rotation weights must
    # track topology. Opposing vertices are only 0.4 mm apart at rest.
    mouth=mouth_loops(q)
    x,y,z=a.T
    h=seam[1]
    reach=ss(10,-64,z)
    width=11+ss(17,44,abs(x))*18
    field=ss(h+width*.58,h-width,y)*(.33+.55*reach)
    inside=np.zeros_like(x)
    for layer,row in enumerate(mouth):
        j=np.minimum(np.arange(38),38-np.arange(38))
        edge=[0,.012,.041,.093,.156,.241,.357,.489,.61,.723,.837,.948,1,.953,.851,.704,.441,.197,.083,0]
        w=np.take(edge,j)
        jaw=np.where(j>12,.94,-.107)*(1-w)+w*.18
        power=.8 if layer==0 else 1 if layer<7 else .71 if layer<9 else .3
        field[row]=field[row]*(1-power)+power*jaw
        inside[row]=[0,.012,.072,.21,.49,.78,1,1,1,1,1][layer]
    shapes={}
    shapes['Open']=np.stack([np.zeros_like(y),-9.05*field,field*(1.71+ss(60,0,y)*2.7)],1)
    # Smile pulls up the modiolus, raises cheek tissue and ever so
    # slightly closes the lower eyelid.
    corner=np.exp(-((abs(x)-24)/14)**2-((y-h)/12.8)**2)*reach
    cheek=np.exp(-((abs(x)-38)/21.5)**2-((y-77)/24)**2)*reach
    low=np.exp(-((abs(x)-32)/18)**4-((y-105)/5.8)**2)*reach
    # Contract the cheek diagonally towards the zygomatic arch. The
    # nasolabial fold and dimples are shallow displacements in millimetres.
    line=(abs(x)-26.1+(y-h-6.)*.408)
    fold=np.exp(-(line/3.89)**2-((y-h-16.)/14.)**2)*reach
    dimple=np.exp(-((abs(x)-30.)/5.)**2-((y-h-5.)/6.)**2)*reach
    lift=low*1.113
    shapes['Smile']=np.stack([np.sign(x)*(corner*2.94+cheek*.688),corner*4.11+cheek*2.588+lift,
                         corner*.82-cheek*1.749+fold*.711+dimple*.888],1)
    brow=np.exp(-((abs(x)-28)/22)**4-((y-131)/9.)**2)*reach
    shapes['Focus']=np.stack([-np.sign(x)*brow*1.26,-1.43*brow-.42*cheek,-brow*.58],1)
    # Lid travel is tangential to the eye, not a scale of the whole
    # socket. Diffuse the constrained margin displacement over its loops.
    move=np.zeros_like(a)
    fac=np.zeros_like(x)
    for up,lo in rims:
        side=np.sign(x[up[0]])
        for rim,other,frac in ((up,lo,.834),(lo,up,.166)):
            xg=side*x[other]
            order=np.argsort(xg)
            stop=PchipInterpolator(xg[order],a[other[order],1:])(np.clip(side*x[rim],xg.min(),xg.max()))
            move[rim,1:]=frac*(stop-a[rim,1:])
            move[rim,2]-=np.abs(move[rim,1])*(.068 if frac>.5 else .34)
            fac[rim]=65.
    inv=ss(11,19,abs(y-113))+ss(16,23,abs(abs(x)-31))+ss(-72,-59,z)
    blink=smooth_field(q,move,fac,.011+inv*1.5)
    shapes['Blink']=blink*1.043
    lip=ss(1.3,.79,np.hypot((x-seam[0])/(21+male*3),(y-h+1.6)/(9.6-.7*male)))*ss(-84,-99,z)
    seal=a[[472,473,520,474,473]]-a[[488,487,523,493,487]]
    return Head(a,q,rims,v,goal,shapes,mouth,seal,inside,lip,cavity[index],uv)

@lru_cache
def templates(level):
    # One sparse Catmull-Clark stencil for every topology. The same
    # stencil deforms the neutral head, all corrective shapes and UVs.
    if not level:
        p,q,rims,_,_=cast()
        return sparse.eye(p.shape[1],format='csr'),q,rims
    old,q,rims=templates(level-1)
    n=old.shape[0]
    nf=len(q)
    pairs=np.stack([q.ravel(),np.roll(q,-1,axis=1).ravel()],1)
    keys=np.minimum(pairs[:,0],pairs[:,1])*n+np.maximum(pairs[:,0],pairs[:,1])
    distinct,i,counts=np.unique(keys,return_inverse=True,return_counts=True)
    ne=len(distinct)
    a,b=distinct//n,distinct%n
    edge_vertex=sparse.csr_matrix((np.ones(2*ne),(np.tile(np.arange(ne),2),np.r_[a,b])),shape=(ne,n))
    face_vertex=sparse.csr_matrix((np.ones(4*nf),(np.repeat(np.arange(nf),4),q.ravel())),shape=(nf,n))
    edge_face=sparse.csr_matrix((np.ones(4*nf),(i,np.repeat(np.arange(nf),4))),shape=(ne,nf))
    ne_v=edge_vertex.T@np.ones(ne)
    nf_v=face_vertex.T@np.ones(nf)
    weight=np.where((ne_v==nf_v)&(ne_v>1),1./np.maximum(ne_v,1.),0.)
    fc=.25*face_vertex
    inner=(counts==2).astype(float)
    ed=sparse.diags(.5-.25*inner)@edge_vertex+sparse.diags(.25*inner)@edge_face@fc
    vert=sparse.diags(1.-3*weight)+sparse.diags(weight**2)@(edge_vertex.T@edge_vertex+face_vertex.T@fc)
    combined=(sparse.vstack((vert,fc,ed),format='csr')@old).tocsr()
    assert abs((combined@np.ones(old.shape[1]))-1).max()<1e-7
    ring=n+nf+i.reshape(nf,4)
    fq=np.stack([q.ravel(),ring.ravel(),n+np.repeat(np.arange(nf),4),np.roll(ring,1,axis=1).ravel()],1)
    def expand(s):
        key=np.minimum(s[:-1],s[1:])*n+np.maximum(s[:-1],s[1:])
        k=np.searchsorted(distinct,key)
        if not np.all(distinct[k]==key):raise ValueError('unbound canthus')
        path=np.empty(2*len(s)-1,dtype=int)
        path[::2]=s
        path[1::2]=k+n+nf
        return path
    return combined,fq,[(expand(u),expand(d)) for u,d in rims]

def finish(raw,level=2):
    stencil,q,rims=templates(level)
    v=stencil@raw.v
    shapes={k:stencil@val for k,val in raw.shapes.items()}
    # Solving only on the coarse cage leaves a hairline of white after
    # subdivision. Project the two final margins onto one contact curve.
    blink=shapes['Blink']
    closed=v+blink
    for up,lo in rims:
        a,b=aperture(closed,up,lo,111)
        seam=a*.46+b*.54
        sign=np.sign(seam[-1,0]-seam[0,0])
        sx=np.maximum.accumulate(sign*seam[:,0])+np.linspace(0,.0001,len(seam))
        sample=PchipInterpolator(sx,seam[:,1:])
        for rim,shift in [(up,-1),(lo,1)]:
            clip=np.clip(sign*closed[rim,0],sx[0],sx[-1])
            dist=sample(clip)-closed[rim,1:]
            power=ss(0.,.78,np.minimum(clip-sx[0],sx[-1]-clip))[:,None]
            blink[rim,1:]+=(dist+np.array([.011,.031])*shift)*power
    return Head(v,q,rims,stencil@raw.neutral,stencil@raw.goal,
                shapes,raw.mouth,raw.seal,
                stencil@raw.throat,stencil@raw.lip,stencil@raw.ao,stencil@raw.uv)

def aperture(p,up,lo,num=73):
    # Use the same projected abscissa for upper and lower rows. Closely
    # spaced corners remain stable on the blink shape and along the roll.
    v=np.linspace(0,1,num)
    xref=p[up[0],0]+(p[up[-1],0]-p[up[0],0])*v
    def curve(rim):
        eye=p[rim]
        # Parametric instead of sorting: z can wrap behind the outer
        # corner and create two ordinates near the lateral canthus.
        dist=np.r_[0.,np.cumsum(np.maximum(np.linalg.norm(np.diff(eye,axis=0),axis=1),.00001))]
        u=dist/dist[-1]
        sign=np.sign(eye[-1,0]-eye[0,0])
        k=np.maximum.accumulate(sign*eye[:,0])+.002*u
        t=np.interp(sign*xref,k,u)
        t[0]=0;t[-1]=1
        return CubicSpline(u,eye)(t)
    return curve(up),curve(lo)
