import {abs,clamp,cos,dist,hypot,max,min,offset,sin,wrap} from './math'
import type {P,Pose} from './math'

// All distances in metres. Boom length is measured along the top rail
// from the rotation spindle to the level pivot of the rescue basket.
export const bodyRuns=[-3.793,-1.831,0,1.831,3.793]
export const axleZ=[-3.486,1.444,3.574]
export const swivel=2.821,pin=3.329
export const nose=-5.01,tail=4.99,tyre=.563
export const minBoom=6.402,maxBoom=34.18,sections=6
export const cradle=.717,deckDrop=.342
export const folded=.061,topPitch=1.447,bottomPitch=-.428
export const stabilizerLift=.147,stabilizerReach=2.113
export const mount=1.12
export const footZ=[-2.217,4.437]
export type XYZ=P&{y:number}
export type Panel=XYZ&{yaw:number}
export type Reach={yaw:number;pitch:number;length:number}
export type Aim={u:number;y:number}
export const moveTo=(x:number,y:number,v:number)=>x+clamp(y-x,-v,v)
const approachAngle=(a:number,b:number,d:number)=>wrap(a+clamp(wrap(b-a),-d,d))
export const localPoint=(p:XYZ,yaw:number,f:number,r:number,h:number):XYZ=>({...offset(p,yaw,f,r),y:p.y+h})
export function hinge(base:Pose,feet=1):XYZ{
 return localPoint(base,base.yaw,-swivel,0,pin+feet*stabilizerLift)
}
export function basket(h:XYZ,a:Reach):XYZ{
 return localPoint(h,a.yaw,cradle+a.length*cos(a.pitch),0,a.length*sin(a.pitch)-deckDrop)
}
export const monitorPivot=(floor:XYZ,yaw:number)=>localPoint(floor,yaw,.572,-.526,mount)
export function poseFor(h:XYZ,target:XYZ):Reach{
 const forward=max(.001,dist(h,target)-cradle),dy=target.y-h.y+deckDrop
 return {yaw:Math.atan2(target.x-h.x,h.z-target.z),pitch:clamp(Math.atan2(dy,forward),bottomPitch,topPitch),
  length:clamp(hypot(forward,dy),minBoom,maxBoom)}
}
// U increases to the operator's right when looking at the building.
export const onWall=(wall:Pose,a:Aim,stand=0)=>localPoint(wall,wall.yaw,stand,-a.u,a.y)
export const offWall=(wall:Pose,p:P)=>(p.x-wall.x)*sin(wall.yaw)-(p.z-wall.z)*cos(wall.yaw)
export const acrossWall=(wall:Pose,p:P)=>-(p.x-wall.x)*cos(wall.yaw)-(p.z-wall.z)*sin(wall.yaw)
export const gap=(a:XYZ,b:XYZ)=>hypot(dist(a,b),a.y-b.y)
export const stow=(base:Pose)=>({yaw:base.yaw,pitch:folded,length:minBoom})

// Simulated wind and gravity are held for the short life of a spray
// packet. Solve flight time first so aiming works from a moving platform.
export type Stream={start:XYZ;speed:XYZ;force:XYZ;duration:number;end:XYZ}
export type Spray=Stream&{age:number;size:number;delivered:boolean}
export const nozzleSpeed=29.57
export function ballistic(start:XYZ,end:XYZ,breeze:number):Stream|undefined{
 const x=end.x-start.x,y=end.y-start.y,z=end.z-start.z
 const force={x:breeze,y:-13.12,z:-.392*breeze}
 const s=x*x+y*y+z*z
 if(s<.01)return
 const b=nozzleSpeed*nozzleSpeed+x*force.x+y*force.y+z*force.z
 const disc=b*b-s*(force.x**2+force.y**2+force.z**2)
 if(disc<0||b<=0)return
 const duration=Math.sqrt(2*s/(b+Math.sqrt(disc)))
 const speed={x:x/duration-force.x*duration*.5,y:y/duration-force.y*duration*.5,z:z/duration-force.z*duration*.5}
 return {start,end,force,speed,duration}
}
export function writeJet(a:Stream,t:number,out:XYZ){
 const {start:p,speed:v,force:g}=a
 const f=t*t*.5
 out.x=p.x+v.x*t+g.x*f;out.y=p.y+v.y*t+g.y*f;out.z=p.z+v.z*t+g.z*f
 return out
}
export const sampleJet=(a:Stream,t:number)=>writeJet(a,t,{x:0,y:0,z:0})

