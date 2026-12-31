import {ownerCall} from './ownerCalls'
import {clamp,dist,heading,lerp,offset,smooth,wrap,type Pose,type P} from '../math'
import type {Island} from './island'
import type {Body,Commuter,TrafficPose} from './traffic'
import {dimensions} from './vehicleSize'
import {frontHinge,frontLatch,passengerLook,seatOutfit,seatChart,type Seat} from './trafficSeats'
import type {Walker} from './parade'

export type OccupantPose={
 bike:boolean;side:number;sitting:number;hip:number;duck:number;twist:number
 reach:number;flail:number;shout:number;stride:number;lift:number;protest?:number
}

export function occupant(c:TrafficPose,seat=seatChart[c.model][0]):Walker{
 const passenger=passengerLook(c.model,seat,c.id)
 return {seed:5021+c.id*37+seat.index,x:c.x,z:c.z,y:c.y,yaw:c.yaw,speed:0,phase:0,look:0,
  passenger,helmet:c.model===9,style:seatOutfit(c.model,passenger.face),officer:c.model===6,role:c.model===6?'security':c.model===7?'delivery':undefined,
  means:[4,15,17].includes(c.model)?'executive':undefined}
}

export const atMotor=(c:Pose,x:number,z:number,y=0)=>({...offset(c,c.yaw,-z,x),y:c.y+y})
export const sideOf=(c:Pose,p:P)=>(p.x-c.x)*Math.cos(c.yaw)+(p.z-c.z)*Math.sin(c.yaw)
const backOf=(c:Pose,p:P)=>(p.z-c.z)*Math.cos(c.yaw)-(p.x-c.x)*Math.sin(c.yaw)
const bikeCast=new WeakMap<Commuter,Walker>()
export function rider(c:Commuter,pose:TrafficPose=c){
 let w=bikeCast.get(c)
 if(!w){w=occupant(c);bikeCast.set(c,w)}
 const v=atMotor(pose,0,.227)
 w.x=v.x;w.y=v.y-.227*Math.sin(pose.pitch);w.z=v.z;w.yaw=pose.yaw
 w.look=-pose.steering*.173
 w.ride={side:1,bike:true,sitting:1,hip:.948,duck:0,twist:0,reach:1,flail:0,shout:0,stride:0,lift:0}
 return w
}
const mixed=(a:number,b:number,u:number)=>a+wrap(b-a)*u
const arc=(a:number,b:number,u:number)=>Math.sin(Math.PI*clamp((u-a)/(b-a)))

function ground(i:Island,car:Commuter,x:number,z:number,bodies:readonly Body[],radius=.252){
 const q=atMotor(car,x,z)
 const p=i.access.stand(q,car.y,radius,bodies)
 if(p&&Math.abs(p.y-car.y)<.488)return p
}

// Waypoints describe a route around the occupied shell. Validate the entire
// walk, including stretches alongside a wall or between two waiting cars.
function route(i:Island,c:Commuter,handle:number,bodies:readonly Body[]){
 const p=i.p,X=sideOf(c,p),Z=backOf(c,p),w=c.width+.337,h=c.half+.383
 const end=[c.width+.436,handle],toward=Z>0?1:-1
 const candidates:number[][][]=[]
 if(X>=c.width+.148)candidates.push([end])
 for(const sign of [toward,-toward]){
  const z=sign*h
  if(Z*sign>c.half+.147)candidates.push([[w,z],end])
  if(X<=-c.width-.145)candidates.push([[-w,z],[w,z],end])
 }
 let best:{points:Pose[],length:number}|undefined
 for(const candidate of candidates){
  let x=X,z=Z,ok=true,length=0
  const points=[{x:p.x,y:p.y,z:p.z,yaw:p.yaw}]
  for(const [r,t] of candidate){
   const n=Math.max(1,Math.ceil(Math.hypot(r-x,t-z)/.302))
   for(let k=1;k<=n;k++){
    const u=k/n
    const spot=ground(i,c,lerp(x,r,u),lerp(z,t,u),bodies,.215)
    if(!spot||Math.abs(spot.y-points.at(-1)!.y)>.37){ok=false;break}
    length+=dist(points.at(-1)!,spot)
    points.push({...spot,yaw:heading(points.at(-1)!,spot)})
   }
   if(!ok)break
   x=r;z=t
  }
  if(ok&&(!best||length<best.length))best={points,length}
 }
 return best
}

