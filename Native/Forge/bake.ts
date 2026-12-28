import {BufferGeometry,Material,Mesh,Object3D,Matrix4,Matrix3,Vector3} from 'three'
import {type BatchData} from '../../src/geometry'

export const studio={mat:new Material()}
// Convert the original authored mesh attributes to the parcel vertex
// format. Both interleaved and normalised attributes use getComponent.
export function convert(g:BufferGeometry,matrix?:Matrix4,fallback=0xe7e8e9,surface=0):BatchData{
 const pos=g.getAttribute('position'),uv=g.getAttribute('uv'),n=g.getAttribute('normal')
 const tint=g.getAttribute('tint'),s=g.getAttribute('surface')
 const count=pos.count,coords=new Float32Array(count*5),dirs=new Int8Array(count*3),tags=new Uint8Array(count*4)
 const part=new Vector3(),normal=matrix?new Matrix3().getNormalMatrix(matrix):undefined
 for(let i=0;i<count;i++){
  part.set(pos.getX(i),pos.getY(i),pos.getZ(i))
  if(matrix)part.applyMatrix4(matrix)
  part.toArray(coords,i*5)
  if(uv){coords[i*5+3]=uv.getX(i);coords[i*5+4]=uv.getY(i)}
  if(n)part.set(n.getX(i),n.getY(i),n.getZ(i));else part.set(0,1,0)
  if(normal)part.applyNormalMatrix(normal)
  for(let k=0;k<3;k++){
   dirs[i*3+k]=Math.round(127*part.getComponent(k))
   tags[i*4+k]=tint?Math.round(255*tint.getComponent(i,k)):fallback>>(16-8*k)&255
  }
  tags[i*4+3]=s?s.getX(i):surface
 }
 const indices=new Uint32Array(g.index?.count??count)
 for(let i=0;i<indices.length;i++)indices[i]=g.index?g.index.getX(i):i
 if(matrix&&matrix.determinant()<0)for(let i=0;i<indices.length;i+=3){
  const a=indices[i];indices[i]=indices[i+1];indices[i+1]=a
 }
 return {coords,dirs,tags,indices}
}
export function bake(o:Object3D,skip:Object3D[]=[]){
 o.updateWorldMatrix(true,true)
 const out:BatchData[]=[]
 const inv=o.matrixWorld.clone().invert()
 function visit(p:Object3D){
  if(skip.includes(p))return
  if(p instanceof Mesh)out.push(convert(p.geometry,inv.clone().multiply(p.matrixWorld)))
  for(const c of p.children)visit(c)
 }
 visit(o)
 return out
}
