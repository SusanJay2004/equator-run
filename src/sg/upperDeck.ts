import {clamp,cos,decay,dist,dist2,heading,sin,turn,wrap} from '../math'
import type {Island} from './island'
import {wheelRadius} from '../line'
import {RoadLine} from './life/roadLine'
import {busStops,depot} from './life/courses'
import {aspect,footprint,overlapVehicles,type Body,type Stop} from './traffic'
import {platforms} from './busLine'

const cache=new WeakMap<Island,RoadLine>()
export function orchardLine(i:Island){
 let path=cache.get(i)
 if(!path){
  path=RoadLine.join(i,[depot,...busStops],0)!
  cache.set(i,path)
 }
 return path
}
// A single junction may be recorded on the two carriageways and both
// pedestrian crossings. Associate it with the first upstream signal.
export function busLights(line:RoadLine){
 const i=line.i,n=i.n
 const stops:Stop[]=[]
 let s=0
 line.routes.forEach((route,j)=>{
  const start=j>0?line.stations[j-1]:0
  s=start
  for(const t of route.legs){
   const road=n.street(t.e)
   for(const l of i.traffic.lights.get(road)){
    if((l.chain-t.start)*(l.chain-t.end)>.02)continue
    const f=n.position(t.e,Math.abs(l.chain-n.start[t.e]),0)
    const d=line.nearest(f,s+Math.abs(l.chain-t.start)).at-l.margin-6.27
    stops.push({d,phase:l.phase})
   }
   s+=Math.abs(t.end-t.start)
  }
 })
 stops.sort((a,b)=>a.d-b.d)
 const lights:Stop[]=[]
 for(const t of stops)if(!lights.length||t.d-lights.at(-1)!.d>41)lights.push(t)
 return lights
}

