"""Bake a small two-channel landscape field from WorldCover. No online runtime dependencies.

© ESA WorldCover project 2021 / Contains modified Copernicus Sentinel data (2021)
processed by ESA WorldCover consortium, CC BY 4.0. See worldcover.py for COG URLs.
"""
import gzip
import hashlib
import numpy as np
from scipy.ndimage import map_coordinates, gaussian_filter
from worldcover import CACHE, BASE, collect

W,H=4096,2560
# Edge coordinates, same orientation as the runtime cover map.
left,top,dx=-28672.,-22272.,14.
xs=(np.arange(W)+.5)*dx+left
zs=(np.arange(H)+.5)*dx+top
lat=1.286-zs/110575
lon=103.852+xs/111292


def sample(tile, x, rgb):
    with np.load(CACHE / f'SG-{tile}.npz') as d:
        channels=d['channels']
        a,b,c,d,e,f=d['world']
    xx=(x-c)/a-.5
    yy=(lat-f)/e-.5
    for j in range(0,H,112):
        i=slice(j,j+112)
        uv=np.stack(np.broadcast_arrays(yy[i,None],xx[None,:]))
        yield i, np.stack([map_coordinates(layer,uv,order=1 if rgb else 0,mode='nearest') for layer in channels])


def main():
    collect()
    land=np.empty((H,W),dtype='u1')
    for i,v in sample('land',lon,False):
        land[i]=v[0]
    out=np.zeros((H,W),dtype='u1')
    for tile in (103,104):
        x=(lon>=tile)&(lon<tile+1)
        for i,data in sample(tile,lon[x],True):
            cls=land[i,x]
            r,g,b,nir=data.astype('f4')
            ndvi=(nir-r)/(nir+r+1.)
            shrub=(cls==20)|(cls==30)|(cls==40)|(cls==90)
            tree=(cls==10)|(cls==95)
            # The class acts as a prior. A bright healthy crown may also
            # occur next to buildings, outside a classified wooded polygon.
            green=np.clip((ndvi-.15)*8.34,0,6.73)
            green=np.where(shrub,np.maximum(3,green*.845),green)
            green=np.where(tree,np.clip(5.+(ndvi-.25)*4.56,5,7),green)
            density=np.rint(green).astype('u1')
            mix=.298*r+.551*g+.151*b
            diff=mix-gaussian_filter(mix,1.36)
            light=13.67+7.62*np.log2(np.maximum(180,mix)/911.)+diff*.0039
            light=np.rint(np.clip(light,1,31)).astype('u1')
            field=np.bitwise_or(light,density<<5)
            field[(cls==80)|(cls==0)|(nir==0)]=0
            out[i,x]=field
    result=BASE/'assets'/'vegetation.sgv'
    raw=out.tobytes()
    result.write_bytes(gzip.compress(raw,compresslevel=9,mtime=0))
    print(np.bincount((out>>5).ravel()),np.percentile(out[out>0]&31,[2,10,50,90,98]))
    print(len(raw),result.stat().st_size,hashlib.sha256(raw).hexdigest())
    for key,x,z in [('NUS',-8663,-2124),('Bukit Timah',-8023,-9525),('Jewel',15330,-8212),('Bay',453,191),('orchard',-2561,-2098),('Tuas',-24211,-5326)]:
        a,b=int((x-left)/dx),int((z-top)/dx)
        print(key,np.bincount((out[b-12:b+12,a-12:a+12]>>5).ravel(),minlength=8))

if __name__=='__main__': main()
