"""Export the SG40 game atlas from the archived local .jsonl produced by extract.py.
The vector database is derived from OpenStreetMap, © OpenStreetMap contributors, ODbL 1.0.
Coordinates use east +X, south +Z. Vector precision is 0.2 metres.
"""
import json,math,gzip,struct,sys,os,re,hashlib,collections
from pathlib import Path
import shapely as sh
from shapely.geometry import Polygon,LineString,MultiPolygon,box
from shapely.ops import polygonize
from extract import OUT,X0,Z0,X,Z

def rows():
    for raw in open(OUT/'extract.jsonl', encoding='utf8'):
        yield json.loads(raw)
def save(name,source):
    data=gzip.compress(source,compresslevel=8,mtime=0)
    path=Path('assets')/name
    path.write_bytes(data)
    print(name,'raw',len(source),'gzip',len(data),hashlib.sha256(data).hexdigest())
def num(v,default=0.):
    if v is None:return default
    try:return float(v.split(';')[0].replace(' m','').strip())
    except (ValueError,AttributeError):return default
def roundto(x,lo,hi):return max(lo,min(hi,round(x)))

def landmass():
    lines=[LineString(xy) for t,i,d,xy in rows() if t=='w' and d.get('natural')=='coastline']
    regions=sorted(polygonize(lines),key=lambda g:-g.area)
    # The extract includes Johor mainland fragments and small Malaysian islets.
    # Omit west of Tuas, east of the Johor Strait and south of Semakau.
    result=[]
    for g in regions:
        x,z=g.representative_point().coords[0]
        if x< -27680 or z>11570 or z< -20500 or (z< -17880 and x>6200):continue
        if z< -19400 and x< -10400:continue
        if g.area<1100:continue
        result.append(g)
    coast=sh.unary_union(result)
    print('Subregions',len(result),'area km2',round(coast.area/1e6,2))
    (OUT/'islands.wkb').write_bytes(coast.wkb)
    return coast

def polys(g):
    if g.is_empty:return
    if g.geom_type=='Polygon':yield g
    elif hasattr(g,'geoms'):
        for p in g.geoms:yield from polys(p)

def polygon(t,d,xy):
    if t=='w':
        if len(xy)<4 or xy[0]!=xy[-1]:return
        yield Polygon(xy)
    elif t=='a':
        for rings in xy:
            yield Polygon(rings[0],rings[1:])
def style(d):
    n,l,u,a,w=[d.get(k,'') for k in ('natural','leisure','landuse','amenity','waterway')]
    if n=='water' or w=='riverbank' or u in ('reservoir','basin'):return 1
    if n in ('wood','scrub','wetland') or u in ('forest','orchard'):return 2
    if l in ('garden','park','golf_course','nature_reserve','dog_park','playground') or u in ('greenfield','grass','meadow','village_green','recreation_ground') or n in ('grassland','grass'):return 3
    if n in ('sand','beach'):return 4
    if l in ('pitch','stadium','sports_centre','track'):return 5
    if l=='swimming_pool' or a=='fountain':return 6
    if a=='parking':return 7
    if d.get('man_made')=='pier':return 8
    if d.get('highway')=='pedestrian' or d.get('place')=='square':return 9
    if d.get('aeroway')=='apron':return 10
    return -1

