import {sin,cos,dist,clamp,heading,lerp,offset,smooth,wrap} from '../math'
import type {Input} from '../motion'
import type {StreetEncounter} from './encounter'
import type {Walker} from './parade'
import type {Body,TrafficPose} from './traffic'
import {dimensions} from './vehicleSize'
import {vehicleRay} from './vehicleRay'
import {seatChart,recordGlass,type Seat,type GlassHit} from './trafficSeats'
import type {Island} from './island'

export type Point={x:number;y:number;z:number}
export type Flash={age:number;start:Point;end:Point;solid:boolean;seed:number;person:boolean}
export type ActionCue='draw'|'putaway'|'swing'|'fire'|'hit'|'impact'
export type Gesture={weapon?:Weapon;stagger?:number;staggerSide?:number;draw:number;focus:number;recoil:number;strike:number;hand:number;guard:number;tilt:number;yaw:number}
export type Weapon='ak'|'rotary'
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
 if(w.removed||w.swim||w.routine)return Infinity
 const r=w.response
 if(r?.kind==='fall'){
  if(r.outcome==='dead')return Infinity
  const flat=smooth(.11,.49,r.age)*(1-smooth(r.duration-1.27,r.duration,r.age))
  const body={...w,y:w.y+r.air}
  return Math.min(capsule(a,v,body,.19,1.49-1.21*flat,.215),
   ...[-.52,.48].map(d=>capsule(a,v,{...offset(w,w.yaw,d*flat),y:body.y},.158,.215,.174)))
 }
 const down=w.seat==null?0:clamp(.76-w.seat,0,.52)
 return Math.min(
  capsule(a,v,w,.23,.779-down*.6,.189),
  capsule(a,v,w,.805-down,1.238-down,.223),
  capsule(a,v,w,1.432-down,1.595-down,.145))
}

type Passenger={car:TrafficPose;seat:Seat}
type Pane={car:Body;glass:GlassHit;at:number}

export function traceCabin(a:Point,v:Point,c:Body,far:number,pass:boolean){
 const x=a.x-c.x,z=a.z-c.z
 if(x*x+z*z>(far+c.half+1.45)**2)return
 const {across,y,along,vx,vy,vz}=vehicleRay(a,v,c)
 const box=(yy:number,rx:number,ry:number,rz:number,long=0,lat=0)=>{
  let enter=0,exit=far
  const slab=(q:number,d:number,h:number)=>{
   if(Math.abs(d)<1e-7)return Math.abs(q)<=h
   const b=-q/d,w=h/Math.abs(d)
   enter=Math.max(enter,b-w);exit=Math.min(exit,b+w)
   return exit>=enter
  }
  if(slab(across-lat,vx,rx)&&slab(y-yy,vy,ry)&&slab(along-long,vz,rz)&&exit>.005)return enter
  return Infinity
 }
 const id=c.model??(c.half>4.85?8:c.half>2.72?7:0)
 const d=dimensions(id)
 const bus=id===8||c.half>5,thin=c.width<.55
 if(thin)return {solid:box(.572,c.width,.539,c.half)}
 const height=bus?4.28:id===0||id===3?1.29:d.height
 const belt=bus?.96:d.belt
 const hood=box((belt+.074)*.5,c.width,(belt-.074)*.5,c.half)
 const start=bus?-5.84:d.glass0,end=bus?5.83:d.glass1
 const centre=-(start+end)*.5,span=(end-start)*.5
 const beam=c.width*(bus?.937:.868)
 const top=box(height-.056,beam,.056,span*.945,centre)
 const window=box((belt+height)*.5,beam,(height-belt)*.5,span,centre)
 let solid=Math.min(hood,top)
 if(!pass)return {solid:Math.min(solid,window)}
 if(!isFinite(window)||window>=solid)return {solid}
 if(bus)solid=Math.min(solid,box(2.452,beam,.317,span,centre))
 else{
  // The back of a delivery van is a cargo panel. Front door frames
  // and the rear pillars of a saloon are opaque, the panes between are not.
  if(id===7)solid=Math.min(solid,box(1.61,beam,.541,1.56,-1.14))
  for(const side of [-1,1])for(const frame of [start+.068,end-.087,.345])
   solid=Math.min(solid,box((belt+height)*.5,.041,(height-belt)*.5,.041,-frame,side*beam))
 }
 if(window>=solid)return {solid}
 const hitX=across+vx*window,hitY=y+vy*window,hitZ=along+vz*window
 const side=Math.abs(hitX)>beam-.02?Math.sign(hitX):Math.sign(hitZ)*2
 const pane:Pane={car:c,at:window,glass:{side,along:Math.abs(side)===1?-hitZ:hitX,height:hitY}}
 let passenger:Passenger|undefined
 if('id' in c&&c.model!==undefined&&seatChart[id]&&c.occupied!==false){
  const local={x:across,y,z:-along},dir={x:vx,y:vy,z:-vz}
  for(const seat of seatChart[id]){
   const bit=1<<seat.index
   if(((c.damage?.empty??0)|(c.damage?.killed??0))&bit)continue
   const t=Math.min(capsule(local,dir,seat,.082,.296,.166),capsule(local,dir,seat,.431,.533,.117))
   if(t>=window-.02&&t<Math.min(far,solid)){
    passenger={car:c as TrafficPose,seat};solid=t
   }
  }
 }
 return {solid,pane,passenger}
}
function trace(i:Island,a:Point,v:Point,far:number,shot=true){
 let distance=i.mesh.trace(a,tip(a,v,far),.012)
 let person:Walker|undefined,passenger:Passenger|undefined,pane:Pane|undefined
 for(const list of [i.blockers,i.traffic.cars])for(const c of list){
  const hit=traceCabin(a,v,c,distance,shot)
  if(!hit)continue
  if(hit.pane&&hit.pane.at<(pane?.at??Infinity))pane=hit.pane
  if(hit.solid<distance){distance=hit.solid;passenger=hit.passenger}
 }
 if(shot)for(const w of i.street.near){
  const t=hitBody(a,v,w)
  if(t<distance){distance=t;person=w;passenger=undefined}
 }
 if(pane&&pane.at>distance+.018)pane=undefined
 return {distance,person,passenger,pane}
}

