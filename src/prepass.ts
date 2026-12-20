import * as T from 'three'
import {BatchData,S} from './geometry'
import {cityVertex} from './shaders'

// These materials punch holes in the depth buffer. Include only triangles
// which always write a colour in the main view. Animated trees and windows
// with separate materials are rejected by the caller.
const cutout=new Uint8Array(256)
for(const k of [S.utility,S.festival,S.porcelain,S.way,S.lit,S.print,S.signLight,S.frond,S.fanlight,S.grille])cutout[k]=1

export function depthMaterial(){
 // Use exactly the city vertex transform. Building a model-view matrix
 // on the CPU instead introduces visible precision errors at large x/z.
 return new T.ShaderMaterial({vertexShader:cityVertex,fragmentShader:'void main(){gl_FragColor=vec4(0.);}',
  polygonOffset:true,polygonOffsetFactor:0,polygonOffsetUnits:1,colorWrite:false,side:T.DoubleSide})
}

export type DepthShell={mesh:T.Mesh;far:number;near:number}
export type DepthCut={indices:Uint16Array|Uint32Array,far:number}|null
type Source={getX:(i:number)=>number,getY:(i:number)=>number,getZ:(i:number)=>number}
function select(base:ArrayLike<number>,xyz:Source,id:Pick<Source,'getX'>,vertices:number):DepthCut{
 const near:number[]=[],far:number[]=[]
 for(let i=0;i<base.length;i+=3){
  const a=base[i],b=base[i+1],j=base[i+2]
  if(cutout[id.getX(a)])continue
  const x=xyz.getX(a),y=xyz.getY(a),z=xyz.getZ(a)
  const dx=xyz.getX(b)-x,dy=xyz.getY(b)-y,dz=xyz.getZ(b)-z
  const rx=xyz.getX(j)-x,ry=xyz.getY(j)-y,rz=xyz.getZ(j)-z
  const area4=(dy*rz-dz*ry)**2+(dz*rx-dx*rz)**2+(dx*ry-dy*rx)**2
  if(area4>80**2)far.push(a,b,j)
  else if(area4>5.6**2)near.push(a,b,j)
 }
 const n=near.length+far.length
 if(n<16)return null
 const indices=vertices>65535?new Uint32Array(n):new Uint16Array(n)
 indices.set(far);indices.set(near,far.length)
 return {indices,far:far.length}
}

export function packDepth({coords,tags,indices}:BatchData):DepthCut{
 const xyz={getX:(i:number)=>coords[5*i],getY:(i:number)=>coords[5*i+1],getZ:(i:number)=>coords[5*i+2]}
 return select(indices,xyz,{getX:i=>tags[4*i+3]},coords.length/5)
}

export function depthShell(g:T.BufferGeometry,material:T.Material,layer:number,prepared?:DepthCut):DepthShell|undefined{
 const id=g.attributes.surface,xyz=g.attributes.position,base=g.index?.array
 if(!id||!xyz||!base)return
 const cut=prepared===undefined?select(base,xyz,id,xyz.count):prepared
 if(!cut)return
 // Reference the original position buffer. The only extra GPU storage is
 // a short index list with the biggest triangles at the beginning.
 const mask=new T.BufferGeometry()
 mask.setAttribute('position',xyz)
 mask.setIndex(new T.BufferAttribute(cut.indices,1))
 mask.boundingSphere=g.boundingSphere
 const mesh=new T.Mesh(mask,material)
 mesh.layers.set(layer);mesh.matrixAutoUpdate=false;mesh.renderOrder=-1000
 return {mesh,near:cut.indices.length,far:cut.far}
}