def road(d):
    h=d.get('highway','')
    r=d.get('railway','')
    layer=num(d.get('layer'))
    cover=d.get('location') in ('underground','indoor') or d.get('indoor')=='yes' or d.get('tunnel','no') not in ('no','building_passage') or layer<0
    bridge=d.get('bridge','no')!='no' or layer>0
    if d.get('aeroway')=='runway':return (10,54,0)
    if d.get('aeroway')=='taxiway':return (11,18,0)
    if r in ('light_rail','subway','monorail','rail'):
        if cover or r=='subway' and not bridge and d.get('location')!='overground':return
        return (9,3.83,0)
    if h.startswith('motorway') or h.startswith('trunk'):kind=0
    elif h.startswith('primary'):kind=1
    elif h.startswith('secondary'):kind=2
    elif h.startswith('tertiary'):kind=3
    elif h in ('residential','living_street','unclassified','busway'):kind=4
    elif h=='service':
        if d.get('service') in ('parking_aisle','driveway','drive-through','emergency_access') or cover:return
        kind=5
    elif h=='pedestrian' or d.get('man_made')=='pier':kind=6
    elif h in ('footway','steps','path','cycleway'):kind=7
    elif h=='track':kind=8
    else:return
    if cover and kind>=4:return
    one=d.get('oneway') in ('yes','1','true','-1') or d.get('junction')=='roundabout'
    if h.endswith('_link'):one=True
    if h=='motorway':one=True
    if kind>=6:one=False
    default=(1 if h.endswith('_link') else [3,3,2,2,1,1,1,1,1][kind]) if one else [4,4,3,2,2,2,1,1,1][kind]
    lanes=roundto(num(d.get('lanes'),default),1,6)
    width=num(d.get('width'))
    if not width or width<1.2 or width>34 or math.isnan(width):
        width=([3.52,3.31,3.29,3.26,3.16,2.51,4.8,1.95,2.9][kind]*lanes)
        if one:width+=.75
    flags=lanes|(8 if one else 0)|(16 if bridge else 0)|(32 if cover else 0)|(64 if h.endswith('_link') else 0)
    if layer>=2:flags|=128
    return (kind,width,flags)

def building(d):
    b=d.get('building',d.get('building:part',''))
    if not b or b in ('no','roof','razed','proposed','bridge','carport','greenhouse','hut','construction','toilets','ruins','collapsed','demolished','canopy','underground','bunker','train_station') or d.get('location')=='underground' or d.get('indoor')=='yes' or num(d.get('layer'))<0:return
    if d.get('railway')=='station' and num(d.get('height'))<=0 and 'building:levels' not in d:return
    k=0
    if b in ('house','hut','farm','terrace','bungalow','villa','semidetached_house','detached'):k=1
    if b in ('residential','dormitory','apartments','condominium','flat','flats','apartment'):k=2
    if b in ('commercial','office','hotel','offices','skyscraper') or d.get('tourism')=='hotel':k=3
    if b in ('industrial','warehouse','shed','factory','garage','garages','parking','storage_tank','hangar','service'):k=4
    if b in ('university','college','school','kindergarten','civic','public','government','hospital','education','academic'):k=5
    if b in ('retail','supermarket','mall','marketplace','shopping_centre','mall;retail'):k=6
    if b in ('mosque','church','temple','chapel','religious','cathedral','pagoda','shrine'):k=7
    levels=num(d.get('building:levels'),0)
    mult=[3.36,3.34,3.10,3.94,4.6,4.15,4.6,4][k]
    h=num(d.get('height'),levels*mult)
    if d.get('height') is None and h<=0 and d.get('building:levels') is not None:return
    if h<=0 and levels>0:h=levels*mult
    lh=num(d.get('min_height'),num(d.get('building:min_level'))*mult)
    if 0<h<1.98:return
    if h and lh>h-1.5:return
    if not h and not d.get('building') and levels<=0:return
    if h<=0:h=0
    return k,roundto(h*10,0,3300),roundto(lh*10,0,3150)

class Pack:
    def __init__(self,name):
        self.dst=bytearray(name.encode())
        self.x=self.z=0
    def u(self,n):
        if n<0:raise ValueError(n)
        a=self.dst.append
        while n>=128:
            a(n&127|128)
            n>>=7
        a(n)
    def s(self,n):
        self.u((n<<1)^(n>>31))
    def point(self,p):
        self.s(p[0]-self.x);self.x=p[0]
        self.s(p[1]-self.z);self.z=p[1]
    def write(self,pts):
        self.u(len(pts))
        for p in pts:self.point(p)
    def lines(self,rings):
        self.u(len(rings))
        for p in rings:self.write(p)
    def string(self,name):
        b=name.encode('utf8')
        self.u(len(b));self.dst.extend(b)
    def group(self,entries):
        self.u(len(entries))
        for x in entries:yield x

