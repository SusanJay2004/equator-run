"""Run inside UnrealEditor via Build.ps1 -Task Import -Python textures.py."""
from pathlib import Path
import json
import os
import unreal as ue

work = Path(os.environ['EQUATOR_WORK'])
recipe = os.environ.get('EQUATOR_TEXTURES','Art/manifest.json')
manifest = json.loads((work/recipe).read_text(encoding='utf8'))
folder = '/Game/Generated/' + os.environ.get('EQUATOR_TEXTURE_FOLDER','Surface')
if folder.endswith('/Surface'):
    manifest['LunarTerrain']={'path':str(Path(os.environ['EQUATOR_REPO'])/'assets/sg/lroc_color_poles_1k.jpg'),'mode':'colour','w':1024,'h':512}
tools = ue.AssetToolsHelpers.get_asset_tools()
lib = ue.EditorAssetLibrary
lib.make_directory(folder)
whitelist = os.environ.get('EQUATOR_ONLY','').split()
force = os.environ.get('EQUATOR_REBUILD','0') == '1'
selected = [(k,v) for k,v in manifest.items() if not whitelist or k in whitelist]
done=[]
for key,v in selected:
    name='T_'+key
    file=Path(v['path'])
    if not file.is_absolute():
        base=Path(os.environ["EQUATOR_REPO"])/"Native/Art/References" if folder.endswith("/Faces") else (work/recipe).parent
        if file.name!=str(file): raise ValueError("Unexpected source path "+str(file))
        file=(base/file).resolve(strict=True)
    dest=folder+'/'+name
    if not lib.does_asset_exist(dest) or force:
        task=ue.AssetImportTask()
        for prop,value in [('filename',str(file)),('destination_path',folder),('destination_name',name),('automated',True),
                          ('save',False),('replace_existing',True),('replace_existing_settings',True)]:
            task.set_editor_property(prop,value)
        tools.import_asset_tasks([task])
        if not task.get_objects():
            raise RuntimeError('Failed importing '+str(file))
    asset=lib.load_asset(dest)
    if not isinstance(asset,ue.Texture2D):
        raise RuntimeError(dest+' incorrect type')
    mode=v['mode']
    t=ue.TextureCompressionSettings
    group=ue.TextureGroup
    colour=mode not in ('normal','masks','lut','type','swell')
    compression={'normal':t.TC_NORMALMAP, 'masks':t.TC_MASKS,'type':t.TC_MASKS,'lut':t.TC_VECTOR_DISPLACEMENTMAP,'swell':t.TC_VECTOR_DISPLACEMENTMAP,
                 'portrait':t.TC_BC7,'hair':t.TC_BC7,'venue':t.TC_BC7}.get(mode,t.TC_DEFAULT)
    lod=group.TEXTUREGROUP_WORLD
    if mode=='normal': lod=group.TEXTUREGROUP_WORLD_NORMAL_MAP
    if mode=='portrait' or mode=='hair': lod=group.TEXTUREGROUP_CHARACTER
    if key=='StreetType': lod=group.TEXTUREGROUP_WORLD_SPECULAR
    props={'compression_settings':compression,'srgb':colour,'lod_group':lod}
    if mode in ('type','portrait'):
        props['mip_gen_settings']=ue.TextureMipGenSettings.TMGS_SHARPEN3
    if v['w']&(v['w']-1) or v['h']&(v['h']-1):
        props['power_of_two_mode']=ue.TexturePowerOfTwoSetting.STRETCH_TO_POWER_OF_TWO
    if mode=='normal' and v.get('flip_green',False): props['flip_green_channel']=True
    if mode in ('type','venue') or key=='DistrictPlan': props['max_texture_size']=8192
    # The four player portraits and four shared resident sheets can be
    # needed in close-up on the very first frame after switching people.
    if key in ('DistrictPlan','SeaBand') or (mode=='portrait' and folder.endswith('/Faces')):
        props['never_stream']=True
    if mode=='lut': props['mip_gen_settings']=ue.TextureMipGenSettings.TMGS_NO_MIPMAPS
    for prop,value in props.items():
        if asset.get_editor_property(prop)!=value: asset.set_editor_property(prop,value)
    if not lib.save_loaded_asset(asset,only_if_is_dirty=False):
        raise RuntimeError('Could not save '+dest)
    done.append(name)
    ue.log('EQUATOR texture {}/{} {} {}'.format(len(done),len(selected),dest,mode))
    if len(done)%5==0:
        ue.SystemLibrary.collect_garbage()
ue.log('EQUATOR texture import done {}'.format(len(done)))
