"""Package the official engine cloud base by a project instance, leaving the
engine untouched. Record its exposed defaults outside the release tree."""
import json,os
from pathlib import Path
import unreal as u
el=u.EditorAssetLibrary
tool=u.AssetToolsHelpers.get_asset_tools()
ml=u.MaterialEditingLibrary
folder='/Game/Generated/Material'
key='MI_Squall'
dest=folder+'/'+key
source='/Engine/EngineSky/VolumetricClouds/m_SimpleVolumetricCloud_Inst'
parent=u.load_object(None,source+'.'+source.split('/')[-1])
if not parent: raise RuntimeError(source)
data={}
for kind in ['scalar','vector']:
    names=getattr(ml,'get_'+kind+'_parameter_names')(parent.get_base_material())
    fetch=getattr(ml,'get_material_instance_'+kind+'_parameter_value')
    for n in names:
        val=fetch(parent,n)
        data[str(n)]=val if kind=='scalar' else list(map(float,[val.r,val.g,val.b,val.a]))
(Path(os.environ['EQUATOR_WORK'])/'squall.json').write_text(json.dumps(data,indent=1),encoding='utf8')
for name in ['Cloud_GlobalCoverage','Cloud_GlobalDensity','Cloud_AlbedoColor']:
    if name not in data: raise RuntimeError('cloud interface changed: '+name)
if el.does_asset_exist(dest): asset=el.load_asset(dest)
else: asset=tool.create_asset(key,folder,u.MaterialInstanceConstant,u.MaterialInstanceConstantFactoryNew())
ml.set_material_instance_parent(asset,parent)
ml.update_material_instance(asset)
if not el.save_loaded_asset(asset,only_if_is_dirty=False): raise RuntimeError(dest)
u.log('EQUATOR tropical cloud defaults '+str(len(data)))
