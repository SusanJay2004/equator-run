import {abs,cos,dist,heading,Pose,sin} from '../math'
import {Input,Motor} from '../motion'
import {Breakwater,Passage} from '../breakwater'
import {aftBoat,berth,deckStep,flightDoor,gang,landing} from '../liner'
import {TideRaid} from '../tide'
import {cruiseAngle,landward,launch,pad} from './port'
import type {Island} from './island'

const west=[
 [653,2201],[360,2212],[168,2408],[138,2736],[-158,2926],[-521,2871],[-889,2719],[-1140,2493],[-1423,2257],[-1820,2201]
]
const bay=[
 [687,1976,83],[497,1694,168],[473,1408,234],[706,1159,273],[920,937,259],[1005,554,246],
 [967,112,221],[739,-42,149],[465,121,73]
]
export function escapeBy(air:boolean,assist:boolean){
 const start=air?{...pad,y:pad.y+.474}:launch
 const gates:Passage[]=[]
 for(const [x,z,y] of air?bay:west){
  const origin=gates[gates.length-1]??start
  gates.push({x,z,y:air?y:start.y,r:air?gates.length===8?39:51:32,yaw:heading(origin,{x,z})})
 }
 const spawn={...start,yaw:gates[0].yaw}
 return new Breakwater(air,assist,{spawn,gates})
}
// Cabin motion and deck navigation use the same metre frame. Only the
// active passenger is mapped into the world. End the frame transform as
// soon as an escape switches to a real vessel or helicopter.
export function strideDeck(p:Motor,k:Input,dt:number){
 const prev=p.pose()
 p.integrateVelocity(dt,k,.16,false)
 p.x+=p.vx*dt;p.z+=p.vz*dt
 if(!deckStep(p,prev,dt)){
  const x0=berth.x
  if(prev.z>gang.start+.011){
   p.x=prev.x;p.z=prev.z;p.vx=p.vz=p.speed=0
   return
  }
  const limit=p.z>gang.start-1.34?4.376:6.874
  if(abs(p.x-x0)>limit){p.x=prev.x;p.vx=0}
  if(p.z<871.68){p.z=prev.z;p.vz=0}
  p.y=.157
  if(p.air){
   p.vy-=16*dt
   p.y=Math.max(.157,prev.y+p.vy*dt)
   if(p.y<=.157)p.air=false
  }
 }
 p.grounded=!p.air
 p.speed=dist(p,prev)/dt
}
export class Manifest{
 effect?:(cue:import('../tide').RaidCue)=>void
 readonly guest:Motor
 private away=false
 constructor(readonly i:Island,readonly raid?:TideRaid,origin:Pose=landing){
  this.guest=new Motor(origin)
  this.guest.mode=i.p.mode='foot'
  i.p.place(landward(this.guest))
  this.sync()
  i.sync()
 }
 get p(){return this.away?this.i.p:this.guest}
 get offshore(){return this.away}
 private sync(){
  const left=this.guest,v=this.i.p
  if(left.mode!=='foot'){
   if(!this.away){
    v.mode=left.mode;v.place(left.pose())
    v.durability=v.boost=100
    v.roll=v.pitch=0
    this.away=true
    this.i.sync();this.i.follow.set(v.yaw,0)
   }
   return
  }
  const a=landward(left)
  const c=cos(cruiseAngle),s=sin(cruiseAngle)
  Object.assign(v,a)
  v.step=left.step;v.duck=left.duck;v.swim=left.swim;v.crouch=left.crouch
  v.air=left.air;v.grounded=left.grounded
  v.vx=c*left.vx-s*left.vz;v.vz=s*left.vx+c*left.vz;v.vy=left.vy
  v.stride=v.speed=left.speed
 }
 key(code:string){
  const result=this.raid?.key(this.p,code)
  this.sync()
  return result
 }
 advance(k:Input,dt:number){
  const p=this.p,r=this.raid
  if(!r)strideDeck(p,k,dt)
  else{
   r.advance(p,k,dt,this.i.clock,(u,wet)=>{
    if(!this.away)strideDeck(p,u,dt)
    else this.i.p.travel(u,wet,dt)
   })
   if(this.effect)for(const cue of r.sounds)this.effect(cue)
   r.sounds.length=0
  }
  this.sync()
 }
}
export const gangOrigin=(from?:'walk'|'heli'|'boat')=>from==='heli'?flightDoor:from==='boat'?aftBoat:landing
