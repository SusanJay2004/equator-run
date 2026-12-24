"""Make a low-frequency relief field from the 30 m Copernicus tiles.
This is game terrain, not survey data. Trees and towers in a DSM are not road gradients.
"""
import numpy as np
from scipy import ndimage as ndi
from rasterio import open as raster
from rasterio.features import rasterize
from rasterio.transform import Affine
import shapely as sh
from atlas import OUT,X0,Z0,X,Z,save,struct

def smooth(x):
    s=np.clip(x,0.,1.)
    return s*s*(3.-2.*s)
def generate():
    W,H=1793,1057
    step=32
    ox,oz=-28672,-21504
    z,x=np.mgrid[0:H,0:W].astype('float32')
    x=ox+step*x;z=oz+step*z
    east,north=(x/X+X0-103)*3600,(2-Z0+z/Z)*3600
    height=np.zeros((H,W),'float32')
    for k in (103,104):
        with raster(OUT/f'N01E{k}.tif') as src:
            srcdata=src.read(1)
            q=ndi.map_coordinates(srcdata,[north,east-(k-103)*3600],order=1,mode='nearest')
            height=np.where((east>=(k-103)*3600)&(east<(k-102)*3600),q,height)
    mat=Affine.translation(ox-step*.5,oz-step*.5)*Affine.scale(step,step)
    mask=rasterize([(sh.from_wkb((OUT/'islands.wkb').read_bytes()),1),(sh.from_wkb((OUT/'water.wkb').read_bytes()),0)],out_shape=(H,W),transform=mat,dtype='uint8')
    inland=ndi.distance_transform_edt(mask)*step
    base=ndi.grey_opening(np.clip(height,0,173),size=(5,5))
    # Discard isolated canopies and high-rise spikes. Keep larger hills,
    # taper the waterfront to quay height, and feather the airport apron.
    h=ndi.gaussian_filter(base,2.82)
    h=np.minimum(h,ndi.gaussian_filter(h,8)+26)
    h=np.maximum(0,h-6.8)*smooth((inland-74)/290)
    h*=smooth((np.hypot(np.maximum(abs(x-110)-1540,0),np.maximum(abs(z+230)-1210,0))-200)/1130)
    h*=smooth((np.hypot((x-16450)*1.65,z+8350)-4200)/1230)
    h*=1-.78*smooth((-x-15140)/5500)*smooth((z+7830)/4260)
    h=ndi.gaussian_filter(h,1.35)*smooth((inland-38)/124)
    for _ in range(16):
        # A road network sampled on the field must remain drivable.
        h=np.minimum(h,ndi.minimum_filter(h,footprint=[[0,1,0],[1,1,1],[0,1,0]])+4.24)
    h=ndi.gaussian_filter(h,.95)
    print('relief',h.shape,float(h.min()),float(h.max()),float(h.mean()),float(np.abs(np.diff(h,axis=1)).max())/step)
    for a,b in [(-18844,-6328),(-8768,-1974),(-3427,3246),(1237,-377),(-2240,-2130),(-8330,-7520)]:
        print(a,b,round(float(h[round((b-oz)/step),round((a-ox)/step)]),2))
    v=np.rint(h*32).astype('<u2')
    save('relief.sgh',struct.pack('<4sHHHhh',b'SGH1',W,H,step,ox,oz)+v.tobytes())

if __name__=='__main__':generate()