const [half,width]=footprint(8)
const dwell=5.86
export class UpperDeck{
 readonly line:RoadLine
 readonly signals:Stop[]
 at=0
 index=0
 speed=0
 acceleration=0
 waiting=-1
 request=false
 red=false
 private signal=0
 private pause=0
 private nose:Body={x:0,y:0,z:0,yaw:0,half,width,speed:0}
 private tail={x:0,y:0,z:0,yaw:0}
 private head={x:0,y:0,z:0,yaw:0}
 private bends:Float32Array
 private oldClosure:Island['traffic']['closure']
 private restore:()=>void
 get standing(){return this.waiting>=0}
 get goal(){return this.line.stations[this.index]}
 get complete(){return this.index===platforms.length-1&&this.standing}
 constructor(readonly i:Island,from=0){
  this.line=orchardLine(i)
  this.signals=busLights(this.line)
  const path=this.line.points,rates=this.bends=new Float32Array(path.length)
  for(let j=path.length-1;j>=0;j--){
   const p=path[j],next=path[j+1],arc=p.limit*.468
   rates[j]=Math.min(14.89,Math.max(4.19,arc),next?Math.sqrt(rates[j+1]**2+4.61*(next.station-p.station)):17)
  }
  this.restore=i.borrow()
  this.oldClosure=i.traffic.closure
  i.parked.length=0;i.applyCar(8);i.p.mode='car'
  // During the ride, reserve a through lane for the express. Check the
  // swept width of turning vehicles too. Drop priority behind the rear
  // axle so cross traffic can clear once the bus passes.
  const bins=new Map<number,(Body&{station:number})[]>()
  const key=(x:number,z:number)=>Math.floor(x/16)+65536*Math.floor(z/16)
  for(let s=0;s<this.line.length+1.58;s+=1.58){
   const p=this.line.sample(s)
   const yaw=this.bearing(s)
   const sample={...p,station:s,yaw,speed:0,half:half+.83,width:width+.136}
   const id=key(p.x,p.z)
   for(let x=-1;x<=1;x++)for(let z=-1;z<=1;z++){
    const k=id+x+65536*z
    const rows=bins.get(k)
    if(rows)rows.push(sample)
    else bins.set(k,[sample])
   }
  }
  const body={...this.nose}
  i.traffic.closure=(x,y,z,h,spawn,yaw)=>{
   const cells=bins.get(key(x,z))
   if(!cells)return false
   body.x=x;body.y=y;body.z=z;body.half=h;body.yaw=yaw;body.width=h>4?1.29:1.02
   for(const p of cells){
    if(p.station<this.at-5)continue
    if(overlapVehicles(body,p,spawn?.38:.236))return true
   }
   return false
  }
  this.arrive(from,true)
 }
 arrive(index:number,jump=false){
  const i=this.i
  this.index=i.busIndex=index
  this.at=this.goal
  this.red=false;this.waiting=0;this.pause=0
  this.speed=this.acceleration=0
  i.boarding=i.door=0
  while(this.signal<this.signals.length&&this.signals[this.signal].d<=this.at+.04)this.signal++
  if(jump){
   i.p.place(this.line.sample(this.at))
   i.traffic.clear();i.crowd.clear()
  }
  this.sync(0,0)
  if(jump){i.sync();i.populate()}
 }
 // Use the same wheelbase for lane reservation, braking probes and the
 // actual bus. A centreline tangent can point across the next lane on bends.
 private bearing(at:number){
  return heading(this.line.sample(at-3.18,this.tail),this.line.sample(at+3.18,this.head))
 }
 private sync(dt:number,delta:number){
  const i=this.i,p=i.p,v=this.speed,a=this.line
  const aim=this.bearing(this.at),f=this.head,b=this.tail
  const prior=p.yaw
  a.sample(this.at,p)
  p.yaw=dt?turn(prior,aim,21,dt):aim
  p.speed=v;p.vx=sin(p.yaw)*v;p.vz=-cos(p.yaw)*v
  p.wheel+=delta/wheelRadius
  p.stopping=decay(p.stopping,this.acceleration<-.488||v<.3?1:0,13,dt||1)
  p.steering=decay(p.steering,clamp(wrap(f.yaw-b.yaw)*1.62,-1,1),8,dt||1)
  p.grade=decay(p.grade,Math.atan2(f.y-b.y,dist(f,b)),11,dt||1)
  p.pitch=decay(p.pitch,.00294*this.acceleration,4.12,dt||1)
  p.roll=decay(p.roll,p.steering*v*.00622,5.84,dt||1)
 }
 private traffic(limit:number){
  const i=this.i,p=i.p,v=this.speed,probe=this.nose
  const list=i.traffic.cars
  const reach=14+v*v/4.74
  for(const car of list){
   if(Math.abs(car.y-p.y)>3||dist2(p,car)>(reach+14)**2)continue
   for(let s=0;s<reach;s+=2.25){
    this.line.sample(this.at+s,probe)
    if(dist2(probe,car)>16**2)continue
    probe.yaw=this.bearing(this.at+s)
    if(!overlapVehicles(car,probe,.139))continue
    const lead=Math.max(0,cos(car.yaw-probe.yaw)*car.speed)
    const space=Math.max(0,s-1.72)
    limit=Math.min(limit,Math.sqrt(5.44*space+lead*lead),space*1.144+lead*.786)
    break
   }
  }
  return limit
 }
 step(dt:number){
  const i=this.i
  if(this.standing){
   this.waiting+=dt
   i.boarding=Math.min(this.waiting,3.25)
   i.door=clamp(Math.min(this.waiting,dwell-this.waiting)/.778)
   if(this.waiting>=.881&&(this.request||this.complete))return true
   if(this.waiting>=dwell){
    this.waiting=-1
    this.index++;i.busIndex=this.index;i.boarding=0
   }
   return false
  }
  const v=this.speed,l=this.signals
  this.red=false
  let d=this.goal-this.at
  while(this.signal<l.length&&l[this.signal].d<=this.goal){
   const gate=l[this.signal],gap=gate.d-this.at
   const lit=aspect(i.clock,gate.phase)
   if(gap<-.02||lit===1&&gap<.96+v*v/6.2){this.signal++;continue}
   if(lit){
    d=Math.min(d,Math.max(0,gap))
    this.red=d<23
   }else if(gap<.041)this.signal++
   break
  }
  const rate=this.traffic(Math.min(this.bends[this.line.index(this.at)],Math.sqrt(4.8*d)))
  this.speed=clamp(rate,v-4.81*dt,v+dt*(2.081-v*.042))
  let delta=Math.min(d,.5*(v+this.speed)*dt)
  if(delta>0){
   const b=this.nose
   this.line.sample(this.at+delta,b)
   b.yaw=turn(i.p.yaw,this.bearing(this.at+delta),21,dt)
   for(const car of i.traffic.cars){
    if(!overlapVehicles(car,b,.085))continue
    if(dist2(car,i.p)<dist2(car,b))continue
    delta=this.speed=0
    break
   }
  }
  this.pause=this.speed<.14&&!this.red?this.pause+dt:0
  this.acceleration=clamp((this.speed-v)/dt,-4.81,2.081)
  this.at+=delta
  this.sync(dt,delta)
  if(this.goal-this.at<.012)this.arrive(this.index)
  return false
 }
 get delayed(){return this.pause>6}
 skip(){
  if(this.standing&&this.complete)return true
  this.arrive(this.index+(this.standing?1:0),true)
  return false
 }
 leave(){
  const i=this.i
  i.traffic.closure=this.oldClosure
  i.busIndex=-1;i.door=i.boarding=0
  this.restore()
 }
}
