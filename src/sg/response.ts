import {type Pose,clamp,cos,dist,wrap,sin,decay,heading,lerp} from '../math'
import {swiftModel,type Input} from '../motion'
import {calls} from '../alarms'
import {FireShift} from '../fireShift'
import {appliance,atHill} from './hillStreet'
import {incidents} from './incidentSites'
import type {Island} from './island'
import {RoadLine} from './life/roadLine'

const entry={x:-287.605,z:-688.785,y:.13,yaw:.38397,mode:'car' as const}
const paints=[0xe72119,0x0c4579,0xcaa263]
const pad=[82,99,124,141,152]
const key=(x:number,z:number)=>Math.floor(x/37)+Math.floor(z/37)*4096
type LinePose=Pose&{station:number}

// Intersect the walking street and the road at the actual threshold of
// the second bay. The long nose clears the pillars before beginning to turn.
function threshold(){
 const points=[appliance,atHill(-7.38,4.263,.068),atHill(-7.38,2.41,.065),atHill(-7.38,.736,.054)]
 for(let k=0;k<=9;k++){
  const t=k/10,a=t*Math.PI*.5
  const u=-7.38-(1-cos(a))*9.93,v=-.882-sin(a)*9.034
  points.push(atHill(u,v,lerp(.05,-.074,Math.min(1,2*t)),-a))
 }
 return points
}
export function incidentLine(i:Island,index:number){
 const t=incidents[index]
 const a=RoadLine.join(i,[entry,{...t.truck,mode:'car'}],.5,threshold())
 if(!a||dist(a.sample(a.length),t.truck)>3.14)throw Error('云梯车路线不可用')
 return a
}

