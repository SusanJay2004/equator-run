import {clamp,dist,dist2,heading,lerp,offset,smooth,turn,wrap,type Pose} from '../math'
import type {Island} from './island'
import {boundsOf} from './access'
import {overlapVehicles,type Body} from './traffic'
import {gait,type Walker} from './parade'
import {rememberWalk} from './inbetween'
import {assistAt,extractionDoor} from './cabinAid'
import {StretcherPath} from './stretcherPath'

type Phase='dispatch'|'arriving'|'attend'|'extract'|'lift'|'carry'|'load'|'leaving'
export interface Call{
 id:number;patient:Walker;phase:Phase;age:number;elapsed:number;retry:number
 van?:Body;stop?:Pose;medic?:Walker;route:Pose[];travel:number;distance:number;path?:StretcherPath
}
// A dispatch must live as long as the casualty can be revisited.
// Street interaction range (aim, talk, pick-up) is intentionally shorter.
export const casualtyRange=197
const routeStep=.62
// Fit a narrow corridor between the rear doors and the patient. Walk it
// backwards with the trolley. A wall, canal or second deck is never a shortcut.
function approach(i:Island,from:Pose,to:Walker,blocks:Body[]){
 type Node=Pose & {cost:number;priority:number;parent?:Node;u:number;v:number}
 const start:Node={...from,u:0,v:0,cost:0,priority:0}
 const open=[start],known=new Set<number>([0])
 let best=start
 for(let j=0;j<180&&open.length;j++){
  let k=0
  for(let n=1;n<open.length;n++)if(open[n].priority<open[k].priority)k=n
  const a=open[k];open[k]=open[open.length-1];open.pop()
  if(dist2(a,to)<dist2(best,to))best=a
  if(dist2(a,to)<.61**2)break
  for(let u=a.u-1;u<=a.u+1;u++)for(let v=a.v-1;v<=a.v+1;v++){
   const key=u+v*1024
   if(known.has(key))continue
   known.add(key)
   const b=i.access.stand({x:from.x+u*routeStep,z:from.z+v*routeStep},a.y,.387,blocks)
   if(!b||Math.abs(b.y-a.y)>.316)continue
   const d=dist(a,b)
   if(i.mesh.trace({...a,y:a.y+.72},{...b,y:b.y+.72},.292)<d-.025)continue
   const cost=a.cost+d
   open.push({...b,u,v,yaw:heading(a,b),cost,priority:cost+1.25*dist(b,to),parent:a})
  }
 }
 if(dist2(best,to)>1.2**2||Math.abs(best.y-to.y)>.51)return []
 const path:Pose[]=[]
 for(let k:Node|undefined=best;k;k=k.parent)path.push({x:k.x,y:k.y,z:k.z,yaw:k.yaw})
 path.reverse()
 path.push({x:to.x,y:to.y,z:to.z,yaw:to.yaw})
 return path
}
function dispatch(i:Island,call:Call){
 const w=call.patient,traffic=[i.p.body(),...i.trafficNow]
 const anchor=i.access.lane(w,{model:7,traffic,radius:58,freeway:true})
 if(!anchor||Math.abs(anchor.y-w.y)>2.8)return false
 for(const lead of [6.8,10.4,-6.7,14.3,-10.2,18.8]){
  const near=offset(anchor,anchor.yaw,lead)
  const goal=i.access.lane(near,{heading:anchor.yaw,model:7,radius:13,traffic,freeway:true})
  if(!goal||dist(goal,w)<4.92||dist(goal,w)>27||Math.abs(goal.y-w.y)>2.74)continue
  const rear=i.access.stand(offset(goal,goal.yaw,-berth),goal.y,.39,traffic)
  if(!rear)continue
  const van=boundsOf(goal,7)
  const route=approach(i,{...rear,yaw:goal.yaw},w,[van,...traffic])
  if(!route.length)continue
  // Walk back from the kerb until the first obstacle or bend. Reserve the
  // patient and everyone in the road for the full incoming sweep.
  const obstacles=[...traffic,...i.street.near.map(a=>({...a,half:.36,width:.36}))]
  let space=0
  for(let d=.95;d<33;d+=.95){
   const b=offset(goal,goal.yaw,-d)
   const y=i.pavement.at(b.x,b.z,van.y,.38)
   if(Math.abs(y-van.y)>.24||!i.access.clear({...b,y,yaw:goal.yaw},7,obstacles))break
   Object.assign(van,b,{y});space=d
  }
  if(space<1.2&&call.elapsed<6)continue
  if(obstacles.some(o=>overlapVehicles(van,o,.1)))continue
  call.distance=space;call.van=van;call.stop=goal;call.route=route
  van.speed=Math.min(12,Math.sqrt(space*7))
  return true
 }
 return false
}
function transition(a:Call,phase:Phase){
 a.phase=phase;a.age=0
}
const hitch=1.396
const berth=4.864
const loadTime=3.598
function work(i:Island,a:Call,dt:number,point:Pose,reverse:boolean){
 const m=a.medic!
 rememberWalk(m,i.clock,dt)
 const d=dist(m,point),f=d>.00001?Math.min(1,(reverse?2.12:3.34)*dt/d):1
 m.x=lerp(m.x,point.x,f);m.z=lerp(m.z,point.z,f)
 // A kerb can be between the attendant and the patient. Resolve the
 // ground at the boots separately from the centre of the stretcher.
 const floor=i.pavement.at(m.x,m.z,point.y,.29)
 const support=Math.abs(floor-point.y)<.286?floor:point.y
 m.y+=clamp(support-m.y,-1.31*dt,1.31*dt)
 m.yaw=turn(m.yaw,point.yaw,14,dt)
 m.speed=Math.min(d*f/dt,reverse?1.79:3.34)
 m.phase+=gait(m,d*f)*(reverse?-1:1)
}
function arrive(a:Call){
 const v=a.van!
 v.speed=0
 a.path=new StretcherPath(a.route,v.yaw)
 a.travel=0
 a.medic={...a.route[0],yaw:heading(a.route[0],a.patient),seed:7430+a.id,
  phase:0,speed:0,look:0,style:8,role:'medic',care:{grip:0,tend:0,cot:a.patient}}
 transition(a,'attend')
}
function handle(a:Call){
 const w=a.patient
 const at=offset(w,w.yaw,hitch)
 return {...at,y:w.y,yaw:w.yaw+Math.PI}
}
function transport(i:Island,a:Call,dt:number){
 const path=a.path!,w=a.patient,r=w.response!,m=a.medic!,pose=m.care!
 if(a.phase==='attend'){
  const stop=Math.max(0,path.length-hitch)
  const distance=a.travel=Math.min(stop,a.travel+3.17*dt)
  const pt=path.point(distance)
  pt.yaw=heading(pt,path.point(Math.min(path.length,distance+.788)))
  work(i,a,dt,pt,false)
  if(distance>=stop&&dist(pt,m)<.077){
   r.guided=true
   a.travel=path.length
   transition(a,r.cabin?'extract':'lift')
  }
 }else if(a.phase==='extract'){
  const c=r.cabin!
  const {car,seat}=c,mask=car.damage!
  const door=smooth(.56,1.423,a.age)*(1-smooth(3.67,4.418,a.age))
  extractionDoor(c,door)
  if(a.age>=1.573){
   // Exchange the two representations on the same frame. Keep the
   // passenger seat hidden even after the medic closes the door.
   mask.empty|=1<<seat.index
   c.progress=Math.max(.0001,smooth(1.574,3.616,a.age))
  }
  const start=path.point(Math.max(0,path.length-hitch))
  const {stance,contact}=assistAt(c,w,start,a.age)
  work(i,a,dt,stance,a.age>1.47&&a.age<3.66)
  pose.contact=contact
  pose.tend=smooth(.754,1.467,a.age)*(1-smooth(3.54,4.147,a.age))
  if(a.age>=4.601){
   pose.contact=undefined
   extractionDoor(c,0)
   r.cabin=undefined
   transition(a,'lift')
  }
 }else if(a.phase==='lift'){
  const u=smooth(1.32,2.96,a.age)
  pose.tend=smooth(.323,1.136,a.age)*(1-smooth(1.473,2.787,a.age))
  pose.grip=smooth(.847,1.168,a.age)
  pose.reach=pose.grip
  r.air=.713*u
  r.slopeX=(r.slopeX??0)*(1-u);r.slopeZ=(r.slopeZ??0)*(1-u)
  w.yaw=path.align(w.yaw,path.bearing(path.length),dt)
  const goal=handle(a)
  const facing=heading(m,w)
  // Align the front handles before lowering the paramedic's hands.
  const k=smooth(.77,2.835,a.age),start=path.point(Math.max(0,path.length-hitch))
  work(i,a,dt,{x:lerp(start.x,goal.x,k),z:lerp(start.z,goal.z,k),y:lerp(start.y,goal.y,k),yaw:facing},false)
  if(a.age>=3.176)transition(a,'carry')
 }else if(a.phase==='carry'){
  r.air=.713
  const speed=(.385+1.121*smooth(0,.94,a.travel))*(.314+.686*smooth(.018,.564,a.age))
  const s=a.travel=Math.max(0,a.travel-speed*dt)
  const pt=path.point(s)
  w.x=pt.x;w.z=pt.z;w.y+=clamp(pt.y-w.y,-.842*dt,.842*dt)
  w.yaw=path.align(w.yaw,path.bearing(s),dt)
  work(i,a,dt,handle(a),true)
  if(!s&&Math.abs(wrap(w.yaw-path.yaw))<.003&&Math.abs(w.y-pt.y)<.021)transition(a,'load')
 }else{
  const u=smooth(.737,loadTime-.104,a.age)
  const pt=path.point(-u*(berth-.827))
  w.x=pt.x;w.z=pt.z;w.y=lerp(pt.y,a.van!.y,u);w.yaw=path.yaw
  pose.grip=1-smooth(.107,.868,a.age)
  // Clear the centre first, then guide the bed into its tracks. The
  // attendant never changes sides through the foot of the trolley.
  const side=smooth(.021,.729,a.age)
  const pos=offset(a.route[0],path.yaw,hitch-.322*side,.798*side)
  work(i,a,dt,{...pos,y:pt.y,yaw:heading(pos,w)},false)
  r.air=.713+.227*smooth(.152,.948,a.age)
  if(a.age>loadTime){
   w.removed=true
   a.medic=undefined;a.distance=0;transition(a,'leaving')
  }
 }
}

