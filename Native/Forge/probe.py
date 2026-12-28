"""Check editor features used by the art recipes without touching live content."""
import json
import os
import pathlib
import unreal as u

features = ('MaterialExpressionCustom', 'MaterialEditingLibrary', 'CustomInput',
            'CustomOutput', 'MaterialExpressionCollectionParameter', 'GroomAsset',
            'GroomImportOptions', 'AbcImportSettings', 'FbxImportUI',
            'MaterialExpressionSubsurfaceProfile', 'MaterialExpressionVertexColor',
            'MaterialExpressionTextureCoordinate', 'MaterialParameterCollection',
            'AssetToolsHelpers', 'AssetImportTask', 'AssetRegistryHelpers',
            'MaterialExpressionHairAttributes', 'MaterialExpressionCameraVectorWS',
            'MaterialExpressionTime', 'MaterialExpressionPerInstanceCustomData',
            'MaterialExpressionObjectPositionWS', 'MaterialExpressionWorldPosition',
            'TextureFactory', 'FontFactory', 'FontFileImportFactory')
d = {n: hasattr(u, n) for n in features}
d['engine'] = u.SystemLibrary.get_engine_version()
d['project'] = u.Paths.get_project_file_path()
d['materials'] = {n:[k for k in dir(getattr(u,n)) if k[:1].isupper()] for n in (
    'CustomMaterialOutputType','MaterialShadingModel','MaterialProperty','BlendMode',
    'TextureCompressionSettings','MaterialSamplerType','TextureGroup','MaterialUsage') if hasattr(u,n)}
d['extras'] = [n for n in dir(u) if 'GroomImport' in n or 'CustomOutput' in n or 'Fbx' in n and 'Options' in n]
d['skin']=[k for k in dir(u) if 'SubsurfaceProfile' in k]
if hasattr(u,'SubsurfaceProfileStruct'):
    d['skin_fields']=dir(u.SubsurfaceProfileStruct())
    d['skin_factory']=dir(u.SubsurfaceProfile)
    d['skin_defaults']=u.SubsurfaceProfileStruct().export_text()
p = pathlib.Path(os.environ['EQUATOR_WORK'])/'engine.json'
p.write_text(json.dumps(d, indent=2))
u.log('EQUATOR probe succeeded ' + d['engine'])
