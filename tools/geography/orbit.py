"""Build a relief mesh for the small rotating monument on Sentosa.
Data from Natural Earth. Free vector data at naturalearthdata.com.
"""
import base64,hashlib,json,struct,urllib.request
from pathlib import Path
import shapely as sh
from shapely.geometry import Polygon,shape,box
url='https://raw.githubusercontent.com/nvkelso/natural-earth-vector/master/geojson/ne_110m_land.geojson'
target=Path('output/sg2070/ne_110m_land.geojson')
if not target.is_file():urllib.request.urlretrieve(url,target)
src=target.read_bytes()
if hashlib.sha256(src).hexdigest()!='9e0729ee253ca7d7a5c4ae9395fb1902264c5377c52e224d13dd85010e2835d9':
    raise ValueError('Natural Earth changed. Inspect the new geometry before re-export.')
s=sh.union_all([shape(f['geometry']).buffer(0) for f in json.loads(src)['features']]).simplify(.17)
points={};tris=[];rim=[]
def index(p):
    k=(round(p[0]*100),round(p[1]*100))
    if k not in points:points[k]=len(points)
    return points[k]
for tx in range(-180,180,8):
    for ty in range(-90,90,6):
        cut=s.intersection(box(tx,ty,tx+8,ty+6))
        if not cut.area:continue
        for t in sh.constrained_delaunay_triangles(cut).geoms:
            ids=[index(i) for i in list(t.exterior.coords)[:3]]
            if len(set(ids))==3:tris.extend(ids)
for face in s.geoms:
    ring=list(face.exterior.coords)
    for i in range(1,len(ring)):
        rim.extend((index(ring[i-1]),index(ring[i])))
data=bytearray(struct.pack('<3H',len(points),len(tris),len(rim)))
for x,y in points:data.extend(struct.pack('<2h',x,y))
for i in tris+rim:data.extend(struct.pack('<H',i))
print(len(data),len(points),len(tris)//3)
Path('src/sg/continents.ts').write_text("// Natural Earth 110m (public domain) • tools/geography/orbit.py\nexport const mesh='"+base64.b64encode(data).decode()+"'\n",encoding='utf8')
