import * as T from 'three'
import {S} from './geometry'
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
export function depthShell(g:T.BufferGeometry,material:T.Material,layer:number):DepthShell|undefined{
 const id=g.attributes.surface,xyz=g.attributes.position,base=g.index?.array
 if(!id||!xyz||!base)return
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
 if(near.length+far.length<16)return
 // Reference the original position buffer. The only extra GPU storage is
 // a short index list with the biggest triangles at the beginning.
 const mask=new T.BufferGeometry()
 mask.setAttribute('position',xyz)
 mask.setIndex(far.concat(near))
 mask.boundingSphere=g.boundingSphere
 const mesh=new T.Mesh(mask,material)
 mesh.layers.set(layer);mesh.matrixAutoUpdate=false;mesh.renderOrder=-1000
 return {mesh,near:near.length+far.length,far:far.length}
}
