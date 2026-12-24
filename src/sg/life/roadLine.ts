import {clamp,dist,heading,lerp,type P,type Pose,turn,wrap} from '../../math'
import type {Island} from '../island'
import {laneCount,type Route} from '../network'
import {motor} from './patrol'
import type {TrafficPose} from '../traffic'
import type {Waypoint} from '../places'

export type DrivePoint=Pose&{station:number;limit:number;room:number}
export type LinePoint=Pick<Waypoint,'x'|'z'|'yaw'|'y'|'mode'>
const pose=(p:Pose):Pose=>({x:p.x,y:p.y,z:p.z,yaw:p.yaw})
const zero=()=>({x:0,y:0,z:0,yaw:0})
const mid=(a:number,b:number,c:number)=>a*.25+b*.5+c*.25
const span=(a:Pose,b:Pose,t:number):Pose=>({
 x:lerp(a.x,b.x,t),z:lerp(a.z,b.z,t),y:lerp(a.y,b.y,t),
 yaw:a.yaw+wrap(b.yaw-a.yaw)*t
})
export function interpolate(a:Pose,b:Pose,t:number,out=zero()){
 out.x=lerp(a.x,b.x,t);out.y=lerp(a.y,b.y,t);out.z=lerp(a.z,b.z,t)
 out.yaw=a.yaw+wrap(b.yaw-a.yaw)*t
 return out
}

/** Turn a sequence of directed routes into a continuous, measured centre
 * line. Used for other race entrants and the existing guided vehicles.
 * Sampling in world space preserves the road grade, tunnels and camber.
 */
export class RoadLine{
 readonly points:DrivePoint[]=[]
 readonly stations:number[]=[]
 length=0
 private constructor(readonly i:Island,readonly routes:Route[]){}
 static join(i:Island,pins:LinePoint[],lane=.5,apron:Pose[]=[]){
  const routes:Route[]=[]
  for(let j=1;j<pins.length;j++){
   const a=pins[j-1],b=pins[j]
   const route=i.n.route(a,b,{heading:a.yaw,tunnel:(a.y??0)<i.atlas.height.y(a.x,a.z)-.95})
   if(!route)return
   routes.push(route)
  }
  const line=new RoadLine(i,routes)
  for(const p of apron)line.points.push({...p,room:1.6,limit:7.4,station:0})
  line.steps(lane)
  if(line.points.length<3)return
  line.smooth()
  return line
 }
 static straight(i:Island,points:Pose[],speed=39){
  const line=new RoadLine(i,[])
  const a=line.points
  for(let h=1;h<points.length;h++){
   const l=points[h-1],r=points[h],n=Math.ceil(dist(l,r)/3.7)
   for(let j=0;j<n;j++)a.push({...span(l,r,j/n),station:0,room:6,limit:speed})
   line.stations.push(a.length)
  }
  a.push({...pose(points.at(-1)!),station:0,room:6,limit:speed})
  line.smooth(true)
  return line
 }
 private steps(lane:number){
  const n=this.i.n,points=this.points
  const add=(p:Pose,room:number,limit:number)=>{
   const prev=points.at(-1)
   const d=prev?dist(prev,p):0
   if(prev&&d<.24)return
   if(prev&&d>4.5){
    const count=Math.ceil(d/2.5)
    for(let j=1;j<count;j++)points.push({...span(prev,p,j/count),room,limit,station:0})
   }
   points.push({...pose(p),station:0,room,limit})
  }
  for(const r of this.routes){
   for(const l of r.legs){
    const e=l.e,s=n.street(e),start=Math.abs(l.start-n.start[e]),length=Math.abs(l.end-l.start)
    if(length<.05)continue
    const lanes=laneCount(s),idx=lane<0?-1:(lanes-1)*lane
    const speed=s.flags&64?25.6:[59,49,43,34,28,20][s.kind]||18
    const room=clamp((s.width>4?lanes*1.642:1.4)-1.317,0,4.2)
    const count=Math.ceil(length/2.386)
    for(let k=0;k<=count;k++)add(n.position(e,start+length*k/count,idx),room,speed)
   }
   this.stations.push(Math.max(0,points.length-1))
  }
 }
 private smooth(sea=false){
  const a=this.points
  for(let j=0;j<(sea?17:4);j++){
   let p:Pose=a[0]
   for(let i=1;i<a.length-1;i++){
    const q=a[i],t=a[i+1]
    const to={x:mid(p.x,q.x,t.x),y:mid(p.y,q.y,t.y),z:mid(p.z,q.z,t.z),yaw:q.yaw}
    p=pose(q)
    q.x=to.x;q.y=to.y;q.z=to.z
   }
  }
  let l=0
  for(let j=0;j<a.length;j++){
   const p=a[j],f=a[Math.max(j-1,0)],q=a[Math.min(j+1,a.length-1)]
   if(j)l+=dist(p,f)
   if(dist(f,q)>.001)p.yaw=heading(f,q)
   p.station=l
  }
  this.length=l
  for(let j=a.length-2;j>=0;j--){
   const p=a[j],upper=a[Math.min(j+2,a.length-1)],lower=a[Math.max(j-2,0)]
   const angle=Math.abs(wrap(upper.yaw-lower.yaw))
   const delta=Math.max(.1,upper.station-lower.station)
   const turnLimit=Math.sqrt((sea?18:10)*delta/Math.max(.0001,angle))
   const brake=Math.sqrt(a[j+1].limit**2+19.2*(a[j+1].station-p.station))
   p.limit=clamp(Math.min(p.limit,brake,turnLimit),sea?12:5.6,sea?43:61)
  }
  for(let j=0;j<this.stations.length;j++)this.stations[j]=a[this.stations[j]].station
 }
 index(station:number){
  let lo=0,hi=this.points.length-1
  while(hi-lo>1){
   const m=(hi+lo)>>1
   if(this.points[m].station>=station)hi=m
   else lo=m
  }
  return lo
 }
 sample(station:number,out:Pose=zero(),lateral=0){
  const j=this.index(station),a=this.points,lo=a[j],hi=a[j+1]
  const t=clamp((station-lo.station)/(hi.station-lo.station||1))
  interpolate(lo,hi,t,out)
  if(lateral){
   const d=clamp(lateral,-lo.room,lo.room)
   out.x+=Math.cos(out.yaw)*d;out.z+=Math.sin(out.yaw)*d
  }
  return out
 }
 nearest(p:P,guess=0,window=85){
  const a=this.points,i=this.index(guess)
  let closest=Infinity,at=0,side=0
  for(let j=Math.max(0,i-window);j<=Math.min(a.length-2,i+window);j++){
   const x=a[j+1].x-a[j].x,z=a[j+1].z-a[j].z,u=p.x-a[j].x,v=p.z-a[j].z
   const t=clamp((x*u+z*v)/(x*x+z*z||1)),x1=u-t*x,z1=v-t*z
   const d2=x1*x1+z1*z1
   if(d2>=closest)continue
   closest=d2
   at=lerp(a[j].station,a[j+1].station,t)
   side=(v*x-u*z)/(Math.hypot(x,z)||1)
  }
  return {at,distance:Math.sqrt(closest),side}
 }
}

