import {Euler,Quaternion,Vector3} from 'three'
import {clamp,cos,sin,lerp,wrap,offset,smooth,dist} from '../../src/math'
import type {Input} from '../../src/motion'
import {RailTrip,arrival,headway,goesFrom,direction,coachDoor,railNames,railViews,platformBounds,type Direction} from '../../src/rail'
import {axleFrame,cabinLens} from '../../src/sg/trainFrame'
import {trainDoors,serviceList,stops} from '../../src/sg/expressLine'
import {liftIndex,liftNames,liftDoors,liftStops,LineRide,pendant} from '../../src/sg/lineRide'
import {orchardStops,stationTitles,stationIds} from '../../src/sg/busLine'
import {UpperDeck} from '../../src/sg/upperDeck'
import {metres,type Waypoint} from '../../src/sg/places'
import type {Frame} from './desk'
import type {Driver,ControlFrame} from './driver'
import type {SceneProps} from './sceneProps'
import {pod} from './passengerKit'
import {converted} from './actor'
import {Excursion,lens,station,type Ticket} from './excursion'
import {cinemaTickets} from './cinema'
import {performanceTickets} from './performance'
import {riverTickets} from './river'
import {clubTickets} from './club'
import {emberTickets} from './ember'
import {teaTickets} from './tea'
import {studioTickets} from './studio'
import {craftTickets} from './craft'
import {fieldTickets} from './wildLens'
import {relayTickets} from './midnight'
import {roofTickets} from './rooftop'
import {surfTickets} from './surf'
import {sportTickets} from './sports'
import {voyageTickets} from './voyage'
import {airTickets} from './air'
import {platform} from './expressModels'

export function tickets(g:Driver,door:Waypoint):Ticket{
 const high=cinemaTickets(g,door)??performanceTickets(g,door)??riverTickets(g,door)??clubTickets(g,door)??emberTickets(g,door)??teaTickets(g,door)??studioTickets(g,door)??craftTickets(g,door)??fieldTickets(g,door)??relayTickets(g,door)??roofTickets(g,door)??surfTickets(g,door)??sportTickets(g,door)??voyageTickets(g,door)??airTickets(g,door)
 if(high)return high
 const k=liftIndex(door.id)
 if(k>=0)return {latin:liftNames[Math.floor(k/3)]+'     /     CABLE CAR',title:liftDoors[k].title,
  detail:'W 加速行程     V 切换座舱和远景     E 直达',
  rows:liftStops(k).map(to=>({head:liftDoors[to].title,tag:liftDoors[to].en,
   go:()=>new SkyCar(g,k,to)}))}
 const b=orchardStops.findIndex(d=>d.id===door.id)
 if(b>=0){
  const list=b===7?[0,1,2,3,4,5,6]:[b]
  return {latin:'36     /     ORCHARD  TO  SUNTEC',title:stationTitles[b],
   detail:b===7?'本段已到终点，可从任意一站重新上车。':'上层前排看乌节路。按 E 预约下车，X 直达下一站。',
   rows:list.map(from=>({head:b===7?stationTitles[from]:'上车，开往新达城',tag:stationIds[from],go:()=>new Coach(g,from)}))}
 }
 const id=trainDoors.findIndex(p=>p.spot.id===door.id)
 const s=stops[id]
 const first=direction(id)
 const dirs:Direction[]=[first,first===1?-1:1]
 return {title:s.name+'站',latin:s.code+'     /     '+s.english.toUpperCase(),
  detail:railNames[s.line]+'高架快线     上车后按 V 看车厢，X 到下一站。2070 年规划为虚构线路。',
  rows:dirs.filter(dir=>goesFrom(id,dir)).map(dir=>{
   const r=new RailTrip(id,dir,g.i.clock,serviceList)
   return {head:r.label,tag:r.waitingTime,note:r.service.order.slice(r.service.order.indexOf(id)+1).map(j=>stops[j].name).join('   ·   '),go:()=>new Express(g,id,dir)}
  })}
}

