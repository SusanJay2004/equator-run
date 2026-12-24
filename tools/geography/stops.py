"""Locate the existing 36 shift's eight city calls in the OSM extract.
Order cross-checked against https://go-aheadsingapore.com/bus-services/service-36/
"""
from extract import PBF,osmium,pos,region

codes='09047 09037 08138 08057 08069 04179 02049 02151'.split()
nodes=(osmium.FileProcessor(str(PBF)).with_filter(osmium.filter.EntityFilter(osmium.osm.NODE))
       .with_filter(osmium.filter.KeyFilter('ref')))
out={}
for ob in nodes:
    if not region(ob.location): continue
    code=ob.tags.get('ref')
    if code not in codes or not ob.tags.get('highway')=='bus_stop': continue
    out[code]=(ob.id,ob.tags.get('name'),*pos(ob.location))
for code in codes: print(code,out.get(code))
