import {abs,at,clamp,cos,decay,dist,heading,hypot,lerp,max,min,mix,offset,P,Pose,round,sin,smooth,wrap} from './math'
import {launch,roofY} from './decks'
import type {Driver,Input} from './vehicles'
type Flyer=Pick<Driver,'x'|'y'|'z'|'yaw'|'vx'|'vy'|'vz'|'speed'|'air'|'roll'|'pitch'>

export type AirGate=P&{y:number;r:number}
export type GlideRoute={name:string,title:string,need:number,wind:number,gates:AirGate[],target:AirGate,reward:number}
function route(name:string,title:string,need:number,wind:number,xs:number[],drop:number,r:number,reward:number):GlideRoute{
 let length=0,last:P=launch
 // Each turn adds path length. Align the unpowered descent with the ring centers.
 const gates=xs.map((x,i)=>{
  const q=at(x,[-86,-23,36,96,157,218,279][i])
  length+=dist(q,last);last=q
  const delta=(i===2?wind*2.25:i===4?-wind*2.37:0)
  return {...q,y:round(roofY+3.2-length*.297+delta),r:r+(i===0?2:0)}
 })
 return {name,title,wind,need,gates,target:{x:drop,z:401,y:.61,r:18.5-wind*1.76},reward}
}
export const glideRoutes=[
 route('天际邮差','AIR MAIL',4,.3,[401,416,418,395,368,350,349],350,15.4,1120),
 route('云间折线','SWITCHBACK',5,1.38,[380,346,312,308,336,364,379],399,13.5,1750),
 route('季风刀锋','MONSOON EDGE',6,2.94,[422,458,466,432,395,394,418],449,12.7,2360)
]
export const launchPose:Pose={...launch,z:-156.52}
export const endGlide:Pose={x:364,y:.14,z:447,yaw:Math.PI}
export const glideRecord=(obj?:unknown)=>glideRoutes.map((_,i)=>Array.isArray(obj)&&Number.isFinite(obj[i])?round(clamp(obj[i],0,10000)):0)
export type FlightEvent='ring'|'bull'|'miss'|'canopy'|'flare'|'landed'|'out'
const pi=Math.PI
export class Wings{
 index=0;hits=0;bulls=0
 time=0;bank=0;flap=0;pitch=0;speed=13;trim=0
 opened=false;inflate=0;flare=0;used=false
 distance=Infinity;impact=0;touchdown=false
 wind=0;windZ=0
 score=0;accuracy=0
 marks:number[]=[]
 firstPerson=false
 private request=false
 private sink=1.71
 private yaw=pi
 constructor(public plan=glideRoutes[0]){}
 get current(){return this.plan.gates[this.index]||this.plan.target}
 get final(){return this.index===this.plan.gates.length}
 get win(){return this.touchdown&&this.hits>=this.plan.need&&this.distance<=this.plan.target.r}
 get ready(){return this.final&&!this.opened}
 get payout(){return !this.win?0:this.plan.reward+this.bulls*90+(this.used&&this.impact<2.82?300:0)+round(360*clamp(1-this.distance/this.plan.target.r))}
 get message(){
  return !this.touchdown?'偏离航线':this.distance>this.plan.target.r?'落点偏离平台':this.hits<this.plan.need?'至少命中 '+this.plan.need+' 环':this.used&&this.impact<2.82?'柔和着陆':'成功着陆'
 }
 instruction(p:P&{y:number}){
  if(!this.final)return '命中 '+this.hits+' 环　·　'+(this.hits<this.plan.need?'还差 '+(this.plan.need-this.hits)+' 环':'已达标　·　靶心 '+this.bulls)
  if(!this.opened)return '按空格开伞　·　瞄准水上平台'
  if(p.y<4.37)return this.used?'减速中　·　保持方向':'现在按空格　·　拉平'
  if(p.y<10.8)return '高度降到 3 米时，再按空格拉平'
  const gap=dist(p,this.plan.target)-(p.y-this.plan.target.y)*2.28
  return gap>9?'按 W 向前滑翔':gap< -9?'按 S 减速，避免飞过落点':'航线良好　·　对准靶心'
 }
 action(){this.request=true}
 // Advance a disposable copy using the current pitch input and released roll.
 // Use the same wind and flare model for the guide as for the real jump.
 predict(p:Flyer){
  const f=Object.assign(new Wings(this.plan),this,{marks:[...this.marks]})
  const q={x:p.x,y:p.y,z:p.z,yaw:p.yaw,vx:p.vx,vy:p.vy,vz:p.vz,speed:p.speed,air:p.air,roll:p.roll,pitch:p.pitch}
  const k:Input={gas:this.trim,steer:0,boost:false,jump:f.ready,view:0,brake:false,strafe:0,lift:0}
  const gate=this.current
  for(let j=0;j<440;j++){
   const a=q.x,b=q.y,c=q.z
   const event=f.update(q,k,1/27)
   k.jump=false
   if(f.index!==this.index||event==='landed'){
    const u=this.final?clamp((gate.y-b)/(q.y-b||1)):clamp((gate.z-c)/(q.z-c||1))
    const x=lerp(a,q.x,u),y=lerp(b,q.y,u),z=lerp(c,q.z,u)
    return {x,y,z,error:hypot(x-gate.x,this.final?z-gate.z:y-gate.y)}
   }
   if(event==='out')break
  }
  return null
 }
 update(p:Flyer,k:Input,dt:number):FlightEvent|null{
  if(this.touchdown)return null
  const prev={x:p.x,y:p.y,z:p.z}
  this.time+=dt
  const deploy=this.request||k.jump
  this.request=false
  let event:FlightEvent|null=null
  if(!this.opened&&(this.ready&&(deploy||p.y<30||p.z>341)||p.y<19)){
   this.opened=true
   event='canopy'
  }else if(this.opened&&!this.used&&p.y<10.4&&deploy){
   this.used=true;this.flare=1.68;event='flare'
  }
  this.flare=max(0,this.flare-dt)
  this.inflate=clamp(this.inflate+dt*(this.opened?1.39:0))
  const chute=smooth(0,1,this.inflate)
  this.bank=decay(this.bank,k.steer,6.314,dt)
  this.trim=decay(this.trim,k.gas,5.31,dt)
  this.yaw+=this.bank*dt*lerp(1.29,1.89,chute)
  this.yaw=clamp(this.yaw,pi-1.24,pi+1.24)
  const rolling=abs(this.bank),flare=smooth(.012,.55,this.flare)
  const glide=33.7+this.trim*7.34+(k.boost?4.52:0)
  const sail=11.17+this.trim*6.817
  const airspeed=lerp(glide,sail*(1-.58*flare),chute)
  const sink=lerp((.296+.118*this.trim+.029*rolling+(k.boost?.047:0))*glide,(4.92+rolling*.524)*(1-.696*flare),chute)
  this.speed=decay(this.speed,airspeed,lerp(1.78,3.435,chute),dt)
  this.sink=decay(this.sink,sink,lerp(1.516,6.1,chute),dt)
  this.pitch=decay(this.pitch,-Math.atan2(this.sink,max(9,this.speed)),7.638,dt)
  this.flap=decay(this.flap,flare,8.51,dt)
  this.wind=(.228+sin(this.time*.768)+.56*sin(this.time*1.942))*this.plan.wind
  this.windZ=cos(this.time*.922)*.36*this.plan.wind
  p.vx=sin(this.yaw)*this.speed+this.wind
  p.vz=-cos(this.yaw)*this.speed+this.windZ
  p.vy=-this.sink;p.yaw=wrap(this.yaw)
  p.x+=p.vx*dt;p.z+=p.vz*dt;p.y+=p.vy*dt
  p.air=true;p.speed=this.speed;p.roll=-this.bank*lerp(.756,.354,chute);p.pitch=this.pitch
  const gate=this.current
  if(!this.final&&p.z>=gate.z){
   const t=clamp((gate.z-prev.z)/(p.z-prev.z||1))
   const d=hypot(lerp(prev.x,p.x,t)-gate.x,lerp(prev.y,p.y,t)-gate.y)
   this.index++
   if(d<=gate.r){
    this.hits++
    this.accuracy+=1-d/gate.r
    if(d<=gate.r*.379){this.bulls++;event='bull'}
    else event='ring'
   }else event='miss'
   this.marks.push(event==='bull'?2:event==='ring'?1:0)
  }
  const pad=this.plan.target
  if(p.x<104||p.x>576||p.z>pad.z+34||this.time>37){
   this.distance=dist(p,pad);return 'out'
  }
  if(p.y<=pad.y){
   this.touchdown=true;this.distance=dist(p,pad);this.impact=this.sink
   this.score=round(this.hits*715+this.accuracy*415+clamp(1-this.distance/pad.r)*1500+clamp((5.21-this.impact)/3.25)*590)
   this.score=clamp(this.score,0,10000)
   return 'landed'
  }
  return event
 }
}
