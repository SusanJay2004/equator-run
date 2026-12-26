import {sin,cos,dist,clamp,heading,lerp,offset,smooth,wrap} from '../math'
import type {Input} from '../motion'
import type {StreetEncounter} from './encounter'
import type {Walker} from './parade'
import type {Body} from './traffic'
import type {Island} from './island'

export type Point={x:number;y:number;z:number}
export type Flash={age:number;start:Point;end:Point;solid:boolean;seed:number;person:boolean}
export type ActionCue='draw'|'putaway'|'swing'|'fire'|'hit'|'impact'
export type Gesture={draw:number;focus:number;recoil:number;strike:number;hand:number;guard:number;tilt:number;yaw:number}
const reach=1.419,range=46
export const swingTime=.446
const tip=(p:Point,v:Point,d:number)=>({x:p.x+v.x*d,y:p.y+v.y*d,z:p.z+v.z*d})
const length=(a:Point,b:Point)=>Math.hypot(a.x-b.x,a.y-b.y,a.z-b.z)
const norm=(p:Point,q:Point,l=length(p,q))=>({x:(q.x-p.x)/l,y:(q.y-p.y)/l,z:(q.z-p.z)/l})

// Return the near surface of a vertical capsule. The direction is normalised,
// so the result can be compared to distances along the camera and muzzle rays.
function capsule(a:Point,v:Point,b:Point,lo:number,hi:number,r:number){
 const x=a.x-b.x,y=a.y-b.y,z=a.z-b.z
 const h=x*v.x+z*v.z,f=x*x+z*z-r*r,w=v.x*v.x+v.z*v.z
 let best=Infinity
 if(w>1e-6){
  const d=h*h-w*f
  if(d>=0){
   const t=(-h-Math.sqrt(d))/w,height=y+t*v.y
   if(t>=0&&height>=lo&&height<=hi)best=t
  }
 }
 for(const q of [lo,hi]){
  const y0=y-q,k=h+y0*v.y,m=k*k-f-y0*y0
  if(m>=0){
   const t=-k-Math.sqrt(m)
   if(t>=0&&t<best)best=t
  }
 }
 return best
}
function hitBody(a:Point,v:Point,w:Walker){
 if(w.response?.kind==='fall'||w.swim||w.routine)return Infinity
 const down=w.seat==null?0:clamp(.76-w.seat,0,.52)
 return Math.min(
  capsule(a,v,w,.23,.779-down*.6,.189),
  capsule(a,v,w,.805-down,1.238-down,.223),
  capsule(a,v,w,1.432-down,1.595-down,.145))
}

function vehicle(a:Point,v:Point,c:Body,far:number){
 const x=a.x-c.x,z=a.z-c.z,y=a.y-c.y
 if(x*x+z*z>(far+c.half+1.21)**2)return far
 const u=cos(c.yaw),k=sin(c.yaw)
 const across=x*u+z*k,along=x*k-z*u
 const vx=v.x*u+v.z*k,vz=v.x*k-v.z*u
 const box=(yy:number,rx:number,ry:number,rz:number)=>{
  let enter=0,exit=far
  const slab=(q:number,d:number,h:number)=>{
   if(Math.abs(d)<1e-7)return Math.abs(q)<=h
   const b=-q/d,w=h/Math.abs(d)
   enter=Math.max(enter,b-w);exit=Math.min(exit,b+w)
   return exit>=enter
  }
  if(slab(across,vx,rx)&&slab(y-yy,v.y,ry)&&slab(along,vz,rz)&&exit>.005)far=enter
 }
 const long=c.half>3.91,thin=c.width<.55
 box(long?1.62:.524,c.width,long?1.54:.43,c.half)
 if(!thin&&!long)box(1.122,c.width*.869,c.half>2.52?.935:.342,c.half*.588)
 return far
}

function scenery(i:Island,a:Point,v:Point,far:number){
 for(const body of i.blockers)far=vehicle(a,v,body,far)
 for(const body of i.traffic.cars)far=vehicle(a,v,body,far)
 return i.mesh.trace(a,tip(a,v,far),.012)
}
function trace(i:Island,a:Point,v:Point,far:number){
 let distance=scenery(i,a,v,far)
 let person:Walker|undefined
 for(const w of i.street.near){
  const t=hitBody(a,v,w)
  if(t<distance){distance=t;person=w}
 }
 return {distance,person}
}