export class Express extends Excursion{
 ride:RailTrip
 time:number
 private x=0
 private z=0
 private lookAt=0
 private tilt=0
 constructor(g:Driver,id:number,dir:Direction){
  super(g)
  this.time=g.i.clock
  this.ride=new RailTrip(id,dir,this.time,serviceList)
 }
 override get railClock(){return this.time}
 start(){
  this.restore=this.g.i.borrow()
  this.platform(this.ride)
  this.ride.waiting=true
  this.update()
 }
 private platform(r:RailTrip){
  this.ride=r
  const b=stops[r.id],sign=Math.sign(trainDoors[r.id].dx)
  this.x=sign*16.61;this.z=-r.dir*7.11
  this.lookAt=b.angle-sign*1.57-sign*r.dir*.36
  this.tilt=.101
  const p=this.g.i.p
  p.mode='foot'
  p.place({...offset(b,b.angle+Math.PI/2,this.x,this.z),yaw:this.lookAt,y:b.y+platform})
  this.cut()
 }
 private alight(){
  this.platform(this.ride.alight(this.time))
  this.g.notify(stops[this.ride.id].name+'站')
 }
 private update(){
  const r=this.ride
  const event=r.update(this.time)
  if(event==='alight'||event==='terminal'){this.alight();return}
  if(r.aboard){
   const p=this.g.i.p,f=axleFrame(r.train,0)
   p.x=f.x;p.z=f.z;p.y=f.y+platform;p.yaw=f.yaw;p.stride=p.speed=0
   if(event==='board')this.cut()
  }
 }
 step(i:Input,dt:number){
  this.time+=dt;this.update()
  const r=this.ride
  if(r.aboard)return
  const b=stops[r.id],p=this.g.i.p
  const yaw=this.lookAt+Math.atan2(i.steer,i.gas)
  const inc=(i.boost?5.28:2.19)*Math.min(1,Math.hypot(i.steer,i.gas))*dt
  const v={x:r.station.cx+this.x+sin(yaw-b.angle)*inc,z:r.station.cz+this.z-cos(yaw-b.angle)*inc}
  platformBounds(v,r.id,r.dir)
  this.x=v.x-r.station.cx;this.z=v.z-r.station.cz
  const point=offset(b,b.angle+Math.PI/2,this.x,this.z)
  const d=dist(p,point)
  p.stride=p.speed=d/dt;p.step+=d*3.81
  p.yaw=this.lookAt;p.axisX=i.steer;p.axisF=i.gas
  p.x=point.x;p.z=point.z
 }
 override look(f:ControlFrame){
  const r=this.ride
  if(r.aboard){r.look=wrap(r.look+f.dx);r.tilt=clamp(r.tilt-f.dy,-.878,.93)}
  else{this.lookAt=wrap(this.lookAt+f.dx);this.tilt=clamp(this.tilt-f.dy,-.667,.893)}
 }
 compose(a:Frame){
  const r=this.ride
  a.hide=r.aboard
  if(r.aboard){lens(a,cabinLens(r,this.time,this.g.camera.aspect));return}
  const p=this.g.i.p,b=stops[r.id],side=-r.dir
  const c=offset({x:this.x,z:this.z},this.lookAt-b.angle,-2.961,.251)
  const eye=offset(b,b.angle+Math.PI/2,clamp(c.x,-33.62,33.62),clamp(c.z*side,4.04,9.063)*side)
  lens(a,{...eye,y:p.y+1.81+2.955*sin(this.tilt),yaw:this.lookAt,pitch:-this.tilt-.079,roll:0,fov:68})
 }
 key(k:string){
  const r=this.ride,t=r.train
  if(!r.aboard){
   if(k==='F'){
    const next=r.dir===1?-1:1
    if(goesFrom(r.id,next))this.platform(new RailTrip(r.id,next,this.time,serviceList))
    else this.g.notify('终点站仅有一个出发方向')
   }else if(k==='E'){r.waiting=!r.waiting;this.update()}
   else if(k==='X'){
    this.time+=r.wait<=.1&&t.holding>3.2?headway-t.holding+1.14:r.wait+.04
    this.update();this.g.warp++
   }
   return
  }
  if(k==='V'){r.look=r.tilt=0;r.view=(r.view+1)%4;this.g.warp++}
  if(k==='E'){
   if(t.stop>=0&&coachDoor(t,t.stop))this.alight()
   else r.request=!r.request
  }
  if(k==='X'&&t.next>=0){
   this.time=arrival(r.service,r.run!,t.next)+1.13
   this.update();this.cut()
  }
 }
 status(){
  const r=this.ride,t=r.train,id=r.aboard?t.stop<0?t.next:t.stop:r.id,b=stops[id]??stops[r.id]
  const text=r.aboard?t.stop>=0?'到站':'下一站':r.label
  const detail=r.aboard?railViews[r.view]+'    '+Math.round(3.6*t.speed)+' km/h'+(t.stop<0?'    约 '+Math.ceil(t.eta)+' 秒':'    '+(t.holding>5.5?'即将关门':'停靠中')):r.waitingTime
  return {header:railNames[b.line]+'   /   '+b.code,label:text+'    '+b.name,detail,
   body:(r.aboard?'V 视角     X 下一站':'F 换站台     X 快进')+'     R 出站',prompt:r.prompt}
 }
 exit(){return trainDoors[this.ride.id].spot}
}


