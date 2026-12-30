"""Convert the source sheets into lossless editor import files."""
import json
from pathlib import Path
import os
from shutil import copyfile
from PIL import Image

work=Path(os.environ['EQUATOR_WORK'])
library=work.parent/'Library'/'Surface'
art=work/'Art'
art.mkdir(parents=True,exist_ok=True)
sheets={}

def register(name,source,mode="colour"):
    dest=art/("T_"+name+(source.suffix if source.suffix in ('.jpg','.png') else '.png'))
    if source!=dest and (not dest.exists() or dest.stat().st_mtime<source.stat().st_mtime):
        if source.suffix==dest.suffix:
            copyfile(source,dest)
        else:
            with Image.open(source) as im:
                im.save(dest,compress_level=3)
    with Image.open(dest) as im:
        w,h=im.size
        assert 8<=w<=8192 and 8<=h<=8192
        print(name,w,h,mode,flush=True)
    sheets[name]=dict(path=str(dest),mode=mode,w=w,h=h)

for key,src in [('Bitumen','asphalt_02'),('Slab','concrete_pavement'),('Cement','concrete_wall_007'),
               ('Lawn','leafy_grass'),('Dune','coast_sand_04'),('Rind','tree_bark_03')]:
    for end,channel,kind in [('','diff','colour'),('N','nor_gl','normal'),('R','arm','masks')]:
        register(key+end,library/(src+'_'+channel+'_4k.jpg'),kind)

for name,file in {'Forest':'sg/botanic','Flora':'plants','Ads':'sg/billboards','Heritage':'sg/murals',
                  'Commuters':'sg/complexions','Lantern':'posters','Units':'interiors','Shops':'galleria','Mall':'arcades',
                  'GlassRooms':'sg/skyrooms','Fronts':'sg/house-colour','FrontGrain':'sg/house-grain',
                  'Gold':'amber-mile','Cabinet':'amber-arcade','Porcelain':'majolica',
                  'Keong':'tilemasters','Pasar':'pasarmalam','Taste':'sg/taste'}.items():
    register(name,Path('assets')/(file+'.webp'))
register('Podium',art/'T_Podium.png')
register('Tilt',art/'T_Tilt.png')
register('Freight',art/'T_Freight.png')
register('Watch',art/'T_Watch.png')
register('Gallery',Path('Native/Art/Gallery.jpg'))
register('StreetType',art/'T_StreetType.png','type')
register('RoadMarks',art/'T_RoadMarks.png','type')
for name,key,channel in [('Timber','fine_grained_wood','col'),('Canvas','rough_linen','diff'),
                         ('Stone','terrazzo_tiles','diff'),('Parquet','wood_floor','diff')]:
    register(name,library/(key+'_'+channel+'_2k.jpg'))
    register(name+'N',library/(key+'_nor_gl_2k.jpg'),'normal')
if (art/'T_DistrictPlan.png').is_file():
    register('DistrictPlan',art/'T_DistrictPlan.png','masks')
if (art/'T_SeaBand.png').is_file():
    register('SeaBand',art/'T_SeaBand.png','swell')
(art/'manifest.json').write_text(json.dumps(sheets,indent=2),encoding='utf8')
