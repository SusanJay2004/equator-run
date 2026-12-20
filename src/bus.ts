import {P,Pose,abs,clamp,cos,decay,dist2,max,min,mod,offset,round,sin,smooth,wrap} from './math'
import {Node,World,signal} from './world'
import {Driver,Input} from './vehicles'
import {coachModel,lapLength,linePose,stops,toProgress,wheelRadius} from './line'

const green=(n:Node,vertical:boolean,t:number)=>{
 const phase=signal(n.x,n.z,t)
 return vertical?phase<10:phase>11&&phase<21
}
// Same phase boundaries as the signal lenses in the city shader.
export function aspect(n:Node,vertical:boolean,t:number){
 const ph=(signal(n.x,n.z,t)+(vertical?0:11))%22
 return ph<9?'绿灯':ph<11?'黄灯':'红灯'
}
export const serviceStops=stops.slice(1,9)
export const serviceTime=360
export const startBus=()=>linePose(stops[1].s-70)
export const doorSeconds=3.62
export function front(p:Pose,q:P){
 return (q.x-p.x)*sin(p.yaw)-(q.z-p.z)*cos(p.yaw)
}
export function right(p:Pose,q:P){
 return (q.x-p.x)*cos(p.yaw)+(q.z-p.z)*sin(p.yaw)
}
function signals(w:World){
 return w.road.nodes.flatMap(n=>{
  if(!n.signal||!n.links.length)return []
  const i=n.z===-465?0:n.z===-110?4:n.x===1020?2:n.x===-900?6:-1
  if(i<0)return []
  const s=toProgress(n,i)
  if(dist2(n,linePose(s))>91)return []
  return [{n,s:s-20.95,vertical:i===2||i===6}]
 }).sort((a,b)=>a.s-b.s)
}
export class LineBus implements Pose{
 x=0;y=0;z=0;yaw=0;model=coachModel;color=2
 next=0;station=-1;hold=0;wheel=0;door=0;speed=0;pitch=0;roll=0;bend=0;stopping=false
 constructor(public s:number,public id:number){
  Object.assign(this,linePose(s))
  this.next=stops.findIndex(q=>q.s>s)
  if(this.next===-1)this.next=0
 }
 arrive(id:number){
  this.s=stops[id].s
  Object.assign(this,linePose(this.s))
  this.station=id;this.next=(id+1)%stops.length
  this.hold=5.72;this.speed=this.door=0;this.stopping=true
 }
 get remaining(){return mod(stops[this.next].s-this.s,lapLength)}
 advance(dt:number,free:number){
  const d=this.remaining
  if(this.hold>0){
   this.hold=max(0,this.hold-dt)
   this.door=smooth(.0,.68,5.72-this.hold)*smooth(.24,.95,this.hold)
   if(!this.hold)this.station=-1
   this.roll=decay(this.roll,.026*this.door,6,dt)
   this.pitch=decay(this.pitch,0,6,dt)
   return
  }
  let limit=min(16.8,Math.sqrt(max(0,5.17*min(free,d))))
  const curve=wrap(linePose(this.s+19).yaw-this.yaw)
  if(abs(curve)>.045)limit=min(limit,9.56)
  const prev=this.speed
  this.speed+=clamp(limit-this.speed,-dt*4.8,dt*2.61)
  this.stopping=this.speed<prev-.01||this.speed<.19
  const ds=min(this.speed*dt,d,free)
  this.s=mod(this.s+ds,lapLength)
  this.wheel+=ds/wheelRadius
  this.bend=decay(this.bend,clamp(curve*1.57,-1,1),5,dt)
  this.pitch=decay(this.pitch,clamp((this.speed-prev)/dt*.0033,-.026,.016),4,dt)
  this.roll=decay(this.roll,this.bend*.031*clamp(this.speed/9),6,dt)
  if(d<=ds+.037){this.arrive(this.next);return}
  Object.assign(this,linePose(this.s))
 }
}
export class BusFleet{
 buses=Array.from({length:8},(_,id)=>new LineBus(mod(stops[0].s+id*lapLength/8-7,lapLength),id))
 lights:ReturnType<typeof signals>
 constructor(w:World){this.lights=signals(w)}
 board(index:number){
  const stop=stops[index]
  // Waiting at a shelter advances to the arrival of the nearest service.
  const bus=this.buses.reduce((p,q)=>dist2(p,stop)<dist2(q,stop)?p:q)
  bus.arrive(index)
  bus.door=1;bus.hold=3.54
  return bus
 }
 clear(q:P){
  for(const bus of this.buses)if(dist2(q,bus)<24**2){
   let s=bus.s-69
   while(this.buses.some(a=>a!==bus&&dist2(a,linePose(s))<36**2))s-=48
   Object.assign(bus,new LineBus(mod(s,lapLength),bus.id))
  }
 }
 update(dt:number,t:number,p:Driver,riding:LineBus|null,traffic?:import('./traffic').Traffic){
  for(const bus of this.buses){
   let free=150
   for(const light of this.lights){
    const d=light.s-bus.s
    if(d<-.05||d>78||green(light.n,light.vertical,t))continue
    if(d>bus.speed**2/10-.06)free=min(free,max(0,d))
   }
   for(const a of this.buses)if(bus!==a){
    const d=mod(a.s-bus.s,lapLength)
    if(d<85)free=min(free,max(0,d-15.78))
   }
   if(!riding&&p.mode==='car'&&p.y<3.95&&dist2(bus,p)<74**2){
    const d=front(bus,p)
    if(d>0&&abs(right(bus,p))<(p.model===coachModel?2.99:2.53)){
     free=min(free,max(0,d-(p.model===coachModel?15.74:10.88)))
    }
   }
   // A turning car can be released just before an express service rounds
   // the corner. Check its projected path before entering the crossing.
   const bx=bus.x,bz=bus.z,ux=sin(bus.yaw),uz=cos(bus.yaw)
   if(traffic&&!bus.hold)for(const v of traffic.vehicles){
    const dx=v.x-bx
    if(dx< -48||dx>48)continue
    const dz=v.z-bz
    if(dx*dx+dz*dz>48**2||!v.visible||v.y>2)continue
    const ahead=dx*ux-dz*uz
    if(ahead<=0)continue
    const dv=v.yaw-bus.yaw,flow=cos(dv),cross=sin(dv)
    const side=dx*uz+dz*ux,span=1.34+.97*abs(flow)+2.22*abs(cross)
    if(abs(side)>span){
     if(side*cross>=0||abs(cross)<.36)continue
     const dt=clamp((ahead-5.83)/max(5,bus.speed-v.speed*flow),0,2.43)
     if(abs(side+dt*cross*v.speed)>span)continue
    }
    free=min(free,max(0,ahead-7.338-2.26*abs(flow)-1.14*abs(cross)))
   }
   bus.advance(dt,free)
   if(free<=.05)bus.speed=0
  }
 }
}
export class Ride{
 view=0;look=0;tilt=0
 requested=false;delivered=0
 prev=-1
 constructor(public bus:LineBus,public origin:number){this.prev=origin}
 get label(){return this.bus.station===-1?'下一站　'+stops[this.bus.next].name:'现停靠　'+stops[this.bus.station].name}
 get canExit(){return this.bus.station>=0&&this.bus.hold>.5}
 get exit(){return this.bus.station>=0?this.bus.station:this.prev}
 update(p:Driver){
  const a=this.bus
  // The passenger occupies a front-row seat on the upper deck.
  const q=offset(a,a.yaw,4.54,-.576)
  p.x=q.x;p.y=2.563;p.z=q.z;p.yaw=a.yaw;p.speed=0;p.vx=p.vz=0
  if(a.station===-1){this.prev=(a.next+stops.length-1)%stops.length;return ''}
  if(a.station!==this.prev){
   this.delivered++;this.prev=a.station
   return this.requested?'exit':'arrived'
  }
  return ''
 }
}
export class BusShift{
 index=0;passengers=0;boarded=0;quality=100;perfect=0
 dwell=0;door=0;open=false;lastReady=false;grace=0
 red=0;shock=0;score=0;hint='';lastLight=-1
 constructor(public fleet:BusFleet){}
 get target(){return serviceStops[this.index]}
 get rating(){return Math.round(clamp(this.quality*.05,1,5)*10)/10}
 get finished(){return this.index===serviceStops.length}
 get payout(){return round(this.score*(.43+.57*this.quality/100))+this.perfect*70}
 get stationId(){return this.index+1}
 lamp(p:Driver,t:number){
  for(const a of this.fleet.lights){
   const d=front(p,a.n)
   if(d<20||d>129||abs(right(p,a.n))>12||a.vertical!==(abs(cos(p.yaw))>.8))continue
   return {light:aspect(a.n,a.vertical,t),distance:round(max(0,d-21))}
  }
  return null
 }
 get instruction(){
  return this.open?'乘客上下车中　'+Math.ceil(max(0,doorSeconds-this.dwell))+' s':this.lastReady?'按 E 开门接客':(this.index+1)+' / '+serviceStops.length+'　停靠 '+this.target?.name
 }
 alignment(p:Driver){
  const a=this.target
  return {side:right(a,p),forward:front(a,p),yaw:abs(wrap(a.yaw-p.yaw))}
 }
 ready(p:Driver){
  if(this.finished)return false
  const a=this.alignment(p)
  return abs(a.forward)<5.12&&abs(a.side)<2.45&&a.yaw<.61&&p.kmh<=4
 }
 prompt(p:Driver){
  if(this.open||this.finished)return ''
  if(this.ready(p))return '打开车门 · '+this.target.name
  if(dist2(p,this.target)>18**2)return ''
  const v=this.alignment(p)
  return v.yaw>.61?'顺着车道靠站':abs(v.side)>=2.45?'靠近黄色站台':v.forward>=5.12?'倒车对站':v.forward<=-5.12?'再向前一点':'刹车停稳'
 }
 begin(p:Driver){
  if(!this.ready(p)||this.open)return false
  this.open=true;this.dwell=0;this.door=0
  p.vx=p.vz=p.speed=p.steering=p.side=0
  return true
 }
 reset(){
  this.open=false;this.door=this.dwell=0
  this.quality=max(0,this.quality-6);this.grace=2
  const q=linePose(this.target.s-42)
  this.fleet.clear(q)
  return q
 }
 private deduct(amount:number,reason:string){
  if(this.grace>0)return
  this.quality=max(0,this.quality-amount)
  this.grace=3.46;this.hint=reason
 }
 update(p:Driver,k:Input,t:number,dt:number){
  this.hint=''
  if(this.finished)return ''
  this.grace-=dt
  if(this.open){
   this.dwell+=dt
   this.door=smooth(0,.59,this.dwell)*smooth(.014,.77,doorSeconds-this.dwell)
   const ready=this.ready(p)
   if(!ready){this.dwell=this.door=0;this.open=false;return 'interrupted'}
   if(this.dwell<doorSeconds)return ''
   this.door=0;this.open=false
   const v=this.alignment(p)
   const clean=abs(v.forward)<1.86&&abs(v.side)<1.24&&v.yaw<.21
   if(clean)this.perfect++
   const arriving=4+(this.index*7+3)%10
   const departing=this.index===serviceStops.length-1?this.passengers:Math.min(this.passengers,2+this.index%4)
   this.passengers+=arriving-departing;this.boarded+=arriving
   this.score+=139+arriving*16;this.index++;this.grace=.3;this.lastReady=false
   return this.finished?'complete':clean?'perfect':'boarding'
  }
  this.lastReady=this.ready(p)
  if(p.impact>4.7)this.deduct(min(16,round(p.impact*.88)),'发生碰撞')
  if(p.kmh>65)this.deduct(4,'超过 65 km/h')
  if(abs(p.speed)>6.1&&(k.brake||abs(p.steering)>.86&&p.kmh>45))this.shock+=dt
  else this.shock=max(0,this.shock-2*dt)
  if(this.shock>.42){this.deduct(4,k.brake?'急刹车':'急转弯');this.shock=0}
  for(const light of this.fleet.lights){
   const {n,vertical}=light
   if(dist2(n,p)>25**2||n.id===this.lastLight)continue
   const d=front(p,n)
   if(d<20.43||d>20.94||vertical!==(abs(cos(p.yaw))>.8)||abs(right(p,n))>10.2)continue
   this.lastLight=n.id
   if(p.speed>.51&&aspect(n,vertical,t)==='红灯'){
    this.red++;this.deduct(8,'闯红灯')
   }
  }
  return ''
 }
}
