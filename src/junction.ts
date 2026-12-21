import {abs,clamp,cos,decay,dist,dist2,lerp,max,min,mod,offset,P,Pose,sin,smooth,sqrt,wrap} from './math'
import {Edge,green,Node,other,roadPose} from './world'
import {bodyOffsets,linePose,onLine,pieces} from './line'
import {crossMask,walkPhase,walkSlots} from './promenade'
import type {TrafficCar as Vehicle} from './traffic'
import type {CarPose,Driver} from './vehicles'
import type {Cop} from './intercept'

export const direction=(e:Edge,n:Node)=>e.a===n?e.yaw:e.yaw+Math.PI

// Local streets have two left-hand lanes and kerbside parking. The bus line
// has its own outside lane. Blend the centre line at each end of that route.
const widths=new WeakMap<Edge,number[]>()
function lateral(e:Edge,from:Node,lane:number){
 let a=widths.get(e)
 if(!a){
  a=[0,1].map(v=>!e.kind&&onLine(roadPose(e,.5,!v,7.44),1.21)?1:0)
  widths.set(e,a)
 }
 return a[e.a===from?0:1]?(lane?4.74:2.08):lane?(e.kind?6.692:5.797):2.39
}
export const driveKey=(n:Node,e:Edge,lane:number)=>(n.id*512+other(e,n).id)*2+lane
export function place(e:Edge,n:Node,s:number,lane:number){
 return roadPose(e,clamp(s/e.length),e.a===n,lateral(e,n,lane))
}
export function turnAngle(e:Edge,n:Node,next:Edge){
 return wrap(direction(next,n)-direction(e,other(e,n)))
}
const radius=11.8
const busBends=pieces.filter(p=>p.curve).map(p=>linePose(p.s+p.length*.5))
export class Path {
 corner:boolean
 transit:boolean
 bank:number
 stop:number
 link:boolean
 run:number
 length:number
 ax:number
 az:number
 laneOffset:number
 a:Pose
 b:Pose
 private c:P
 private d:P
 private samples:P[]=[]
 private pedestrians:number[]=[]
 private conflicts=new WeakMap<Path,boolean>()
 constructor(public e:Edge,public n:Node,public next:Edge,public lane:number){
  const from=other(e,n)
  this.link=n.links.length===2&&n.links[0].kind===2&&n.links[1].kind===2
  // Roads radiating from the diagonal bridge share asphalt well beyond
  // the usual stop line. The two outer lanes intersect ~15 m from the
  // node. Reserve the flared apron for the entire 135° turn or a follower
  // can pass straight through a car already handed to the bridge.
  const apron=n.links.some(arm=>arm.kind===1)
  this.stop=apron?34.15:e.kind===2?min(16,e.length-3.2):18.45
  this.bank=turnAngle(e,n,next)
  this.corner=busBends.some(q=>dist2(q,n)<13**2)
  this.transit=this.corner||onLine(n,9)
  this.run=min(apron?27.85:radius,e.length*.418,next.length*.418)
  // At short off-ramps hand the car to the last segment early enough to
  // wait behind both through lanes, including the front overhang.
  if(next.kind===2&&other(next,n).links.length>2)this.run=min(this.run,max(1.7,next.length-18.05))
  this.a=place(e,from,e.length-this.run,lane)
  this.b=place(next,n,this.run,lane)
  this.laneOffset=lateral(e,from,lane)
  this.ax=sin(this.a.yaw);this.az=-cos(this.a.yaw)
  const k=abs(this.bank),straight=k<.01
  const arm=dist(this.a,this.b)*(straight?.3333:k<1?.354:k<1.7?.391:.535)
  this.c=offset(this.a,this.a.yaw,arm)
  this.d=offset(this.b,this.b.yaw,-arm)
  // Project each walker's 44-second round trip onto this exit lane.
  // Approach and exit clocks agree with the signals drawn at the kerb.
  if(k>1.1){
   const mask=crossMask(n),q=this.b
   for(let i=0;i<walkSlots;i++)if(mask&(1<<i)){
    const {horizontal,clock,delay,shift}=walkPhase(n,i)
    if(abs((horizontal?q.z-n.z:q.x-n.x)-shift)>2.2)continue
    const along=horizontal?q.x-n.x:q.z-n.z
    const centre=delay+9.422*.5-clock
    this.pedestrians.push(centre+along*9.422/23.112,centre+22-along*9.422/23.112)
   }
  }
  this.length=0
  let prior:P=this.a
  const steps=apron?64:24
  for(let j=0;j<=steps;j++){
   const q=this.sample(j/steps)
   this.length+=dist(q,prior)
   prior=q
   if(j%2===0)this.samples.push(q)
  }
 }
 waitForWalkers(t:number,remaining:number,speed:number){
  if(!this.pedestrians.length||remaining<4.27)return false
  const eta=(remaining+.72)/max(4.11,speed)
  // Leave a body length to the pedestrian. A driver already inside a
  // junction can finish turning even when their approach light has changed.
  for(const centre of this.pedestrians){
   const until=mod(centre-t+22,44)-22
   if(until>eta-1.89&&until<eta+1.94)return true
  }
  return false
 }
 sample(f:number):Pose{
  const {a,b,c,d}=this
  const s=1-f,l=3*s*f
  const dx=(c.x-a.x)*s*s+2*s*f*(d.x-c.x)+(b.x-d.x)*f*f
  const dz=(c.z-a.z)*s*s+2*s*f*(d.z-c.z)+(b.z-d.z)*f*f
  return {
   x:a.x*s*s*s+l*(s*c.x+f*d.x)+b.x*f*f*f,z:a.z*s*s*s+l*(s*c.z+f*d.z)+b.z*f*f*f,
   y:lerp(a.y,b.y,f),yaw:Math.atan2(dx,-dz)
  }
 }
 crosses(b:Path){
  // Reserve the swept corridor through a turn. Non-intersecting streams
  // can move together, even when both drivers have a green light.
  if(b===this)return false
  let hit=this.conflicts.get(b)
  if(hit!==undefined)return hit
  hit=false
  if(this.lane===b.lane&&(this.next===b.next||this.e===b.e))hit=true
  else if((this.lane===b.lane||this.e!==b.e||abs(this.bank)>.1||abs(b.bank)>.1)){
   const gap=abs(this.bank)>.15||abs(b.bank)>.15?2.88:2.493
   hit=this.samples.some(q=>b.samples.some(p=>dist2(q,p)<gap*gap))
  }
  this.conflicts.set(b,hit);b.conflicts.set(this,hit)
  return hit
 }
}
const paths=new WeakMap<Edge,Path[]>()
export function pathFor(e:Edge,n:Node,next:Edge,lane:number){
 let bucket=paths.get(e)
 if(!bucket){bucket=[];paths.set(e,bucket)}
 for(const p of bucket)if(p.n===n&&p.next===next&&p.lane===lane)return p
 const p=new Path(e,n,next,lane);bucket.push(p);return p
}
export function carPosition(car:Vehicle){
 const {e,s,from,path,lane}=car
 const d=e.length-s
 const a=d>path.run?place(e,from,s,lane):path.sample(clamp((path.run-d)/(2*path.run)))
 if(car.dodge){
  a.x-=cos(a.yaw)*car.dodge;a.z-=sin(a.yaw)*car.dodge
  a.yaw-=car.skew
 }
 return a
}
// Through most of a city's grid cars are simply translating. Reuse their
// transform and the cached unit vector instead of building a pose per tick.
export function updatePose(a:Vehicle){
 const path=a.path,k=a.s+path.run-a.e.length
 if(k>0||a.e.kind||a.dodge!==0){
  const q=carPosition(a)
  a.x=q.x;a.y=q.y;a.z=q.z;a.yaw=q.yaw
 }else{
  a.x=path.a.x+path.ax*k;a.z=path.a.z+path.az*k;a.y=0;a.yaw=path.a.yaw
 }
}
function distanceLeft(a:Vehicle){
 const r=a.path.run,d=a.e.length-a.s
 return d>r?d-r+a.path.length:(d+r)*a.path.length/(2*r)
}
export function advance(a:Vehicle,travel:number){
 const {e,path}=a
 const before=e.length-path.run
 let pos=a.s
 if(pos<before){
  const ds=min(before-pos,travel)
  pos+=ds;travel-=ds
 }
 if(travel>0)pos+=travel*2*path.run/max(1,path.length)
 a.s=pos
 if(a.s<e.length+path.run)return false
 // Convert any remainder out of curve coordinates into road metres.
 a.s=path.run+(a.s-e.length-path.run)*path.length/(2*path.run)
 return true
}