// Independent progress and braking for each rival on a measured line.
export class Entry{
 readonly body:TrafficPose
 at=0
 time=0
 speed=0
 split=0
 done=false
 private back=zero()
 private head=zero()
 private front=zero()
 constructor(readonly line:RoadLine,readonly side:number,readonly bias:number,readonly id:number,model:number,colour:number){
  const p=line.sample(0)
  this.body=motor(p,model,id,colour)
  this.body.lights=.75
  this.body.siren=false
  this.reset()
 }
 reset(){
  this.time=this.speed=this.at=this.split=0;this.done=false
  this.body.wheel=0
  this.sync(0,true)
 }
 tick(dt:number,until=this.line.length){
  if(this.done)return
  const a=this.line,index=a.index(this.at)
  const point=a.points[index],limit=point.limit*this.bias
  const diff=clamp(limit-this.speed,-16*dt,8.64*dt*this.bias)
  const c=this.body
  c.brake=+(diff<-.034)
  this.speed+=diff
  const next=this.at+this.speed*dt
  this.at=Math.min(next,until)
  this.time+=dt
  this.body.wheel+=this.speed*dt/.337
  while(this.split<a.stations.length&&this.at>=a.stations[this.split]-.002)this.split++
  this.sync(dt)
  if(this.at>=until){
   if(until===a.length)this.done=true
   this.speed=c.speed=0;c.brake=1
  }
 }
 private sync(dt:number,first=false){
  const {line,body:c,side,back,head,front}=this
  line.sample(this.at-1.43,back,side)
  line.sample(this.at+1.43,head,side)
  line.sample(this.at+6,front,side)
  const prior=c.yaw
  line.sample(this.at,c,side)
  c.yaw=first?heading(back,head):turn(prior,heading(back,head),17,dt)
  c.speed=this.speed
  c.steering=clamp(wrap(front.yaw-c.yaw)*1.7,-1,1)
  c.pitch=Math.atan2(head.y-back.y,Math.max(.7,dist(head,back)))
  c.roll=c.steering*c.speed*.00364
 }
}