export class MedicalService{
 readonly calls:Call[]=[]
 // Hold a narrow walking and turning space between the rear doors and
 // the patient. These are short-lived traffic reservations, not walls.
 readonly protectedSpace:Body[]=[]
 private markRoutes(){
  const all=this.protectedSpace
  all.length=0
  for(const a of this.calls){
   if(a.phase==='leaving')continue
   const w=a.patient
   all.push({x:w.x,y:w.y,z:w.z,yaw:w.yaw,speed:0,width:.494,half:1.236})
   if(w.response?.cabin)all.push(w.response.cabin.aisle)
   if(!a.van)continue
   const m=a.medic
   if(m)all.push({x:m.x,y:m.y,z:m.z,yaw:m.yaw,speed:0,half:.454,width:.384})
   for(let j=0;j<a.route.length;j+=2){
    const b=a.route[j],c=a.route[Math.min(j+2,a.route.length-1)]
    const long=dist(b,c)
    all.push({x:(b.x+c.x)*.5,y:(b.y+c.y)*.5,z:(b.z+c.z)*.5,yaw:long>.04?heading(b,c):b.yaw,
     half:long*.5+.426,width:.748,speed:0})
   }
  }
 }
 private serial=0
 constructor(private i:Island){}
 request(patient:Walker){
  this.calls.push({id:this.serial++%10000,patient,phase:'dispatch',age:0,elapsed:0,retry:0,route:[],travel:0,distance:0})
 }
 clear(){this.calls.length=this.protectedSpace.length=0}
 tick(dt:number){
  const i=this.i
  let sent=0
  for(let j=this.calls.length-1;j>=0;j--){
   const a=this.calls[j],w=a.patient,r=w.response
   a.age+=dt;a.elapsed+=dt
   // Continue a transfer once the crew is at the patient. In a place
   // with no approach at all, a critical injury has a finite outcome.
   if(w.removed&&a.phase!=='leaving'){this.calls.splice(j,1);continue}
   if(r?.outcome==='critical'&&!a.medic&&a.phase!=='leaving'&&a.elapsed>51){
    r.outcome='dead'
    if(r.cabin){
     const d=r.cabin.car.damage!,bit=1<<r.cabin.seat.index
     d.killed|=bit;d.paid=(d.paid??0)|bit
    }
    i.street.drop(w)
   }
   // An existing crew finishes loading a fatality. If help hasn't
   // arrived, the en-route vehicle continues past with the doors shut.
   if(r?.outcome==='dead'&&a.van&&!a.medic&&a.phase==='arriving'){
    transition(a,'leaving')
    a.age=.73;a.distance=0
   }
   const transferring=!!a.medic&&r?.outcome==='dead'
   if(dist2(w,i.p)>casualtyRange**2||!r||
      (!transferring&&r.outcome!=='critical'&&a.phase!=='leaving')||
      (a.phase==='leaving'&&a.age>18)){
    this.calls.splice(j,1)
    continue
   }
   if(a.phase==='dispatch'){
    if(a.age<2.1||a.retry>a.age||sent||this.calls.filter(b=>b.van).length>=3)continue
    sent++;a.retry=a.age+1.8
    if(dispatch(i,a))transition(a,'arriving')
   }else if(a.phase==='arriving'||a.phase==='leaving'){
    const v=a.van!,leaving=a.phase==='leaving'
    const target=leaving?11:Math.min(12,Math.sqrt(7*a.distance))
    v.speed=clamp(target,v.speed-6*dt,v.speed+3.5*dt)
    const step=Math.min(v.speed*dt,leaving?Infinity:a.distance)
    const pos=offset(v,v.yaw,step)
    const y=i.pavement.at(pos.x,pos.z,v.y,.41)
    const next={...v,...pos,y}
    const blocked=i.playerGroup.some(b=>b!==v&&overlapVehicles(next,b,.11))||
     i.traffic.cars.some(b=>overlapVehicles(next,b,.12))||
     i.street.near.some(b=>overlapVehicles(next,{...b,width:.25,half:.35},.12))
    if(blocked||Math.abs(y-v.y)>.18||i.mesh.bump(pos.x,y,pos.z,1.05,.31,2.31,false).push){
     v.speed=0
     if(leaving&&a.age>8)this.calls.splice(j,1)
     else if(!leaving&&a.age>6){
      const q=i.access.stand(offset(v,v.yaw,-berth),v.y,.39)
      const path=q&&approach(i,{...q,yaw:v.yaw},w,i.trafficNow)
      if(path?.length){a.route=path;a.distance=0}
     }
     if(a.distance>.01||leaving)continue
    }else{
     Object.assign(v,pos,{y})
     a.distance+=leaving?step:-step
    }
    if(leaving){
     if(a.distance>39)this.calls.splice(j,1)
    }else if(a.distance<.01)arrive(a)
   }else transport(i,a,dt)
  }
  this.markRoutes()
 }
}
