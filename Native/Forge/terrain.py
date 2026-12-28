"""Cut the Singapore survey mesh against the actual water polygons.

The datum and diagonal spacing match the grade solver. Interior rows share
vertices. A constrained triangulation fits the narrow marina basins, islets
and street tunnels without turning the whole relief into a dense voxel grid.
"""
import struct
import gzip
import json
from math import floor
from collections import defaultdict
import numpy as np
import shapely as sh
from geo import WORK, VERTEX, Volume, parcel

data = gzip.decompress(open("assets/relief.sgh","rb").read())
_, width, height, stride, x0, z0 = struct.unpack_from("<IHHHhh",data)
heightmap = np.frombuffer(data,dtype="<u2",offset=14).reshape((height,width)).astype("f8")/32
cover = np.memmap(WORK/"parks.raw", mode="r", dtype="u1", shape=(111,66,129,129))
side = 512
spacing = 8
n = side//spacing


def height_at(x,z):
    i=(x-x0)/stride
    j=(z-z0)/stride
    a=np.clip(i.astype("i4"),0,width-2)
    b=np.clip(j.astype("i4"),0,height-2)
    s=i-a
    t=j-b
    out=(heightmap[b,a]*(1-s)+heightmap[b,a+1]*s)*(1-t)
    out+=(heightmap[b+1,a]*(1-s)+heightmap[b+1,a+1]*s)*t
    return np.where((i<0)|(j<0)|(i>=width-1)|(j>=height-1),0,out)


def normals(x,z):
    v=np.stack((height_at(x-5,z)-height_at(x+5,z),np.full(len(x),10),height_at(x,z-5)-height_at(x,z+5)),axis=-1)
    return np.rint(127*v/np.maximum(np.linalg.norm(v,axis=1,keepdims=True),1e-12)).astype("i1")


def polygons(g):
    if g.is_empty:
        return
    if g.geom_type=="Polygon":
        yield g
    elif g.geom_type in ("MultiPolygon","GeometryCollection"):
        for p in g.geoms:
            yield from polygons(p)


def topography():
    src=json.loads((WORK/"shores.json").read_text())
    land, holes = [], []
    for area in src["field"]:
        rings=[np.asarray(q,dtype="f8").reshape(-1,2) for q in area["rings"] if len(q)>5]
        if not rings: continue
        poly=sh.Polygon(rings[0],rings[1:])
        target=land if not area["kind"] else holes
        target.extend(polygons(poly if poly.is_valid else sh.make_valid(poly)))
    holes.append(sh.Polygon([(279.44,-99.83),(295,-105.91),(302,-94),(297,-68),(285.37,-68)]))
    for q in src["cuts"]:
        lane=sh.LineString([(q['x'],q['z']),(q['tx'],q['tz'])])
        holes.append(lane.buffer((q["w"]+.27)*.5,quad_segs=4))
    earth=sh.union_all(land,grid_size=.001)
    earth=sh.difference(earth,sh.union_all(holes,grid_size=.001),grid_size=.001)
    sh.prepare(earth)
    print("Land",earth.geom_type,round(earth.area/1e6,3),"km2",len(src["cuts"]),"ramps",flush=True)
    return earth


gx,gz=np.meshgrid(np.arange(n+1)*spacing,np.arange(n+1)*spacing)
regular=np.stack((gx.ravel(),gz.ravel()),axis=1)
low=regular[:-n-1].reshape(n,n+1,2)[:,:-1].reshape(-1,2)
j=np.arange((n+1)*(n+1)).reshape(n+1,n+1)[:-1,:-1].ravel()
# Negative winding in the X/Z plane means a positive up normal.
base=np.stack((j,j+n+1,j+1,j+n+1,j+n+2,j+1),axis=1)


