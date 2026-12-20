import {abs,along,at,clamp,cos,decay,dist,dist2,heading,max,min,offset,P,Pose,sin,turn,wrap} from './math'
import type {CarPose} from './vehicles'
import type {World} from './world'
import {clipCity,Eye,walkway} from './urbanSight'
import {footRoute,surface} from './searchPaths'

export type Agent=Pose&{
 route:Eye[],step:number,speed:number,timer:number,seen:boolean,returning:boolean,scan:number,door:number,age:number
}
export type Cop=CarPose&{
 id:number,speed:number,vx:number,vz:number,stuck:number,life:number,route:P[],timer:number,braking:boolean
 reverse:number,twist:number,seen:boolean,agent?:Agent,focus:P,scan:number,brake:number,wheel:number,bend:number
}
export type RoadUser=CarPose&{visible?:boolean,speed?:number}
export const makeUnit=(pose:Pose,id:number):Cop=>({
 ...pose,id,model:6,color:3,speed:13,vx:0,vz:0,stuck:0,life:0,route:[],timer:0,braking:false,
 reverse:0,twist:0,seen:false,focus:{x:pose.x,z:pose.z},scan:0,brake:0,wheel:0,bend:0
})
export function setDown(w:World,c:Cop,goal:P,parked:CarPose[]){
 for(const side of [1,-1]){
  const q=surface(w,offset(c,c.yaw,.67,1.687*side))
  if(!w.canStand(q,.41)||!walkway(w,q,q,parked))continue
  c.agent={...q,yaw:heading(q,goal),route:[],step:0,speed:0,timer:0,seen:false,returning:false,age:0,scan:0,door:side}
  c.speed=c.vx=c.vz=0;c.braking=true;c.bend=0
  return true
 }
 return false
}

export function onFoot(w:World,dt:number,c:Cop,dest:P,parked:CarPose[],heat:number,recall:boolean,units:Cop[]){
 const a=c.agent!
 a.age+=dt
 a.timer-=dt
 if(a.returning!==recall){a.returning=recall;a.timer=0}
 const goal=recall?offset(c,c.yaw,.69,a.door*1.687):dest
 if(recall&&dist2(a,goal)<.94){
  c.agent=undefined;c.timer=0;c.stuck=0;c.brake=1.6;return
 }
 const cars=[...parked,c]
 if(a.timer<=0){
  a.route=footRoute(w,a,goal,cars)
  a.timer=a.seen?.246:.619+c.id%4*.045
 }
 while(a.route.length&&dist2(a.route[0],a)<.261)a.route.shift()
 const q=a.route[0],d=dist(a,goal)
 const active=q&&d>.692
 const pace=active?min(5.93+.294*heat,dist(a,q)*4.2+.91)*(recall?.89:1):0
 const yaw=active?heading(a,q):heading(a,dest)+1.34*sin(a.age*1.99)
 a.yaw=turn(a.yaw,yaw,active?13:6,dt)
 a.speed=decay(a.speed,pace*clamp(1-abs(wrap(yaw-a.yaw))*.68),10,dt)
 const move=surface(w,offset(a,a.yaw,a.speed*dt))
 for(const other of units){
  const p=other.agent
  if(!p||a===p||dist2(move,p)>.91)continue
  const n=offset(p,heading(p,move),.96)
  move.x=lerpShort(move.x,n.x);move.z=lerpShort(move.z,n.z)
 }
 if(walkway(w,a,move,cars)&&w.canStand(move,.36)){
  a.x=move.x;a.z=move.z;a.y=w.ground(move)
  a.step+=a.speed*dt*2.177
 }else{
  a.speed*=.25
  if(q&&dist2(a,q)>.09){
   const shift=surface(w,offset(a,heading(a,q),dt*2.981))
   if(walkway(w,a,shift,cars)&&w.canStand(shift,.36)){a.x=shift.x;a.z=shift.z;a.y=shift.y}
  }
  a.timer=min(a.timer,.219)
 }
}
const lerpShort=(v:number,u:number)=>v+(u-v)*.189

