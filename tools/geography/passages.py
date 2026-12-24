"""Cut drivable podiums from the SG40 vector data, © OSM contributors.
Run node --import tsx tools/sg/ceilings.ts first. Dimensions in decimetres.
Both the original buildings and the public derived database are ODbL 1.0.
"""
from pathlib import Path
import gzip,json,collections,math,hashlib,time
import shapely as sh
from shapely.geometry import Polygon,LineString,box
import numpy as np

def rings(v):
    return list(zip(v[0::2],v[1::2]))
def vector(p):
    return [round(v) for xy in list(p.coords)[:-1] for v in xy]
def outlines(v):
    if v.is_empty:return
    if v.geom_type=='Polygon':
        yield v
    elif v.geom_type in ('MultiPolygon','GeometryCollection'):
        for p in v.geoms:yield from outlines(p)
def shapes(data):
    for line in data:
        a=json.loads(line)
        if a[0]==1:
            yield a
            break
        _,j,i,y,b,h,rs=a
        g=Polygon(rings(rs[0]),[rings(q) for q in rs[1:]])
        if not g.is_valid:g=sh.buffer(g,0)
        yield [0,j,i,y,b,h,g]

def run():
    t=time.time()
    f=open('output/sg2070/civil.jsonl','rt',encoding='ascii')
    src=[];build=[]
    for row in shapes(f):
        if row[0]:
            first=row
            break
        src.append(row);build.append(row[-1])
    blocks=np.asarray(build,dtype=object)
    trees=sh.STRtree(blocks)
    print('Building spatial index',len(build),round(time.time()-t,1),flush=True)
    import itertools
    cuts=collections.defaultdict(list)
    for row in itertools.chain([first],map(json.loads,f)):
        _,kind,width,flags,index,v=row
        c=width*.5
        link=bool(flags&32)
        over=bool(flags&16)
        # A mapped curb, not a parked vehicle, defines the arcade width.
        margin=c+(7 if link else 2 if kind<4 else 1)
        path=list(zip(v[0::3],v[1::3]))
        levels=v[2::3]
        way=LineString(path)
        hits=trees.query(way,predicate='dwithin',distance=max(c-1,9))
        if not len(hits):continue
        lift=(51 if link or kind<2 else 46 if kind<5 else 37)
        for n in hits:
            block=build[n]
            _,j,i,y,b,h,_=src[n]
            if b and b>max(levels)-y+lift+1:continue
            if min(levels)>y+h+6 and over and kind!=5:continue
            # A driveway stopping at a front door should not make every
            # house a colonnade. Cut if traffic crosses the footprint.
            minor=kind==5 and not (link or over)
            if minor and block.distance(way)>max(4,c-4):continue
            left,low,right,top=block.bounds
            strip=[]
            clearance=-999
            for k,(p,q) in enumerate(zip(path,path[1:])):
                if min(p[0],q[0])>right+margin or max(p[0],q[0])<left-margin:continue
                if min(p[1],q[1])>top+margin or max(p[1],q[1])<low-margin:continue
                seg=LineString((p,q))
                if block.distance(seg)>margin:continue
                alt=max(levels[k],levels[k+1])-y
                if b and b>alt+lift or link and alt+lift< -32:continue
                strip.append(seg)
                clearance=max(clearance,alt+lift+2)
            if not strip:continue
            area=way.buffer(margin,quad_segs=4,join_style='round')
            if area.intersection(block).area<(91 if minor else 26):continue
            cuts[n].append((area,max(8,clearance),kind,index))
    print('Touched',len(cuts),round(time.time()-t,1),flush=True)
    records=[]
    audit=collections.Counter()
    largest=[]
    for n in sorted(cuts):
        entry=cuts[n]
        _,j,i,y,b,h,g=src[n]
        c=max(v[1] for v in entry)
        base=max(c,28)
        top=max(base+7,h)
        void=sh.union_all([w[0] for w in entry])
        piece=sh.difference(g,void)
        if piece.area<1:base=max(base,h-12 if h<=base+22 else 0)
        segments=[]
        for q in outlines(sh.set_precision(piece.simplify(.74),1)):
            if q.area<265 or q.buffer(-3).is_empty:continue
            segments.append([vector(q.exterior),*[vector(v) for v in q.interiors]])
        audit[min(w[2] for w in entry)]+=1
        records.append([j,i,base,top,segments])
        if i in (739506831,719635727):print(i,base,top,len(segments),round(g.area*.01),flush=True)
        if base-b>100:largest.append((i,base,b,h))
    print('Passages',len(records),'pieces',sum(len(x[4]) for x in records),'types',audit,flush=True)
    print('High spans',len(largest),sorted(largest,key=lambda t:t[1])[-7:],flush=True)
    data=json.dumps(records,separators=(',',':')).encode()
    target=Path('assets/passages.sgp')
    raw=gzip.compress(data,compresslevel=9,mtime=0)
    target.write_bytes(raw)
    print(target,len(raw),hashlib.sha256(raw).hexdigest(),round(time.time()-t,1),flush=True)
if __name__=='__main__':run()
