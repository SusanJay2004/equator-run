import {abs,at,clamp,cos,dist,dist2,heading,hypot,max,min,offset,P,Pose,RNG,sin,turn,wrap} from './math'
import {roadPose,type World} from './world'
import type {CarPose,Driver} from './vehicles'
import {firstCover,Eye} from './urbanSight'
import {Cop,makeUnit,onFoot,pursue,RoadUser,setDown} from './intercept'
import {SearchFlight,targetEye} from './patrolAir'
import {surface} from './searchPaths'

type Report=CarPose&{vx:number,vz:number,onFoot:boolean}
export const echoDelay=13
export const echoTime=3.36
export const lockTime=4.5
export const carSector=1.23
export const footSector=1.02
export const patrolRange=(heat:number,agent=false)=>(agent?42+heat*3:65+heat*8)

export function visibleOnStreet(w:World,eye:Pose,p:Driver,heat:number,parked:CarPose[],agent:boolean,staticScan:number,echo:boolean,rain:number,night:boolean){
 if(p.mode==='boat'||p.swim>.51||p.mode==='heli'&&abs(p.y-eye.y)>19.5)return false
 const foot=p.mode==='foot',d=dist(p,eye)
 let range=patrolRange(heat,agent)*(1-.158*rain)
 if(foot)range*=(.842-p.duck*.47)*(night?.763:1)
 if(echo)range=min(range,agent?5.5:12.4)
 if(d>range)return false
 const angle=abs(wrap(heading(eye,p)-eye.yaw-staticScan))
 const angleLimit=agent?footSector:carSector
 if(d>max(7.6,range*(foot?.224:.386))&&angle>angleLimit)return false
 const face={x:eye.x,y:eye.y+(agent?1.59:1.272),z:eye.z}
 return firstCover(w,face,targetEye(p),parked)>1
}
export class Nightwatch{
 units:Cop[]=[]
 air?:SearchFlight
 report?:Report
 echo?:Eye
 echoAt?:Eye
 cooldown=0
 pulse=0
 swept=0
 spotted=false
 ground=false
 near=false
 hidden=0
 clock=0
 maxLevel=0
 calls=0
 footCalls=0
 lastSignal=0
 private rng=new RNG(38851)
 private delay=0
 private serial=0
 constructor(public w:World){}
 // Wave starts on a clear stretch of road behind the player. Only used
 // when loading a chase scene, never while searching during free roam.
 tail(p:Driver,cars:RoadUser[],parked:CarPose[],count:number){
  for(const gap of [28,36,46,58,72,83]){
   const q=offset(p,p.yaw,-gap,this.serial%2?4.8:0)
   const m=this.w.road.nearest(q,true)
   if(m.d>8.8||!this.w.canStand(q,1.4)||this.units.some(c=>dist2(c,q)<12**2))continue
   if(cars.some(a=>a.visible!==false&&dist2(a,q)<8.1**2)||parked.some(a=>dist2(a,q)<7**2))continue
   const yaw=heading(q,p)
   if(firstCover(this.w,{...q,y:m.y+1.48},targetEye(p),parked)<=1)continue
   const c=makeUnit({...q,y:m.y,yaw},this.serial++)
   c.speed=9.83;this.units.push(c)
   if(this.units.length>=count)break
  }
  if(this.units.length)this.delay=2.7
 }
 clear(){
  this.units.length=0;this.report=undefined;this.air=undefined
  this.clearEcho()
  this.ground=this.spotted=this.near=false
  this.clock=this.delay=this.swept=this.hidden=this.cooldown=this.maxLevel=this.calls=this.footCalls=this.serial=this.lastSignal=0
 }
 private clearEcho(){this.echo=this.echoAt=undefined;this.pulse=0}
 standDown(delay:number){
  this.units.length=0;this.air=undefined;this.delay=delay
  this.ground=this.spotted=this.near=false
 }
 observe(p:Driver){
  this.report={x:p.x,z:p.z,y:p.y,yaw:p.yaw,vx:p.vx,vz:p.vz,onFoot:p.mode==='foot',model:p.model,color:p.color}
  this.hidden=0
 }
 get location(){return this.echo??this.report}
 get radius(){return this.echo?19:clamp(12+this.hidden*5.9,12,74)}
 transmit(p:Driver){
  if(!this.report||this.cooldown>0)return false
  // Split the contact into an echo relayed from a neighbouring street.
  // Nearby officers retain visual identification at very short range.
  const yaw=this.report.yaw,side=(this.calls%2?1:-1)
  let best=this.report as P,score=-Infinity
  for(const a of [1,-1,.4,-.4,0]){
   const q=offset(this.report,yaw,74*(1-abs(a)),side*a*101)
   const r=this.w.road.nearest(q)
   const v=dist(this.report,r.p)+.36*dist(p,r.p)-r.d*.44
   if(v>score){score=v;best=r.p}
  }
  this.echo=surface(this.w,best);this.echoAt={x:p.x,y:p.y+.68,z:p.z}
  this.cooldown=echoDelay;this.pulse=echoTime;this.calls++
  for(const c of this.units){c.timer=0;if(c.agent)c.agent.timer=0}
  if(this.air){this.air.lock=false;this.air.exposure=0}
  return true
 }
 private spawn(p:Driver,heat:number,traffic:RoadUser[],parked:CarPose[]){
  const r=this.report!,mark=this.location!,w=this.w
  let best:Pose|undefined,score=Infinity
  const interceptor=this.serial%3===1
  for(const e of w.road.edges){
   if(dist2(e.a,mark)>max(330,e.length+250)**2||e.length<12)continue
   for(const forward of [true,false]){
    const car=roadPose(e,clamp(29/e.length,.116,.44),forward)
    const d=dist(mark,car)
    if(d<134||d>249||dist2(p,car)<126**2)continue
    const front=cos(heading(p,car)-p.yaw)
    if(front>.584&&firstCover(w,{...p,y:p.y+2.1},{...car,y:car.y+1.53})>1)continue
    if(!w.canStand(car,1.23)||this.units.some(v=>dist2(v,car)<54**2)||
      traffic.some(v=>v.visible!==false&&dist2(v,car)<8.78**2)||parked.some(v=>dist2(v,car)<8**2))continue
    const behind=cos(heading(mark,car)-r.yaw)
    const aim=cos(heading(car,mark)-car.yaw)
    const ratio=this.rng.next()*44+d-aim*45+(interceptor?-1:1)*behind*32
    if(ratio<score){score=ratio;best=car}
   }
  }
  if(best)this.units.push(makeUnit(best,this.serial++))
  this.delay=best?max(1.94,3.04-heat*.186):.671
 }
 private project(r:Report,seconds:number){
  const k=clamp(seconds,0,2.243),p=at(r.x+r.vx*k,r.z+r.vz*k)
  const m=this.w.road.nearest(p,true)
  if(!r.onFoot&&(m.d>9.46||!this.w.canStand(p,.99))){
   if(m.d>38)return this.w.road.nearest(p).p
   return m.p
  }
  return p
 }
 private target(c:Cop){
  const r=this.report!
  if(this.echo&&!c.seen&&!c.agent?.seen)return this.echo
  const time=this.hidden,id=c.id%3,d=dist(c,r)
  const predict=id===1?min(1.42,d*.022):id===2?.494:.173
  const v=hypot(r.vx,r.vz)
  const first=this.project(r,r.onFoot?.127:predict+min(1.04,time))
  if(time<(id===0?2.88:1.689)||v>13&&time<3.38)return first
  const phase=Math.floor((time+c.id*.52)/3.8)
  const yaw=r.yaw+(c.id%2?1:-1)*(.941+c.id*.621+phase*1.466)
  const distance=(.58+(c.id%3)*.243)*this.radius
  const post=offset(this.project(r,1.17),yaw,distance)
  if((c.agent||r.onFoot)&&this.w.canStand(post,.51))return post
  return this.w.road.nearest(post).p
 }
 update(dt:number,p:Driver,heat:number,traffic:RoadUser[],parked:CarPose[],rain=0,night=false){
  if(!heat){if(this.report||this.units.length)this.clear();return}
  if(!this.report)this.observe(p)
  this.clock+=dt;this.hidden+=dt;this.delay-=dt
  this.maxLevel=max(heat,this.maxLevel)
  this.cooldown=max(0,this.cooldown-dt)
  if(this.pulse>0&&(this.pulse-=dt)<=0)this.clearEcho()
  if(this.units.length<min(5,1+heat)&&this.delay<=0)this.spawn(p,heat,traffic,parked)
  const old=this.spotted
  this.spotted=this.ground=this.near=false
  const w=this.w
  for(const c of this.units){
   const a=c.agent
   const eye=a||c
   const d=dist(p,eye)
   eye.scan=this.hidden>.64&&abs(eye.speed)<3?sin((this.clock+c.id)*1.86)*.856:0
   if(a)c.seen=false
   eye.seen=visibleOnStreet(w,eye,p,heat,parked,!!a,eye.scan,!!this.echo,rain,night)
   if(eye.seen){
    this.ground=this.spotted=true
    const foot=p.mode==='foot'
    if(abs(p.y-eye.y)<2.71&&(a?d<(foot?2.48:4.35)&&(foot||p.kmh<13):!foot&&d<6.92&&p.kmh<8))this.near=true
   }
  }
  if(this.ground)this.observe(p)
  // The gimbal receives the same delayed report as the cars. Its target
  // stays on that report until illuminated or seen again by a ground unit.
  if(heat>=3&&!this.air&&this.clock>1.716)this.air=new SearchFlight(w,this.report!,this.serial)
  if(heat<3)this.air=undefined
  if(this.air){
   const poi=this.echo||surface(w,this.project(this.report!,min(1.42,this.hidden+.327)))
   if(this.air.tick(w,dt,heat,p,poi,this.hidden,!!this.echo)){
    this.spotted=true;this.observe(p)
   }
  }
  if(this.spotted&&!old){this.swept++;this.lastSignal=this.clock}
  const r=this.report!,speed=hypot(r.vx,r.vz)
  for(const c of this.units){
   c.life+=dt
   const focus=c.focus=this.target(c)
   const d=dist(c,focus)
   if(c.agent){
    const recall=speed>11.17&&!r.onFoot||d>54||dist(c,c.agent)>45
    const stop=!recall&&!r.onFoot&&speed<3&&dist2(focus,r)<36
    let mark=focus
    if(stop){
     const a=offset(r,r.yaw,.21,1.88),b=offset(r,r.yaw,.21,-1.88)
     mark=!w.canStand(b,.45)||w.canStand(a,.45)&&dist2(c.agent,a)<dist2(c.agent,b)?a:b
    }
    onFoot(w,dt,c,mark,stop?[...parked,r]:parked,heat,recall,this.units)
    if(stop&&dist2(c.agent,mark)<1.42)c.agent.yaw=turn(c.agent.yaw,heading(c.agent,r),12,dt)
    continue
   }
   const deploy=(r.onFoot||speed<1.89&&c.id===0)&&d<22&&c.brake<=0&&this.hidden<4.5&&!this.echo
   if(deploy&&abs(c.speed)<2.62&&setDown(w,c,focus,parked)){
    this.footCalls++
    continue
   }
   pursue(w,dt,c,heat,focus,this.hidden>1.62||this.echo?0:speed,traffic,parked,this.units,deploy)
  }
  for(let i=this.units.length-1;i>=0;i--){
   const c=this.units[i]
   if(dist2(c,p)>403**2||c.stuck>5&&dist2(c,p)>135**2)this.units.splice(i,1)
  }
 }
}
