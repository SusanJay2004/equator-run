import * as T from 'three'
import type {BatchData} from '../../src/geometry'

/** Copy into immutable, centimetre-ready vertex streams. Never mutate a
 * prototype in place: telescoping roofs, wheels, trees and vehicles may
 * all reuse the same geometry several times in the same sector. */
export function capture(g:T.BufferGeometry,matrix:T.Matrix4,mat:T.Material):BatchData{
 const p=g.getAttribute('position'),uv=g.getAttribute('uv')
 if(!g.getAttribute('normal'))g.computeVertexNormals()
 const n=g.getAttribute('normal'),c=g.getAttribute('tint')||g.getAttribute('color'),s=g.getAttribute('surface')
 const count=p.count,coords=new Float32Array(5*count),dirs=new Int8Array(3*count),tags=new Uint8Array(4*count)
 const Single=count<=65535?Uint16Array:Uint32Array
 const indices=g.index?new Single(g.index.array):new Single(count)
 if(!g.index)for(let i=0;i<count;i++)indices[i]=i
 const N=new T.Matrix3().getNormalMatrix(matrix),v=new T.Vector3()
 const base=(mat as T.MeshBasicMaterial).color?.clone().convertLinearToSRGB()||new T.Color(0xffffff)
 for(let i=0;i<count;i++){
  v.fromBufferAttribute(p,i).applyMatrix4(matrix).toArray(coords,i*5)
  coords[i*5+3]=uv?uv.getX(i):0;coords[i*5+4]=uv?uv.getY(i):0
  v.fromBufferAttribute(n,i).applyNormalMatrix(N)
  for(let j=0;j<3;j++){
   dirs[i*3+j]=Math.round(127*v.getComponent(j))
   const val=c?c.getComponent(i,j):j===0?base.r:j===1?base.g:base.b
   tags[i*4+j]=Math.round(255*Math.min(1,Math.max(0,val)))
  }
  tags[i*4+3]=s?s.getX(i):0
 }
 if(matrix.determinant()<0)for(let i=0;i<indices.length;i+=3){
  const t=indices[i];indices[i]=indices[i+1];indices[i+1]=t
 }
 return {coords,tags,dirs,indices}
}

export function collect(root:T.Object3D,onMesh:(o:T.Mesh,g:T.BufferGeometry,m:T.Matrix4,a:T.Material)=>void){
 root.updateMatrixWorld(true)
 root.traverseVisible(v=>{
  const o=v as T.Mesh
  if(!o.isMesh||!o.geometry.attributes.position?.count)return
  const mat=Array.isArray(o.material)?o.material[0]:o.material
  if(!mat||!mat.visible||mat.opacity<=0)return
  if((o as T.InstancedMesh).isInstancedMesh){
   const repeated=o as T.InstancedMesh,local=new T.Matrix4()
   for(let i=0;i<repeated.count;i++){
    repeated.getMatrixAt(i,local)
    local.premultiply(o.matrixWorld)
    if(Math.abs(local.determinant())>1e-9)onMesh(o,o.geometry,local,mat)
   }
  }else onMesh(o,o.geometry,o.matrixWorld,mat)
 })
}