export class SkyCar extends Excursion{
 readonly trip:LineRide
 private last=-1
 private turn=0
 private tilt=.24
 private manual=0
 private rate=1
 private arrived=false
 private readonly rot=new Quaternion()
 private readonly root=new Vector3()
 private readonly euler=new Euler(0,0,0,'YXZ')
 constructor(g:Driver,from:number,to:number){
  super(g)
  this.trip=new LineRide(from,to,g.i.clock)
 }
 override get cable(){
  const t=this.trip
  return {id:t.pod,time:t.clock,period:t.link.cycle}
 }
 start(){
  this.restore=this.g.i.borrow()
  const {platform:p}=this.trip
  this.g.i.p.mode='foot'
  this.g.i.p.place({...p,y:p.y+.149})
  this.cut()
 }
 key(k:string){
  const t=this.trip
  if(k==='V'){t.view=(t.view+1)%3;this.g.warp++}
  if(k==='E'){this.arrived=true;this.g.endTour()}
  if(k==='X'&&!t.seated){t.step(t.wait-t.elapsed+.045);this.g.warp++}
 }
 step(i:Input,dt:number){
  const t=this.trip,was=t.seated
  this.rate=lerp(this.rate,i.gas>.376?5:1,1-Math.exp(-7.51*dt))
  t.step(dt*this.rate)
  if(t.arrived){this.arrived=true;this.g.endTour();return}
  const b=t.seated?t.car:t.platform
  const p=this.g.i.p
  p.x=b.x;p.y=b.y;p.z=b.z;p.yaw=b.yaw+(t.sign<0?Math.PI:0)
  if(t.seated&&!was)this.g.warp++
 }
 override look({dx,dy}:ControlFrame){
  if(!dx&&!dy)return
  this.manual=5.4;this.turn=wrap(this.turn+dx)
  this.tilt=clamp(this.tilt-dy,-1.12,1.47)
 }
 private transform(){
  const t=this.trip,b=t.car,dir=t.sign
  this.rot.setFromEuler(this.euler.set(b.swing*dir,-b.yaw+(dir<0?Math.PI:0),b.roll*dir,'YXZ'))
  this.root.set(0,-pendant,0).applyQuaternion(this.rot)
  this.root.x+=b.x;this.root.y+=b.y+pendant;this.root.z+=b.z
  return b
 }
 override props(s:SceneProps){
  const t=this.trip,b=this.transform(),k=pod(t.link.line),dir=t.sign
  const yaw=b.yaw+(dir<0?Math.PI:0)
  s.put(641,k,this.root,this.root.y,yaw,b.swing*dir,-b.roll*dir)
  for(let j=0;j<2;j++){
   const q=this.rot.clone().multiply(new Quaternion().setFromAxisAngle(new Vector3(0,1,0),(j?-1:1)*b.open*.437))
   const r=this.euler.setFromQuaternion(q,'YXZ')
   s.put(642+j,k+1+j,this.root,this.root.y,-r.y,r.x,-r.z)
  }
 }
 compose(a:Frame,dt:number){
  const t=this.trip,b=this.transform(),dir=t.sign
  if(this.last!==t.view){
   this.turn=this.manual=0
   this.tilt=t.view===1?.197:.291;this.last=t.view
  }
  this.manual=Math.max(0,this.manual-dt)
  a.hide=t.view===1&&t.seated
  const actor=this.g.resolve(),scale=actor.actor.scale
  if(!a.hide){
   let q:Quaternion,spot:Vector3
   if(t.seated){
    q=this.rot
    spot=new Vector3(-.067,.673-.346*scale,.817).applyQuaternion(q).add(this.root)
   }else{
    const p=t.platform,j=dir*1.357*smooth(t.wait-.58,t.wait,t.elapsed)
    spot=new Vector3(p.x-cos(p.yaw)*j,p.y+.149,p.z-sin(p.yaw)*j)
    q=new Quaternion().setFromAxisAngle(new Vector3(0,1,0),-p.yaw+dir*Math.PI*.5)
   }
   a.place.set([-spot.z*100,spot.x*100,spot.y*100,...converted(q),scale])
   actor.stand()
   a.rig.set(actor.sample({street:true,clock:t.clock,phase:t.elapsed*.86,speed:0,seated:+t.seated,rest:+t.seated,look:.417*sin(t.elapsed*.643)}))
  }
  const ratio=this.g.camera.aspect,portrait=clamp((1.061-ratio)*1.667)
  if(!t.seated){
   const p=t.platform
   this.aim(a,offset(p,p.yaw,dir*4.477,dir*1.483),p.y+1.915,offset(p,p.yaw,0,-3.856*dir),p.y+1.351,58+23*portrait)
  }else if(a.hide){
   const eye=new Vector3(-.073,1.657,.701).applyQuaternion(this.rot).add(this.root)
   lens(a,{x:eye.x,y:eye.y,z:eye.z,yaw:b.yaw+this.turn+(dir<0?Math.PI:0),pitch:-this.tilt,roll:b.roll*.65,fov:76})
  }else{
   const wide=t.view===2,age=t.elapsed
   const f=smooth(0,.081,t.progress)*(1-smooth(.902,1,t.progress))
   if(!this.manual){
    this.turn=wide?-1.399+.403*sin(age*.177):-.748+.314*sin(age*.218)
    this.tilt=wide?.4+.233*sin(age*.244):.168+.12*sin(age*.33)
   }
   const d=lerp(5.46,(wide?26.78:9.859)*(1+.206*portrait),f)
   const orbit=-sin(this.turn)*d*cos(this.tilt)
   const toward=-cos(this.turn)*cos(this.tilt)*d
   const side=dir*lerp(3.47,this.manual?orbit:Math.max(4.167,orbit),f)
   const along=dir*lerp(-3.397,toward,f)
   const shift=f*(wide?3.072:1.649)*dir*(1-.894*portrait)
   this.aim(a,offset(b,b.yaw,along,side),b.y+1.391+lerp(.898,d*sin(this.tilt),f),offset(b,b.yaw,shift),b.y+1.341,(wide?43:56)+6*portrait)
  }
 }
 status(){
  const t=this.trip
  return {header:liftNames[t.link.line]+'   /   '+t.phase,label:liftDoors[t.to].title,
   detail:Math.ceil(Math.max(0,t.duration-t.elapsed))+' 秒     '+['跟随','座舱','远景'][t.view],
   meter:t.progress,body:'W 加速     V 视角     R 返回',prompt:'直达终点'}
 }
 exit(){return station(liftDoors[this.arrived?this.trip.to:this.trip.from].id)}
}