export class BasketRig implements Reach{
 yaw=0
 pitch=folded
 length=minBoom
 // 0–1 travel: horizontal slide, then jack extension, then chassis lift.
 feet=0
 tilt=0
 pan=0
 flow=0
 pressure=1
 overload=false
 moving=false
 get spread(){return clamp(this.feet/.56)}
 get lower(){return clamp((this.feet-.56)/.31)}
 get lift(){return clamp((this.feet-.87)/.13)}
 get reach(){return (this.length-minBoom)/(maxBoom-minBoom)}
 get retracted(){return this.length<=minBoom+.001&&this.pitch<=folded+.002}
 get parked(){return this.retracted&&this.feet<.001}
 floor(p:Pose){return basket(hinge(p,this.lift),this)}
 constructor(base:Pose){this.yaw=base.yaw}
 reset(base:Pose){
  this.feet=this.flow=this.tilt=this.pan=0;this.moving=this.overload=false;this.pressure=1
  this.yaw=base.yaw;this.pitch=folded;this.length=minBoom
 }
 deploy(dt:number){this.feet=min(1,this.feet+.521*dt);return this.feet>=1}
 // Retract before the turn, and only lower the basket once it is over
 // the transport cradle. The cage stays level through the entire arc.
 pack(base:Pose,dt:number){
  this.flow=0;this.moving=true
  if(this.pitch<folded){this.pitch=moveTo(this.pitch,folded,.791*dt);return false}
  if(this.reach>.0001){
   this.length=moveTo(this.length,minBoom,16*dt);return false
  }
  this.length=minBoom
  if(abs(wrap(base.yaw-this.yaw))>.001){
   this.yaw=approachAngle(this.yaw,base.yaw,1.547*dt)
   this.pitch=moveTo(this.pitch,.361,dt)
   return false
  }
  this.yaw=base.yaw
  this.pitch=moveTo(this.pitch,folded,dt*.8)
  if(this.pitch>folded)return false
  this.feet=max(0,this.feet-dt*.772)
  this.moving=this.feet>0
  return !this.moving
 }
 // The carriage waits for the outriggers, then slews and telescopes.
 // Intersect its swept radius with the wall half-space. In particular a
 // descending cage must retract before it can reach the lower windows.
 follow(base:Pose,wall:Pose,goal:XYZ,dt:number){
  if(this.feet<1)return false
  const h=hinge(base)
  const demand=poseFor(h,goal)
  const speed=1-.381*this.reach
  const yaw=approachAngle(this.yaw,demand.yaw,min(1.082*speed,8.78/this.length)*dt)
  const forward=-cos(yaw-wall.yaw)
  const room=forward<=.001?100:(offWall(wall,h)-1.814)/forward-cradle
  // Keep a low-angle handoff clear of the cab. Limit angular rates
  // by the velocity of the outer platform as the boom comes out.
  const byCab=abs(wrap(yaw-base.yaw))<.88
  const target=byCab?max(.169,demand.pitch):demand.pitch
  const next=moveTo(this.pitch,target,min(.736*speed,7.23/this.length)*dt)
  const extending=abs(wrap(yaw-demand.yaw))<.543
  const length=moveTo(this.length,extending?demand.length:minBoom,9.24*dt)
  // Limits are measured above the supports, including elevated streets.
  const pitch=max(next,Math.asin(clamp((base.y+.46+deckDrop-h.y)/length,-1,1)))
  const maxLength=room/cos(pitch)
  const safe=max(minBoom,min(length,maxLength))
  this.moving=Math.abs(this.length-safe)+Math.abs(this.pitch-pitch)+Math.abs(this.yaw-yaw)>.000012
  this.yaw=yaw;this.pitch=pitch;this.length=safe
  return gap(this.floor(base),goal)<.18
 }
 aim(base:Pose,target:XYZ,breeze:number){
  const start=monitorPivot(this.floor(base),this.yaw)
  const stream=ballistic(start,target,breeze)
  if(stream){
   const v=stream.speed
   this.pan=wrap(Math.atan2(v.x,-v.z)-this.yaw)
   this.tilt=Math.atan2(v.y,hypot(v.x,v.z))
  }
  return stream
 }
 pump(dt:number,trigger:boolean){
  if(this.overload&&this.pressure>.735)this.overload=false
  if(trigger&&!this.overload){
   this.pressure=max(0,this.pressure-.146*dt)
   if(this.pressure<=0)this.overload=true
  }else this.pressure=min(1,this.pressure+.386*dt)
  this.flow=moveTo(this.flow,trigger&&!this.overload?1:0,7.58*dt)
 }
}

// Shots are world-space samples. Rotating the platform cannot bend a jet
// already in flight. Each packet transfers its impulse exactly once.
export class WaterLine{
 shots:Spray[]=[]
 private clock=0
 private static quantum=1/60
 reset(){this.shots.length=0;this.clock=0}
 advance(dt:number,stream:Stream|undefined,pressure:number,contact:(q:Spray,amount:number)=>void){
  const tick=WaterLine.quantum
  this.clock+=dt
  while(this.clock>=tick-1e-9){
   this.clock-=tick
   if(stream&&pressure>.015)this.shots.push({...stream,age:this.clock-dt,size:pressure,delivered:false})
  }
  let kept=0
  for(const q of this.shots){
   q.age+=dt
   if(!q.delivered&&q.age>=q.duration){
    q.delivered=true
    contact(q,q.size*tick)
   }
   if(q.age<q.duration+.464)this.shots[kept++]=q
  }
  this.shots.length=kept
 }
}
