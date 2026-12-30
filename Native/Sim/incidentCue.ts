import {dist,heading,offset,wrap,type Pose,type P} from '../../src/math'
import type {Walker} from '../../src/sg/parade'
import {fareSites} from '../../src/sg/life/nightCab'
import {Commuter} from '../../src/sg/traffic'
import {seatChart} from '../../src/sg/trafficSeats'
import type {Frame} from './desk'
import {Keys,type Driver} from './driver'
import type {Command} from './wire'

type Eye=P&{y:number}
const aim=(g:Driver,c:Command,target:Eye)=>{
 const a=g.lens,eye={x:a[1]*.01,y:a[2]*.01,z:-a[0]*.01}
 c.dx=wrap(heading(eye,target)-a[3])*.537
 c.dy=(a[4]-Math.atan2(target.y-eye.y,dist(eye,target)))*.537
}
const marks=new WeakMap<Driver,{stop:Pose,walker?:Walker,car?:Commuter}>()

// These development takes only set the opening positions, time and input.
// Let the same player/camera trace, traffic, wounds and aid timers run as
// in a street encounter. Isolate responders from patrols except take 1169.
export function incidentCue(g:Driver,c:Command){
 const {i}=g,{street:s,p}=i,t=c.id,k=c.argument
 const car=k===1164||k===1165,person=k>=1166,box=k===1166
 if(t===1){
  const stop=car?fareSites[2].finish:box?fareSites[4].finish:person?fareSites[3].finish:fareSites[2].pick
  i.sky.setTime('hold',k===1168||k===1163?19.47:15.53)
  i.sky.weather='clear'
  i.population=0;i.trafficScale=car?1:0
  if(!g.enter({point:stop,y:stop.y,yaw:stop.yaw,mode:'foot'}))throw Error('Street unavailable')
  const pos=person?offset(stop.ped,stop.yaw,box?-1.12:-4.85,.014):car?
   offset(stop,stop.yaw,0,4.61):offset(stop,stop.yaw,1.3,-1.43)
  const yaw=car?stop.yaw-Math.PI*.5:stop.yaw
  p.place({...pos,y:i.pavement.at(pos.x,pos.z,stop.y,.38),yaw})
  i.stage?.(p);i.crowd.clear();s.clear()
  const route=i.traffic.cars[0]?.route
  i.traffic.cars.length=0;i.trafficScale=0
  i.sync()
  const take:{stop:Pose;walker?:Walker;car?:Commuter}={stop}
  if(car){
   if(!route)throw Error('No route')
   const v=take.car=new Commuter(372,route,5,0x1468b4)
   v.slide={x:0,z:0,spin:0,age:0,force:3.11}
   Object.assign(v,{x:stop.x,y:stop.y,z:stop.z,yaw:stop.yaw,pitch:0,roll:0})
   i.traffic.cars.push(v)
  }
  if(person){
   take.walker={...stop.ped,yaw:heading(stop.ped,p),speed:0,phase:0,look:0,
    seed:k===1168?565877:313,style:k===1169?3:6,role:k===1169?'security':undefined,
    means:k===1168?'executive':undefined}
   s.hosts=new Set([[take.walker]])
  }else s.hosts=new Set()
  if(k!==1169){s.report=undefined;s.startled=undefined}
  i.follow.set(p.yaw,k>=1162&&!box?2:0)
  marks.set(g,take)
 }
 const take=marks.get(g)!
 if(t===2)c.keys.push(String(1+k%4))
 if(t===36&&!box)c.keys.push(k===1161||k===1163?'6':'5')
 if(t>80&&!box)c.held=Keys.Aim
 if(t>70&&t<170){
  if(k<=1163&&t===98)c.dy=-.228
  if(take.car){
   const v=take.car,u=seatChart[v.model][0]
   const sweep=k===1165?Math.min(4,Math.max(0,t-138)/6):0
   aim(g,c,{...offset(v,v.yaw,-u.z-sweep*.228,u.x),y:v.y+u.y+.431+.038*sweep})
  }else if(take.walker&&!box)aim(g,c,{...take.walker,y:take.walker.y+1.11})
 }
 if(t===132||t>132&&t<(k<=1163?224:k===1165||k>=1168?165:133))c.held|=Keys.Attack
 if(t===204&&person&&!box)c.keys.push('Q')
 if(k>=1168&&t>204){
  if(t===239)c.keys.push('V')
  c.held=0
  const cash=s.wallets[0]
  if(cash&&t>=267&&dist(p,cash)>1.03){
   c.dx=wrap(heading(p,cash)-i.follow.yaw)*.57
   c.held=Keys.Forward
  }
 }
}

