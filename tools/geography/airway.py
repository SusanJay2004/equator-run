"""The small aerialway supplement to atlas.py. Extract known line and pylon
centres on the two cable car lines, including the spans over Keppel Harbour.
OSM contributors, available under Open Database Licence 1.0.
"""
from extract import osmium,PBF,region,pos,OUT
import json
k=osmium.osm
reader=osmium.FileProcessor(str(PBF)).with_locations('sparse_mem_array').with_filter(osmium.filter.EntityFilter(k.NODE|k.WAY)).with_filter(osmium.filter.KeyFilter('aerialway','railway','roller_coaster','attraction'))
entry=[]
for p in reader:
    if p.is_node():
        if not region(p.location):continue
        x,z=pos(p.location)
        if not(-5940<x<-2900 and 910<z<5700):continue
        if 'aerialway' not in p.tags and p.tags.get('railway') not in ('station','stop','halt'):continue
        info=[x,z]
    else:
        if not region(p.nodes[0].location):continue
        x,z=pos(p.nodes[0].location)
        if not(-5940<x<-2700 and 910<z<5700):continue
        if not ('aerialway' in p.tags or p.tags.get('railway')=='monorail' or p.tags.get('attraction')=='roller_coaster' or 'roller_coaster' in p.tags):continue
        info=[pos(q.location) for q in p.nodes if q.location.valid()]
    tag={t.k:t.v for t in p.tags if t.k in ('aerialway','name','height','railway','attraction','roller_coaster')}
    print(p.id,tag,str(info)[:52],len(info))
    entry.append([p.id,tag,info])
(OUT/'line.json').write_text(json.dumps(entry,ensure_ascii=False),encoding='utf-8')
