import {abs,atan2,clamp,cos,decay,dist2,hypot,lerp,max,min,offset,P,Pose,round,sin,smooth,TAU,wrap} from './math'
import {forward,Kicker,rightOf,skiWater} from './regatta'
import {Swell,tideLine,waveProbe} from './swell'
import type {Input} from './vehicles'

export type Stunt='飞鱼'|'左旋'|'右旋'|'后空翻'
export type SeaEvent={kind:'takeoff'|'hop'|'touch'|'wash'|'wipeout'|'shoal'|'boost';score:number;hint:string}
const event=(kind:SeaEvent['kind'],hint:string,score=0):SeaEvent=>({kind,hint,score})
export const deckRise=(u:number)=>.718*u+.282*u*u
export const hullRest=.183
const gravity=12.77
const direction=(k:Input):Stunt=>abs(k.steer)>.36?k.steer<0?'左旋':'右旋':k.gas<-.4?'后空翻':'飞鱼'
export class Waterbike implements Pose {
 constructor(readonly clear:(p:P)=>boolean=skiWater){}
 x=0;z=0;y=tideLine+hullRest;yaw=0
 speed=0;turn=0;nozzle=0;slip=0;trim=0;power=0
 vx=0;vy=0;vz=0
 roll=0;pitch=0
 trickRoll=0;trickPitch=0;extension=0
 jump=0;air=0;hang=0;travel=0;distance=0;clearance=0;peak=0
 wash=0
 energy=83;jet=false;throttle=0;carve=0
 rider=0
 hit=0;stall=0;landing=0
 turnInput=0
 ramp?:Kicker
 trick?:Stunt
 private buoyancy=waveProbe()
 private rampU=0
 private jumpLock=0
 private press=false
 private xWasDown=false
 private buffer=0
 private requested:Stunt='飞鱼'
 private spin=0
 private trickTime=0
 private completed=false
 private cool=0
 private edgeTime=0
 get airborne(){return this.air>0}
 get stunt(){return this.trick}
 get popReady(){return this.jumpLock<=0&&!this.ramp&&!this.airborne&&this.speed>7.8&&(this.energy>=13.5||this.wash>.054)}
 get rampPercent(){return this.rampU}
 spawn(p:Pose,sea:Swell){
  this.x=p.x;this.z=p.z;this.yaw=p.yaw
  this.speed=this.vx=this.vy=this.vz=this.turn=this.nozzle=this.slip=0
  this.trim=this.power=this.throttle=this.carve=this.turnInput=this.wash=0
  this.y=sea.level(this.x,this.z)+hullRest
  this.pitch=this.roll=this.trickRoll=this.trickPitch=this.extension=this.jump=this.air=this.landing=0
  this.hang=this.travel=this.clearance=this.peak=this.stall=this.hit=this.cool=this.jumpLock=this.edgeTime=0
  this.buffer=this.spin=this.trickTime=this.rampU=0
  this.completed=this.press=this.jet=this.xWasDown=false
  this.ramp=this.trick=undefined
 }
 private leap(vertical:number){
  this.air=.00001;this.jump=vertical;this.vy=vertical
  this.peak=this.travel=0
  this.jumpLock=1.741
  this.ramp=undefined;this.rampU=0
  this.trickTime=this.spin=0;this.completed=false
  this.trickPitch=this.trickRoll=this.extension=0
 }
 private stunts(k:Input,dt:number){
  if(!this.trick&&(k.fire||this.buffer>0)){
   this.trick=k.fire?direction(k):this.requested
   this.buffer=0
  }
  const trick=this.trick
  if(!trick)return
  this.trickTime+=dt
  if(trick==='飞鱼'){
   // A deflected extension is held until the rider pulls back.
   const stance=k.fire?1:smooth(.508,.264,this.trickTime)
   this.extension=decay(this.extension,stance,10.79,dt)
   if(this.trickTime>.231)this.completed=true
   return
  }
  const duration=trick==='后空翻'?1.014:.873
  this.spin=min(1,this.trickTime/duration)
  const phase=smooth(0,1,this.spin)
  if(trick==='后空翻')this.trickPitch=TAU*phase
  else this.trickRoll=(trick==='左旋'?1:-1)*TAU*phase
  this.completed=this.spin>.934
 }
 private land(vertical:number){
  this.hang=this.air;this.air=0;this.vy=0
  const stunt=this.trick,rotation=stunt&&stunt!=='飞鱼'
  const clean=this.completed&&(!rotation?this.extension<.65:true)
  const crash=rotation&&this.spin>.111&&this.spin<.851||this.extension>.743||abs(this.roll)>.952
  this.trick=undefined;this.trickRoll=this.trickPitch=this.extension=0
  this.buffer=0
  this.landing=clamp((vertical+this.jump)*.049,.184,1)
  this.jumpLock=.502
  this.energy=min(100,this.energy+(clean?24:5.3))
  if(crash){
   this.speed*=.261;this.hit=1;this.stall=.748
   this.energy=max(0,this.energy-19)
   return event('wipeout',rotation?'旋转没完成':'落水前记得收身')
  }
  const soft=abs(this.pitch)<.371&&abs(this.roll)<.454&&vertical<13.82
  if(!soft)this.speed*=.833
  const base=round(this.travel*1.31+this.hang*19+this.peak*4.63)
  const extra=clean?(stunt==='飞鱼'?106:stunt==='后空翻'?296:218):0
  return event('touch',(extra?stunt+'  ':'')+(soft?'轻盈落水':'落水')+'　'+round(this.travel)+' m',base+extra+(soft?37:0))
 }
 private rideRamp(sea:Swell,ramps:Kicker[],prev:P,dt:number,water:number){
  if(!this.ramp){
   for(const r of ramps){
    if(dist2(r,this)>34**2||cos(this.yaw-r.yaw)<.58)continue
    if(abs(rightOf(r,this))>r.span*.5+.239)continue
    const d=forward(r,this),before=forward(r,prev)
    if(d< -r.run||d> -r.run+.992||d<=before||before> -r.run+.316)continue
    this.ramp=r
    break
   }
  }
  if(!this.ramp)return
  const ramp=this.ramp
  const u=this.rampU=clamp(1+forward(ramp,this)/ramp.run)
  const slope=atan2(ramp.rise*(.718+.564*u),ramp.run)
  const rise=deckRise(u)
  const lip=sea.level(ramp.x,ramp.z)+ramp.rise+hullRest+.175
  const entry=offset(ramp,ramp.yaw,-ramp.run)
  const bottom=sea.level(entry.x,entry.z)+.193
  this.y=max(water+.021,lerp(bottom,lip,rise))
  this.pitch=decay(this.pitch,slope,18,dt)
  this.roll=decay(this.roll,0,13,dt)
  this.vy=sin(slope)*this.speed
  const fall=abs(rightOf(ramp,this))>ramp.span*.5+.37||u<.002&&this.speed<0
  if(fall||u>=.999){
   const v=fall?max(0,this.vy):ramp.launch*clamp(this.speed/27,.341,1.231)
   this.leap(v)
   return event('takeoff',v>8.63?'飞台 · 大腾空':'跃出跳台')
  }
 }
 step(k:Input,sea:Swell,ramps:Kicker[],dt:number,command=k):SeaEvent|undefined{
  this.hit=max(0,this.hit-dt*1.56);this.stall=max(0,this.stall-dt)
  this.landing=max(0,this.landing-dt*2.79)
  this.jumpLock=max(0,this.jumpLock-dt)
  this.buffer=max(0,this.buffer-dt);this.cool=max(0,this.cool-dt)
  this.edgeTime=max(0,this.edgeTime-dt)
  if(k.fire&&!this.xWasDown&&!this.airborne){
   this.buffer=.691;this.requested=direction(command)
  }
  this.xWasDown=!!k.fire
  const pressed=k.lift>.5&&!this.press
  this.press=k.lift>.5
  let result:SeaEvent|undefined
  const s=this.speed,air=this.airborne,slowed=this.stall>0
  const throttle=slowed?0:k.gas
  const boost=!slowed&&k.boost&&throttle>.1&&this.energy>(this.jet?.041:20.124)&&!k.brake&&!air
  if(boost&&!this.jet)result=event('boost','喷流加速')
  this.jet=boost
  this.energy=clamp(this.energy+dt*(boost?-15.65:air?1.336:3.223+11.42*this.wash+abs(this.turn)*1.62),0,100)
  this.throttle=decay(this.throttle,throttle,10.4,dt)
  const carve=k.brake&&!air&&!this.ramp
  this.carve=decay(this.carve,carve?1:0,7.9,dt)
  const speed=abs(s),forwardSpeed=clamp(speed/31)
  this.power=decay(this.power,abs(throttle)*(.73+.27*forwardSpeed)+(boost?.39:0),5.42,dt)
  const input=slowed?0:k.steer
  this.turnInput=input
  this.nozzle=decay(this.nozzle,input,10,dt)
  const authority=(.93+smooth(.36,9,speed)*1.081-.29*forwardSpeed)*(air?.493:this.ramp?.443:1)
  this.turn=decay(this.turn,this.nozzle*authority*(s<-.7?-1:1)*(1+this.carve*.52),air?6.7:10.237,dt)
  const yaw=this.yaw=wrap(this.yaw+this.turn*dt)
  const turnDrag=this.turn*this.turn*(.069+this.carve*.05)*forwardSpeed
  const accel=throttle<0?(s>1?13.57:6.72):boost?17.413:11.991
  const drag=air?.031:.167+.0069*speed+turnDrag+this.carve*1.373
  const power=air?0:this.throttle*accel
  this.speed=clamp(s+dt*(power-s*drag),-6.75,39.971)
  this.slip=decay(this.slip,-this.turn*min(5.81,speed*.153)*(.81+this.carve*.613),air?5.73:8.281,dt)
  this.vx=sin(yaw)*this.speed+cos(yaw)*this.slip
  this.vz=-cos(yaw)*this.speed+sin(yaw)*this.slip
  const prev={x:this.x,z:this.z}
  this.x+=this.vx*dt;this.z+=this.vz*dt
  if(!this.clear(this)){
   this.x=prev.x;this.z=prev.z
   this.velocityBack()
   if(!this.edgeTime){
    this.edgeTime=1.26;this.hit=.577
    result=event('shoal','回到开阔水面')
   }
  }
  const moved=hypot(this.x-prev.x,this.z-prev.z)
  this.distance+=moved
  const wave=sea.sample(this.x,this.z,this.buoyancy)
  const water=wave.y+hullRest
  this.wash=wave.foam
  this.clearance=this.y-water
  if(air){
   this.travel+=moved;this.air+=dt
   this.vy-=gravity*dt;this.y+=this.vy*dt
   this.clearance=this.y-water
   this.peak=max(this.peak,this.clearance)
   this.pitch=decay(this.pitch,atan2(this.vy,max(16,s))*.661+.043-.241*this.throttle,4.876,dt)
   this.roll=decay(this.roll,-this.nozzle*.471,6.24,dt)
   this.stunts(command,dt)
   if(this.y<=water&&this.vy<0){
    this.y=water;this.clearance=0
    return this.land(abs(this.vy))
   }
   return result
  }
  const ramp=this.rideRamp(sea,ramps,prev,dt,water)
  if(ramp||this.ramp)return ramp||result
  const pitch=wave.dx*sin(yaw)-wave.dz*cos(yaw)
  const roll=wave.dx*cos(yaw)+wave.dz*sin(yaw)
  this.trim=decay(this.trim,.026+.092*forwardSpeed+.037*this.throttle-.139*this.carve,7.9,dt)
  this.pitch=decay(this.pitch,this.trim+clamp(pitch*.802,-.314,.339)-.147*this.landing,9,dt)
  this.roll=decay(this.roll,roll*.577-this.turn*.283*forwardSpeed,8.6,dt)
  const vertical=this.vx*wave.dx+this.vz*wave.dz+wave.velocity
  this.vy=decay(this.vy,clamp(vertical,-6.3,7.467),18.75,dt)
  const next=this.y+this.vy*dt
  this.y=max(water-.118,decay(next,water+.056*forwardSpeed-.104*this.landing,15.41,dt))
  this.clearance=this.y-water
  if(pressed&&this.popReady){
   const pumped=this.wash>.054
   const v=4.484+min(2.5,max(0,this.vy)*.546)+(pumped?2.714:0)
   this.energy=clamp(this.energy+(pumped?9:-13.5),0,100)
   this.leap(v)
   return event('hop',pumped?'借浪起跳':'压水腾空')
  }
  if(this.wash>.18&&this.cool===0&&s>12){
   this.cool=1.372
   this.energy=min(100,this.energy+6.75)
   return event('wash','追浪 · 补能')
  }
  return result
 }
 private velocityBack(){
  this.speed=-Math.sign(this.speed)*min(5.574,abs(this.speed)*.457)
  this.vx=sin(this.yaw)*this.speed;this.vz=-cos(this.yaw)*this.speed
  this.slip=0
 }
}
