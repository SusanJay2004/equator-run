"""Anatomical eye surfaces, wet margin, radial lashes, brows and teeth."""
import sys
from functools import lru_cache
import numpy as np
from scipy.spatial import cKDTree
from scipy.interpolate import CubicSpline
from head import sculpt, finish, aperture, normals, norm, ss, hair_border
from likeness import OUT,NAMES,track
from atelier import Rig

def grid(r,c,closed=False):
    idx=np.arange(r*c).reshape(r,c)
    a=idx[:-1]
    b=np.roll(a,-1,axis=1)
    if not closed:a=a[:,:-1];b=b[:,:-1]
    return np.stack([a,b,b+c,a+c],axis=-1).reshape(-1,4)
def tile(x,count):
    return np.broadcast_to(x,(count,len(x)))

def mask_skin(head,index,rig,tr=None):
    tr=tr or track(index)
    p=head.v
    x,y,z=p.T
    projection=tr.uv(p)
    # Fade into isotropic neck and temple pigmentation before the
    # frontal surface turns towards the back of the skull.
    front=ss(-30,-70,z)*ss(5.8,14.,y)*ss(191,169,y)
    for sg,marks in ((1,(152,148,176,149,150,136,172,58,132,93,234,127,162,21,54,103,67)),
                     (-1,(152,377,400,378,379,365,397,288,361,323,454,356,389,251,284,332,297))):
        contour=tr.xy[list(marks)]
        dist=np.interp(y,contour[:,1],contour[:,0])*sg
        limit=np.where(y<145.,dist,np.maximum(64.,dist))
        front*=ss(1.,9.,limit-sg*x)
    front*=ss(74,61,np.abs(x))
    front*=ss(0.,.023,projection[:,0])*ss(1.,.977,projection[:,0])
    # Distinct masks for occlusion, vermilion, mouth interior and the
    # transition from capillary colour on the cheek to ear cartilage.
    origin=getattr(tr,'start',np.zeros(2))
    size=getattr(tr,'extent',1.)
    uv=np.clip(projection,origin+.005,origin+size-.005)
    uv2=head.uv
    # Vertex alpha is quantised. Keep the scalp shadow in the signed
    # half of the lip UV to preserve the soft taper at the hairline.
    growth=0.
    if not hasattr(tr,'start'):
        growth=ss(.38,26.,hair_border(p,index))*ss(83.,73.,abs(x))
    uv3=np.stack([z,head.lip-growth],1)
    dye=np.stack([front,head.ao,head.throat,ss(65,74,abs(x))],1)
    rig.add('Skin',p,head.q,normals(p,head.q),[uv,p[:,:2],uv2,uv3],dye,head.shapes)
    return front

def curve_band(up,lo,t,y):
    top=CubicSpline(np.linspace(0,1,len(up)),up)(t)
    base=CubicSpline(np.linspace(0,1,len(lo)),lo)(t)
    return top*y[...,None]+base*(1-y[...,None])

def make_eye(index,rig,head,side,small=False):
    u,d=head.rims[side]
    sign=1-2*side
    rows,cols=(12,31) if small else (27,81)
    a,b=aperture(head.v,u,d,cols)
    # Sample the deformed surface at the original material abscissae.
    row=np.linspace(0,1,rows)
    col=np.linspace(0,1,cols)
    def lens(up,lo,shut):
        p=up[None,:,:]*row[:,None,None]+lo[None,:,:]*(1.-row[:,None,None])
        h=np.sin(np.pi*col)[None,:]
        arch=np.sin(np.pi*row)[:,None]
        # The aqueous bulge and the exposed sclera form one continuous
        # surface. Retract under the lid on closure, preserving both rims.
        p[:,:,2]-=(.135+1.54*arch*h**.63)*(1.-shut)
        p[:,:,2]+=(.51+.42*arch)*shut
        return p.reshape(-1,3)
    rest=lens(a,b,0)
    shapes={}
    for key,delta in head.shapes.items():
        expr=aperture(head.v+delta,u,d,cols)
        shapes[key]=lens(*expr,float(key=='Blink'))-rest
    f=grid(rows,cols)
    if sign>0:f=f[:,::-1]
    ns=normals(rest,f)
    bad=(ns[:,2]>-.16)
    ns[bad]=norm(rest[bad]-np.array([31.*sign,112.,-79.]))
    tx,ty=np.meshgrid(col,row)
    domain=np.stack([tx.ravel(),ty.ravel()],1)
    gaze=rest[:,:2]-[sign*(30.85+.79*(index%2)),112.88]
    iris=[[.29,.175,.112],[.355,.204,.119],[.473,.341,.156],[.236,.139,.08]][index]
    rig.add('Cornea',rest,f,ns,[gaze,domain,tile([index,sign],len(rest))],iris+[1],shapes)
    return a,b

