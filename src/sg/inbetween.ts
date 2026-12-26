import {clamp,dist2,lerp,wrap} from '../math'
import type {Walker} from './parade'
import type {TrafficPose} from './traffic'
import type {Response} from './encounter'

// A render never advances the simulation. Clock-driven trains and distant
// cars must be sampled at the same instant as the interpolated driver.
export function motionTime(clock:number,dt:number,fraction:number){
 return Math.max(0,clock-dt*(1-clamp(fraction)))
}

type Stride={
 stamp:number;interval:number;old:Walker;view:Walker
 age:number;air:number;reaction?:Response
}
const walking=new WeakMap<Walker,Stride>()
export function rememberWalk(w:Walker,stamp:number,interval:number){
 let s=walking.get(w)
 if(!s){
  s={old:Object.create(w),view:Object.create(w),stamp,interval,age:0,air:0}
  walking.set(w,s)
 }
 s.stamp=stamp;s.interval=interval
 const a=s.old
 a.x=w.x;a.y=w.y;a.z=w.z;a.yaw=w.yaw;a.phase=w.phase;a.speed=w.speed;a.look=w.look
 if(w.response!==s.reaction){
  s.reaction=w.response
  s.view.response=w.response?Object.create(w.response):undefined
 }
 s.age=w.response?.age??0;s.air=w.response?.air??0
}

export function walkAt(w:Walker,render?:number):Walker{
 if(render===undefined)return w
 const s=walking.get(w)
 if(!s||s.reaction!==w.response||s.interval<=0||render>=s.stamp+s.interval||render<s.stamp-.00001)return w
 const a=s.old,v=s.view
 if(dist2(w,a)>2.25||Math.abs(w.y-a.y)>.84)return w
 const t=clamp((render-s.stamp)/s.interval)
 v.x=lerp(a.x,w.x,t);v.y=lerp(a.y,w.y,t);v.z=lerp(a.z,w.z,t)
 v.yaw=a.yaw+t*wrap(w.yaw-a.yaw)
 v.look=lerp(a.look,w.look,t);v.speed=lerp(a.speed,w.speed,t)
 v.phase=a.phase+t*wrap(w.phase-a.phase)
 if(v.response&&w.response){
  v.response.air=lerp(s.air,w.response.air,t)
  v.response.age=lerp(s.age,w.response.age,t)
 }
 return v
}

type Guest={prev:TrafficPose;view:TrafficPose;stamp:number}
const guests=new WeakMap<TrafficPose,Guest>()
function slot(c:TrafficPose){
 let g=guests.get(c)
 if(!g){
  g={prev:Object.create(c),view:Object.create(c),stamp:-Infinity}
  guests.set(c,g)
 }
 return g
}
export function rememberGuest(c:TrafficPose,stamp:number){
 const record=slot(c),a=record.prev
 record.stamp=stamp
 a.model=c.model;a.id=c.id
 a.x=c.x;a.y=c.y;a.z=c.z;a.yaw=c.yaw
 a.pitch=c.pitch;a.roll=c.roll;a.wheel=c.wheel;a.steering=c.steering
}
export function guestAt(c:TrafficPose,stamp:number,fraction:number):TrafficPose{
 const {prev:a,view:p,stamp:t}=slot(c)
 const match=t===stamp&&a.model===c.model&&a.id===c.id&&dist2(a,c)<16&&Math.abs(a.y-c.y)<2
 const u=match?clamp(fraction):1
 p.x=lerp(a.x,c.x,u);p.y=lerp(a.y,c.y,u);p.z=lerp(a.z,c.z,u)
 p.yaw=a.yaw+u*wrap(c.yaw-a.yaw)
 p.pitch=lerp(a.pitch,c.pitch,u);p.roll=lerp(a.roll,c.roll,u)
 p.wheel=a.wheel+u*wrap(c.wheel-a.wheel);p.steering=lerp(a.steering,c.steering,u)
 return p
}