export class Takeover{
 readonly bike:boolean
 readonly owner:Walker
 readonly passenger?:Walker
 readonly seat:Seat
 readonly hinge:ReturnType<typeof frontHinge>
 readonly path:Pose[]
 readonly approach:number
 readonly duration:number
 readonly space:Body[]=[]
 readonly actors:Walker[]=[]
 readonly origin:Pose
 readonly original:Commuter['damage']
 readonly call:ReturnType<typeof ownerCall>
 readonly walkLength:number
 readonly transfer:number
 readonly finish:number
 elapsed=0
 private constructor(readonly car:Commuter,walk:{points:Pose[],length:number},
  readonly handle:number,readonly landing:Pose,readonly opposite?:Pose,readonly passengerSwing=1){
  this.bike=car.model===9
  this.origin={x:car.x,y:car.y,z:car.z,yaw:car.yaw}
  this.original=car.damage
  this.owner=this.bike?rider(car):occupant(car)
  this.seat=seatChart[car.model][0]
  this.hinge=frontHinge(dimensions(car.model))
  this.path=walk.points
  this.walkLength=walk.length
  this.approach=Math.max(.177,walk.length/3.91+.096)
  this.transfer=this.bike?.301:.847
  this.finish=this.bike?1.17:1.656
  this.duration=this.approach+(this.bike?2.216:3.104)
  this.call=ownerCall(this.owner,car.model,car.id)
  if(opposite)this.passenger=occupant(car,seatChart[car.model][1])
  for(const end of [landing,opposite]){
   if(!end)continue
   const x=sideOf(car,end)
   const near=Math.sign(x)*car.width,far=x+.263*Math.sign(x)
   const at=atMotor(car,(near+far)*.5,-this.seat.z<1?.14:this.seat.z+.3)
   this.space.push({...at,yaw:car.yaw,width:Math.abs(far-near)*.5,half:1.354,speed:0})
  }
  car.damage={wounded:0,killed:0,empty:0,...car.damage}
  car.held=true
  car.speed=car.desired=0
  if(car.slide)car.slide.x=car.slide.z=car.slide.spin=0
 }
 static plan(i:Island,c:Commuter){
  const bike=c.model===9,seat=seatChart[c.model][0],hinge=frontHinge(dimensions(c.model))
  const handle=bike?.259:hinge.back+.196
  const bodies=i.street.landingSpace(c).filter(v=>v!==c)
  const walk=route(i,c,handle,bodies)
  if(!walk)return
  const aperture=(side:number)=>{
   if(bike)return 1
   // Test the arc, not just the fully open pose. A passenger can squeeze
   // out on a narrow verge while the driver still gets the full pull.
   const anchor=atMotor(c,side*hinge.x,hinge.z,.95)
   const span=hinge.back-hinge.z
   let max=0
   for(let n=1;n<=9;n++){
    const a=1.211*n/9
    const x=side*(hinge.x+span*Math.sin(a)),z=hinge.z+span*Math.cos(a)
    const tip=atMotor(c,x,z,.95)
    if(i.mesh.trace(anchor,tip,.046)<span-.033||!ground(i,c,x,z,bodies,.095))break
    max=n/9
   }
   return max
  }
  const choose=(side:number)=>{
   const z=seat.z+(side<0?.35:bike?-.29:-.157)
   const options=[[1.617,0],[1.38,.062],[1.184,.119],[1.08,.186],[.969,.216],[.894,.279],[.823,.314]]
   if(side<0)options.push([.748,.168],[.637,.209],[.443,.287],[.37,.361])
   for(const [extra,back] of options){
    const x=side*(c.width+extra)
    // In a queue the other lane may be a metre away. Step behind the
    // closing edge, clear of its entire arc, not into the adjacent lane.
    const gap=Math.abs(x)-hinge.x,span=hinge.back-hinge.z+.318
    const end=bike?z+back:Math.max(z+back,hinge.z+Math.sqrt(Math.max(0,span*span-gap*gap)))
    const at=ground(i,c,x,end,bodies,.274)
    if(!at)continue
    const y=at.y
    let ok=true
    for(let j=1;j<=6;j++){
     const k=j/6
     const pos=ground(i,c,lerp(side*(c.width+.234),x,k),lerp(seat.z,end,k),bodies,.228)
     if(!pos||Math.abs(pos.y-y)>.41){ok=false;break}
    }
    if(ok)return {...at,yaw:heading(at,c)}
   }
  }
  const landing=choose(1)
  if(!landing||aperture(1)<1)return
  const passenger=seatChart[c.model][1]&&!((c.damage?.empty??0)&2)
  const other=passenger?choose(-1):undefined
  const angle=other?aperture(-1):1
  if(passenger&&(!other||angle<.53))return
  return new Takeover(c,walk,handle,landing,other,angle)
 }
 get voiceAt(){return this.transfer+.11}
 get time(){return this.elapsed-this.approach}
 get open(){
  return this.bike?0:smooth(.106,.634,this.time)*(1-smooth(2.022,2.962,this.time))
 }
 get pull(){return smooth(this.transfer,this.finish,this.time)}
 get enter(){return this.bike?smooth(1.192,2.113,this.time):smooth(1.884,2.623,this.time)}
 get duck(){return this.bike?.28*arc(.976,2.214,this.time):.83*arc(.47,1.338,this.time)+arc(1.681,2.611,this.time)}
 get reach(){return this.bike?smooth(.021,.27,this.time)*(1-smooth(.739,1.11,this.time)):
  smooth(.54,.841,this.time)*(1-smooth(1.322,1.635,this.time))}
 get grip(){return this.bike?0:smooth(-.134,.115,this.time)*(1-smooth(.428,.673,this.time))}
 get shut(){return this.bike?0:smooth(1.716,2.081,this.time)*(1-smooth(2.799,3.034,this.time))}
 knob(inside=false){
  const {hinge,car}=this,a=1.211*this.open
  const latch=frontLatch(dimensions(car.model),inside),dx=latch.x-hinge.x,dz=latch.z-hinge.z
  return atMotor(car,hinge.x+dz*Math.sin(a)+dx*Math.cos(a),
   hinge.z+dz*Math.cos(a)-dx*Math.sin(a),latch.y)
 }
 private stepIn(i:Island){
  const {p}=i,car=this.car,t=this.time
  const points=this.path,last=points.at(-1)!
  const face=car.yaw-Math.PI*.5
  if(t<0){
   const k=clamp(this.elapsed/this.approach)
   const d=this.walkLength*(k-Math.sin(2*Math.PI*k)*.058)
   let remaining=d
   for(let j=1;j<points.length;j++){
    const a=points[j-1],b=points[j],len=dist(a,b)
    if(remaining>len&&j+1<points.length){remaining-=len;continue}
    const s=len>.0001?clamp(remaining/len):1
    const m=lerp(a.x,b.x,s),n=lerp(a.z,b.z,s)
    const travel=Math.hypot(m-p.x,n-p.z)
    const toward=mixed(points[0].yaw,b.yaw,smooth(0,.146,this.elapsed))
    p.x=m;p.y=lerp(a.y,b.y,s);p.z=n
    p.yaw=mixed(toward,face,smooth(-Math.min(.322,this.approach),0,t))
    p.step+=travel*2.63
    p.stride=clamp(this.walkLength*1.16,0,4.56)*smooth(0,.104,this.elapsed)*(1-smooth(-.202,0,t))
    break
   }
   return
  }
  const {seat,handle,hinge}=this
  const enter=this.enter
  const step=this.bike?0:smooth(.135,.548,t)*(1-smooth(.53,.869,t))
  // Plant the rear foot, then guide the driver past the front shoulder.
  // Both paths have to separate *before* the driver reaches the sill.
  const brace=smooth(this.transfer-.137,this.transfer+.418,t)*(1-smooth(this.finish-.076,this.finish+.358,t))
  const stretch=arc(this.transfer+.035,this.finish+.123,t)
  const ready=car.width+.436,lip=car.width+(this.bike?.241:.226)
  let x=lerp(ready,lip,this.reach)+step*(hinge.back-hinge.z)*.587+stretch*.273-.058*this.grip
  let z=lerp(handle,seat.z+(this.bike?.249:.238),this.reach)
  z-=this.grip*step*(.143+.074*(hinge.back-hinge.z))
  z=lerp(z,seat.z+(this.bike?.734:.856),brace)
  const line=smooth(this.bike?.987:1.605,this.bike?1.452:2.01,t)
  const narrow=clamp((car.width+1.153-sideOf(car,this.landing))/.318)
  x-=.213*narrow*smooth(this.transfer+.182,this.finish-.102,t)
  z+=.183*brace*narrow
  x=lerp(x,car.width+.369-.142*narrow,line)
  z=lerp(z,seat.z+.022-.089*narrow,line)
  x=lerp(x,seat.x,enter);z=lerp(z,seat.z,enter)
  const at=atMotor(car,x,z)
  p.x=at.x;p.z=at.z;p.y=lerp(last.y,car.y,enter)
  p.yaw=mixed(face+.134*step+1.261*brace+.337*this.reach,car.yaw,smooth(this.bike?.881:1.744,this.bike?1.83:2.55,t))
  p.stride=0
 }
 private exit(w:Walker,seat:Seat,side:number,end:Pose,t:number){
  const {bike,car}=this
  const v=side<0?smooth(.569,1.626,t):this.pull
  const twist=smooth(.0,.455,v)*(1-smooth(.6,1,v))
  const lift=arc(.05,.85,v)
  const sitting=1-smooth(.279,.822,v)
  const j=Math.min(1,v/.56),k=Math.max(0,(v-.56)/.44)
  const jamb=side*(car.width+.351)
  const x=lerp(lerp(seat.x,jamb,j),sideOf(car,end),k)
  const sweep=side>0&&!bike?.182*arc(.03,.98,k):0
  const z=lerp(lerp(seat.z,seat.z+(side<0?.096:bike?-.131:.031),j),backOf(car,end),k)+sweep
  const a=atMotor(car,x,z)
  const start=side<0?.569:this.transfer
  const spent=t-(side<0?1.626:this.finish)
  const shout=side<0?0:smooth(start-.09,start+.16,t)*(1-smooth(1.76,2.64,spent))
  const stagger=arc(.57,1,v)
  const turn=car.yaw+side*(bike?.775:1.19)*twist
  w.x=a.x;w.z=a.z;w.y=lerp(car.y,end.y,1-sitting)
  const glance=side>0?smooth(.47,1,v)*(1-smooth(.516,1.324,spent)):0
  w.yaw=mixed(turn,end.yaw+side*.48*stagger-.794*glance,smooth(.363,.937,v))
  w.look=side*.51*twist
  w.ride={bike,side,sitting,hip:seat.y,duck:lift,twist,shout,lift:bike?lift:0,
   reach:1-smooth(.031,.436,v),flail:stagger,stride:v,protest:Math.max(0,spent)}
  this.actors.push(w)
 }
 tick(i:Island,dt:number){
  const c=this.car,p=i.p
  if(!i.traffic.cars.includes(c)||p.mode!=='foot'||dist(this.origin,c)>.128||Math.abs(wrap(c.yaw-this.origin.yaw))>.072)return 'abort'
  this.elapsed+=dt
  const t=this.time,d=c.damage!
  p.speed=p.vx=p.vz=p.vy=0
  this.stepIn(i)
  d.right=this.open
  d.left=this.opposite?this.passengerSwing*smooth(.219,.603,t)*(1-smooth(1.516,2.066,t)):0
  this.actors.length=0
  if(this.bike||t>this.transfer-.067){
   d.empty|=1
   this.exit(this.owner,this.seat,1,this.landing,t)
  }
  if(this.opposite&&this.passenger&&t>.521){
   d.empty|=2
   this.exit(this.passenger,seatChart[c.model][1],-1,this.opposite,t)
  }
  if(t>=this.voiceAt&&!this.owner.speech){
   const {cue,rate,text}=this.call
   this.owner.speech={cue,rate,start:i.clock}
   i.street.remark?.(text)
  }
  if(this.elapsed>=this.duration)return 'complete'
 }
 release(i:Island,complete:boolean){
  const {car}=this
  car.held=false
  if(!complete){
   car.damage=this.original
   if(this.elapsed>0&&i.p.mode==='foot'){
    const bodies=i.street.landingSpace()
    if(!i.access.stand(i.p,i.p.y,.217,bodies)){
     const places=[...this.path].reverse().concat(this.landing)
     const safe=places.find(a=>i.access.stand(a,a.y,.217,bodies))
     if(safe)i.p.place(safe)
    }
   }
   return
  }
  // Retain any pre-existing glass damage, never the emptied traffic seats.
  car.damage=this.original
  for(const w of this.actors){
   i.street.displaced.push(w)
   w.ride=undefined
   const r=i.street.react(w,w===this.owner?'chase':'flee',i.p,w===this.owner?3.36:2.986)
   if(w===this.owner){r.protest=true;r.delay=.637}
   else r.power=3.31
  }
 }
}
