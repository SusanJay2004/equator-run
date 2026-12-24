import {abs,at,clamp,cos,dist,dist2,heading,hypot,lerp,max,min,mix,offset,P,Pose,sin,smooth,wrap} from './math'
import {Driver,Input,neutral} from './vehicles'
import {docks,helipads,World} from './world'

// The route runs under the causeway, doubles back through the bay and
// exits via the navigable channel between the gardens and the east coast.
export const straitCourse=[
 at(40,123),at(165,257),at(364,358),at(511,278),at(486,81),at(315,-5),
 at(141,45),at(66,215),at(202,349),at(388,253),at(543,178),at(715,184),
 at(923,185),at(1129,183),at(1289,64),at(1366,-139),at(1314,-342),
 at(1181,-412),at(1108,-280)
]
export const seaStart=offset(docks[0].sea,heading(docks[0].sea,straitCourse[0]),17)
export const seaPar=128,seaWidth=23,seaSweet=7
export const seaGates=straitCourse.map((p,i)=>{
 const prev=straitCourse[i-1]||seaStart,next=straitCourse[i+1]
 const inYaw=heading(prev,p)
 return {...p,yaw:inYaw+(next?wrap(heading(p,next)-inYaw)*.5:0)}
})
export const launchPose=(lane=0):Pose=>{
 const yaw=heading(seaStart,straitCourse[0])
 return {...offset(seaStart,yaw,0,lane),y:-1.65,yaw}
}
// Reject a grazed outside buoy. Allow a slow re-entry from either direction.
export function crossed(p:P,i:number){
 const a=seaGates[i],x=p.x-a.x,z=p.z-a.z
 if(abs(x*sin(a.yaw)-z*cos(a.yaw))>2.6)return -1
 const miss=abs(x*cos(a.yaw)+z*sin(a.yaw))
 return miss>seaWidth?-1:miss
}
export function skipperInput(p:Driver,i:number,lane:number,pace:number){
 const k=neutral(),a=seaGates[i]
 if(!a)return k
 const target=offset(a,a.yaw,0,lane),r=dist(p,target)
 const course=heading(p,target),slip=wrap(course-p.yaw)
 const next=seaGates[i+1]
 const bend=next?abs(wrap(heading(a,next)-a.yaw))*2:0
 // A boat yaws at rest and carries lateral momentum through the turn.
 const drift=p.vx*cos(course)+p.vz*sin(course)
 k.steer=clamp((slip-.3*drift/max(r,9))*3.4-p.steering*.39,-1,1)
 const speed=abs(slip)>1.1?0:min(pace,(pace-9*min(bend,1.86))+r*.183)
 k.brake=speed+6<p.speed
 k.gas=p.speed<speed?1:0
 k.boost=speed>36&&p.speed<speed
 return k
}
export class Skipper{
 p:Driver
 index=0;finish=0
 constructor(public lane:number,public pace:number){
  this.p=new Driver(launchPose(lane));this.p.mode='boat'
 }
 update(w:World,dt:number,time:number){
  if(this.finish)return
  const p=this.p
  p.update(w,skipperInput(p,this.index,this.lane,this.pace),0,dt)
  if(crossed(p,this.index)>=0&&++this.index===seaGates.length)this.finish=time
 }
}
export class Regatta{
 rivals=[new Skipper(-9,35),new Skipper(9,30)]
 perfect=0;best=0;chain=0;surge=0
 position(p:P,index:number){
  const a=seaGates[index]
  return 1+this.rivals.filter(v=>v.finish||v.index>index||(v.index===index&&a&&dist2(v.p,a)<dist2(p,a))).length
 }
 update(p:Driver,index:number,w:World,dt:number,time:number){
  for(const v of this.rivals)v.update(w,dt,time)
  this.surge=max(0,this.surge-dt)
  const n=crossed(p,index)
  if(n<0)return
  if(n<=seaSweet){
   this.perfect++;this.chain++;this.best=max(this.best,this.chain);this.surge=1.43
   return 'perfect'
  }
  this.chain=0;return 'clear'
 }
}

import {Hoist} from './hoist'
export {rescueLimit,rescueRadius,approachMin,approachMax,type WinchPhase} from './hoist'
export const rafts=[at(1246,-534),at(1298,642)]
export const rescueRoute=[...rafts,helipads[2]]
export const sortie:Pose={...helipads[0],y:32,yaw:heading(helipads[0],rafts[0])}
export class Airlift extends Hoist{
 constructor(){super(rescueRoute)}
}
