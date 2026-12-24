import type {Batch} from './geometry'
import type * as T from 'three'

// Shared port for the street and ladder views. The effect owns only
// meshes and variations of its own materials, never the main renderer.
export interface BlazeDisplay{
 scene:T.Object3D
 mat:T.ShaderMaterial
 renderer:T.WebGLRenderer
 camera:T.PerspectiveCamera
 uniforms:Record<string,T.IUniform>
 quality:number
 model:(b:Batch,compact?:boolean)=>T.Mesh
}
export interface FrontPrint{material:Pick<T.ShaderMaterial,'vertexShader'|'fragmentShader'>}
