"""Search OSM courts by tagged sport and measure their actual extent."""
from extract import PBF,osmium,pos,region
import json
import statistics
facilities=('badminton','basketball','boxing','kickboxing','martial_arts','tennis','boxing;muay_thai','gymnastics','athletics','climbing')
ways=(osmium.FileProcessor(str(PBF)).with_locations()
      .with_filter(osmium.filter.EntityFilter(osmium.osm.WAY))
      .with_filter(osmium.filter.KeyFilter('sport')))
out=[]
for ob in ways:
    sport=ob.tags.get('sport') or ''
    if not any(a in facilities for a in sport.split(';')) or len(ob.nodes)<4 or not region(ob.nodes[0].location): continue
    pts=[pos(k.location) for k in ob.nodes if k.location.valid()]
    if len(pts)<4: continue
    xs,zs=zip(*pts)
    out.append([sport,ob.id,ob.tags.get('name') or '',round(statistics.mean([min(xs),max(xs)]),2),round(statistics.mean([min(zs),max(zs)]),2),round(max(xs)-min(xs),2),round(max(zs)-min(zs),2),pts])
with open('output/sg2070/courts.json','w') as f:json.dump(out,f,ensure_ascii=True)
from collections import Counter
print(Counter([r[0] for r in out]).most_common(19))
print([c[:7] for c in out if 'badminton' in c[0]][:4])