// Fists cannot pass through car glass. Share the same short trace used
// by an unarmed swing for both sides of an encounter.
export function unobstructed(i:Island,a:Point,b:Point){
 const d=length(a,b)
 return d>=.051&&trace(i,a,norm(a,b,d),d,false).distance>=d-.091
}
export class StreetHands implements Gesture{
 stagger=0
 staggerSide=1
 weapon:Weapon='ak'
 spin=0
 barrel=0
 switchWeapon(which:Weapon=this.weapon==='ak'?'rotary':'ak'){
  this.weapon=which
  this.spin=this.barrel=this.charge=this.pressed=this.hit=this.recoil=0
  if(!this.drawn)this.toggle()
  else this.cue?.('draw')
 }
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
 get active(){return this.stagger>0||this.armed||this.guard>.005||this.strike>0}
 get aiming(){return this.drawn&&this.focus>.56}
 cue?:(sound:ActionCue)=>void
 constructor(private s:StreetEncounter){}
 sight(point:Point,dir:Point){
  this.gotView=true
  this.camera.x=point.x;this.camera.y=point.y;this.camera.z=point.z
  this.dir.x=dir.x;this.dir.y=dir.y;this.dir.z=dir.z
 }
 clear(){
  this.stagger=this.spin=this.barrel=0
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
   if(w.response?.outcome==='dead'||w.removed||Math.abs(w.y-p.y)>.657)continue
   const d=dist(p,w),yaw=heading(p,w)
   const off=Math.abs(wrap(yaw-p.yaw)),score=d+.316*off
   if(d>reach||off>.739||score>=best)continue
   const b={x:w.x,y:w.y+(w.seat!==undefined?.87:1.252),z:w.z}
   if(!unobstructed(i,a,b))continue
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
  const seat=muzzle.passenger
  if(muzzle.pane){
   const {car,glass}=muzzle.pane
   recordGlass(car.damage??={wounded:0,killed:0,empty:0},glass)
  }
  const solid=!who&&!seat&&(muzzle.distance<limit-.003||reticle.distance<range-.02)
  const end=tip(from,v,muzzle.distance)
  this.flashes.push({age:0,start:tip(from,v,Math.min(.758,muzzle.distance)),end,
   solid,person:!!who||!!seat,seed:++this.sequence})
  this.recoil=1;this.fired=0;this.charge=this.weapon==='ak'?.098:.048
  this.cue?.('fire')
  s.alarm(p,23.7,who)
  if(seat){
   s.hitSeat(seat.car,seat.seat)
   this.hit=.185;this.cue?.('hit')
  }else if(who){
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
  this.stagger=Math.max(0,this.stagger-dt)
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
  const rotary=this.weapon==='rotary'
  this.spin=clamp(this.spin+dt*(rotary&&this.drawn&&input?.attack?3.9:-2.14))
  this.barrel=(this.barrel+dt*this.spin*16.8)%(Math.PI*2)
  if(this.drawn){
   const pitch=this.gotView?Math.asin(clamp(this.dir.y,-1,1)):0
   this.tilt=clamp(pitch,-1.072,1.08)
   this.yaw=0
   if((rotary?this.spin>.79&&input?.attack:this.pressed)&&this.draw>.642&&!this.charge){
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
