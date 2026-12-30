"""Create regular UE materials. HLSL is stored on the Custom node so the
cooked client has no runtime compiler, script or shader-source dependency.
Use EQUATOR_ONLY for a short, incremental art pass.
"""
from pathlib import Path
import os
import json
import unreal as u

root=Path(os.environ['EQUATOR_REPO'])/'Native'/'Forge'/'Shaders'
work=Path(os.environ['EQUATOR_WORK'])
manifest=json.loads((work/'Art'/'manifest.json').read_text(encoding='utf8'))
folder='/Game/Generated/Material'
surface='/Game/Generated/Surface/'
ml=u.MaterialEditingLibrary
lib=u.EditorAssetLibrary
lib.make_directory(folder)
tools=u.AssetToolsHelpers.get_asset_tools()
typ=u.CustomMaterialOutputType
mp=u.MaterialProperty
sm=u.MaterialShadingModel
modes=u.BlendMode
wanted=os.environ.get('EQUATOR_ONLY','').split()
assets=[]

def link(a,pin,b,target):
    if not ml.connect_material_expressions(a,pin,b,target):
        raise RuntimeError(f'Cannot wire {a.get_name()}[{pin}] -> {b.get_name()}[{target}]')

def output(node,pin,target):
    if not ml.connect_material_property(node,pin,getattr(mp,'MP_'+target)):
        raise RuntimeError('Disconnected '+node.get_name()+' '+pin+' '+target)

def epidermis():
    # Measurements are in mm, Unreal coordinates in cm. Separate the broad
    # stratum-corneum lobe from a much smaller, low-roughness oil film.
    key='SP_Equator'
    dest=folder+'/'+key
    skin=(lib.load_asset(dest) if lib.does_asset_exist(dest) else
          tools.create_asset(key,folder,u.SubsurfaceProfile,u.SubsurfaceProfileFactory()))
    params=skin.get_editor_property('settings')
    props=dict(enable_burley=True,enable_mean_free_path=True,world_unit_scale=.1,
               surface_albedo=u.LinearColor(.546,.284,.199,1.),
               mean_free_path_color=u.LinearColor(1.,.283,.174,1.),
               mean_free_path_distance=.233,
               boundary_color_bleed=u.LinearColor(.751,.641,.584,1.),
               roughness0=.709,roughness1=1.251,lobe_mix=.788,
               transmission_tint_color=u.LinearColor(1.,.641,.47,1.),
               ior=1.447,scattering_distribution=.874)
    for prop,value in props.items():params.set_editor_property(prop,value)
    skin.set_editor_property('settings',params)
    if not lib.save_loaded_asset(skin,only_if_is_dirty=False):raise RuntimeError(key)
    u.log('EQUATOR Burley '+params.export_text())
    return skin