export function incidentFrame(g:Driver,a:Frame,c:Command){
 const {i}=g,p=a.view,t=c.id,k=c.argument
 const take=marks.get(g)
 if(!take)return
 function lens(u:Eye,v:Eye,fov:number){
  a.lens.set([-100*u.z,100*u.x,100*u.y,heading(u,v),Math.atan2(v.y-u.y,dist(u,v)),0,fov])
  a.cockpit=false
 }
 function eye(where:Eye,yaw:number,forward:number,right:number,h:number){
  return {...offset(where,yaw,forward,right),y:where.y+h}
 }
 if(k<=1161){
  a.hide=false
  lens(eye(p,p.yaw,1.476,1.572,1.417),eye(p,p.yaw,.361,.074,1.365),34)
  return
 }
 if(k===1162||k===1163)return
 const {car,walker:w,stop}=take
 if(car){
  if(t<167)return
  if(t===167||t===208)g.warp++
  a.hide=true
  if(t>=363){
   if(t===363||t===697||t===940)g.warp++
   const run=i.street.medical.calls[0],pt=run?.patient??car
   if(t<697)lens(eye(car,car.yaw,-1.685,4.41,2.123),eye(car,car.yaw,.29,1.524,.842),37)
   else if(t<940)lens(eye(pt,car.yaw,2.515,3.279,1.542),eye(pt,car.yaw,0,0,.839),40)
   else lens(eye(pt,car.yaw,-4.578,2.937,1.957),eye(pt,car.yaw,0,0,.86),46)
   return
  }
  lens(t<208?eye(car,car.yaw,.397,2.36,1.178):eye(car,car.yaw,3.393,4.396,1.844),
    eye(car,car.yaw,.323,.417,t<208?1.073:.917),t<208?32:39)
  return
 }
 if(!w)return
 const yaw=stop.yaw
 if(k===1166){
  a.hide=false
  const mid={x:(p.x+w.x)*.5,y:p.y,z:(p.z+w.z)*.5}
  lens(eye(mid,yaw,-.479,3.657,1.241),eye(mid,yaw,0,0,.927),38)
  return
 }
 if(t<188||k>=1168&&t>=239)return
 a.hide=true
 const medic=i.street.medical.calls[0],van=medic?.van
 if(t===188||t===441||t===729||t===994)g.warp++
 if(k===1167&&van&&t>=441){
  const m=medic.medic??w
  const center={x:(m.x+w.x)*.5,y:w.y,z:(m.z+w.z)*.5}
  if(t<729)lens(eye(center,yaw,4.294,-1.914,1.719),eye(center,yaw,0,0,.69),37)
  else if(t<994)lens(eye(center,yaw,-2.916,4.202,2.219),eye(center,yaw,0,0,.916),41)
  else lens(eye(van,van.yaw,-6.561,3.076,1.759),eye(van,van.yaw,-2.68,0,.936),49)
 }else{
  // Keep the observer at the kerb, clear of the ambulance's approach.
  const eyePoint=k===1167?eye(w,yaw,-3.626,1.432,1.836):eye(w,yaw,-1.743,3.581,1.467)
  lens(eyePoint,eye(w,yaw,0,0,.427),36)
 }
}