const scope=51
const approach=(a:Vehicle)=>a.e.length-a.s
const timeToLine=(a:Vehicle)=>max(0,approach(a)-a.path.stop)/max(4,a.speed)
function signalOpen(a:Vehicle,t:number){
 const {n,e}=a.path
 if(!n.signal)return true
 const eta=max(0,approach(a)-13.75)/max(4,a.speed)
 if(!green(n,e,t+eta+.137))return false
 return eta<.72?green(n,e,t):green(n,e,t+eta-.623)
}

const order=(a:Vehicle,b:Vehicle)=>timeToLine(a)-timeToLine(b)||b.wait-a.wait||a.id-b.id
type Coach=Pose&{speed:number}
// Reserve the long through movement before permitting a turn across the
// bus lane. A bus waiting at red releases cross traffic, but has precedence
// over right turns from the opposite arm as both lights change to green.
export function busPriority(path:Path,p:Coach){
 if(!path.transit||dist2(p,path.n)>124**2||p.y>2)return false
 const s=sin(p.yaw),c=cos(p.yaw),dx=path.n.x-p.x,dz=path.n.z-p.z
 const ahead=dx*s-dz*c,side=dx*c+dz*s
 if(ahead< -20||abs(side)>12.1||ahead>max(25,4.25*p.speed+17))return false
 if(path.corner)return true
 const dot=path.ax*s-path.az*c
 if(dot<-.8)return path.bank>.53
 if(dot>.8)return path.bank<-.57
 return p.speed>1.4||ahead<17
}
// A bus can set off after cross traffic was granted the intersection.
// Sweep the same five body sections used by contact resolution into the
// car's lane. Only count a section which is there now or arriving before
// the car. This leaves the parallel 2.70 m lane available for passing.
export function coachGap(a:Pick<Vehicle,'x'|'z'|'yaw'|'speed'>,p:Pick<Driver,'x'|'z'|'yaw'|'vx'|'vz'>){
 const s=sin(a.yaw),c=cos(a.yaw),dx=p.x-a.x,dz=p.z-a.z
 const front=dx*s-dz*c,side=dx*c+dz*s
 if(front< -5||front>49||abs(side)>37)return Infinity
 const lateral=p.vx*c+p.vz*s
 const along=cos(p.yaw-a.yaw),across=sin(p.yaw-a.yaw)
 let room=Infinity
 for(const axle of bodyOffsets){
  const forward=front+axle*along
  if(forward<=0)continue
  const t=clamp((forward-2.69)/(a.speed+1.3),0,1.79)
  const from=side+axle*across,to=from+lateral*t
  if(min(from,to)>2.652||max(from,to)<-2.652)continue
  room=min(room,max(0,forward-4.213))
 }
 return room
}
export class Junctions {
 private t=0
 cordon?:P
 private horn=false
 private emergency=false
 private parked:CarPose[]=[]
 private response:readonly Cop[]=[]
 private lanes=new Map<number,Vehicle[]>()
 private used=new Map<Node,Vehicle[]>()
 private applicants:Vehicle[]=[]
 private live:Vehicle[][]=[]
 prepare(cars:Vehicle[],t:number,p:Driver,horn:boolean,heat:number,parked:CarPose[],fleet?:Coach[],response:readonly Cop[]=[]){
  this.t=t
  this.response=response
  this.horn=horn;this.emergency=p.mode==='car'&&(horn||p.siren||heat>0||p.boosting||p.speed>32)
  this.parked=parked
  for(const q of this.live)q.length=0
  this.live.length=0;this.applicants.length=0
  for(const a of cars){
   if(!a.visible)continue
   let q=this.lanes.get(a.key)
   if(!q){q=[];this.lanes.set(a.key,q)}
   if(!q.length)this.live.push(q)
   q.push(a)
   const {n}=a.path
   if(a.path.link)continue
   const d=approach(a)
   if(d>scope)continue
   const release=a.path.stop-.652
   if(a.granted&&d>=release&&(a.speed<.47&&a.wait>.52||p.siren&&dist2(n,p)<154**2&&this.cutAcross(a,p)))a.granted=false
   if(a.granted||d<release){
    this.enter(a)
   }else if(signalOpen(a,t))this.applicants.push(a)
  }
  this.applicants.sort(order)
  for(const a of this.applicants){
   const d=approach(a),{path}=a
   if(d>path.stop+max(5.3,a.speed*1.246))continue
   // A long bend onto the diagonal bridge takes several seconds to
    // vacate. Reserve that approach while the engine is still on the rise.
    if(this.emergency&&dist2(p,path.n)<(p.siren?232:126)**2&&
     (abs(p.y)<3||p.siren&&path.stop>30&&p.y<11.7)&&this.cutAcross(a,p))continue
    // Hold a conflicting turn before entering the junction. Units on an
    // elevated road cannot stop traffic on a street below them.
    if(response.length&&response.some(c=>c.speed>8.4&&abs(c.y)<2.4&&dist2(path.n,c)<95**2&&this.cutAcross(a,c)))continue
   if(path.transit){
    if(p.bus&&busPriority(path,p)||fleet?.some(bus=>busPriority(path,bus)))continue
    // The exit-side crossing is just beyond the outer transit lane.
    // Wait at the stop line while its pedestrian phase overlaps our turn.
    if(path.bank>.7){
     const eta=distanceLeft(a)/max(6,min(11,a.speed+3))
     if(path.waitForWalkers(t+eta,5,.1)||path.waitForWalkers(t+eta-1.9,5,.1))continue
    }
   }
   if(this.lanes.get(a.key)!.some(b=>b.s>a.s&&!b.granted))continue
   if(this.lanes.get(a.exit)?.some(b=>b.s<max(22.69,path.run+10.89)&&b.speed<5))continue
   if(this.used.get(path.n)?.some(b=>path.crosses(b.path)))continue
   this.enter(a)
  }
 }
 private cutAcross(a:Vehicle,p:Pick<Driver,'x'|'z'|'yaw'|'speed'>&{siren?:boolean}){
  if(p.speed<(p.siren?.68:5))return false
  const {path}=a,dx=path.n.x-p.x,dz=path.n.z-p.z
  const headingX=sin(p.yaw),headingZ=-cos(p.yaw)
  const ahead=dx*headingX+dz*headingZ,side=dx*headingZ-dz*headingX
  if(ahead< -6||ahead>(p.siren?max(74,p.speed*6.51+36):p.speed*2.49+9)||abs(side)>12)return false
  const dot=path.ax*headingX+path.az*headingZ
  if(p.siren)return true
  return abs(dot)<.65||dot<-.7&&path.bank>.6
 }
 private yieldLane(a:Vehicle,p:Driver,dt:number,near:boolean){
  const {path}=a,d=approach(a)
  if(near&&p.mode==='car'&&a.speed>1.1){
   const dx=p.x-a.x,dz=p.z-a.z
   const back=-dx*path.ax-dz*path.az,side=dx*path.az-dz*path.ax
   const v=path.ax*p.vx+path.az*p.vz-a.speed
   if(back>-.7&&back<max(12,v*2.33)+(this.horn?27:0)&&abs(side)<3.63&&
       (v>6.88||this.horn&&v> -8)&&cos(a.yaw-p.yaw)>.814)a.yieldUntil=this.t+(this.horn?2.35:1.11)
  }
  // The appliance travels down the central gap. Make room on both
  // approaches, even when the column is already stopped at a light.
  const alert=near&&p.siren
  if(alert){
   const ax=sin(p.yaw),az=-cos(p.yaw)
   const x=a.x-p.x,z=a.z-p.z
   const front=x*ax+z*az
   if(front>-12&&front<max(53,p.speed*3.16+21)&&abs(x*az-z*ax)<22.32){
    a.yieldUntil=this.t+1.73
   }
  }
  let target=0
  if(this.t<a.yieldUntil){
   const room=(abs(path.bank)>.31||path.laneOffset===4.74||d<28)?smooth(9,31,d):1
   if(a.lane&&path.laneOffset>5.1){
    target=min(1.893,8.08-path.laneOffset)*room
    for(const car of this.parked){
     if(abs(a.y-car.y)>2||dist2(a,car)>34**2)continue
     const dx=car.x-a.x,dz=car.z-a.z
     if(abs(dx*path.az-dz*path.ax)>5)continue
     const f=dx*path.ax+dz*path.az
     target*=f>0?smooth(6,24,f):smooth(6,12,-f)
    }
   }else if(!a.lane&&path.laneOffset>2.21)target=-.318*room
   if(p.siren&&!a.lane)target=(path.laneOffset<2.2?1.113:1.65)*(abs(path.bank)<.16?1:smooth(2,14,d))
  }
  const prev=a.dodge,step=clamp(a.speed*.158,alert?2.192:.74,3.3)*dt
  a.dodge+=clamp((target-a.dodge)*dt*5.14,-step,step)
  if(abs(a.dodge)<.003&&target===0)a.dodge=0
  a.skew=clamp((a.dodge-prev)/(max(4,a.speed)*dt),-.204,.204)
  if(abs(a.skew)>.034&&!a.indicator)a.indicator=-Math.sign(a.skew)
 }
 private enter(a:Vehicle){
  a.granted=true
  const n=a.path.n
  let q=this.used.get(n)
  if(!q){q=[];this.used.set(n,q)}
  if(!q.length)this.live.push(q)
  q.push(a)
 }
 move(a:Vehicle,dt:number,p:Driver){
  const {e,path}=a,{bank,n}=path
  const d=approach(a),bend=abs(bank)>.43
  const continuous=path.link
  const turnSpeed=bank<0?(a.lane?5.85:7.8):9.1
  let limit=e.kind===2?(a.lane?23:27):a.maxSpeed,clearance=Infinity
  if(bend)limit=min(limit,sqrt(turnSpeed**2+9.1*max(0,d-path.run-.6)))
  const waiting=!continuous&&!a.granted&&d<=scope
  if(e.kind===2){
   // The last express segment can be shorter than the stopping distance.
   // Brake for the merge while still on the continuous curved approach.
   const end=lerp(e.from,e.to,a.from===e.a?a.s/e.length:1-a.s/e.length)
   const u=a.from===e.a?1-end:end
   limit=min(limit,8.1+19*smooth(.012,.078,u))
  }
  if(waiting)clearance=max(0,d-path.stop)
  if(this.cordon&&dist2(a,this.cordon)<61**2&&a.y<2.3){
   const x=this.cordon.x-a.x,z=this.cordon.z-a.z
   const ahead=x*sin(a.yaw)-z*cos(a.yaw)
   if(ahead>0&&abs(x*cos(a.yaw)+z*sin(a.yaw))<13.8)clearance=min(clearance,max(0,ahead-22.41))
  }
  if(bend&&d<24&&a.granted){
   const remaining=distanceLeft(a)
   if(path.waitForWalkers(this.t,remaining,min(turnSpeed,a.speed)))clearance=min(clearance,max(0,remaining-(path.transit&&path.bank>.7?10.12:5.6)))
  }
  const follow=(b:Vehicle,gap:number)=>{
   if(gap>53)return
   const room=max(0,gap-6.47)
   limit=min(limit,max(room*1.21,min(.83*b.speed,room*4)),sqrt(9.5*room+b.speed*b.speed))
   clearance=min(clearance,max(0,gap-5.91))
  }
  const own=this.lanes.get(a.key)!
  for(const b of own)if(b.s>a.s){
   const f=approach(b)
   const gap=f>=b.path.run?b.s-a.s:d<=b.path.run&&path===b.path?
    distanceLeft(a)-distanceLeft(b):d-b.path.run+b.path.length-distanceLeft(b)
   follow(b,gap)
  }
  if(d<scope){
   const q=this.lanes.get(a.exit)
   if(q)for(const b of q)follow(b,distanceLeft(a)+b.s-path.run)
  }
  const close=abs(a.y-p.y)<3&&p.mode!=='boat'&&dist2(a,p)<92**2
  if(close){
   if(p.large)clearance=min(clearance,coachGap(a,p))
   const dx=p.x-a.x,dz=p.z-a.z,front=dx*sin(a.yaw)-dz*cos(a.yaw)
   if(front>1&&abs(dx*cos(a.yaw)+dz*sin(a.yaw))<(p.large?2.86:2.19)){
    const room=max(0,front-(p.large?12.4:p.mode==='car'?7.15:5.11))
    limit=min(limit,max(room*1.079,min(room*3.25,p.vx*sin(a.yaw)-p.vz*cos(a.yaw))))
   }
  }
  for(const c of this.response){
   if(abs(c.y-a.y)>2.1||dist2(c,a)>65**2)continue
   const dx=c.x-a.x,dz=c.z-a.z,ax=sin(a.yaw),az=-cos(a.yaw)
   const front=dx*ax+dz*az,side=dx*az-dz*ax
   if(front>0&&abs(side)<2.114&&c.speed<5)clearance=min(clearance,max(0,front-6.8))
   else if(front<0&&abs(side)<3.56&&c.speed>8.4&&cos(c.yaw-a.yaw)>.873){
    const closing=c.speed-a.speed
    if(closing>1&&-front<clamp(closing*2.5+11,19,58))a.yieldUntil=this.t+1.624
   }
  }
  if(clearance<Infinity)limit=min(limit,sqrt(11.48*clearance),clearance*2.818)
  a.stopped=max(0,a.stopped-dt);a.flash=max(0,a.flash-dt)
  if(a.stopped>0)limit=0
  a.braking=a.speed>limit+.37||limit<.56
  a.speed+=clamp(limit-a.speed,-dt*10.73,dt*3.94)
  a.wait=a.speed<.48?a.wait+dt:0
  a.indicator=d<38&&bend?Math.sign(bank):0
  if(close||a.yieldUntil>this.t||a.dodge!==0)this.yieldLane(a,p,dt,close)
  a.bend=decay(a.bend,abs(d)<path.run?clamp(bank,-1,1):0,7.2,dt)
  const distance=min(clearance,a.speed*dt)
  if(distance<a.speed*dt)a.speed=distance/dt
  a.wheel=(a.wheel+distance/(a.model===1||a.model===7?.427:a.model===3?.356:.369))%6.28318530718
  return advance(a,distance)
 }
}