def shafts(rig,centres,radii,dye,material,shapes=None,sides=4):
    # Parallel ribs for a bundle of tapered, curved fibres.
    m,k=centres.shape[:2]
    axis=norm(np.gradient(centres,axis=1))
    first=norm(np.cross(axis,np.array([0.,0.,1.])))
    bad=np.linalg.norm(first,axis=2)<.17
    first[bad]=[1.,0.,0.]
    second=np.cross(axis,first)
    theta=np.arange(sides)*2*np.pi/sides
    n=first[:,:,None,:]*np.cos(theta)[None,None,:,None]+second[:,:,None,:]*np.sin(theta)[None,None,:,None]
    p=centres[:,:,None,:]+n*np.asarray(radii)[:,:,None,None]
    q=(grid(k,sides,True)[None,:,:]+np.arange(m)[:,None,None]*(k*sides)).reshape(-1,4)
    uv=np.broadcast_to(np.stack(np.meshgrid(np.linspace(0,1,sides),np.linspace(0,1,k)),2),(m,k,sides,2))
    tags=tile([0,material],p.size//3)
    colour=np.repeat(dye,k*sides,axis=0)
    displacements={key:np.repeat(val.reshape(-1,3),sides,axis=0) for key,val in (shapes or {}).items()}
    rig.add('Feature',p.reshape(-1,3),q,n.reshape(-1,3),[uv.reshape(-1,2),tags],colour,displacements)

def lashes(index,rig,head,side,curves,small=False):
    rng=np.random.default_rng(863+index*71+side*31)
    sign=1-2*side
    male=index%2
    u,d=head.rims[side]
    expr={key:aperture(head.v+delta,u,d,len(curves[0])) for key,delta in head.shapes.items()}
    for row,rest in enumerate(curves):
        t=np.linspace(0,1,len(rest))
        cast={key:obj[row]-rest for key,obj in expr.items()}
        root=rest.copy()
        root+=np.array([0,.17,-.205]) if not row else np.array([0,-.03,-.215])
        width=[.28 if male else .36,.22][row]*(.08+.92*np.sin(t*np.pi)**.66)
        shifts={key:v[None,:] for key,v in cast.items()}
        dye=np.array([[.153,.082,.078,1.]]) if not row else np.array([[.72,.409,.351,1.]])
        shafts(rig,root[None,:],width[None,:],dye,row,shifts,7)
        count=(85 if not male else 64) if not row else 42
        if small: count=17 if not row else 6
        a=np.linspace(.094,.972,count)+rng.uniform(-.004,.004,count)
        base=CubicSpline(t,root)(a)
        kk=6
        w=np.linspace(0.,1.,kk)[None,:]
        rand=rng.uniform(.72,1.14,(count,1))
        length=rand*(.73+np.sin(a[:,None]*2.3)*.38)
        offset=np.empty((count,kk,3))
        offset[:,:,0]=(a[:,None]-.388+rng.uniform(-.133,.111,(count,1)))*w*(5.2 if not row else 2.86)*sign
        offset[:,:,1]=np.where(row,-.28-2.26*w,-.27*np.sin(w*np.pi)+4.27*w*w+.09)
        offset[:,:,2]=np.where(row,-1.27*w,-5.12*(1.-(1.-w)**1.57))
        offset*=length[:,:,None]*(.81 if male else 1.)
        path=base[:,None,:]+offset
        radius=(.067 if row else (.081 if male else .095))*(1.-.96*w**1.4)*rand
        grey=rng.uniform(.74,1.31,(count,1))
        tint=grey*np.array([.166,.11,.107])*(1.46 if row else 1.)
        dye=np.column_stack([tint,np.ones(count)])
        mot={}
        for key,v in cast.items():
            shift=CubicSpline(t,v)(a)
            delta=np.repeat(shift[:,None,:],kk,axis=1)
            if key=='Blink' and not row:
                delta[:,:,1]-=offset[:,:,1]*1.30
                delta[:,:,2]-=np.maximum(offset[:,:,1],0.)*.18
            mot[key]=delta
        shafts(rig,path,radius,dye,2,mot,4)

# Brow ridge centreline drawn on the source references. New fibres
# emerge from the sculpted skin and keep the projected fine root detail.
BROW=[
 ([(454,572),(403,554),(320,536),(255,539),(210,558)],[(594,572),(648,552),(713,539),(783,535),(831,558)]),
 ([(492,582),(434,566),(362,553),(301,550),(250,567)],[(611,581),(668,563),(750,547),(799,543),(844,565)]),
 ([(483,599),(425,575),(349,551),(282,548),(238,569)],[(616,598),(673,572),(748,551),(806,545),(847,572)]),
 ([(494,564),(437,550),(371,539),(316,534),(273,551)],[(604,565),(657,551),(737,539),(773,537),(820,552)])]

def brows(index,rig,head):
    x,y,z=head.v.T
    area=np.where((z<-52)&(y>108)&(y<155)&(abs(x)<69))[0]
    cloud=head.v[area]
    tree=cKDTree(cloud[:,:2])
    rng=np.random.default_rng(1156+index)
    tr=track(index)
    for side,knots in enumerate(BROW[index]):
        count=494 if index%2 else 379
        base=rng.uniform(.01,.967,count)[:,None]
        u=np.linspace(0,1,5)[None,:]
        h=rng.uniform(-.9,.67,count)[:,None]
        path=base+u*(.079+.008*(index%2)+rng.normal(0,.018,(count,1)))*(.34+ss(.0,.26,base)*.78)
        pos=CubicSpline(np.linspace(0,1,len(knots)),tr.mm(knots))(path)
        span=(4.12+1.26*(index%2))*(.52+.48*ss(-.1,.18,path))*(1-.98*path**3)
        pos[:,:,1]+=span*(h+(ss(.39,-.04,base)*.79+.125)*u)+np.sin(np.pi*u)*.407
        d,j=tree.query(pos.reshape(-1,2),k=8)
        weight=1./(.09+d**2.8)
        weight/=weight.sum(1,keepdims=True)
        loc=cloud[j]
        avg=(loc*weight[:,:,None]).sum(1)
        n=(normals(head.v,head.q)[area[j]]*weight[:,:,None]).sum(1)
        diff=pos.reshape(-1,2)-avg[:,:2]
        projected=avg[:,2]-(diff*n[:,:2]).sum(1)/np.minimum(n[:,2],-.19)
        depth=projected.reshape(count,5)-.06-.36*np.sin(np.pi*u*.83)+.15*(1.-u)**4
        centre=np.dstack([pos,depth])
        radius=rng.uniform(.024,.063,(count,1))*(1-.91*u*u)
        c=rng.uniform(.67,1.58,(count,1))*np.array([.182,.135,.119])
        dye=np.column_stack([c,np.ones(count)])
        shifts={key:(delta[area[j]]*weight[:,:,None]).sum(1).reshape(count,5,3) for key,delta in head.shapes.items()}
        shafts(rig,centre,radius,dye,3,shifts,3)

def teeth(index,rig,head,small=False):
    rows,columns=(7,10) if small else (17,28)
    pos=head.v[520]
    def spow(x,power=.562):return np.sign(x)*np.abs(x)**power
    v,t=np.meshgrid(np.linspace(-np.pi/2,np.pi/2,rows),np.arange(columns)*2*np.pi/columns,indexing='ij')
    vert=spow(np.sin(v),.764)
    flat=spow(np.cos(v),.218)
    # A flatter incisal edge, rounded distal corner and gentle lingual
    # taper. V is zero at the edge on both arches.
    for lower in [0,1]:
        for sign in [-1,1]:
            for k,(cx,w) in enumerate([(4.08,4.139),(11.48,3.389),(18.03,3.317),(23.23,2.063)]):
                # Broad contacts between the central incisors taper to a
                # smaller contact on the lateral and the canine. Keep the
                # incisal embrasures open when the smile widens.
                edge=spow(np.cos(t),.449+.032*k)*flat
                taper=1.-.076*(.5+.5*vert)**4
                dx=w*edge*taper
                x=(cx+dx)*sign*(1.-lower*.114)
                corner=np.maximum(0.,edge)**2*(.265+.17*k)
                canine=1.27*abs(edge)**1.43 if k==2 else 0.
                asym=np.sin((index+1)*3.11+sign*(k+1)*1.7)
                tip=[-3.263,-2.534,-3.029,-2.361][k]+.207*asym
                if lower:tip=-tip-1.41
                y=(1.-2.*lower)*(tip+(1.+vert)*(5.86-.64*lower)+(.92-.92*vert)*(corner+canine)*.5+.081*edge*asym)
                z=5.64+2.31*flat*spow(np.sin(t),.505)+.0154*x*x+.129*asym+2.32*lower+.263*vert
                z+=.154*edge*asym+.107*np.cos(2.36*np.pi*edge)*np.exp(-((vert+.18)/.71)**2)
                p=np.stack([x,y,z],axis=-1).reshape(-1,3)+pos
                q=grid(rows,columns,True)
                if sign*(1-2*lower)>0:q=q[:,::-1]
                bright=(1.-.084*k)*(1.-.328*lower)
                dye=[.858*bright,.795*bright,.716*bright,1]
                shifts={'Open':tile([0,-5.92,2.19],len(p))} if lower else {}
                shape=np.stack([.5+.5*edge,.5+.5*vert],-1).reshape(-1,2)
                rig.add('Feature',p,q,normals(p,q),[shape,tile([k,4],len(p))],dye,shapes=shifts)
    # Cap the back of the oral cavity beyond the canines, never in
    # front of them. Lower arch and tongue follow separate trajectories.
    def tissue(offset,spread,slot,dye,tip=0.):
        xyz=np.stack([np.cos(t)*np.cos(v),np.sin(v),np.sin(t)*np.cos(v)],axis=-1).reshape(-1,3)
        p=pos+offset+xyz*spread
        steps={}
        if tip:
            p[:,1]-=.8*np.exp(-(p[:,0]/2.26)**2)*np.maximum(.0,xyz[:,1])
            steps['Open']=np.stack([xyz[:,0]*.12,-5.66-.639*xyz[:,2],1.84+tip*xyz[:,2]],axis=1)
        q=grid(rows,columns,True)[:,::-1]
        rig.add('Feature',p,q,normals(p,q),[xyz[:,[0,2]],tile([0,slot],len(p))],dye,shapes=steps)
    tissue([0,-2,31],[39,21,13],5,[.22,.062,.075,1.])
    tissue([0,-6.63,24],[18,6.69,13.25],6,[.562,.236,.247,1.],1.23)

def build(index,level=2):
    from performance import articulate
    raw=articulate(sculpt(index))
    head=finish(raw,level)
    rig=Rig('Head'+NAMES[index],shapes=head.shapes.keys())
    mask_skin(head,index,rig)
    for side in range(2):
        curves=make_eye(index,rig,head,side)
        lashes(index,rig,head,side,curves)
    brows(index,rig,head)
    teeth(index,rig,head)
    return rig

if __name__=='__main__':
    for i in range(4):
        if len(sys.argv)>1 and NAMES[i] not in sys.argv:continue
        build(i).save()