def build(name,tex='',mode='solid',model='DEFAULT_LIT',custom=None,usage=(),double=True):
    if wanted and name not in wanted: return
    key='M_'+name
    dest=folder+'/'+key
    if lib.does_asset_exist(dest):
        m=lib.load_asset(dest)
        ml.delete_all_material_expressions(m)
    else:
        m=tools.create_asset(key,folder,u.Material,u.MaterialFactoryNew())
    u.log('EQUATOR material '+name)
    m.set_editor_property('two_sided',double)
    m.set_editor_property('blend_mode',{'solid':modes.BLEND_OPAQUE,'mask':modes.BLEND_MASKED,'glass':modes.BLEND_TRANSLUCENT,'spray':modes.BLEND_ADDITIVE}[mode])
    m.set_editor_property('shading_model',getattr(sm,'MSM_'+model))
    m.set_editor_property('tangent_space_normal',True)
    if model=='SUBSURFACE_PROFILE':m.set_editor_property('subsurface_profile',epidermis())
    if mode=='mask': m.set_editor_property('opacity_mask_clip_value',.36)
    # Spokes, door indicators and LED readouts have their own clock.
    # Their apparent velocity cannot be derived from the shell transform.
    if name in ('Motor','Cab','RearView','Sea'): m.set_editor_property('has_pixel_animation',True)
    if name=='Windshield':
        # Painted and rain-darkened panes carry object velocity. Thin,
        # near-clear cockpit glass must not replace street velocity.
        m.set_editor_property('output_translucent_velocity',True)
        m.set_editor_property('opacity_mask_clip_value',.365)
    if mode=='glass':
        # Sort against the strand pass in scene depth. An after-DOF
        # window otherwise cuts a rectangular hole in a nearer haircut.
        m.set_editor_property('translucency_pass',u.MaterialTranslucencyPass.MTP_BEFORE_DOF)
        m.set_editor_property('translucency_lighting_mode',u.TranslucencyLightingMode.TLM_SURFACE_PER_PIXEL_LIGHTING)
    for flag in usage:
        ml.set_base_material_usage(m,getattr(u.MaterialUsage,'MATUSAGE_'+flag))

    counter=[0]
    def node(kind,x=None,y=None,**props):
        if x is None: x=-1420 if counter[0]%2==0 else -1080
        if y is None: y=-780+int(counter[0]//2)*255
        counter[0]+=1
        n=ml.create_material_expression(m,getattr(u,'MaterialExpression'+kind),x,y)
        for k,v in props.items(): n.set_editor_property(k,v)
        return n
    inputs={}
    inputs['SourceUV']=node('TextureCoordinate',coordinate_index=0)
    inputs['Tags']=node('TextureCoordinate',coordinate_index=1)
    inputs['Ink']=node('VertexColor')
    inputs['AbsPos']=node('WorldPosition')
    inputs['Sight']=node('CameraVectorWS')
    if name in ('Leaves','Fountain','Verge','Sea','Terrain','Horizon'): inputs['CameraPosition']=node('CameraPositionWS')
    inputs['Stamp']=node('Time')
    if name=='Sea':
        inputs['FloorDepth']=node('SceneDepthWithoutWater')
        inputs['EyeDepth']=node('PixelDepth')
        for arg in ['SeaAnchor','WakeOrigin','WakeFlow']+[kind+a for kind in ('Ripple','Stroke') for a in 'ABCDEF']+['Trail'+a for a in 'ABCD']:
            inputs[arg]=node('VectorParameter',parameter_name=arg,default_value=u.LinearColor(0,0,0,0))
    if name in ('Cab','Windshield'):
        for arg in ('SeatHinge','Access','Injury'):
            inputs[arg]=node('VectorParameter',parameter_name=arg,default_value=u.LinearColor(0,0,0,0))
    if name=='Windshield':
        for arg in ('ChipB','ChipC','ChipD'):
            inputs[arg]=node('VectorParameter',parameter_name=arg,default_value=u.LinearColor(0,0,0,0))
    if name=='Glass':
        for arg in ['PoolGuest']+['Lane'+a for a in 'ABCDEF']:
            inputs[arg]=node('VectorParameter',parameter_name=arg,default_value=u.LinearColor(0,0,0,0))
    if name in ('Terrain','Horizon'): inputs['ViewQuality']=node('ScalarParameter',parameter_name='ViewQuality',default_value=2.)
    if name=='City': inputs['SignalTime']=node('ScalarParameter',parameter_name='SignalTime',default_value=0.)
    inputs['SkyState']=node('VectorParameter',parameter_name='SkyState',default_value=u.LinearColor(0,.16,0,1))
    if 'SKELETAL_MESH' in usage or name in ('Cab','Fountain'):
        inputs['DetailUV']=node('TextureCoordinate',coordinate_index=2)
        inputs['Anatomy']=node('TextureCoordinate',coordinate_index=3)
        inputs['Features']=node('VectorParameter',parameter_name='Features',default_value=u.LinearColor(0,0,0,0))
        inputs['Pigment']=node('VectorParameter',parameter_name='Pigment',default_value=u.LinearColor(.59,.338,.236,1))
    if name in ('Interior','Pane'):
        inputs['StoreOrigin']=node('VectorParameter',parameter_name='StoreOrigin',default_value=u.LinearColor(0,0,0,1))
        inputs['StoreAxis']=node('VectorParameter',parameter_name='StoreAxis',default_value=u.LinearColor(1,0,0,1))
        inputs['StoreSize']=node('VectorParameter',parameter_name='StoreSize',default_value=u.LinearColor(12,11,4,1))
    if name=='Walker':
        for i in range(10):
            tag='Swatch'+str(i)
            inputs[tag]=node('VectorParameter',parameter_name=tag,default_value=u.LinearColor(.3,.39,.48,1))
    if name in ('Motor','Cab'):
        inputs['Registration']=node('VectorParameter',parameter_name='Registration',default_value=u.LinearColor(45387,2070,27,1))
    if name in ('Motor','Windshield','Cab'):
        for tag,data in (
            ('Paint',(.14,.58,.72)),('Band',(.98,.85,.64)),('Chassis',(0,0,0)),
            ('Axle',(0,0,0)),('Lamps',(0,0,0)),('Strobe',(0,0,0)),
            ('CreaseL',(0,0,0)),('CreaseR',(0,0,0))):
            inputs[tag]=node('VectorParameter',parameter_name=tag,default_value=u.LinearColor(*data,1))
        inputs['CameraPosition']=node('CameraPositionWS')
    for binding in tex.split():
        flag,_,token=binding.partition('=')
        token=token or flag
        path=surface+'T_'+token
        if token.startswith('/'): path=token
        data=lib.load_asset(path)
        if data is None: raise RuntimeError('Missing '+path)
        kind=manifest.get(token,{}).get('mode','colour')
        sam={'normal':'NORMAL','masks':'MASKS','type':'MASKS','lut':'LINEAR_COLOR','swell':'LINEAR_COLOR'}.get(kind,'COLOR')
        args={'texture':data,'sampler_type':getattr(u.MaterialSamplerType,'SAMPLERTYPE_'+sam)}
        if flag in ('Visage','Weave','FaceColour','Rear','Menu','Gallery'):
            inputs[flag]=node('TextureObjectParameter',parameter_name=flag,**args)
        else: inputs[flag]=node('TextureObject',**args)
    extra=[('Glow','EMISSIVE_COLOR',3)]
    if model!='UNLIT':
        extra+=[('Rough','ROUGHNESS',1),('Metal','METALLIC',1),('Gloss','SPECULAR',1),('Nrm','NORMAL',3),
                ('Occ','AMBIENT_OCCLUSION',1)]
    if mode in ('mask','glass','spray'):
        extra.append(('Alpha','OPACITY' if mode!='mask' else 'OPACITY_MASK',1))
    if model in ['TWO_SIDED_FOLIAGE','SUBSURFACE','PREINTEGRATED_SKIN']:
        extra.append(('Transmit','SUBSURFACE_COLOR',3))
    if model=='SUBSURFACE_PROFILE':
        extra.append(('Scatter','OPACITY',1))
    if name=='Sea':
        water_outputs=[('WaterScatter',3),('WaterAbsorb',3),('WaterPhase',1),('WaterLight',3)]
        extra.append(('Alpha','OPACITY',1))
        extra.extend((label,None,n) for label,n in water_outputs)
    if model=='CLOTH':
        extra.extend([('FibreTint','SUBSURFACE_COLOR',3),('Nap','CUSTOM_DATA0',1)])
    if model=='CLEAR_COAT':
        extra.extend([('Lacquer','CUSTOM_DATA0',1),('Buff','CUSTOM_DATA1',1)])
    ins=[]; outs=[]
    for label in inputs:
        p=u.CustomInput()
        p.set_editor_property('input_name',label)
        ins.append(p)
    for label,prop,dim in extra:
        s=u.CustomOutput()
        s.set_editor_property('output_name',label)
        s.set_editor_property('output_type',getattr(typ,'CMOT_FLOAT'+str(dim)))
        outs.append(s)
    program=(root/'Common.ush').read_text(encoding='utf8')+'\n'
    if name=='Sea': program+=(root/'Swell.ush').read_text(encoding='utf8')+'\n'
    if name in ('Terrain','Horizon'): program+=(root/'Aerial.ush').read_text(encoding='utf8')+'\n'
    if name=='City': program+=(root/'Junction.ush').read_text(encoding='utf8')+'\n'
    program+=(root/((custom or name)+'.ush')).read_text(encoding='utf8')
    # NullRHI can save a material with an unbound custom input. Surface an
    # actionable error before scheduling platform shader builds.
    for field in ('CameraPosition','SignalTime','StoreOrigin','StoreSize','StoreAxis'):
        if field in program and field not in inputs:
            raise ValueError(f'{name}: missing input {field}')
    if model=='UNLIT':
        program='float Rough,Metal,Gloss,Occ; float3 Nrm;\n'+program
    if name=='Cab': codeTag=0
    elif name=='Motor': codeTag=1
    else: codeTag=-1
    if codeTag>=0: program='static const int isArticulated='+str(codeTag)+';\n'+program
    code=node('Custom',-520,-70,description='Equator / '+name,output_type=typ.CMOT_FLOAT3,
              inputs=ins,additional_outputs=outs,code=program)
    for tag,src in inputs.items(): link(src,'',code,tag)
    if name in ('Leaves','Fountain','Sea','Cab','Windshield'):
        fields=['Tags','AbsPos','CameraPosition','Stamp']
        if name in ('Cab','Windshield'):
            fields=['DetailUV','Anatomy','SeatHinge','Access','Injury']
            vertex=(root/'Rescue.ush').read_text(encoding='utf8')
        elif name=='Sea':
            fields=['AbsPos','SeaAnchor','SkyState','WakeOrigin','WakeFlow','TrailA','TrailB','TrailC','TrailD']
            vertex=(root/'Swell.ush').read_text(encoding='utf8')+'\n'+(root/'Tide.ush').read_text(encoding='utf8')
        else:
            if name=='Fountain': fields+=['SourceUV','Ink','DetailUV','Anatomy']
            else: fields+=['SkyState','SourceUV']
            vertex=(root/('Flight.ush' if name=='Fountain' else 'Gust.ush')).read_text(encoding='utf8')
        recipe=[]
        for tag in fields:
            param=u.CustomInput()
            param.set_editor_property('input_name',tag)
            recipe.append(param)
        flight=node('Custom',-520,400,description='Equator / '+name+' displacement',
                    output_type=typ.CMOT_FLOAT3,inputs=recipe,code=vertex)
        for tag in fields: link(inputs[tag],'',flight,tag)
        output(flight,'','WORLD_POSITION_OFFSET')
    if model!='UNLIT': output(code,'','BASE_COLOR')
    for tag,prop,dim in extra:
        if prop: output(code,tag,prop)
    if name=='Sea':
        layer=node('SingleLayerWaterMaterialOutput',-63,485)
        sockets=ml.get_material_expression_input_names(layer)
        if len(sockets)!=4: raise RuntimeError('Unexpected single layer water inputs '+str(sockets))
        for (tag,dim),port in zip(water_outputs,sockets):
            link(code,tag,layer,port)
    # Save the graph on NullRHI. Play and cook compile for the actual target.
    if not lib.save_loaded_asset(m,only_if_is_dirty=False): raise RuntimeError(dest)
    assets.append(dest)
    u.log('EQUATOR saved '+dest)

build('City','Cement CementN Timber TimberN Canvas Ads Heritage Lantern Porcelain Units Keong Pasar Taste Gallery Watch Tilt Podium Cabinet Freight')
build('Bark','Rind RindN RindR',usage=('INSTANCED_STATIC_MESHES',))
build('Verge','Cement CementN Timber TimberN',usage=('INSTANCED_STATIC_MESHES',))
build('Tower','Cement CementN GlassRooms Shops Mall Units')
build('Road','Bitumen BitumenN BitumenR Slab SlabN SlabR')
build('Leaves','Forest Flora','mask','TWO_SIDED_FOLIAGE',usage=('INSTANCED_STATIC_MESHES',))
build('Glass',mode='glass')
build('Terrain','Slab SlabN SlabR Dune DuneN Lawn LawnN Cement DistrictPlan')
build('Horizon','DistrictPlan',mode='mask')
build('Signs','StreetType VenueArt','mask')
build('Sea','DistrictPlan SeaBand',model='SINGLE_LAYER_WATER')
occupants='RoadMarks StreetType Canvas Commuters '+ ' '.join('CabFace%d=/Game/Generated/Faces/T_Sheet%d'%(i,i) for i in range(4))
build('Motor',occupants,mode='mask',model='CLEAR_COAT',usage=('SKELETAL_MESH',))
build('Cab',occupants,mode='mask',model='CLEAR_COAT',custom='Motor')
build('Windshield',mode='glass',usage=('SKELETAL_MESH',))
build('Fauna',mode='mask',model='CLOTH',usage=('SKELETAL_MESH',))
build('Ribbons',mode='mask')
build('Walker','Canvas Visage=/Game/Generated/Faces/T_Sheet0',mode='mask',usage=('SKELETAL_MESH',))
build('Interior','Menu=Canvas Parquet ParquetN Timber TimberN Stone StoneN Canvas CanvasN Cement CementN',model='CLEAR_COAT')
build('Pane',mode='glass')
build('RearView','Rear=Canvas',mode='mask')
build('Gala',mode='spray',model='UNLIT')
build('Showers',mode='spray',model='UNLIT')
build('Fountain',mode='spray',model='UNLIT')
actor=('SKELETAL_MESH','MORPH_TARGETS')
build('Skin','Visage=/Game/Generated/Faces/T_VisageLan',model='SUBSURFACE_PROFILE',usage=actor,double=False)
build('Cornea',usage=actor,double=False)
build('Feature',usage=actor)
build('Suit','StreetType Canvas',mode='mask',model='CLOTH',usage=('SKELETAL_MESH',))
def strands():
    if wanted and 'Fibres' not in wanted: return
    name='M_Fibres'
    dest=folder+'/'+name
    if lib.does_asset_exist(dest):
        m=lib.load_asset(dest)
        ml.delete_all_material_expressions(m)
    else: m=tools.create_asset(name,folder,u.Material,u.MaterialFactoryNew())
    m.set_editor_property('shading_model',sm.MSM_HAIR)
    m.set_editor_property('two_sided',True)
    m.set_editor_property('tangent_space_normal',False)
    ml.set_base_material_usage(m,u.MaterialUsage.MATUSAGE_HAIR_STRANDS)
    attrs=ml.create_material_expression(m,u.MaterialExpressionHairAttributes,-1190,-130)
    attrs.set_editor_property('use_tangent_space',False)
    def from_hair(pins,target):
        for pin in pins:
            if ml.connect_material_property(attrs,pin,getattr(mp,'MP_'+target)):
                u.log('EQUATOR Hair.'+pin+' => '+target)
                return
        raise RuntimeError('Unconnected hair attribute '+target)
    def param(label,number,y):
        value=ml.create_material_expression(m,u.MaterialExpressionScalarParameter,-951,y)
        value.set_editor_property('parameter_name',label)
        value.set_editor_property('default_value',number)
        return value
    code=ml.create_material_expression(m,u.MaterialExpressionCustom,-507,-396)
    ins=[]
    for label in ['FibreColor','DistanceU','SeedValue','DyeAmount','RootDye','Hydration']:
        pin=u.CustomInput()
        pin.set_editor_property('input_name',label)
        ins.append(pin)
    code.set_editor_property('description','Equator / Fibres')
    code.set_editor_property('output_type',typ.CMOT_FLOAT3)
    code.set_editor_property('inputs',ins)
    code.set_editor_property('code',(root/'Fibres.ush').read_text(encoding='utf8'))
    for attr,pin in [('BaseColor','FibreColor'),('U','DistanceU'),('Seed','SeedValue')]:
        link(attrs,attr,code,pin)
    link(param('Dye',.291,-327),'',code,'DyeAmount')
    tint=ml.create_material_expression(m,u.MaterialExpressionVectorParameter,-951,-516)
    tint.set_editor_property('parameter_name','Toner')
    tint.set_editor_property('default_value',u.LinearColor(1,1,1,1))
    link(tint,'',code,'RootDye')
    link(param('Hydration',0.,-175),'',code,'Hydration')
    output(code,'','BASE_COLOR')
    bias=ml.create_material_expression(m,u.MaterialExpressionAdd,-639,-63)
    link(attrs,'Roughness',bias,'A')
    link(param('Sheen',.023,237),'',bias,'B')
    output(bias,'','ROUGHNESS')
    from_hair(['Tangent'],'NORMAL')
    output(param('Glint',.113,396),'','SPECULAR')
    output(param('Backlight',.077,551),'','CUSTOM_DATA0')
    if not lib.save_loaded_asset(m,only_if_is_dirty=False):raise RuntimeError(name)
    assets.append(name)
    u.log('EQUATOR saved '+dest)
strands()

def decal(name):
    if wanted and name not in wanted: return
    key='M_'+name
    dest=folder+'/'+key
    if lib.does_asset_exist(dest):
        m=lib.load_asset(dest)
        ml.delete_all_material_expressions(m)
    else: m=tools.create_asset(key,folder,u.Material,u.MaterialFactoryNew())
    m.set_editor_property('material_domain',u.MaterialDomain.MD_DEFERRED_DECAL)
    m.set_editor_property('blend_mode',modes.BLEND_TRANSLUCENT)
    uv=ml.create_material_expression(m,u.MaterialExpressionTextureCoordinate,-1112,-173)
    tint=ml.create_material_expression(m,u.MaterialExpressionDecalColor,-1112,72)
    ins=[]
    for label in ['Sheet','Tint']:
        pin=u.CustomInput()
        pin.set_editor_property('input_name',label)
        ins.append(pin)
    code=ml.create_material_expression(m,u.MaterialExpressionCustom,-461,-131)
    code.set_editor_property('description','Equator / '+name)
    code.set_editor_property('output_type',typ.CMOT_FLOAT3)
    code.set_editor_property('inputs',ins)
    outs=[]
    for label in ['Coverage','Coarseness']:
        pin=u.CustomOutput()
        pin.set_editor_property('output_type',typ.CMOT_FLOAT1)
        pin.set_editor_property('output_name',label)
        outs.append(pin)
    code.set_editor_property('additional_outputs',outs)
    code.set_editor_property('code',(root/(name+'.ush')).read_text(encoding='utf8'))
    link(uv,'',code,'Sheet')
    link(tint,'',code,'Tint')
    output(code,'','BASE_COLOR')
    output(code,'Coverage','OPACITY')
    output(code,'Coarseness','ROUGHNESS')
    value=ml.create_material_expression(m,u.MaterialExpressionConstant,-519,114)
    value.set_editor_property('r',.203)
    output(value,'','SPECULAR')
    if not lib.save_loaded_asset(m,only_if_is_dirty=False):raise RuntimeError(dest)
    assets.append(dest)
    u.log('EQUATOR saved '+dest)
decal('Ground')
decal('Soil')
def celestial():
    if wanted and 'Zenith' not in wanted: return
    name='M_Zenith'
    dest=folder+'/'+name
    if lib.does_asset_exist(dest):
        m=lib.load_asset(dest)
        ml.delete_all_material_expressions(m)
    else:
        m=tools.create_asset(name,folder,u.Material,u.MaterialFactoryNew())
    m.set_editor_property('two_sided',True)
    m.set_editor_property('blend_mode',modes.BLEND_OPAQUE)
    m.set_editor_property('shading_model',sm.MSM_UNLIT)
    m.set_editor_property('is_sky',True)
    wires={}
    def feed(pin,kind,**values):
        expr=ml.create_material_expression(m,getattr(u,'MaterialExpression'+kind),-918,-685+139*len(wires))
        for key,value in values.items():
            expr.set_editor_property(key,value)
        wires[pin]=expr
    feed('Aura','SkyAtmosphereViewLuminance')
    feed('Daystar','SkyAtmosphereLightDiskLuminance',light_index=0)
    feed('Ray','CameraVectorWS')
    feed('Maria','TextureObject',texture=lib.load_asset(surface+'T_LunarTerrain'),
         sampler_type=u.MaterialSamplerType.SAMPLERTYPE_COLOR)
    for tag,data in {'Orb':(.3,-.5,.81),'LunarAxis':(1,0,0),'Libration':(0,0,0),
                     'MoonInfo':(.0047,.87,.021),'Air':(0.,0.,.1),'Sol':(0,0,1),
                     'Venus':(0,0,-1),'Jupiter':(0,0,-1),'Mars':(0,0,-1),
                     'Saturn':(0,0,-1),'Mercury':(0,0,-1)}.items():
        feed(tag,'VectorParameter',parameter_name=tag,default_value=u.LinearColor(*data,1))
    node=ml.create_material_expression(m,u.MaterialExpressionCustom,-493,-202)
    ins=[]
    for tag in wires:
        pin=u.CustomInput()
        pin.set_editor_property('input_name',tag)
        ins.append(pin)
    for key,value in [('description','Equator / Night sky'),('output_type',typ.CMOT_FLOAT3),
                      ('inputs',ins),('code',(root/'Zenith.ush').read_text(encoding='utf8'))]:
        node.set_editor_property(key,value)
    for key,expression in wires.items(): link(expression,'',node,key)
    output(node,'','EMISSIVE_COLOR')
    if not lib.save_loaded_asset(m,only_if_is_dirty=False): raise RuntimeError(dest)
    assets.append(dest)
    u.log('EQUATOR saved '+dest)
celestial()
u.log('EQUATOR material library count '+str(len(assets)))
