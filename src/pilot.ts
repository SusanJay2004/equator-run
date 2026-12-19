import {abs, along, clamp, dist, dist2, heading, max, min, offset, P, polyLength, wrap} from './math'
import {Driver, neutral} from './vehicles'
import {World} from './world'
import type {Race} from './content'

// Compare the car's heading to a point on the desired line. Scan the next
// 170 m for bends and work backwards from the speed we can take them at.
export function pilotControls(p:Driver, path:P[], cruise=39, lane=-2.75){
 const k=neutral()
 if(path.length<2)return k
 const v=abs(p.speed),len=polyLength(path)
 if(len<1)return k
 const reach=min(len-.1,8.5+v*.51)
 const q=along(path,reach),a=heading(along(path,max(0,reach-5)),along(path,reach+1))
 const target=offset(q,a,0,lane)
 const steer=wrap(heading(p,target)-p.yaw)
 const rate=1.95/(1+v*.024)
 k.steer=clamp(steer*2.33*max(9,v)/max(8,reach)/rate,-1,1)
 let limit=cruise
 for(let m=0;m<min(170,len-6);m+=5){
  const x=along(path,m),y=along(path,m+17),z=along(path,m+34)
  if(dist2(y,z)<1)continue
  const bend=abs(wrap(heading(y,z)-heading(x,y)))
  const safe=bend<.19?cruise:clamp(17.5/(bend+.011),11,52)
  limit=min(limit,Math.sqrt(safe*safe+2*16*(m+8)))
 }
 if(abs(steer)>.57)limit=min(limit,13)
 k.gas=clamp((limit-v)*.4+.4,-1,1)
 return k
}

export function racePath(w:World,p:Driver,points:P[],index:number){
 const o=points[index],next=points[index+1]
 const d=dist(p,o)
 const line=d<26?[p.pose(),o]:w.road.route(p.pose(),o)
 if(next&&d<85)line.push(...w.road.route(o,next).slice(1))
 return line
}

// Non-contact pace cars. Their clocks, chassis and tyre grip use the same
// time step and weather as the player. No teleporting or rubber-banding.
export class Opponent{
 car:Driver
 index=0
 time=0
 finish=0
 private next=0
 private keys=neutral()
 constructor(public w:World,public course:Race,public inside:boolean){
  const pos=offset(course.start,course.yaw,2.3,inside?2.52:-7.15)
  this.car=new Driver({...pos,y:w.ground(pos),yaw:course.yaw})
  this.car.model=inside?3:2
  this.car.color=inside?4:1
 }
 update(wet:number,dt:number){
  if(this.finish)return
  this.time+=dt
  if(this.time>=this.next){
   this.keys=pilotControls(this.car,racePath(this.w,this.car,this.course.points,this.index),this.inside?36:28.5,this.inside?2.45:-5.75)
   this.next=this.time+.041
  }
  this.car.update(this.w,this.keys,wet,dt)
  if(dist2(this.car,this.course.points[this.index])<=23**2){
   this.index++
   if(this.index===this.course.points.length)this.finish=this.time
  }
 }
}