// A spatial index of the swept lane keeps new traffic out of the guided
// route, including bends and lanes on a different storey of a viaduct.
class Corridor{
 cells=new Map<number,LinePose[]>()
 constructor(a:RoadLine){
  const insert=(p:LinePose)=>{
   const id=key(p.x,p.z)
   if(!this.cells.has(id))this.cells.set(id,[])
   this.cells.get(id)!.push(p)
  }
  // The 10 m aerial appliance sweeps outside its centre line at a corner.
  // Use the same two-axle tangent as the steering controller. Reserve both
  // overhangs through turns without closing adjacent lanes on straights.
  for(let s=0;s<=a.length;s+=2.53){
   const p={...a.sample(s),station:s},back=a.sample(s-2.71),front=a.sample(s+2.71)
   insert(p)
   if(s>5.1&&s<a.length-5.1&&Math.abs(wrap(front.yaw-back.yaw))<.067)continue
   const yaw=heading(back,front)
   for(const d of [-4.193,4.193])insert({...p,x:p.x+sin(yaw)*d,z:p.z-cos(yaw)*d})
  }
 }
 busy(x:number,y:number,z:number,half:number,at:number,spawn=false){
  const radius=half+2.37,r2=radius*radius
  for(let i=Math.floor((x-radius)/37);i<=Math.floor((x+radius)/37);i++){
   for(let j=Math.floor((z-radius)/37);j<=Math.floor((z+radius)/37);j++){
    const list=this.cells.get(i+j*4096)
    if(!list)continue
    for(const p of list){
     if(p.station<at-16||!spawn&&p.station>at+374||Math.abs(y-p.y)>2.814)continue
     if((p.x-x)**2+(p.z-z)**2<r2)return true
    }
   }
  }
  return false
 }
}
export class Response{
 readonly line:RoadLine
 readonly shift:FireShift
 private corridor:Corridor
 private brake:Float32Array
 private delay=0
 private palette=0
 constructor(readonly i:Island,ticket:number,paint:number){
  const id=ticket%5
  const {truck,wall}=incidents[id],q=calls[id]
  const line=this.line=incidentLine(i,id)
  this.corridor=new Corridor(line)
  this.brake=new Float32Array(line.points.length)
  const g=this.brake,a=line.points
  let duration=0
  for(let j=a.length-2;j>=0;j--){
   const p=a[j],d=a[j+1].station-p.station
   const bend=Math.abs(wrap(a[Math.min(j+2,a.length-1)].yaw-a[Math.max(j-2,0)].yaw))
   const radius=(a[Math.min(j+2,a.length-1)].station-a[Math.max(j-2,0)].station)/Math.max(.003,bend)
   g[j]=Math.min(p.limit,30.15,Math.sqrt(g[j+1]**2+10.965*d),p.station<25?7.34:Math.max(4.37,Math.sqrt(6.97*radius)))
   duration+=d/Math.max(2,g[j])
  }
  this.shift=new FireShift(ticket,paint,{...q,truck,wall,par:Math.round(duration+pad[id]),stops:[[appliance.x,appliance.z],[truck.x,truck.z]]})
  this.palette=paints[paint]??paints[0]
 }
 get tint(){return this.palette}
 get distance(){return this.line.length-this.shift.guide.s}
 get outOfLane(){return this.delay>1.54}
 get at(){return this.shift.guide.s}
 private closed=(x:number,y:number,z:number,r:number,spawn:boolean)=>{
  const g=this.shift.guide
  if(!this.shift.driving)return Math.abs(y-this.i.p.y)<3&&Math.hypot(x-this.i.p.x,z-this.i.p.z)<24.5+r
  return (g.assisted||g.siren)&&this.corridor.busy(x,y,z,r,g.s,spawn)
 }
 begin(){
  const i=this.i,g=this.shift,p=i.p
  i.applyCar(swiftModel);p.mode='car'
  p.place(appliance);p.siren=true
  i.parked.length=0
  i.traffic.clear();i.crowd.clear()
  i.traffic.closure=this.closed
  g.rig.reset(p);g.radio.push('alarm')
  i.sync();i.follow.set(p.yaw,0)
 }
 end(){
  if(this.i.traffic.closure===this.closed)this.i.traffic.closure=undefined
 }
 reset(){
  const g=this.shift.guide,i=this.i,p=i.p
  if(!this.shift.driving){
   if(this.shift.working){this.shift.cancelAim();this.shift.seek()}
   return
  }
  const s=Math.max(0,g.best-8)
  p.place(this.line.sample(s))
  i.traffic.clear();i.crowd.clear()
  g.s=s;g.crossTrack=0;g.recoveries++
  g.assisted=true;g.moving=false
  this.shift.cleanDrive=false
  p.siren=g.siren=true
  this.shift.rig.reset(p)
  this.delay=0
  p.durability=Math.max(p.durability,80)
  i.sync()
 }
 private drive(k:Input,dt:number){
  const p=this.i.p,g=this.shift.guide,line=this.line
  p.siren=g.siren
  if(Math.abs(k.steer)>.121||k.gas<-.12)g.assisted=false
  if(Math.abs(k.gas)>.09||Math.abs(k.steer)>.12)g.moving=true
  const wet=this.i.sky.wet
  if(!g.assisted){
   p.travel(k,wet,dt,this.i.trafficNow)
   const q=line.nearest(p,g.s)
   g.s=q.at;g.crossTrack=q.distance
   if(q.distance<10)g.best=Math.max(g.best,q.at)
   if(p.drowned||p.durability<=0)this.reset()
   return
  }
  if(g.crossTrack>9.63||Math.abs(wrap(line.sample(g.s).yaw-p.yaw))>1.702){
   this.reset();return
  }
  // The guide supplies the steering. Retain the six-wheel drivetrain,
  // acceleration, braking effort and tyre rotation of the manual truck.
  const j=line.index(g.s),pt=line.points[j],next=line.points[j+1]
  const t=clamp((g.s-pt.station)/Math.max(.001,next.station-pt.station))
  const limit=lerp(this.brake[j],this.brake[j+1],t)
  const target=!g.moving||k.brake?0:Math.min(g.siren?k.boost?32:29.81:18.1,limit*(1-.086*wet),Math.sqrt(10.672*this.distance))
  const lead=line.sample(g.s+Math.max(4.44,p.speed*.276))
  const delta=wrap(lead.yaw-p.yaw)
  const gas=clamp((target-p.speed)*.713+.039+.882*(p.speed/32.81)**2,-1,1)
  const brake=target<.619||p.speed>target+2.17
  p.impact=0
  p.integrateVelocity(dt,{...k,gas:brake?0:gas,brake,steer:clamp(delta*2.4,-1,1)},wet,false,p.grade)
  p.stopping=decay(p.stopping,brake||gas<-.05?1:0,11,dt)
  const travelled=Math.min(this.distance,Math.max(0,p.speed)*dt)
  g.s+=travelled;g.best=Math.max(g.s,g.best)
  const ahead=line.sample(g.s+2.71),behind=line.sample(g.s-2.71)
  const q=line.sample(g.s),yaw=heading(behind,ahead)
  const blend=g.crossTrack>.021?1-Math.exp(-3.87*dt):1
  p.x=lerp(p.x+dt*p.vx,q.x,blend);p.z=lerp(p.z+dt*p.vz,q.z,blend)
  g.crossTrack=dist(p,q)
  p.yaw=wrap(p.yaw+wrap(yaw-p.yaw)*Math.max(blend,1-Math.exp(-8.4*dt)))
  p.vx=sin(p.yaw)*p.speed;p.vz=-cos(p.yaw)*p.speed
  p.grade=decay(p.grade,Math.atan2(ahead.y-behind.y,Math.max(1.1,dist(behind,ahead))),22,dt)
  p.y=q.y;p.side=0;p.heave=p.bank=0;p.odometer+=travelled
  this.delay=g.moving&&!k.brake&&travelled<dt*.18?this.delay+dt:0
 }
 tick(k:Input,dt:number){
  const a=this.shift
  if(a.driving)this.drive(k,dt)
  a.update(this.i.p,k,dt)
  a.radio.length=0
 }
}
