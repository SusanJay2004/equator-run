import {abs,clamp,cos,dist,heading,lerp,max,min,mix,offset,polyLength,Pose,round,sin,smooth,wrap} from './math'
import {fares,CabStop} from './fares'
import type {Motor as Driver} from './motion'
import type {Fare} from './fares'
import type {World} from './world'

type Phase='hail'|'parking'|'board'|'choice'|'ride'|'errand'|'leave'|'bye'|'done'
type Action='bell'|'gate'|'grab'|'enter'|'exit'|'stamp'|'finish'
export const cabRadius=11.7
const side=(p:Pose,q:Pose)=>(p.x-q.x)*cos(q.yaw)+(p.z-q.z)*sin(q.yaw)
const boardTime=3.87
const openAt=(t:number)=>smooth(1.42,1.93,t)*smooth(3.76,3.21,t)
const phaseText=(q:CabStop)=>q.name.split(' · ').at(-1)
export function cabBook(scores:number[]){
 return fares.filter((_,i)=>scores[2*i]||scores[2*i+1]).length
}
export type Receipt={
 n:number;path:0|1;rating:number;seconds:number;base:number;tip:number;aligned:number;stops:number;first:boolean
}
export class CabTrip{
 phase:Phase='hail'
 fare
 path:0|1=0
 visited=false
 t=0
 seconds=0
 comfort=0
 dents=0
 aligned=0
 arrivals=0
 resets=0
 wideView=false
 private prevWear=100
 private budget=0
 private quote=''
 private quoteTime=0
 private roadSpoken=false
 private from?:Pose
 private duration=0
 private length=0
 private parkingSign=1
 private bank=0
 private onMark=false
 constructor(public n:number,private world:World|{fare:Fare;distance:(a:Driver,b:CabStop)=>number}){
  this.fare='fare' in world?world.fare:fares[n]
 }
 get choosing(){return this.phase==='choice'}
 get locked(){return this.phase!=='hail'&&this.phase!=='ride'}
 get picking(){return !this.arrivals}
 get extra(){return this.path===1&&!this.visited}
 get target(){return this.picking?this.fare.pick:this.extra?this.fare.extra:this.fare.finish}
 get index(){return this.picking?0:this.visited?2:1}
 get direction(){
  return this.picking?'接 '+this.fare.name:this.extra?'顺路停靠':'送达'
 }
 get instruction(){
  if(this.choosing)return '听完心愿，选一条路'
  if(this.phase==='board'||this.phase==='leave'){
   const opening=this.phase==='board'?this.t:boardTime-this.t
   if(this.door>.014&&this.door<.997)
    return (opening<2.5)===(this.phase==='board')?'左侧自动门开启':'左侧自动门关闭'
   if(this.phase==='board')return '乘客上车'
  }
  if(this.phase==='errand')return '停靠 · '+phaseText(this.fare.extra)
  if(this.phase==='leave'||this.phase==='bye')return '到站 · '+phaseText(this.fare.finish)
  return this.direction+' · '+this.target.name
 }
 get door(){
  return this.phase==='board'?openAt(this.t):this.phase==='leave'?openAt(boardTime-this.t):0
 }
 get line(){
  if(this.choosing)return this.fare.opening
  if(this.phase==='errand')return this.fare.atStop
  if(this.phase==='leave'||this.phase==='bye')return this.fare.endings[this.path]
  if(this.phase==='ride'&&this.quoteTime>0)return this.quote
  return ''
 }
 private say(words:string){
  this.quote=words;this.quoteTime=2.1+words.length*.158
 }
 private set(phase:Phase){this.phase=phase;this.t=0}
 private leg(p:Driver,q:CabStop){
  const d='distance' in this.world?this.world.distance(p,q):polyLength(this.world.road.route(p,q))
  this.budget+=d/12.2+16
  this.length+=d
 }
 choose(p:Driver,route:0|1){
  if(!this.choosing)return false
  this.path=route
  this.leg(p,this.target)
  this.say(this.fare.taxi[route])
  this.set('ride')
  return true
 }
 get rating(){
  const late=max(0,this.seconds-this.budget)
  return clamp(round(50-this.dents*.52-this.comfort*.87-late*.049-this.resets*4+this.aligned*.74),10,50)
 }
 get baseFare(){return round(180+this.length*.34+this.path*160)}
 receipt(scores:number[]):Receipt{
  const first=!scores[this.n*2+this.path]
  const base=this.baseFare
  const tip=round(max(0,(this.rating-20)*6+this.aligned*55+clamp((this.budget-this.seconds)/53)*128))
  return {n:this.n,path:this.path,rating:this.rating,seconds:this.seconds,base,tip,aligned:this.aligned,stops:this.arrivals,first}
 }
 reset(p:Driver){
  if(this.locked)return
  if(!this.picking){this.resets++;this.seconds+=8}
  this.prevWear=p.durability
 }
 private readyText(p:Driver){
  const d=dist(p,this.target)
  if(d>cabRadius||p.air||abs(p.y-this.target.y)>1.4)return '靠近黄色停车格'
  if(p.kmh>21)return '减速到 21 km/h 以下'
  if(abs(wrap(p.yaw-this.target.yaw))>1.21||side(p,this.target)<-2.15)return '按 R 调整方向'
  return ''
 }
 get advance(){
  if(this.phase==='bye')return '收下车票'
  if(this.phase==='errand'&&this.t>1.4)return '继续行程'
  return ''
 }
 prompt(p:Driver){
  if(this.advance)return this.advance
  if(this.locked||dist(p,this.target)>32)return ''
  return this.readyText(p)||(this.picking?'靠边接客':this.extra?'顺路停靠':'靠边送客')
 }
 stop(p:Driver,clear?:(where:Pose)=>boolean,door?:()=>boolean){
  if(this.phase==='errand'&&this.t>1.4){this.t=12;return ''}
  if(this.phase==='bye'){this.t=12;return ''}
  if(this.locked)return ''
  const why=this.readyText(p)
  if(why)return why
  this.from=p.pose()
  const q=this.target,d=dist(p,q),angle=wrap(p.yaw-q.yaw)
  if(door&&!door())return '左门外有障碍，等通道空出来'
  this.onMark=d<4.7&&abs(angle)<.47&&p.kmh<=12
  this.duration=clamp(.24+d*.178,.28,2.51)
  const f=(q.x-p.x)*sin(q.yaw)-(q.z-p.z)*cos(q.yaw)
  this.parkingSign=f>=0?1:-1
  this.bank=clamp(-side(p,q)/(abs(f)+2),-.62,.62)*this.parkingSign
  if(clear){
   const steps=Math.max(1,Math.ceil((d+2.58*(Math.abs(angle)+Math.abs(this.bank)*2))/.16))
   for(let j=1;j<=steps;j++)if(!clear(this.position(j/steps)))return '泊车位被挡住了，等前面让开'
  }
  p.move(p.pose())
  this.set('parking')
  return ''
 }
 private position(t:number){
  const a=this.from!,b=this.target,k=smooth(0,1,t)
  return {...mix(a,b,k),yaw:a.yaw+wrap(b.yaw-a.yaw)*k+this.bank*sin(t*Math.PI),y:lerp(a.y,b.y,k)}
 }
 private park(p:Driver,clear?:(where:Pose)=>boolean){
  const t=clamp(this.t/this.duration),q=this.position(t),b=this.target
  if(clear&&!clear(q)){
   this.set(this.picking?'hail':'ride')
   return false
  }
  p.wheel+=this.parkingSign*dist(p,q)/.35
  p.x=q.x;p.z=q.z;p.yaw=q.yaw;p.y=q.y
  p.steering=this.bank*cos(Math.PI*t)*smooth(1,.81,t)
  if(t<1)return
  if(this.onMark)this.aligned++
  p.move(b);this.arrivals++
  if(this.arrivals===1)this.set('board')
  else if(this.extra)this.set('errand')
  else this.set('leave')
 }
 update(p:Driver,dt:number,clear?:(where:Pose)=>boolean):Action|undefined{
  const last=this.t
  this.t+=dt
  if(this.phase==='parking'){
   if(this.park(p,clear)===false)return
   if(this.phase!=='parking')return 'bell'
  }else if(this.phase==='board'){
   if(this.t>=boardTime){this.set('choice');return 'enter'}
   if(last<1.45&&this.t>=1.45)return 'exit'
  }else if(this.phase==='ride'){
   this.seconds+=dt;this.quoteTime-=dt
   this.comfort+=dt*(p.skid*.77+(p.boosting?.72:0)+max(0,p.kmh-130)*.016+(p.air?1.16:0))
   this.dents+=max(0,this.prevWear-p.durability)
   this.prevWear=p.durability
   if(!this.roadSpoken&&this.t>11&&this.quoteTime<=0){
    this.say(this.fare.road[this.path]);this.roadSpoken=true
   }
  }else if(this.phase==='errand'&&this.t>6.3){
   this.visited=true
   this.leg(p,this.target);this.say(this.fare.afterStop)
   this.set('ride');return 'stamp'
  }else if(this.phase==='leave'){
   if(this.t>=boardTime){this.set('bye');return 'gate'}
   if(last<.2&&this.t>=.2)return 'exit'
   if(last<2.4&&this.t>=2.4)return 'enter'
  }else if(this.phase==='bye'&&this.t>=3.4){
   this.set('done');return 'finish'
  }
 }
 passenger(p:Driver){
  const stillHere=this.picking||this.phase==='board'
  const q=stillHere?this.fare.pick:this.fare.finish
  const t=this.phase==='board'?this.t:this.phase==='leave'?boardTime-this.t:stillHere||this.phase==='bye'?0:boardTime
  // The left front hinge rotates out towards the kerb. Pass behind the
  // moving trailing edge first, then carry the hips through the opening.
  const s=p.yaw,walk=smooth(0,1.59,t),fold=smooth(1.702,2.615,t)
  const step=smooth(2.032,3.196,t),entry=smooth(1.989,2.651,t)
  // Stay behind the open leaf until the right foot has crossed the sill.
  const ahead=lerp(-.226,.241,entry)-.308*smooth(2.938,3.239,t)
  const near=offset(p,s,ahead,lerp(-1.438,-.415,step))
  const point=mix(q.ped,near,walk)
  const walkYaw=heading(q.ped,near)+(this.phase==='leave'?Math.PI:0)
  let yaw=q.ped.yaw+wrap(walkYaw-q.ped.yaw)*smooth(0,.31,t)
  yaw+=wrap(s+.419-yaw)*smooth(1.052,1.87,t)
  // The cab operates the door. Have the fare look into the opening
  // and turn sideways before transferring weight to the inboard foot.
  yaw+=.214*smooth(1.132,1.672,t)*smooth(2.093,1.753,t)
  yaw+=wrap(s-yaw)*smooth(2.008,2.859,t)
  const y=lerp(q.ped.y,p.y,smooth(.36,1.643,t))
  const speed=t>0&&t<1.59?1.68*sin(Math.PI*t/1.59):0
  const duck=smooth(1.639,2.352,t)*smooth(3.194,2.645,t)
  const glance=.187*smooth(1.061,1.576,t)*smooth(2.036,1.611,t)
  return {...point,y,yaw,step:walk*9.765,speed,fold,duck,seat:step,wave:!t&&stillHere,
   gaze:glance+fold*(this.choosing?.433:this.line?.222:.035),t,walk}
 }
}
