import {blend,label,type Member} from '../../src/link'
import {clamp,dist2,wrap,lerp,offset,smooth} from '../../src/math'
import {JumpTrack,Planted} from '../../src/sg/stride'
import {Traveller} from '../../src/sg/traveller'
import {wheelR} from '../../src/pedals'
import {wheelRadius} from '../../src/line'
import {tyre} from '../../src/swiftRig'
import {vehicleIndex,Motor} from './motor'
import {converted,Motion} from './actor'
import {Quaternion,Vector3} from 'three'
import type {Driver} from './driver'

type Sample=ReturnType<Driver['step']>
type NetworkPose=Member&{axisX?:number;axisF?:number;vy?:number}
type NamePlate={id:number;name:string;kit:number;actor:number;model:number;at:number;wave:boolean;y:number}
export type SharedMotor={state:Member;motor:Motor;at:number;wheel:number}
const blank=new Float32Array()
const idle:[number,number,number,number]=[0,0,0,0]

/** Timestamped playout absorbs jitter without applying a new ease-in on
 * every packet. Never blend across a teleport or a vehicle handover. */
export class MotionStream{
 private samples:{m:NetworkPose,t:number}[]=[]
 push(m:NetworkPose,t:number){
  const last=this.samples.at(-1)
  if(last&&last.t>=t)return
  if(last&&t-last.t>420)this.samples.length=0
  this.samples.push({m,t})
  if(this.samples.length>9)this.samples.shift()
 }
 at(time:number):NetworkPose|undefined{
  const n=this.samples.length
  if(!n)return
  let i=0
  while(i+1<n&&time>this.samples[i+1].t)i++
  const a=this.samples[i],b=this.samples[i+1]
  if(!b||time<=a.t)return a.m
  if(a.m.actor!==b.m.actor||a.m.mode!==b.m.mode||a.m.model!==b.m.model||dist2(a.m,b.m)>62**2)return b.m
  const f=clamp((time-a.t)/(b.t-a.t))
  return {...blend(a.m,b.m,f),yaw:wrap(a.m.yaw+wrap(b.m.yaw-a.m.yaw)*f),
   speed:lerp(a.m.speed,b.m.speed,f),axisX:lerp(a.m.axisX??0,b.m.axisX??0,f),
   axisF:lerp(a.m.axisF??1,b.m.axisF??1,f),vy:lerp(a.m.vy??0,b.m.vy??0,f)}
 }
}

