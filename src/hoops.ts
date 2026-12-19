import {at,clamp,cos,dist,heading,hypot,max,min,offset,P,Pose,sin} from './math'
import type {Input} from './vehicles'

export const courts=[
 {name:'大巴窑 · 雨树场',...at(-612.5,-727.5),label:'起步',reward:850,goal:9},
 {name:'北苑 · 天台线',...at(505,-727.5),label:'进阶',reward:1400,goal:13},
 {name:'东海岸 · 海风场',...at(922.5,762.5),label:'高手',reward:2100,goal:17}
]
export const courtNear=(p:P)=>courts.findIndex(s=>Math.abs(s.x-p.x)<9.8&&Math.abs(s.z-p.z)<15.5)
export const hoopLevel=3.23,rim=.23,radius=.119,courtY=.18
export const hoopOffset=12.43
export const attempts=10
export const courtStats=(input?:unknown)=>courts.map((_,i)=>{
 const n=Array.isArray(input)?input[i]:0
 return Number.isInteger(n)?clamp(n,0,30):0
})
export type Ball={x:number;y:number;z:number;vx:number;vy:number;vz:number}
const gravity=9.81
export type PlaySound='rim'|'bounce'|'net'|'shoot'
export type Spot=P&{points:number;error:number}
const spots:Spot[]=[
 {x:0,z:4.24,points:2,error:0},{x:-2.45,z:4.22,points:2,error:0},
 {x:3.65,z:4.24,points:2,error:0},{x:0,z:7.15,points:3,error:.32},
 {x:-4.4,z:5.58,points:3,error:-.39},{x:4.4,z:5.58,points:3,error:.48},
 {x:-6.78,z:2.83,points:3,error:-.42},{x:6.78,z:2.83,points:3,error:.56},
 {x:-2.12,z:7.65,points:3,error:.39},{x:0,z:9.2,points:3,error:-.51}
]
export class CourtSession{
 readonly board:P
 readonly ball:Ball={x:0,y:0,z:0,vx:0,vy:0,vz:0}
 pose:Pose={x:0,z:0,y:courtY,yaw:0}
 turns=0;score=0;made=0;clean=0;streak=0;best=0
 age=0;fly=false;hit=false;contact=false
 aim=0;power=0;rise=1;animation=0;dribble=0;charge=false;tap=false
 hint='';hitTime=0;lastRing=0
 private needsRelease=false
 constructor(public index:number){
  this.board=offset(courts[index],0,hoopOffset)
  this.setSpot()
 }
 get court(){return courts[this.index]}
 get spot(){return spots[min(this.turns,attempts-1)]}
 get sweet(){return .548+dist(this.pose,this.board)*.023}
 get tolerance(){return [.086,.072,.062][this.index]}
 get difficulty(){return [1,1.25,1.47][this.index]}
 get aimBand(){return .087/this.difficulty}
 get quality(){return Math.abs(this.aim)<=this.aimBand&&Math.abs(this.power-this.sweet)<=this.tolerance}
 get done(){return this.turns>=attempts}
 get wind(){
  return this.index===2?sin(this.turns*2.456+.36)*.663:0
 }
 private setSpot(){
  const s=this.spot
  const p=at(this.board.x+s.x,this.board.z+s.z)
  this.pose={...p,y:courtY,yaw:heading(p,this.board)}
  this.aim=clamp(s.error+this.index*.194*(this.turns%2===0?1:-1),-.789,.789)
  this.power=0;this.charge=false;this.rise=1;this.age=0;this.animation=0
  this.hit=false;this.fly=false;this.contact=false;this.lastRing=0
  this.hint='';this.dribble=0;this.tap=false
  this.hold()
 }
 private hold(){
  const a=this.pose,r=this.animation
  const q=offset(a,a.yaw,.327-.056*r,.313*(1-r))
  const dribble=this.charge?1:Math.abs(sin(this.dribble*4.187))
  Object.assign(this.ball,{...q,y:courtY+(.127+.96*dribble)*(1-r)+1.79*r,vx:0,vy:0,vz:0})
 }
 toggle(){if(!this.fly&&!this.done)this.tap=!this.tap}
 private launch(){
  const q=offset(this.pose,this.pose.yaw,.271)
  // Each spot has its own analytic release speed. Player error offsets the
  // aim at the rim. After release, only gravity, wind and solid contacts act.
  const target=offset(this.board,this.pose.yaw,clamp((this.power-this.sweet)/this.tolerance,-7,4)*.106,this.aim*this.difficulty)
  const time=1.07+dist(q,target)*.055
  const start=courtY+1.79
  const ySpeed=(hoopLevel-start+.5*gravity*time*time)/time
  Object.assign(this.ball,{...q,y:start,vx:(target.x-q.x)/time-.5*this.wind*time,vy:ySpeed,vz:(target.z-q.z)/time})
  this.fly=true;this.charge=false;this.tap=false;this.age=0;this.animation=1
 }
 private step(dt:number,fx:(s:PlaySound)=>void){
  const b=this.ball,q=this.board
  const prev=b.y
  b.x+=b.vx*dt+this.wind*.5*dt*dt;b.z+=b.vz*dt;b.y+=b.vy*dt-gravity*.5*dt*dt
  b.vx+=this.wind*dt;b.vy-=gravity*dt
  const x=b.x-q.x,z=b.z-q.z
  // Backboard, double-sided for the occasional high rebound.
  if(Math.abs(x)<.957&&b.y>hoopLevel-.177&&b.y<hoopLevel+1.075&&Math.abs(z+.391)<radius+.023&&b.vz*(z+.391)<0){
   b.vz*=-.71;b.vx*=.951;b.vy*=.915;this.contact=true;fx('rim')
  }
  const len=hypot(x,z)||1e-7
  let dx=x*(1-rim/len),dz=z*(1-rim/len),dy=b.y-hoopLevel
  const gap=hypot(dx,dy,dz)||.0001
  if(gap<radius+.009){
   dx/=gap;dy/=gap;dz/=gap
   const normal=b.vx*dx+b.vy*dy+b.vz*dz
   if(normal<0){
    b.vx-=1.54*normal*dx;b.vy-=1.54*normal*dy;b.vz-=1.54*normal*dz
    b.x+=dx*(radius+.009-gap);b.y+=dy*(radius+.009-gap);b.z+=dz*(radius+.009-gap)
    this.contact=true
    if(this.age-this.lastRing>.136){fx('rim');this.lastRing=this.age}
   }
  }
  if(!this.hit&&prev>=hoopLevel&&b.y<hoopLevel&&len<rim-.063&&b.vy<0){
   this.hit=true;this.hitTime=this.age
   this.made++;this.score+=this.spot.points;this.streak++;this.best=max(this.best,this.streak)
   if(!this.contact)this.clean++
   this.hint=(this.contact?'弹框入网':'空心入网')+'　+'+this.spot.points
   fx('net')
  }
  if(this.hit&&b.y<hoopLevel&&b.y>hoopLevel-.46){b.vx*=.9;b.vz*=.9;b.vy*=.988}
  if(b.y<courtY+radius&&b.vy<0){
   b.y=courtY+radius;b.vy*=-.678;b.vx*=.82;b.vz*=.82
   if(b.vy>1.2)fx('bounce')
   if(!this.hit&&!this.hint){
    const error=this.power-this.sweet
    this.hint=Math.abs(error)>.092?(error<0?'力量偏小':'力量偏大'):Math.abs(this.aim)>this.aimBand?'瞄准线偏了':'差一点'
   }
  }
 }
 update(k:Input,dt:number,fx:(s:PlaySound)=>void){
  if(this.done)return
  if(!k.brake)this.needsRelease=false
  if(this.fly){
   this.age+=dt
   this.animation=clamp((.67-this.age)*2.4)
   this.step(dt*.5,fx);this.step(dt*.5,fx)
   if(this.age>2.78||this.hit&&this.age-this.hitTime>1.04){
    if(!this.hit)this.streak=0
    this.turns++
    this.needsRelease=k.brake
    if(!this.done)this.setSpot()
   }
   return
  }
  this.dribble+=dt
  this.aim=clamp(this.aim+k.steer*dt*1.022,-1,1)
  if(this.tap||k.brake&&!this.needsRelease){
   this.charge=true
   this.power+=this.rise*dt*(.741+.111*this.index)
   if(this.power>1){this.rise=-1;this.power=2-this.power}
   if(this.power<0){this.rise=1;this.power=-this.power}
   this.animation=clamp(this.animation+dt*2.57)
  }else if(this.charge){
   this.launch();fx('shoot');return
  }else this.animation=max(0,this.animation-dt*3)
  this.hold()
 }
}