export class StreetHands implements Gesture{
 drawn=false
 draw=0
 focus=0
 recoil=0
 strike=0
 hand=-1
 guard=0
 tilt=0
 yaw=0
 hit=0
 private attackTime=0
 private fired=10
 private pressed=0
 private charge=0
 private hold=0
 private low=0
 private gotView=false
 private camera:Point={x:0,y:0,z:0}
 private dir:Point={x:0,y:0,z:-1}
 private sequence=0
 readonly flashes:Flash[]=[]
 get armed(){return this.drawn||this.draw>.018}
 get active(){return this.armed||this.guard>.005||this.strike>0}
 get aiming(){return this.drawn&&this.focus>.56}
 cue?:(sound:ActionCue)=>void
 constructor(private s:StreetEncounter){}
 sight(point:Point,dir:Point){
  this.gotView=true
  this.camera.x=point.x;this.camera.y=point.y;this.camera.z=point.z
  this.dir.x=dir.x;this.dir.y=dir.y;this.dir.z=dir.z
 }
 clear(){
  this.drawn=this.gotView=false
  this.low=this.draw=this.guard=this.attackTime=this.strike=this.pressed=this.focus=this.charge=this.hold=0
  this.hit=this.yaw=this.tilt=this.recoil=0
  this.fired=10;this.flashes.length=0
 }
 toggle(){
  if(this.s.i.p.mode!=='foot'||this.s.i.p.swim>.1)return
  this.drawn=!this.drawn
  this.attackTime=this.strike=this.hold=this.pressed=this.guard=this.s.wave=0
  this.cue?.(this.drawn?'draw':'putaway')
 }
 private punch(){
  const s=this.s,i=s.i,p=i.p
  const a={x:p.x,z:p.z,y:p.y+1.241-p.duck*.351}
  let best=reach+.271,person:Walker|undefined,angle=p.yaw
  for(const w of s.near){
   if(w.response?.kind==='fall'||Math.abs(w.y-p.y)>.657)continue
   const d=dist(p,w),yaw=heading(p,w)
   const off=Math.abs(wrap(yaw-p.yaw)),score=d+.316*off
   if(d>reach||off>.739||score>=best)continue
   const b={x:w.x,y:w.y+(w.seat!==undefined?.87:1.252),z:w.z}
   const l=length(a,b)
   if(l<.051||scenery(i,a,norm(a,b,l),l)<l-.091)continue
   best=score;person=w;angle=yaw
  }
  if(person){
   this.hit=.23
   this.yaw=wrap(angle-p.yaw)
   s.knock(person,'strike',angle,.534)
   this.cue?.('hit')
  }
 }
 private fire(){
  const s=this.s,i=s.i,p=i.p
  const from={...offset(p,p.yaw,.029,.111),y:p.y+1.343-.32*p.duck}
  const dir=this.gotView?this.dir:{x:sin(p.yaw),y:0,z:-cos(p.yaw)}
  // Only sample the portion of the camera ray in front of our shoulder.
  // A vehicle, a bystander or a wall behind the shooter stays out of it.
  const c=this.gotView?this.camera:from
  const d=Math.max(0,(from.x-c.x)*dir.x+(from.y-c.y)*dir.y+(from.z-c.z)*dir.z)
  const start=tip(c,dir,d)
  const reticle=trace(i,start,dir,range)
  const dest=tip(start,dir,reticle.distance)
  const len=length(from,dest)
  const v=len>.01?norm(from,dest,len):dir
  // Check the actual line from the body a second time. A right-shoulder
  // view around a column is not permission to fire through the column.
  const limit=Math.min(range,len+.047)
  const muzzle=trace(i,from,v,limit)
  const who=muzzle.person
  const solid=!who&&(muzzle.distance<limit-.003||reticle.distance<range-.02)
  const end=tip(from,v,muzzle.distance)
  this.flashes.push({age:0,start:tip(from,v,Math.min(.758,muzzle.distance)),end,
   solid,person:!!who,seed:++this.sequence})
  this.recoil=1;this.fired=0;this.charge=.268
  this.cue?.('fire')
  s.alarm(p,23.7,who)
  if(who){
   s.knock(who,'shot',Math.atan2(v.x,-v.z),.714)
   this.hit=.185
   this.cue?.('hit')
  }else{
   s.report?.(1,'fire')
   if(solid)s.alarm({...end,yaw:p.yaw},7.26)
  }
 }
 step(dt:number,input?:Input,allow=true){
  const p=this.s.i.p
  if(!allow||p.mode!=='foot'||p.swim>.11){
   if(this.active||this.flashes.length||this.gotView||this.pressed)this.clear()
   return
  }
  for(let j=this.flashes.length-1;j>=0;j--){
   const f=this.flashes[j]
   f.age+=dt
   if(f.age>.348)this.flashes.splice(j,1)
  }
  this.hit=Math.max(0,this.hit-dt)
  this.fired+=dt
  this.recoil=Math.exp(-17*this.fired)*(.76+.24*cos(this.fired*51))
  this.charge=Math.max(0,this.charge-dt)
  this.hold=Math.max(0,this.hold-dt)
  this.pressed=Math.max(0,this.pressed-dt)
  if(input?.attack)this.pressed=.157
  if(this.pressed)this.s.wave=0
  this.low=clamp(this.low+(this.drawn?6.37:-7.414)*dt)
  this.draw=smooth(0,1,this.low)
  this.focus=clamp(this.focus+(this.drawn&&input?.aim?6.491:-6.338)*dt)
  if(this.drawn){
   const pitch=this.gotView?Math.asin(clamp(this.dir.y,-1,1)):0
   this.tilt=clamp(pitch,-1.072,1.08)
   this.yaw=0
   if(this.pressed&&this.draw>.642&&!this.charge){
    this.pressed=0
    this.fire()
   }
  }else if(this.draw<.046){
   if(this.pressed&&this.attackTime<=0&&!p.air){
    this.pressed=0;this.hand=-this.hand;this.attackTime=swingTime
    this.hold=1.22;this.yaw=0
    this.cue?.('swing')
   }
   this.guard=clamp(this.guard+(this.hold?10.212:-4.493)*dt)
   if(this.attackTime>0){
    const prev=this.strike
    this.attackTime=Math.max(0,this.attackTime-dt)
    this.strike=this.attackTime>0?1-this.attackTime/swingTime:0
    if(prev<.415&&this.strike>=.415)this.punch()
   }
  }
 }
}