export class Coach extends Excursion{
 ride!:UpperDeck
 view=0
 private yaw=0
 private pitch=0
 constructor(g:Driver,readonly from:number){super(g)}
 start(){this.ride=new UpperDeck(this.g.i,this.from);this.g.warp++}
 step(_i:Input,dt:number){if(this.ride.step(dt))this.g.endTour()}
 override look(f:ControlFrame){this.yaw=wrap(this.yaw+f.dx);this.pitch=clamp(this.pitch-f.dy,-.731,.746)}
 key(k:string){
  const r=this.ride
  if(k==='V'){this.yaw=this.pitch=0;this.view=(this.view+1)%3;this.g.warp++}
  if(k==='X'){
   if(r.skip())this.g.endTour()
   else this.g.warp++
  }
  if(k==='E'){
   if(r.standing)this.g.endTour()
   else r.request=!r.request
  }
 }
 compose(a:Frame){
  const p=a.view,portrait=this.g.camera.aspect<.93
  a.hide=false
  if(this.view===2){
   const yaw=p.yaw+Math.PI+.381+this.yaw
   const pitch=clamp(-.181-this.pitch,-.84,.048)
   const d=portrait?18.2:15.2
   lens(a,{...offset(p,yaw,-d*cos(pitch)),y:p.y+2.23-d*sin(pitch),yaw,pitch,roll:0,fov:portrait?62:50})
   return
  }
  const side=this.view===1
  const roll=p.roll*.57,pitch=p.grade+p.pitch*.436
  const u=3.483,d=side?4.997:5.053,x=side?-.908:-.423
  const away=this.yaw-(side?1.302:0)
  const pos=offset(p,p.yaw,d-u*pitch,x-u*roll)
  lens(a,{...pos,y:p.y+p.heave+u+pitch*d+roll*x,yaw:p.yaw+away,pitch:pitch*cos(away)-.117-this.pitch,
   roll:roll*cos(away),fov:portrait?78:side?69:72})
 }
 status(){
  const r=this.ride,n=r.index
  const tag=r.complete?'终点站':r.standing?'上客中':r.red?'等候信号':r.delayed?'等候通行':metres(r.goal-r.at)
  return {header:'36   /   '+stationIds[n],label:(r.standing?'到站    ':'下一站    ')+stationTitles[n],
   detail:['上层前排','街边侧窗','车外跟拍'][this.view]+'    '+tag,
   body:'V 视角     X 下一站     R 离开',prompt:r.standing?'下车':r.request?'取消下车预约':'预约下车'}
 }
 override leave(){this.ride.leave()}
 exit(){return orchardStops[Math.max(0,this.ride.index-(this.ride.standing?0:1))]}
}
