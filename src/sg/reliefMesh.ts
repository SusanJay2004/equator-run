import * as T from 'three'
import type {Elevation} from './atlas'
import {shoreSide} from './coastline'

/** Concentric regular grids, stitched across each change of spacing.
 * The centre keeps the real 16 m lattice. All three rings share the same
 * vertices at their seams, even where four fine edges meet a coarse cell. */
export function reliefGrid(tile=shoreSide){
 const nodes=new Map<number,number>()
 const coords:number[]=[],indices:number[]=[]
 const node=(x:number,z:number)=>{
  const k=x+z*32768
  const old=nodes.get(k)
  if(old!==undefined)return old
  const i=coords.length/3
  nodes.set(k,i);coords.push(x,0,z)
  return i
 }
 function ring(inner:number,outer:number,step:number,prior:number){
  for(let z=-outer;z<outer;z+=step)for(let x=-outer;x<outer;x+=step){
   if(x>=-inner&&x<inner&&z>=-inner&&z<inner)continue
   const u=x+step,v=z+step
   const a=node(x,z),b=node(x,v),c=node(u,v),d=node(u,z)
   const vertical=inner>0&&z>=-inner&&z<inner&&(x===inner||u===-inner)
   const horizontal=inner>0&&x>=-inner&&x<inner&&(z===inner||v===-inner)
   if(!vertical&&!horizontal){
    indices.push(a,b,d,b,c,d)
    continue
   }
   const core=node(x+step*.5,z+step*.5)
   const edge=(sx:number,sz:number,tx:number,tz:number,split:boolean)=>{
    const n=split?step/prior:1
    let start=node(sx,sz)
    for(let i=1;i<=n;i++){
     const end=node(sx+i*(tx-sx)/n,sz+i*(tz-sz)/n)
     indices.push(start,end,core);start=end
    }
   }
   edge(x,z,x,v,vertical&&x===inner)
   edge(x,v,u,v,horizontal&&v===-inner)
   edge(u,v,u,z,vertical&&u===-inner)
   edge(u,z,x,z,horizontal&&z===inner)
  }
 }
 ring(0,tile*1.5,tile/32,1)
 ring(tile*1.5,tile*4.5,tile/16,tile/32)
 ring(tile*4.5,tile*9.5,tile/4,tile/16)
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(coords,3).setUsage(T.DynamicDrawUsage))
 g.setAttribute('normal',new T.Float32BufferAttribute(new Float32Array(coords.length),3).setUsage(T.DynamicDrawUsage))
 g.setIndex(indices)
 return g
}
export class ReliefMesh{
 readonly mesh:T.Mesh
 private grid=reliefGrid()
 constructor(private height:Elevation,material:T.Material,layer:number){
  this.mesh=new T.Mesh(this.grid,material)
  this.mesh.renderOrder=44
  this.mesh.layers.set(layer)
  this.mesh.frustumCulled=false
 }
 move(x:number,z:number){
  const map=this.height,mesh=this.mesh
  mesh.position.set(x,0,z)
  const pts=this.grid.attributes.position,normals=this.grid.attributes.normal
  const s=8
  for(let i=0;i<pts.count;i++){
   const a=pts.getX(i)+x,b=pts.getZ(i)+z
   const dx=map.y(a-s,b)-map.y(a+s,b),dz=map.y(a,b-s)-map.y(a,b+s)
   const scale=1/Math.sqrt(dx*dx+4*s*s+dz*dz)
   pts.setY(i,map.y(a,b))
   normals.setXYZ(i,dx*scale,2*s*scale,dz*scale)
  }
  pts.needsUpdate=normals.needsUpdate=true
 }
 dispose(){this.grid.dispose();this.mesh.removeFromParent()}
}