def skin(earth,i,k):
    x=i*side; z=k*side
    square=sh.box(x,z,x+side,z+side)
    if not sh.intersects(earth,square):
        return None
    local=regular+[x,z]
    if sh.contains_properly(earth,square):
        tri=base.reshape(-1)
    else:
        part=sh.clip_by_rect(earth,x-1,z-1,x+side+1,z+side+1)
        if not part.is_valid: part=sh.make_valid(part)
        sh.prepare(part)
        u,v=(low+[x,z]).T
        zones=sh.box(u,v,u+spacing,v+spacing)
        full=sh.contains(part,zones)
        tri=base[full].ravel()
        cross=(~full)&sh.intersects(part,zones)
        if cross.any():
            pieces=sh.intersection(zones[cross],part,grid_size=.001)
            detail=sh.get_parts(sh.constrained_delaunay_triangles(pieces))
            if len(detail):
                uv=sh.get_coordinates(detail).reshape(-1,4,2)[:,:3,:].copy()
                e=uv[:,1]-uv[:,0]
                d=uv[:,2]-uv[:,0]
                signed=e[:,0]*d[:,1]-e[:,1]*d[:,0]
                uv[signed>0]=uv[signed>0,::-1]
                extra=uv[np.abs(signed)>1.e-6].reshape(-1,2)
                tri=np.concatenate([tri,len(local)+np.arange(len(extra))])
                local=np.concatenate([local,extra],axis=0)
        if not len(tri): return None
        used,tri=np.unique(tri,return_inverse=True)
        local=local[used]
    px,pz=local.T
    stamp=cover[i+55,k+41]
    a=np.rint((px-x)/4).astype(int).clip(0,128)
    b=np.rint((pz-z)/4).astype(int).clip(0,128)
    profile=stamp[b,a]
    vertex=np.zeros(len(px),VERTEX)
    vertex['p'][:,0]=px
    vertex['p'][:,1]=height_at(px,pz)-.011
    vertex['p'][:,2]=pz
    vertex['n']=normals(px,pz)
    vertex['uv']=local
    vertex['tint'][:,0]=255
    vertex['tint'][:,1]=profile
    vertex['layer']=5
    return vertex,tri

def tideline(edges):
    # Shared line segment endpoints seal the top surface against the water.
    span=edges[:,1,:2]-edges[:,0,:2]
    length=np.linalg.norm(span,axis=1)
    steps=np.maximum(1,np.ceil(length/5.7).astype(int))
    segment=np.repeat(np.arange(len(edges)),steps)
    sub=np.arange(len(segment))-np.repeat(np.cumsum(steps)-steps,steps)
    t=((sub[:,None]+np.arange(2)[None,:])/steps[segment,None]).reshape(-1)
    s=np.repeat(segment,2)
    line=edges[s,0]*(1-t[:,None])+edges[s,1]*t[:,None]
    x,z,u,v,sand=line.T
    rise=height_at(x,z)+.018
    shift=.062+3.74*sand
    out=np.zeros((len(x),4),VERTEX)
    out["layer"]=5
    out["s"]=1
    out["tint"][:,:,0]=255
    out["tint"][:,:,1]=np.rint(sand[:,None]*255)
    nor=np.stack([u,.044+sand*2.67,v],axis=1)
    out["n"][:]=np.rint(nor/np.maximum(.00001,np.linalg.norm(nor,axis=1)[:,None])*127)[:,None,:]
    for col, (gap,y) in enumerate([(-.29,rise-.32),(0,rise),(shift,np.full(len(x),-1.4)),(1.065*shift,np.minimum(-4.37,rise-3.25))]):
        out["p"][:,col,0]=x+u*gap
        out["p"][:,col,1]=y
        out["p"][:,col,2]=z+v*gap
        out["uv"][:,col,0]=t*length[s]
        out["uv"][:,col,1]=y
    ids=(np.arange(len(segment))[:,None,None]*8+np.arange(3)[None,:,None]+np.array([0,4,5,0,5,1])[None,None,:])
    return out.ravel(),ids.ravel()


def build():
    edges=defaultdict(list)
    for e in json.loads((WORK/"banks.json").read_text()):
        edges[(floor((e[0]+e[5])/1024),floor((e[1]+e[6])/1024))].append(e)
    island=topography()
    file=Volume("ground")
    count=0
    for k in range(-41,25):
        for i in range(-55,56):
            mesh=skin(island,i,k)
            if (i,k) in edges:
                coast=tideline(np.array(edges[i,k]).reshape(-1,2,5))
                if mesh is not None:
                    mesh=(np.concatenate((mesh[0],coast[0])),np.concatenate((mesh[1],len(mesh[0])+coast[1])))
                else:
                    mesh=coast
            if mesh is None: continue
            count+=len(mesh[1])//3
            file.add((i+.5)*side,(k+.5)*side,[1610,2420,3420,4950],parcel(*mesh))
        if k%8==0: print(k,count,"triangles",len(file.rows),"cells",flush=True)
    file.close()
    print("Relief ready",count,"triangles",len(file.rows),"tiles",flush=True)


if __name__=="__main__":
    build()