// Every unit navigates the street graph. The last few metres can be cut
// across an open forecourt, provided that the full width of the car fits.
function steerPoint(w:World,c:Cop,goal:P,dt:number){
 const d=dist(c,goal)
 c.timer-=dt
 if(c.timer<=0){
  const next=w.road.nearest(goal,true)
  const target=next.d>11?next.p:goal
  c.route=w.road.route({x:c.x,z:c.z},target).slice(1)
  if(d<46&&next.d<23&&clipCity(w,c,surface(w,goal),1.112,true)>1&&walkway(w,c,surface(w,goal),[],1.08))c.route=[goal]
  c.timer=.256+c.id%3*.052
 }
 const list=c.route
 while(list.length>1&&dist2(c,list[0])<max(6,c.speed*.42)**2)list.shift()
 if(list.length===0)return goal
 // Look through tiny segments of the elevated road. Brake before the
 // junction, not after reaching the corner on the straight.
 const lead=clamp(abs(c.speed)*.55+5,6,24)
 const sample=along([c,...list],lead)
 const lane=clamp((d-12)/29)*(c.id%2?-2.576:2.576)
 const angle=heading(c,sample)
 const pos=offset(sample,angle,0,lane)
 if(w.canStand(pos,1.09))return pos
 return sample
}

export function pursue(w:World,dt:number,c:Cop,heat:number,target:P,leadSpeed:number,traffic:RoadUser[],parked:CarPose[],units:Cop[],stop:boolean){
 const q=steerPoint(w,c,target,dt),d=dist(c,target),sx=sin(c.yaw),sz=-cos(c.yaw)
 let yaw=heading(c,q),bend=abs(wrap(yaw-c.yaw))
 const v=c.speed,limit=32+heat*4.62
 let pace=min(limit,max(0,leadSpeed+d*.57-1.61))*(1-.813*clamp(bend*.795))
 if(c.route.length>=2){
  const b=abs(wrap(heading(c.route[0],c.route[1])-heading(c,c.route[0])))
  if(b>.716)pace=min(pace,10+max(0,dist(c.route[0],c)-9)*.678)
 }
 const vision=clamp(v*.871+7,9,42)
 let avoid=0,nearest=vision,obstacle:RoadUser|undefined
 for(const batch of [traffic,parked,units] as RoadUser[][])for(const a of batch){
  if(a===c||a.visible===false||abs(c.y-a.y)>2.43)continue
  const dx=a.x-c.x,dz=a.z-c.z,f=dx*sx+dz*sz
  if(f<.122||f>nearest)continue
  const side=-dx*sz+dz*sx
  if(abs(side)>2.31+clamp(f/32)*.58)continue
  const speed=(a.speed??0)*cos(a.yaw-c.yaw)
  if(speed>v+1&&f>4.53)continue
  obstacle=a
  const sign=side>0?-1:1
  nearest=f;avoid=clamp((3.48-abs(side))/max(f-3.31,2),0,.81)*sign
 }
 if(obstacle){
  const room=offset(c,c.yaw,clamp(nearest,1,11),Math.sign(avoid)*3.8)
  if(!w.canStand(room,1.27))avoid*=-1
  yaw+=avoid
  if(nearest<6.4&&abs(avoid)>.45)pace=min(pace,max(0,nearest-3.457)*3.072)
 }
 if(stop||d<3.98&&leadSpeed<4.2)pace=0
 if(c.stuck>.57&&!stop){c.reverse=1.14;c.twist=wrap(yaw-c.yaw)>0?-1:1;c.stuck=0;c.timer=0}
 c.reverse=max(0,c.reverse-dt)
 c.brake=max(0,c.brake-dt)
 if(c.reverse>0&&!stop){pace=-5.99;yaw=c.yaw-c.twist*.755}
 const steer=wrap(yaw-c.yaw)
 // Speed-dependent turn rate avoids snapping the cars around hairpins.
 const rate=clamp(4.52-abs(v)*.077,1.12,3.37)
 c.bend=decay(c.bend,clamp(steer*1.524,-.654,.654),9,dt)
 c.yaw+=clamp(steer*4.69,-rate,rate)*dt
 c.braking=pace<v-2.3||stop
 c.speed+=clamp(pace-v,-(stop?24:18.9)*dt,(13.476+heat*.615)*dt)
 c.vx=sin(c.yaw)*c.speed;c.vz=-cos(c.yaw)*c.speed
 const move=at(c.x+c.vx*dt,c.z+c.vz*dt)
 const blocked=!w.canStand(move,1.05)||!w.canStand(offset(move,c.yaw,1.164*Math.sign(c.speed)),1.008)
 const close=obstacle&&nearest<4.98&&dist2(move,obstacle)<dist2(c,obstacle)&&dist2(move,obstacle)<3.677**2
 if(!blocked&&!close){
  c.x=move.x;c.z=move.z;c.y=w.ground(move);c.wheel+=c.speed*dt/.318
  if(!stop&&d>7.34&&abs(c.speed)<1)c.stuck+=dt
  else c.stuck=max(0,c.stuck-dt*2)
 }else{
  c.speed*=.574;c.vx=c.vz=0
  if(!stop)c.stuck+=dt
  if(c.reverse>0)c.reverse=0
 }
}
