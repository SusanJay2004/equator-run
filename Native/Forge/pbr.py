"""Source art refresh. Only public-domain maps listed in THIRD_PARTY_NOTICES."""
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
from urllib.request import Request,urlopen
import os
from hashlib import sha256
from io import BytesIO
from PIL import Image

source=Path(os.environ['EQUATOR_WORK']).parent/'Library'/'Surface'
source.mkdir(exist_ok=True,parents=True)
def fetch(pair):
    base, typ, size=pair
    name=f'{base}_{typ}_{size}.jpg'
    url=f'https://dl.polyhaven.org/file/ph-assets/Textures/jpg/{size}/{base}/{name}'
    path=source/name
    for attempt in range(3):
        try:
            if path.exists():
                blob=path.read_bytes()
            else:
                with urlopen(Request(url,headers={'User-Agent':'EquatorRunAssetBuild/6.0'}),timeout=100) as f:
                    blob=f.read()
            image=Image.open(BytesIO(blob))
            assert image.format=='JPEG' and image.width>=(3000 if size=='4k' else 1800)
            image.verify()
            if not path.exists(): path.write_bytes(blob)
            print(name,len(blob),sha256(blob).hexdigest(),flush=True)
            return True
        except Exception as e:
            print('Attempt',attempt+1,name,str(e)[:110],flush=True)
    return False


if __name__=='__main__':
    pairs=[(a,t,'4k') for a in ('asphalt_02','concrete_pavement','concrete_wall_007','leafy_grass','coast_sand_04','tree_bark_03') for t in ('diff','nor_gl','arm')]
    for a,channel in [('fine_grained_wood','col'),('rough_linen','diff'),('terrazzo_tiles','diff'),('wood_floor','diff')]:
        pairs.extend((a,t,'2k') for t in (channel,'nor_gl'))
    with ThreadPoolExecutor(max_workers=3) as workers:
        checks=list(workers.map(fetch,pairs))
    print('Validated',sum(checks),'of',len(pairs))
    if not all(checks): raise SystemExit(1)
