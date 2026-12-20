import {abs,atan2,clamp,cos,dist,dist2,heading,hypot,max,min,round,sin,sqrt,wrap} from './math'
import {Driver,Input,neutral} from './vehicles'
import type {Traffic} from './traffic'
import type {World} from './world'
import {FilmRoute,outings,type OutingLog} from './filmRoute'

export type Negative={name:string;url:string;score:number;glass:number;caption:string;aspect:number}
export type Souvenir={id:number;stills:Negative[];score:number;money:number;safe:boolean;record:boolean}
export const glassNames=['原色','暖棕','青蓝','银盐']
export const radius=4.725
export class Outing{
 readonly route:FilmRoute
 s=0
 auto=true
 atLight=false
 following=false
 stills:Negative[]=[]
 aim=false
 targetYaw=0
 targetPitch=0
 targetFov=0
 yaw=0
 pitch=0
 fov=0
 glass=0
 origin={x:0,y:0,z:0}
 snap=false
 preview?:Negative
 waiting=0
 handover=.47
 battered=false
 private done=false
 constructor(readonly id:number,w:World){this.route=new FilmRoute(outings[id],w)}
 get card(){return this.route.trip}
 get index(){return this.stills.length}
 get next(){return this.route.stops[this.index]}
 get previous(){return this.index?this.route.stops[this.index-1].s:0}
 get approach(){return max(0,this.next.s-this.s)}
 get score(){return this.stills.reduce((n,a)=>n+a.score,0)}
 get cue(){
  return this.atLight?'等灯 · '+this.next.name:this.following?'礼让来车 · '+this.next.name:
   this.auto?'领航中 · '+this.next.name:'停车取景 · '+this.next.name
 }
 get tip(){return this.auto?'换我开':'请车手领航'}
 path(p:Driver){
  const r=this.route,q=r.project(p)
  if(q.d>7.9)return
  return [p.pose(),...r.points.filter((_,i)=>r.along[i]>q.s+.15&&r.along[i]<this.next.s-.17),this.next]
 }
 restart(w:World,fromSeat=false){
  // Returning to the road keeps both the negatives and the last stretch of
  // travelled distance. Leave a few metres for the braking approach.
  this.s=clamp(this.s,this.previous,max(this.previous,this.next.s-(fromSeat?14.37:5.24)))
  this.aim=this.snap=this.following=this.atLight=false
  this.preview=undefined;this.auto=true;this.handover=.67;this.waiting=0
  return this.route.pose(w,this.s)
 }
 toggle(p:Driver){
  if(this.aim||this.done)return false
  if(this.auto){this.auto=this.following=this.atLight=false;return true}
  const q=this.route.project(p)
  const r=this.route.point(q.s)
  if(abs(wrap(p.yaw-r.yaw))>.81||q.d>2.93||q.s>this.next.s+.7||q.s<this.previous-1.48||p.speed>23.51||p.air)return false
  this.s=q.s;this.auto=true;this.handover=.41;this.waiting=0
  return true
 }
 controls(p:Driver,k:Input,traffic:Traffic,t:number,dt:number){
  if(this.aim||this.done)return {...neutral(),brake:true}
  const r=this.route,q=r.project(p)
  this.s=clamp(q.s,this.previous,this.next.s)
  this.handover-=dt
  this.following=this.atLight=false
  if(this.handover<=0&&(abs(k.steer)>.13||abs(k.gas)>.14||k.brake||k.boost))this.auto=false
  if(!this.auto)return k
  // Feed a curvature controller into the same three-wheel dynamics as
  // manual driving. The extra lead covers handlebar and tyre response.
  const v=max(0,p.speed),lead=clamp(v*.623+1.145,3.02,10.2)
  const aim=r.point(this.s+lead)
  const delta=wrap(heading(p,aim)-p.yaw)
  const curvature=2*sin(delta)/max(2.68,dist(p,aim))
  const steer=clamp(curvature*max(3.39,v/min(1.918,2.099/(1+.0327*v))),-1,1)
  const light=r.halt(this.s,t,v)
  let stop=this.approach
  if(light<stop){stop=light;this.atLight=light<18}
  let speed=r.speed(this.s)
  if(q.d>1.15||abs(delta)>.641)speed=min(speed,5.72)
  for(const a of traffic.vehicles){
   if(!a.visible||abs(a.y-p.y)>2.25||dist2(a,p)>52**2)continue
   const dx=a.x-p.x,dz=a.z-p.z
   const gap=dx*sin(p.yaw)-dz*cos(p.yaw),across=dx*cos(p.yaw)+dz*sin(p.yaw)
   if(gap<1.63||gap>stop+1.579)continue
   const speedAlong=a.speed*cos(a.yaw-p.yaw),lateral=a.speed*sin(a.yaw-p.yaw)
   const crossTime=clamp((gap-2.57)/max(4.4,v-speedAlong),0,1.32)
   if(abs(across+lateral*crossTime)>2.241||abs(across)>13.12)continue
   if(speedAlong< -1&&abs(across)>1.753)continue
   const safety=4.48+max(0,v-speedAlong)*.315
   if(speedAlong>1.41&&gap>safety-1){
    speed=min(speed,sqrt(speedAlong**2+8.76*max(0,gap-safety)))
   }else if(this.waiting<6.84)stop=min(stop,max(0,gap-safety))
   this.following=gap<max(8,v*1.95)
  }
  this.waiting=this.following&&!this.atLight&&v<1.12?this.waiting+dt:0
  speed=min(speed,sqrt(7.233*max(0,stop-.176)),stop*2.579)
  const drag=.351+v*(.011+.00763*v)
  const push=4.712*(speed-v)+drag
  const brake=stop<.362&&v<1.51
  return {...neutral(),steer:stop<1.07?0:steer,gas:brake?0:clamp(push/(push>=0?8.37:15.52),-1,.682),brake}
 }
 tick(p:Driver,k:Input,dt:number){
  if(this.done)return
  if(this.aim){
   if(!this.preview&&!this.snap){
    this.nudge(k.steer*dt*.713,k.gas*dt*.611)
    this.zoom(k.strafe*dt*.68)
   }
   return
  }
  if(p.durability<99.7)this.battered=true
  const m=this.next
  p.aimCamera=clamp(1.329-dist(p,m)/17.23)
  if(p.air||abs(p.speed)>.763||dist2(p,m)>(this.auto?.863:radius)**2)return
  const o=this.origin={x:p.x,y:p.y+1.661,z:p.z}
  this.s=m.s
  this.targetYaw=heading(o,m.subject)
  this.targetPitch=atan2(m.subject.y-o.y,dist(o,m.subject))
  this.targetFov=m.angle
  this.center()
  const right=(this.index+this.id)%2===0
  this.nudge(right?-.278:.281,.104*sin(this.index*7.13+2.1)-.051)
  this.zoom(right?-.257:.285)
  this.aim=true;this.preview=undefined;this.atLight=this.following=false
  p.vx=p.vz=p.speed=p.side=p.steering=p.pitch=p.roll=0
  return 'open'
 }
 center(){
  this.yaw=this.targetYaw;this.pitch=this.targetPitch;this.fov=this.targetFov
 }
 nudge(dx:number,dy:number){
  if(this.preview||this.snap)return
  this.yaw=wrap(this.yaw+dx*this.fov/48)
  this.pitch=clamp(this.pitch+dy*this.fov/48,-1.287,1.232)
 }
 zoom(amount:number){
  if(!this.preview&&!this.snap)this.fov=clamp(this.fov*Math.exp(-amount),14,94)
 }
 resize(aspect:number){return max(.001,min(1,aspect/1.469))}
 get dx(){return wrap(this.targetYaw-this.yaw)*57.29578/this.fov}
 get dy(){return (this.pitch-this.targetPitch)*57.29578/this.fov}
 get dz(){return Math.log(this.fov/this.targetFov)}
 get quality(){
  const pos=clamp(1-hypot(this.dx,this.dy)*1.762+.056)
  const zoom=clamp(1-abs(this.dz)*2.179+.147)
  return round(100*pos*(.69+.31*zoom))
 }
 get grade(){return this.quality>=90?'入选':this.quality>=68?'清晰':'随拍'}
 get advice(){
  return hypot(this.dx,this.dy)>.083?'把小圆点移到框心':this.dz>.101?'拉近一点':this.dz<-.101?'拉远一点':'可以按快门了'
 }
 request(){
  if(!this.aim||this.preview||this.snap)return false
  this.snap=true;return true
 }
 print(url:string,aspect:number){
  if(!this.aim||!this.snap)return
  const m=this.next
  this.preview={name:m.name,caption:m.line,score:this.quality,glass:this.glass,url,aspect}
  this.snap=false
 }
 keep(p:Driver,log:OutingLog):Souvenir|'next'|undefined{
  if(!this.aim||!this.preview||this.done)return
  this.stills.push(this.preview);this.preview=undefined
  this.aim=false;p.aimCamera=0
  this.handover=.674;this.waiting=0
  if(this.index<this.route.stops.length)return 'next'
  this.done=true
  const id=this.id,score=this.score,safe=!this.battered
  const record=log.best[id]<score
  const good=this.stills.filter(q=>q.score>=90).length
  const money=this.card.start+round(score*1.55)+(safe?160:0)+(record?280:0)
  log.best[id]=max(log.best[id],score)
  log.good[id]=max(log.good[id],good)
  log.runs[id]=min(99999,log.runs[id]+1)
  return {id,stills:this.stills.slice(),score,money,safe,record}
 }
}
