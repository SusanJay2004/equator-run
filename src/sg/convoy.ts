import {wheelR} from '../pedals'
import {wheelRadius} from '../line'
import {tyre} from '../swiftRig'
import {Vector3} from 'three'
import {blend,badges,label,type Member} from '../link'
import {clamp,dist2,wrap} from '../math'
import {factory} from '../finish'
import {Cast,type StageBody} from './cast'
import type {CityScene} from './cityScene'
import {avatarPaint} from './island'
import {Traveller} from './traveller'

// A peer has an independent skeleton, vehicle and pilot, but no authority
// over the local physics, inventory or camera. Reuse the player's LOD up
// close, and drop the rig altogether on a long trip across the island.
class Companion{
 target:Member
 at:Member
 body:StageBody
 rig?:Cast
 seen=false
 private tag=document.createElement('span')
 private height=0
 constructor(private v:CityScene,state:Member,container:HTMLElement){
  this.at=this.target=state
  const {sim}=v
  this.body={active:state.actor??0,p:new Traveller(sim.access,state),profile:{kit:state.kit},
   sky:sim.sky,pavement:sim.pavement,atlas:sim.atlas,parked:[],follow:{yaw:state.yaw,inside:false,tilt:0},paintCode:0,door:0}
  this.tag.style.setProperty('--ally',badges[state.id])
  this.tag.hidden=true
  container.append(this.tag)
 }
 step(dt:number,view:boolean){
  const {body:b,target:t}=this,p=b.p
  const m=this.at=blend(this.at,t,1-Math.exp(-16*dt))
  const d=dist2(this.v.sim.p,m)
  const visible=view&&d<(this.rig?236:211)**2&&Math.abs(this.v.sim.p.y-m.y)<280
  if(!visible||b.active!==(m.actor??0)){
   this.release()
   if(!visible)return
  }
  if(!this.rig){
   const {d,words,f,cast}=this.v
   this.rig=new Cast(b,d,f,words,cast.data)
  }
  b.active=m.actor??0;b.follow.yaw=m.yaw
  b.profile.kit=m.kit??0
  b.paintCode=m.tone??avatarPaint(m.color)
  p.mode=m.mode;p.model=m.model;p.color=m.color
  p.x=m.x;p.y=m.y;p.z=m.z;p.yaw=m.yaw
  p.speed=m.speed;p.stride=Math.abs(m.speed)
  p.step=m.step||0;p.duck=m.duck||0;p.swim=m.swim||0;p.air=!!m.air
  p.finish=m.finish??0;p.dents=m.dents??neutral
  p.pitch=m.pitch||0;p.roll=m.roll||0;p.wheelie=m.wheelie||0
  p.steering=m.steer||0;p.stopping=m.stop||0;p.grade=m.grade||0;p.bank=m.bank||0
  const radius=p.bike?.338:p.bicycle?wheelR:p.sidecar?.238:p.large?(p.model===8?wheelRadius:tyre):.35
  p.sideWheel=p.wheel+=dt*p.speed/radius
  p.frontWheel+=dt*p.speed/(p.bike?.323:radius)
  p.legs.angle=wrap(p.legs.angle+dt*p.speed*1.238)
  this.rig.greeting=m.emote
  this.rig.routine=m.dance||0
  this.height=p.large?4.956:p.mode==='heli'?4.354:p.mode==='boat'?3.142:p.mode==='foot'?2.29-p.swim*.68:2.49
  const text=m.emote>.01?(m.mode==='foot'?'挥手  ·  ':'你好  ·  ')+label(m.id):label(m.id)
  if(this.tag.textContent!==text)this.tag.textContent=text
 }
 draw(dt:number){
  if(!this.rig)return
  const v=this.v
  this.rig.show(v.sim.clock,dt,v.spots,v.lights,true)
  this.rig.present(v.spots,v.lights,v.cars,false)
 }
 name(hud:boolean){
  const {tag,v,at:a}=this
  const camera=v.d.camera,pos=camera.position,d=dist2(a,pos)
  if(!hud||!this.rig||d>117**2||d<2.3**2){
   tag.hidden=true;return
  }
  point.set(a.x,a.y+this.height,a.z).project(camera)
  const visible=point.z>0&&point.z<1&&Math.abs(point.x)<.914&&point.y<.81&&point.y>-.88
  tag.hidden=!visible
  if(!visible)return
  const size=clamp(1.2-Math.sqrt(d)*.006,.727,1)
  tag.style.transform='translate3d('+Math.round((1+point.x)*innerWidth*.5)+'px,'+Math.round((1-point.y)*innerHeight*.5)+'px,0) translate(-50%,-100%) scale('+size+')'
 }
 release(){
  this.rig?.dispose();this.rig=undefined
  this.tag.hidden=true
 }
 dispose(){this.release();this.tag.remove()}
}
const point=new Vector3(),neutral=factory()
export class Convoy{
 private peers=new Map<number,Companion>()
 constructor(private v:CityScene,private container:HTMLElement){}
 get count(){return this.peers.size}
 set(states:Member[],self:number){
  for(const c of this.peers.values())c.seen=false
  for(const state of states){
   if(state.id===self){this.v.cast.greeting=state.emote;continue}
   let p=this.peers.get(state.id)
   if(!p)this.peers.set(state.id,p=new Companion(this.v,state,this.container))
   p.seen=true;p.target=state
  }
  for(const [id,p] of this.peers)if(!p.seen){p.dispose();this.peers.delete(id)}
 }
 step(dt:number,visible:boolean){for(const c of this.peers.values())c.step(dt,visible)}
 draw(dt:number){for(const c of this.peers.values())c.draw(dt)}
 names(on:boolean){for(const c of this.peers.values())c.name(on)}
 dispose(){
  this.v.cast.greeting=0
  for(const c of this.peers.values())c.dispose()
  this.peers.clear()
 }
}
