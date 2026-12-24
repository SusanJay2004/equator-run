import {abs,at,clamp,cos,decay,dist,heading,hypot,lerp,max,min,mix,offset,P,round,sin,smooth,wrap} from './math'
import type {Motor as Driver,Input} from './motion'
import type {Pose} from './math'

export type SkyGate=Pose&{r:number,up:number}
export type AirCourse<W>={
 hotSpots:number[][]
 finals:{x:number,y:number,z:number,r:number}[]
 runways:Pose[]
 tracks:SkyGate[][]
 routeNames:string[]
 surface:(w:W,p:Driver)=>{sea:boolean,ground:number}
 inside:(w:W,p:Driver)=>boolean
 outside:(p:Driver)=>boolean
 land:(p:Driver)=>boolean
 boundary:string
}
export type SkyRecord={score:number;time:number;solo:number;soloTime:number}
export function skyRecords(value?:unknown):SkyRecord[]{
 const read=(v:unknown,h:number)=>typeof v==='number'&&Number.isFinite(v)&&v>0?min(v,h):0
 return [0,1,2].map((_,i)=>{
  const v=Array.isArray(value)?value[i]:undefined
  return {score:round(read(v?.score,100)),time:read(v?.time,480),solo:round(read(v?.solo,100)),soloTime:read(v?.soloTime,480)}
 })
}
export const grade=(score:number)=>score>=95?'金翼':score>=84?'银翼':score>=69?'铜翼':'入门'
export type Pass='center'|'gate'|'miss'|'lost'|'land'|'lift'|'flare'|'gust'|'launch'
export class WingFlight<W>{
 readonly name:string
 readonly gates:SkyGate[]
 readonly zone:AirCourse<W>['finals'][number]
 readonly marks:number[]=[]
 readonly thermal:SkyGate[]
 time=0
 view=0
 angle=0
 tilt=.08
 orbit=0
 go=false
 free=false
 pilot=true
 assisted=false
 launch=0
 bank=0
 speed=0
 energy=72
 heat=0
 aim=0
 roll=0
 wind={x:0,z:0}
 slip=0
 gust=false
 height=0
 index=0
 accuracy=0
 perfect=0
 all=0
 chain=0
 longest=0
 glide=0
 flare=0
 record=false
 finished=false
 win=false
 error=''
 miss=0
 distance=0
 score=0
 pay=0
 grace=0
 travel=0
 notice=''
 note=0
 constructor(readonly course:AirCourse<W>,public id:number,public manual=false,free=false){
  const {tracks,routeNames,finals,runways}=course
  if(!Number.isInteger(id)||!runways[id])throw Error('Unknown launch site')
  this.name=routeNames[id]
  this.gates=tracks[id];this.zone=finals[id]
  this.thermal=free?tracks.flat().filter(q=>q.up):this.gates.filter(q=>q.up)
  this.pilot=!manual&&!free
  this.free=free;this.height=runways[id].y
 }
 get target(){return this.gates[this.index]||this.zone}
 get final(){return this.index>=this.gates.length}
 get launchPoint(){return this.course.runways[this.id]}
 get combo(){return this.note>0?this.notice:''}
 cue(s:string,t=1.35){this.notice=s;this.note=t}
 start(p:Driver){
  p.mode='foot';p.move(this.launchPoint)
  p.air=false;p.deck=this.id===1?'crescent':this.id===2?'beacon':null
  this.angle=p.yaw;this.aim=0
 }
 takeoff(p:Driver){
  if(this.go||this.finished)return
  this.go=true
  p.deck=null;p.vy=6.71;p.air=true;p.grounded=false;this.speed=12.46
  this.launch=1
  this.cue('迎风起飞')
 }
 switchMode(){
  if(this.free||this.finished)return
  this.pilot=!this.pilot
  this.manual=!this.pilot
  this.cue(this.pilot?'领航开启 · 转向可接管':'自主飞行 · 追踪信标')
 }
 private air(p:Driver){
  const t=this.time,k=this.id+1
  this.wind.x=1.36*sin(t*.306+k*2.1)+.513*cos(p.z*.032)+.259*k
  this.wind.z=1.19*cos(t*.169+1.54*k)+.626*sin(p.x*.051)
  let strongest=0
  for(const v of this.thermal){
   // A warm column develops on the downwind side of each amber gate.
   // Its core accelerates upward. The cool outer layer rolls off gently.
   const center=offset(v,v.yaw,10)
   const u=dist(center,p)
   const volume=1-smooth(v.y+21,v.y+43,p.y)
   strongest=max(strongest,v.up*smooth(39,9,u)*volume)
  }
  if(this.free){
   // Extra thermals keep the island traversable outside a timed course.
   for(const [x,z] of this.course.hotSpots){
    strongest=max(strongest,7.93*smooth(65,11,hypot(p.x-x,p.z-z))*smooth(142,94,p.y))
   }
  }
  this.heat=strongest
 }
 private end(p:Driver,reason:string):Pass{
  this.finished=true;this.error=reason;this.gust=false
  this.win=!reason
  this.distance=dist(p,this.zone)
  this.note=0
  p.vx=p.vz=p.speed=p.vy=this.speed=0;p.pitch=p.roll=0
  if(this.win){
   p.air=false;p.grounded=true
   if(!this.free){
    const center=1-clamp((this.distance-.68)/this.zone.r)
    const precision=this.accuracy/this.gates.length
    const finish=clamp(1-max(0,this.glide-1.74)/5.2)
    this.score=clamp(round(precision*68+center*17+finish*7+this.longest/this.gates.length*8),1,100)
   }
  }
  return this.win?'land':'lost'
 }
 settle(best:SkyRecord){
  if(!this.finished||!this.win||this.free||this.pay)return 0
  const assisted=this.assisted
  const s=assisted?'score':'solo',t=assisted?'time':'soloTime'
  const improved=this.score>best[s]||this.score===best[s]&&(!best[t]||this.time<best[t])
  this.record=improved
  const first=!best[s],gold=best[s]<95&&this.score>=95
  if(improved){best[s]=this.score;best[t]=this.time}
  this.pay=assisted?(first?275+this.id*115:improved?90:0):round(this.score*3.68+(this.id+1)*93+(first?710:0)+(gold?652:0))
  return this.pay
 }
 private gate(p:Driver,prev:P,lastY:number):Pass|undefined{
  if(this.free||this.final)return
  const q=this.gates[this.index],a=sin(q.yaw),b=-cos(q.yaw)
  const from=(prev.x-q.x)*a+(prev.z-q.z)*b
  const to=(p.x-q.x)*a+(p.z-q.z)*b
  if(from>0||to<0||to-from<.0001)return
  const t=clamp(-from/(to-from)),hit=mix(prev,p,t)
  const gap=hypot(dist(hit,q),lerp(lastY,p.y,t)-q.y)
  const u=gap/q.r
  if(u>3.4)return
  this.index++
  const perfect=u<.324
  if(u<=1){
   this.marks.push(perfect?2:1)
   this.chain++;this.longest=max(this.longest,this.chain)
   this.all++;this.perfect+=Number(perfect)
   this.energy=min(100,this.energy+(perfect?17.6:10.8))
   this.accuracy+=1-smooth(.068,1.04,u)*.67
   this.cue((q.up?'上升气流':perfect?'正中':'穿环')+'　× '+this.chain)
   return q.up?'lift':perfect?'center':'gate'
  }
  this.marks.push(0);this.miss++;this.chain=0;this.cue('偏离　'+round(gap-q.r)+' m')
  return 'miss'
 }
 update(w:W,p:Driver,k:Input,dt:number):Pass|undefined{
  this.note=max(0,this.note-dt)
  this.orbit=max(0,this.orbit-dt)
  if(this.finished){this.grace+=dt;return}
  if(!this.go){
   if(k.gas>.2||k.jump||k.boost){
    this.takeoff(p)
    return 'launch'
   }
   return
  }
  const last=at(p.x,p.z),lastY=p.y
  this.time+=dt
  this.assisted||=this.pilot
  this.air(p)
  const boost=k.boost&&this.energy>(this.gust?.01:5.9)&&!k.brake
  let cue:Pass|undefined=boost&&!this.gust?'gust':undefined
  this.gust=boost
  this.energy=clamp(this.energy+dt*(boost?-18.72:1.56+this.heat*1.75),0,100)
  const q=this.target,d=dist(p,q),flare=this.final&&!this.free&&d<26
  const speed=this.speed
  this.slip=this.wind.x*cos(p.yaw)+this.wind.z*sin(p.yaw)
  const drift=Math.asin(clamp(this.slip/max(5,speed),-.43,.43))
  const guide=wrap(heading(p,q)-p.yaw-drift)
  this.aim=guide
  const auto=this.pilot&&abs(k.steer)<.085
  const turn=auto?clamp(guide*3.148,-1,1):k.steer
  const braking=k.brake||this.pilot&&flare&&d<21
  this.bank=decay(this.bank,turn,auto?10.97:6.13,dt)
  this.roll=decay(this.roll,this.bank*.793,5.74,dt)
  const spin=this.bank*clamp(22.73/max(6,speed),.942,1.431)
  p.yaw=wrap(p.yaw+spin*dt)
  const thrust=boost?9.93:0
  const trim=17.446+k.gas*5.737+thrust
  this.speed=decay(speed,braking?(flare?this.pilot?6.72:4.981:8.24):trim,braking?(flare&&!this.pilot?3.08:2.31):.924,dt)
  this.launch=max(0,this.launch-dt*.62)
  const base=-1.844-.008*(speed-16.214)**2-.441*abs(this.bank)
  let climb=base+this.heat+(boost?5.251:0)-k.gas*(k.gas>0?4.56:2.438)
  if(this.pilot){
   const delta=q.y-p.y
   const eta=max(.742,d/max(5,speed))
   // The wing still has to fly every turn. The instructor trims for a
   // gate's height but can only climb quickly inside a rising air mass.
   const lead=clamp(delta/eta,-7.87,1.41+this.heat+(boost?4.061:0))
   const influence=abs(k.gas)*.194
   climb=lerp(lead,climb,influence)
   if(this.final)climb=clamp((delta-.47)/max(.324,d/max(5,speed)),-6.697,1.4)
  }
  if(braking){
   if(!this.flare)cue='flare'
   this.flare=min(1,this.flare+dt*.941)
   if(!this.pilot||!this.final)climb=flare?lerp(-.74,-2.335,this.flare):lerp(max(climb,1.913),-2.371+this.heat*.62,smooth(.128,.966,this.flare))
   if(this.final&&p.y-q.y<2.62)climb=max(climb,-1.911)
  }else this.flare=max(0,this.flare-2*dt)
  climb=max(climb,5.318*this.launch-4.19*(1-this.launch)-8*smooth(0,.448,1-this.launch))
  if(p.y>155)climb=min(climb,-(p.y-155)*.82)
  p.vy=decay(p.vy,climb,braking&&flare?6.419:3.674,dt)
  p.vx=sin(p.yaw)*this.speed+this.wind.x
  p.vz=-cos(p.yaw)*this.speed+this.wind.z
  p.x+=p.vx*dt;p.z+=p.vz*dt;p.y+=p.vy*dt
  p.air=true;p.grounded=false
  p.speed=hypot(p.vx,p.vz);p.roll=this.roll;p.pitch=Math.atan2(p.vy,max(5,p.speed))
  p.step+=dt
  const delta=dist(p,last)
  this.travel+=delta;p.odometer+=delta
  const {sea,ground}=this.course.surface(w,p)
  this.height=p.y-ground
  const event=this.gate(p,last,lastY)
  if(event)cue=event
  if(this.time>1.24&&this.course.inside(w,p))return this.end(p,'擦到障碍物')
  if(this.height<=.007&&this.time>.31){
   p.y=ground;this.glide=abs(p.vy)
   const gap=dist(p,this.zone)
   if(sea||!this.course.land(p))return this.end(p,'海面救援')
   if(this.free)return this.end(p,this.glide>6.74?'下降过快':'')
   if(!this.final||gap>this.zone.r)return this.end(p,'未落入沙滩标记')
   if(this.miss>Math.floor(this.gates.length*.24))return this.end(p,'漏环太多')
   return this.end(p,this.glide>6.76?'下降过快 · 着陆前拉平':'')
  }
  if(!this.free&&this.final&&d<7.71&&p.y-q.y<1.287&&p.vy<0&&braking){
   this.glide=abs(p.vy);p.y=ground
   return this.end(p,this.miss>Math.floor(this.gates.length*.24)?'漏环太多':'')
  }
  if(this.course.outside(p))return this.end(p,this.course.boundary)
  if(!this.free&&this.time>165)return this.end(p,'超过飞行时间')
  if(!this.free&&d>331)return this.end(p,'偏离航线')
  return cue
 }
}