def points(seq,closed=False):
    out=[]
    for x,z in seq:
        v=round(x*5),round(z*5)
        if not out or out[-1]!=v:out.append(v)
    if closed and out and out[0]==out[-1]:out.pop()
    return out

def key(p):
    # The order is a spatial sort only, separate from gameplay indexing.
    return p[1]//1280*4096+p[0]//1280

def rings(poly):
    rs=[points(poly.exterior.coords,True)]+[points(h.coords,True) for h in poly.interiors if Polygon(h).area>3]
    return [r for r in rs if len(r)>=3] if len(rs[0])>=3 else []

def parts(towers):
    """Suppress container solids if a source also models the floors/wings.
    Keep original records and distinguish real height from part roles.
    Quantised rings are in 20 cm units. Spatial queries are performed only
    in neighbourhoods where at least one individual part was mapped."""
    def shell(packed):
        f=Polygon(packed[0],packed[1:])
        return f if f.is_valid else f.buffer(0)
    ids=[ix for ix,t in enumerate(towers) if t[1]&8]
    sub=[shell(towers[i][4]) for i in ids]
    tree=sh.STRtree(sub)
    # A coarse grid saves constructing 100k GEOS features outside of towns.
    bins=set()
    def cells(r):
        x,z=zip(*r[0])
        for u in range(min(x)//500,max(x)//500+1):
            for v in range(min(z)//500,max(z)//500+1):yield u,v
    for i in ids:bins.update(cells(towers[i][4]))
    skipped=0
    for ix,(i,k,h,l,packed) in enumerate(towers):
        if k&8 or not any(q in bins for q in cells(packed)):continue
        poly=shell(packed)
        if poly.area<=0:continue
        pieces=[]
        for u in tree.query(poly):
            t=towers[ids[u]]
            if t[3]>41:continue
            a=sub[u]
            if a.area<2.:continue
            inter=a.intersection(poly)
            if inter.area>min(a.area*.82,poly.area*.91):pieces.append(inter)
        if not pieces:continue
        fraction=sh.unary_union(pieces).area/poly.area
        if fraction>(.57 if not h else .77):
            towers[ix]=(i,k|16,h,l,packed)
            skipped+=1
    print('Tower wings',len(ids),'replaced outlines',skipped)
    return towers

def save_atlas():
    land=landmass()
    # Allow bridge approaches and the cultivated coastline up to the seawall.
    fringe=land.buffer(80,quad_segs=2)
    bigger=land.buffer(1500,quad_segs=2)
    sh.prepare(fringe);sh.prepare(bigger)
    faces=[];paths=[];towers=[];tags=[];blue=[]
    heights=collections.Counter()
    ids={}
    for g in polys(land.simplify(.82)):
        packed=rings(g)
        if packed:faces.append((0,packed))
    for t,i,d,xy in rows():
        u=xy if t=='n' else xy[0] if t=='w' else xy[0][0][0]
        x,z=u
        if not sh.intersects_xy(fringe,x,z):
            if t=='n' or not sh.intersects_xy(bigger,x,z) or not ('bridge' in d or 'railway'in d or 'highway'in d or 'man_made'in d):continue
            # Across the two border links only keep the Singapore-side approach.
            if (z< -17400 or (x< -23200 and z< -8100) or (x>10600 and z< -16050)):continue
        name=d.get('name:en',d.get('name',''))
        if t=='n':
            k={'traffic_signals':0,'crossing':1,'bus_stop':2,'street_lamp':3}.get(d.get('highway'))
            if d.get('natural')=='tree':k=4
            if k==1 and d.get('crossing') in ('traffic_signals','signal'):k=5
            if k is not None:tags.append((k,points([xy])[0]))
            continue
        if t=='w':
            roadtype=road(d)
            if roadtype:
                k,width,flags=roadtype
                if (x< -23800 and z< -7500 or z< -17400) and (not sh.intersects_xy(fringe,x,z) or not sh.intersects_xy(fringe,*xy[-1])):continue
                if (xy[0]!=xy[-1] or k<6 or k==7 or k==9) and len(xy)>1:
                    p=LineString(xy)
                    important=(-2250<x<2400 and -2300<z<1600) or (-5380<x< -2200 and 2450<z<5100) or (-19600<x< -17950 and -7600<z< -5900) or (-9400<x< -7350 and -2900<z< -350)
                    if p.length>(.7 if k<=4 else 1.1 if important else 3.5):
                        # Keep every motor-road node so even collinear T junctions are routable.
                        pts=points(p.coords if k<=4 else p.simplify(.33 if important else .85,preserve_topology=False).coords)
                        if len(pts)>1:
                            if d.get('oneway')=='-1':pts.reverse()
                            label=name if k in (0,1,2,3,4,5,6,9) and len(name)<=64 else ''
                            paths.append((k,roundto(width*10,12,720),flags,label,pts))
        if t=='w' and xy[0]!=xy[-1]:continue
        kind=style(d)
        b=building(d)
        if kind==-1 and b is None:continue
        if b and t=='w' and d.get('type')=='multipolygon':continue
        for poly in polygon(t,d,xy):
            if poly.is_empty:continue
            ar=poly.area
            if kind!=-1 and ar>(9 if kind in (1,8,9) else 30):
                if kind==1 and ar>5000:blue.append(poly if poly.is_valid else poly.buffer(0))
                tolerance=.45 if kind in (1,4,8,9) else 1.44
                for shape in polys(poly.simplify(tolerance)):
                    packed=rings(shape)
                    if packed:faces.append((kind,packed))
            if b is None or ar<12:continue
            wh=poly.bounds
            if max(wh[2]-wh[0],wh[3]-wh[1])>720:continue
            c=poly.centroid
            cx,cz=c.x,c.y
            if not sh.intersects_xy(fringe,cx,cz):continue
            # Very small sheds and outbuildings do not affect the street wall.
            if ar<28 and not (-2500<cx<2500 and -2300<cz<1800):continue
            k,h,low=b
            if h:heights['documented']+=1
            if low>0 and low>=h:continue
            for g in polys(poly.simplify(.47 if ar>90 else .32)):
                packed=rings(g)
                if not packed:continue
                role=8 if 'building:part' in d and d['building:part']!='no' else 0
                towers.append((i,k|role,h,low,packed))
                if name and (ar>880 or h>680) and not name.isnumeric():ids[i]=name
    # Near-parallel building outlines and tower/podium parts remain separate.
    # Very high and raised geometry is not a collision obstacle at pavement level.
    waters=sh.unary_union(blue)
    (OUT/'water.wkb').write_bytes(waters.wkb)
    counts=collections.Counter(p[3] for p in paths)
    names=['']+sorted([n for n in counts if n])
    names_by_id={n:i for i,n in enumerate(names)}
    out=Pack('SG40')
    for n in out.group(names):out.string(n)
    for k,rs in out.group(sorted(faces,key=lambda f:f[0])):out.u(k);out.lines(rs)
    print('coast & ground',len(faces),len(out.dst))
    prev=0
    for i,k,h,l,rs in out.group(sorted(parts(towers),key=lambda t:t[0])):
        out.u(i-prev);prev=i;out.u(k);out.u(h);out.u(l);out.lines(rs)
    print('building records',len(towers),heights,len(out.dst))
    for k,w,f,n,pts in out.group(sorted(paths,key=lambda t:key(t[4][0]))):
        out.u(k);out.u(w);out.u(f);out.u(names_by_id[n]);out.write(pts)
    print('paths',len(paths),collections.Counter(v[0] for v in paths),len(names),len(out.dst))
    for k,p in out.group(sorted(tags,key=lambda t:key(t[1]))):out.u(k);out.point(p)
    print('point features',len(tags),len(out.dst))
    save('singapore.sgmap',out.dst)
    (OUT/'buildings.json').write_text(json.dumps(ids,ensure_ascii=False),encoding='utf8')
    (OUT/'geo-stats.json').write_text(json.dumps(dict(roads=collections.Counter(v[0] for v in paths),areas=collections.Counter(v[0] for v in faces),buildings=len(towers),height=heights,names=len(names)-1,nodes=collections.Counter(v[0] for v in tags)),indent=2))

if __name__=='__main__':save_atlas()
