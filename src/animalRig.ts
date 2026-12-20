import * as T from 'three'
import {Batch,add,type V} from './geometry'
import type {Beast} from './habitats'
import {clamp} from './math'

export const maxJoints=28
export const bone={body:0,head:1,jaw:2,eyes:3,tail:4,limb:12,leg:16,paw:20,wing:24,flight:26} as const
export const coat={plain:0,fur:1,plume:2,scales:3,horn:4,eye:5,shine:6,pad:7,tabby:8,speck:9,velvet:10,fish:11,ruby:12,iris:13,claw:14}
type Joint={anchor:V;offset:V;parent:number;index:number}
type Blend=(x:number,y:number,z:number)=>number
type Section={a:number;b:number;bone:Joint;blend?:Blend}
export type Animate=(rig:PosePalette,who:Beast)=>void

// A skin lives in the bind pose, in metres. Soft transitions at the base
// of the neck, tail vertebrae and wing tips blend two neighbouring frames.
export class Anatomy{
 private skin=new Batch()
 private ranges:Section[]=[]
 readonly limbs:Joint[]=[]
 readonly order:Joint[]=[]
 node(id:number,parent:number,x:number,y:number,z:number){
  if(this.limbs[id]||id>=maxJoints)throw Error('Invalid animal joint '+id)
  const offset:V=[x,y,z]
  const n={anchor:parent<0?offset:add(this.limbs[parent].anchor,offset),parent,offset,index:id}
  this.limbs[id]=n;this.order.push(n)
 }
 paint(j:number,build:(b:Batch)=>void,blend?:Blend){
  const a=this.skin.vertices,n=this.limbs[j]
  this.skin.place(...n.anchor,0,()=>build(this.skin))
  this.ranges.push({a,b:this.skin.vertices,bone:n,blend})
 }
 geometry(){
  const geo=this.skin.geometry(),n=geo.attributes.position
  const joints=new Float32Array(n.count*3)
  for(const {a,b,bone,blend} of this.ranges){
   const {index,parent,anchor:[x,y,z]}=bone
   for(let i=a;i<b;i++){
    joints[i*3]=index;joints[i*3+1]=parent<0?index:parent
    joints[i*3+2]=blend?clamp(blend(n.getX(i)-x,n.getY(i)-y,n.getZ(i)-z)):0
   }
  }
  const g=new T.InstancedBufferGeometry()
  for(const [name,v] of Object.entries(geo.attributes))g.setAttribute(name,v)
  g.setAttribute('jointPair',new T.BufferAttribute(joints,3))
  g.setIndex(geo.index);g.instanceCount=0
  return g
 }
}
export class PosePalette{
 private root=new T.Object3D()
 private all=Array.from({length:maxJoints},()=>new T.Object3D())
 begin(plan:Anatomy,q:Beast){
  const root=this.root
  root.position.set(q.x,q.y,q.z)
  root.rotation.set(q.pitch,-q.yaw,q.roll,'YXZ')
  root.scale.setScalar(q.size);root.updateMatrix()
  for(const j of plan.order){
   const m=this.all[j.index]
   m.rotation.set(0,0,0,'YXZ');m.scale.set(1,1,1);m.position.set(...j.offset)
  }
 }
 joint(i:number){return this.all[i]}
 // Three texels per joint. The inverse bind pose is just a translation.
 write(plan:Anatomy,row:Float32Array,start:number){
  for(const j of plan.order){
   const v=this.all[j.index],p=j.parent<0?this.root:this.all[j.parent]
   v.updateMatrix();v.matrix.premultiply(p.matrix)
   const e=v.matrix.elements,[x,y,z]=j.anchor
   for(let k=0;k<3;k++){
    const i=start+j.index*12+k*4
    row[i]=e[k];row[i+1]=e[k+4];row[i+2]=e[k+8]
    row[i+3]=e[k+12]-x*e[k]-y*e[k+4]-z*e[k+8]
   }
  }
 }
}
export type AnimalRig={plan:Anatomy;animate:Animate}
export function wink(seconds:number){
 const z=(seconds*1.03+53)%4.71
 return .045+.955*clamp(14.1*Math.abs(z-1.67))
}
