import {readFileSync} from 'node:fs'
import {join} from 'node:path'
import * as T from 'three'
import {Motion,converted} from './actor'
import {Carrier} from '../../src/sg/carrier'
import {cars,motorSlot} from '../../src/motion'
import {frameFor} from '../../src/sg/cast'
import type {PilotRig} from '../../src/sg/touring'
import type {Traveller} from '../../src/sg/traveller'
import {BasketRig} from '../../src/swiftRig'
import {LadderView} from '../../src/ladder'

type Joint={name:string,parent:number,at:number[],xyz:[number,number,number,T.EulerOrder],basis:number[],scale:number[]}
type Blueprint={id:number,nodes:Joint[],shape:number,control:number,parts:Record<string,number>,wheels:any[],doors:any[],blades:number[],view:any,ladder?:any}
export const vehicleIndex=(mode:string,model:number)=>mode==='boat'?-1:mode==='heli'?-2:mode==='plane'?-3:model
const v=()=>new T.Vector3(),q=()=>new T.Quaternion()
export function rootPose(o:T.Object3D,result:Float64Array){
 const pos=o.getWorldPosition(v()),a=o.getWorldQuaternion(q())
 result.set([-pos.z*100,pos.x*100,pos.y*100,...converted(a),o.scale.x])
}

/** Reconstitute only pivots and anchor points. No buffers, WebGL or
 * artwork is created by the simulation. The original IK and suspension
 * code sees the same right-handed graph it was authored against. */
export class Motor{
 readonly nodes:T.Object3D[]=[]
 private bind:T.Quaternion[]=[]
 private inverse:T.Quaternion[]=[]
 private readonly scratchQ=q()
 private readonly scratchP=v()
 private readonly stream:Float32Array
 private readonly raw:any
 readonly pilot:PilotRig
 readonly root:T.Object3D
 constructor(readonly bp:Blueprint){
  this.stream=new Float32Array(7*bp.nodes.length)
  for(const j of bp.nodes){
   const o=new T.Group()
   o.position.fromArray(j.at)
   o.rotation.set(...j.xyz)
   o.scale.fromArray(j.scale)
   if(j.parent>=0)this.nodes[j.parent].add(o)
   this.nodes.push(o)
   this.bind.push(q().fromArray(j.basis))
   this.inverse.push(q().fromArray(j.basis).invert())
  }
  const at=(i:number)=>this.nodes[i]
  const {id,view}=bp
  const shape=at(bp.shape),control=at(bp.control)
  this.root=at(0)
  const raw=this.raw=Object.create(frameFor(id).prototype)
  const sport=id===0||id===3,tour=!sport&&id>=0&&(id<8||id===12||id>=14)
  const signals=new T.Vector4(),damage=signals.clone(),washer=signals.clone()
  const paint={signals,damage,washer}
  const helmet=new T.Group()
  Object.assign(raw,{
   ...view,id,group:this.root,shape,body:shape,chassis:shape,helm:control,control,
   d:{time:0,u:{weather:{value:new T.Vector4()}}},eye:v().fromArray(view.eye??[0,0,0]),
   seatPose:v().fromArray(view.seatPose??[0,0,0]),headCover:()=>helmet,
   bars:view.bars??new T.Object3D(),bike:id===9,bicycle:id===11,
   aim:sport?q():new T.Euler(),spot:v(),euler:new T.Euler(),pan:q(),yaw:q(),q:q(),
   wheels:bp.wheels.map(w=>({...w,axis:at(w.pin),pivot:at(w.pin),rolling:at(w.spool),hub:at(w.spool)})),
   doors:bp.doors.map(d=>({...d,panel:at(d.panel)})),blades:bp.blades.map(at),
   inside:()=>{},lacquer:paint,paintwork:paint
  })
  for(const [name,i] of Object.entries(bp.parts))raw[name]=at(i)
  if(tour)raw.doorsOpen=(u:number)=>{if(raw.pivotDoor)raw.pivotDoor.rotation.y=-1.19*u}
  if(id===-2||id===-3){
   raw.seat=Carrier.prototype.seat
  }
  if(bp.ladder){
   const a=bp.ladder
   const l=raw.ladder=Object.create(LadderView.prototype)
   for(const s of ['deck','tilt','platform','sleeve','piston','nozzle'])l[s]=at(a[s])
   l.rungs=a.rungs.map(at);l.rails=a.rails.map(at)
   l.jacks=a.jacks.map((j:any)=>({...j,jack:at(j.jack),foot:at(j.foot)}))
   l.axis=v().set(0,0,-1);l.direction=v()
   raw.rig=new BasketRig({x:0,y:0,z:0,yaw:0})
  }
  this.pilot=raw
 }
 deploy(q:import('../../src/fireShift').FireShift,yaw:number){this.raw.ladder?.update(yaw,q.rig,q.gate)}
 move(p:Traveller,t:number,rain:number,door:number){
  const {id}=this.bp,c=this.raw
  c.d.time=t;c.d.u.weather.value.w=rain
  this.root.position.set(p.x,p.y+p.heave,p.z)
  this.root.rotation.set(p.grade,-p.yaw,p.bank,'YXZ')
  this.pilot.pose({speed:p.speed,steering:id===-2?-p.roll*3:p.steering,
   wheel:p.wheel,brake:p.stopping,dents:p.dents,pitch:p.pitch*(id<0?1:.436),
   roll:p.roll*(id<0?1:.57),siren:p.siren,
   gearHeight:id===-3&&!p.grounded?(p.radioHeight??0)+.54*Math.min(p.vy??0,0):0})
  if(c.drive)c.drive(p)
  if(c.doorsOpen)c.doorsOpen(door)
  if(id===-2){c.main.rotation.y=t*34.157;c.torque.rotation.x=t*151.35}
 }
 seat(m:Motion,stamp:number,turn:number,cockpit:boolean,where:Float64Array){
  m.reset()
  this.pilot.seat(m.actor,stamp,turn,cockpit)
  rootPose(m.actor.group,where)
 }
 /** Model-space bind rotations are baked into the vertices at export.
  * Cancel them on both ends of every local pivot, including the
  * helicopter's inclined tail rotor. Actor transform is sent separately. */
 bones(){
  const a=this.stream,r=this.scratchQ,p=this.scratchP
  a[6]=1
  for(let j=1,k=7;j<this.nodes.length;j++,k+=7){
   const node=this.nodes[j],parent=this.bp.nodes[j].parent
   p.copy(node.position).applyQuaternion(this.bind[parent])
   r.copy(this.bind[parent]).multiply(node.quaternion).multiply(this.inverse[j]).normalize()
   a[k]=-100*p.z;a[k+1]=100*p.x;a[k+2]=100*p.y
   a[k+3]=r.z;a[k+4]=-r.x;a[k+5]=-r.y;a[k+6]=r.w
  }
  return a
 }
}
export class MotorPool{
 private blueprints:Blueprint[]
 private items=new Map<number,Motor>()
 constructor(dir:string){
  this.blueprints=JSON.parse(readFileSync(join(dir,'Fleet.json'),'utf8'))
  if(this.blueprints.length!==cars.length+3)throw Error('Incomplete vehicle library')
 }
 variant(id:number){
  let item=this.items.get(id)
  if(!item){
   const bp=this.blueprints[motorSlot(id)]
   if(!bp||bp.id!==id||bp.nodes.length>160)throw Error('Unknown model '+id)
   item=new Motor(bp)
   this.items.set(id,item)
  }
  return item
 }
}
