"""Small Singapore-only extracts from the ESA 10 m land cover and annual composite COGs."""
from pathlib import Path
import numpy as np
import rasterio
import certifi
from rasterio.windows import from_bounds,Window
import hashlib

BASE = Path(__file__).resolve().parents[2]
CACHE = BASE / 'output/sg2070'
COMPOSITE = 'https://esa-worldcover-s2.s3.eu-central-1.amazonaws.com/rgbnir/2021/N01/ESA_WorldCover_10m_2021_v200_N01E{}_S2RGBNIR.tif'
LAND = 'https://esa-worldcover.s3.eu-central-1.amazonaws.com/v200/2021/map/ESA_WorldCover_10m_2021_v200_N00E102_Map.tif'
area = (103.592,1.158,104.112,1.489)

def collect():
    with rasterio.Env(GDAL_DISABLE_READDIR_ON_OPEN='EMPTY_DIR',GDAL_HTTP_TIMEOUT='59',GDAL_HTTP_MAX_RETRY='4',
                      GDAL_HTTP_RETRY_DELAY='2',CPL_VSIL_CURL_ALLOWED_EXTENSIONS='.tif',CURL_CA_BUNDLE=certifi.where()):
        for tile in (103,104,'land'):
            out=CACHE / f'SG-{tile}.npz'
            if out.exists(): continue
            if tile=='land':
                local=CACHE/'WorldCover.tif'
                source=str(local) if local.exists() else '/vsicurl/'+LAND
            else:
                source='/vsicurl/'+COMPOSITE.format(tile)
            print(source,flush=True)
            with rasterio.open(source) as src:
                assert str(src.crs)=='EPSG:4326'
                print(src.bounds,src.shape,src.dtypes,flush=True)
                raw=from_bounds(*area,src.transform)
                x=max(0,int(raw.col_off)-1)
                y=max(0,int(raw.row_off)-1)
                w=min(src.width-x,int(raw.col_off+raw.width)+2-x)
                h=min(src.height-y,int(raw.row_off+raw.height)+2-y)
                window=Window(x,y,w,h)
                transform=np.asarray(list(src.window_transform(window))[:6])
                # Transfer only the overlapping COG blocks, in bounded stripes.
                arr=np.empty((src.count,h,w),dtype=src.dtypes[0])
                for i in range(0,h,512):
                    arr[:,i:i+512]=src.read(window=Window(x,y+i,w,min(h-i,512)))
                    print(f'{i+1:4d} / {h}',flush=True)
                print(arr.shape,hashlib.sha256(arr).hexdigest(),[np.percentile(x[::8,::8],[1,10,50,90,98]) for x in arr])
                np.savez(out,channels=arr,world=transform)

if __name__=='__main__': collect()