class Rider{
 readonly stream=new MotionStream()
 readonly p:Traveller
 readonly soles=new Planted()
 readonly arc=new JumpTrack()
 readonly root=new Float64Array(8)
 private figure?:Motion
 private vehicle?:Motor
 private air=0
 stamp=0
 constructor(private g:Driver,m:Member){this.p=new Traveller(g.i.access,m)}
 pose(m:NetworkPose,now:number,dt:number){
  const {p,g}=this
  if(!this.figure||this.figure.id!==(m.actor??0)){
   this.figure=new Motion(m.actor??0)
   this.soles.reset()
  }
  const f=this.figure
  const t=now*.001
  p.x=m.x;p.y=m.y;p.z=m.z;p.yaw=m.yaw
  p.mode=m.mode;p.model=m.model;p.color=m.color
  p.stride=Math.abs(m.speed);p.speed=m.speed;p.air=!!m.air
  p.step=m.step??0;p.swim=m.swim??0;p.duck=m.duck??0
  p.axisF=m.axisF??1;p.axisX=m.axisX??0;p.vy=m.vy??0
  if(p.mode==='foot'){
   f.stand()
   this.vehicle=undefined
   const y=p.y-p.swim*(.663-.208*smooth(.262,1.927,p.stride))
   this.root.set([-p.z*100,p.x*100,y*100,0,0,Math.sin(p.yaw*.5),Math.cos(p.yaw*.5),f.actor.scale])
   this.air=lerp(this.air,p.air?1:0,1-Math.exp(-17*dt))
   const feet=this.soles.sample(p,f.id,t,!p.air&&p.duck<.15&&p.swim<.08)
   f.sample({clock:t+1.19*m.id,street:true,greeting:m.emote,phase:p.step,speed:p.stride,
    feet,axisF:p.axisF,axisX:p.axisX,air:this.air,flight:this.arc.sample(p,t),swim:p.swim,
    crouch:p.duck,routine:m.dance,look:Math.sin(.814*t+3.51*m.id)*.122,pitch:.03})
  }else{
   this.air=0
   this.soles.reset();this.arc.reset()
   const id=vehicleIndex(m.mode,m.model)
   if(!this.vehicle||this.vehicle.bp.id!==id)this.vehicle=new Motor(g.cars.variant(id).bp)
   p.steering=m.steer??0;p.stopping=m.stop??0;p.grade=m.grade??0;p.bank=m.bank??0
   p.finish=m.finish??0;p.dents=m.dents??idle
   p.pitch=m.pitch??0;p.roll=m.roll??0;p.wheelie=m.wheelie??0
   const rr=p.bike?.338:p.bicycle?wheelR:p.sidecar?.238:p.large?(p.model===8?wheelRadius:tyre):.35
   p.wheel=wrap(p.wheel+dt*p.speed/rr)
   p.frontWheel=wrap(p.frontWheel+dt*p.speed/(p.bike?.323:rr))
   p.sideWheel=p.wheel
   p.legs.angle=wrap(p.legs.angle+dt*p.speed*1.238)
   this.vehicle.move(p,t,g.i.sky.rain,0)
   this.vehicle.seat(f,t,p.steering,false,this.root)
   f.pack()
  }
  return {figure:f,motor:this.vehicle}
 }
}
export class RemoteFrame{
 readonly members:NamePlate[]=[]
 readonly motors:SharedMotor[]=[]
 private riders=new Map<number,Rider>()
 private data?:Float32Array
 private stamp=0
 pack(g:Driver,a:Sample,peers:Member[],sampleTime:number,now:number,dt:number){
  this.stamp++
  this.members.length=0
  this.motors.length=0
  const roster=g.tour?.players
  if(roster?.length){
   const buf=this.data??=new Float32Array(7*(204+160*7))
   const q=new Quaternion(),p=new Vector3()
   let at=0
   for(const [id,{model,kit}] of roster.slice(0,7).entries()){
    const {group,scale}=model.actor
    group.getWorldPosition(p);group.getWorldQuaternion(q)
    buf.set([-100*p.z-a.place[0],100*p.x-a.place[1],100*p.y-a.place[2],...converted(q),scale],at)
    buf.set(model.pack(),at+8)
    buf[at+203]=0
    this.members.push({id,name:'',kit,actor:model.id,model:-9,wave:false,y:0,at})
    at+=204
   }
   return buf.subarray(0,at)
  }
  if(!peers.length){this.riders.clear();return blank}
  const buf=this.data??=new Float32Array(7*(204+160*7))
  let at=0
  for(const state of peers.slice(0,7)){
   let rider=this.riders.get(state.id)
   if(dist2(a.view,state)>(rider?244:217)**2||Math.abs(a.view.y-state.y)>250)continue
   if(!rider){
    rider=new Rider(g,state)
    this.riders.set(state.id,rider)
   }
   rider.stamp=this.stamp
   rider.stream.push(state,sampleTime)
   const m=rider.stream.at(now-104)!
   const {figure,motor}=rider.pose(m,now,clamp(dt,0,.134))
   const {root,p}=rider
   buf.set(root,at)
   for(let i=0;i<3;i++)buf[at+i]=root[i]-a.place[i]
   buf.set(figure.data,at+8)
   const bones=motor?.bones()||blank
   buf[at+203]=bones.length/7
   buf.set(bones,at+204)
   this.members.push({id:m.id,name:label(m.id),kit:m.kit??0,actor:m.actor??0,model:motor?.bp.id??-9,
    wave:m.emote>.064,y:p.large?421:p.mode==='heli'?380:p.mode==='boat'?277:p.mode==='foot'?209:226,at})
   if(motor)this.motors.push({state:m,motor,at,wheel:p.wheel})
   at+=204+bones.length
  }
  for(const [id,r] of this.riders)if(r.stamp!==this.stamp)this.riders.delete(id)
  return buf.subarray(0,at)
 }
}

// Offscreen wardrobe and lighting fixture only, supplied by the UE replay path.
export function extras(g:Driver,take:number):Member[]{
 const start=g.i.p
 const set=take-300
 if(set<0||set>8)return []
 const result:Member[]=[]
 const models=[0,9,11,10,13,8,12]
 const group=set===0||set===8
 for(let j=0;j<(group?7:1);j++){
  const id=j+1,foot=set===0||set===8&&j<3
  const model=group?models[j-3]??0:models[set-1]
  const v=offset(start,start.yaw,foot?2.1+Math.abs(j-2.7)*.521:group?8:3.8,foot?(j-(group&&set===8?1:3))*1.08:group?(j-4.5)*3.7:.62)
  const yaw=foot?start.yaw+3.23+(j-2.5)*.184:start.yaw+2.72
  result.push({id,x:v.x,z:v.z,y:start.y,yaw,model:foot?0:model,mode:foot?'foot':'car',kit:(j+3+set)%8,
   actor:(id+set)%4,speed:0,step:0,color:j,emote:foot&&id%2?1.68:0,steer:.17})
 }
 return result
}
