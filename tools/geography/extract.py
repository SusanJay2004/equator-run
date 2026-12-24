"""Build a local intermediate file from Geofabrik's public, anonymous OSM extract.
No tile or aerial imagery is used. Run from the repo with the packages in requirements.txt.
"""
import sys,osmium,collections,math,time
import json
from pathlib import Path

OUT=Path('output/sg2070')
PBF=Path(sys.argv[1]) if len(sys.argv)>1 else OUT/'sg261223.osm.pbf'
OUT.mkdir(parents=True,exist_ok=True)
X0,Z0=103.852,1.286
# East and south in metres, tangent at Marina Bay. Longitude 1 degree
# here is 111292 m. Residual scale distortion <0.02% across the island.
X,Z=111292,110575
def pos(l):
    return [round((l.lon-X0)*X,2),round((Z0-l.lat)*Z,2)]

def region(l):
    return l.valid() and 103.54<l.lon<104.13 and 1.145<l.lat<1.49

def dump():
    start=time.time()
    with osmium.io.Reader(str(PBF)) as r:
        print(r.header().box(),r.header().get("osmosis_replication_timestamp"))
    tags=['building','building:part','natural','landuse','leisure','tourism','amenity','highway','railway','waterway','water','bridge','aeroway','place','attraction','barrier','man_made']
    keep=set(tags+['height','building:levels','min_height','building:min_level','roof:shape','name','name:en','name:zh','lanes','layer','oneway','surface','width','tunnel','junction','indoor','boundary','admin_level','crossing','type','access','service','sidewalk','location','covered','level','foot','motor_vehicle','leaf_type','ele'])
    point=osmium.osm.NODE
    area=osmium.osm.AREA
    count=collections.Counter()
    fp=(osmium.FileProcessor(str(PBF))
        .with_locations("sparse_mem_array").with_areas()
        .with_filter(osmium.filter.EntityFilter(point|area|osmium.osm.WAY))
        .with_filter(osmium.filter.KeyFilter(*tags)))
    with (OUT/'extract.jsonl').open('w',encoding='utf8') as dst:
        for ob in fp:
            if ob.is_node():
                if not region(ob.location): continue
                if not ('name' in ob.tags or 'highway' in ob.tags or 'natural' in ob.tags or 'railway' in ob.tags or 'attraction' in ob.tags):continue
                typ='n'
                xy=pos(ob.location)
            elif ob.is_way():
                if len(ob.nodes)<2 or not region(ob.nodes[0].location):continue
                typ='w'
                xy=[pos(node.location) for node in ob.nodes if node.location.valid()]
            else:
                if ob.from_way():continue
                typ='a'
                xy=[]
                for outer in ob.outer_rings():
                    if not region(outer[0].location): continue
                    rings=[[pos(n.location) for n in outer]]
                    rings.extend([pos(n.location) for n in inner] for inner in ob.inner_rings(outer))
                    xy.append(rings)
                if not xy:continue
            d={k:v for k,v in ob.tags if k in keep}
            if not d:continue
            count[typ]+=1
            print(json.dumps([typ,ob.id if typ!='a' else ob.orig_id(),d,xy],ensure_ascii=False,separators=(',',':')),file=dst)
            if sum(count.values())%100000==0: print(count,round(time.time()-start,2))
    print(count,round(time.time()-start,2))

if __name__=='__main__':dump()
