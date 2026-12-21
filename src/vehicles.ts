import {abs,at,atan2,clamp,cos,decay,dist,dist2,heading,hypot,lerp,max,min,mix,offset,P,Pose,project,round,sin,smooth,turn,wrap} from './math'
import {bodyRuns,tyre} from './swiftRig'
import {Legs,pedal} from './pedals'
import {stepPandan} from './thirdWheel'
import {height,helipads,ramps,ROAD,roadPose,water,World} from './world'
import {bodyOffsets,coachModel,wheelRadius} from './line'
import {inPlunge} from './terraces'
import {constrainDeck,Deck,deckY,inPool} from './decks'
import {galleryLand,lotus} from './lotus'
import {inAmber,glide} from './amberPlan'
import {atQuay,shoreStop} from './quay'
import {Dent,deform,factory} from './finish'
import {platformBounds,platformHeight,RailTrip} from './rail'
import {touchesSailboat} from './roadstead'
import {berth,offDock,pierEdge} from './jetty'
import {deckStep,shipHit} from './liner'
import {inGrounds,onHelix,camSlope,protect,inTower,levelSurface} from './spiral'
import {offLimits} from './habitats'
import {koonLane} from './eastLots'
import {baths} from './townPlan'
import {immersed} from './bathPlan'
import {atRope,waterline,swimmers,ridingLine} from './marinePark'
import {eastPier,eastSea} from './katong'
import {beachDepth,coastFoot,starSeaLimit,swimmingZone} from './star'

export const paint=['#ff621e','#1be2cf','#d8ed43','#f3eee3','#e83254','#697aff','#25273a','#f297cb','#a6b8c2','#e0ac41','#2557bc','#48a4f2']
export const cars=[
 {name:'Kestrel GT',cn:'游隼',body:'coupe',power:12.1,limit:61,steer:1,grip:1,color:0,cost:0},
 {name:'Sambar 4×4',cn:'水鹿',body:'suv',power:10,limit:50,steer:.91,grip:1.22,color:2,cost:1800},
 {name:'Civet RS',cn:'灵猫',body:'hatch',power:12,limit:54,steer:1.16,grip:1.12,color:1,cost:2500},
 {name:'Orchid V12',cn:'兰影',body:'exotic',power:15,limit:73,steer:.97,grip:1.12,color:4,cost:5200},
 {name:'Straits 86',cn:'海峡',body:'retro',power:11.2,limit:57,steer:1.11,grip:.78,color:3,cost:3200},
 {name:'Meridian TX',cn:'经纬出租车',body:'taxi',power:9,limit:49,steer:1,grip:1.17,color:10,cost:1200},
 {name:'Rapid Response',cn:'巡逻车',body:'patrol',power:13,limit:63,steer:1,grip:1.09,color:3,cost:0},
 {name:'Harbour XL',cn:'海港货车',body:'van',power:7.8,limit:43,steer:.85,grip:1.1,color:8,cost:1600},
 {name:'Line 36 EV',cn:'双层电动巴士',body:'bus',power:3.71,limit:20,steer:.64,grip:1.54,color:2,cost:0},
 {name:'Kite 900R',cn:'纸鸢',body:'bike',power:16.7,limit:68,steer:1.3,grip:1.31,color:2,cost:1450},
 {name:'Pandan 300',cn:'斑斓边车',body:'sidecar',power:8.37,limit:32,steer:1.21,grip:1.12,color:0,cost:0},
 {name:'Albatross 72',cn:'信天翁',body:'bicycle',power:3.94,limit:20,steer:1.19,grip:1.12,color:0,cost:0},
 {name:'Bintang 68',cn:'星辰',body:'roadster',power:11.37,limit:54,steer:1.055,grip:.893,color:0,cost:0},
 {name:'Swift 42',cn:'雨燕云梯',body:'ladder',power:5.76,limit:33,steer:.703,grip:1.56,color:4,cost:0},
] as const
export const swiftModel=13
export const bintangModel=12
export const cycleModel=11
export const sidecarModel=10
export const bikeModel=9
export const modelsForSale=[0,bikeModel,2,1,4,3,5,7]
export const boatName='Mako 38',heliName='Swift H6'
export type Mode='car'|'foot'|'boat'|'heli'
export type Input={gas:number,steer:number,strafe:number,lift:number,brake:boolean,boost:boolean,jump:boolean,view:number,fire?:boolean}
export const neutral=():Input=>({gas:0,steer:0,strafe:0,lift:0,brake:false,boost:false,jump:false,view:0})
export type CarPose=Pose & {model:number;color:number;finish?:number;dents?:Dent}
export function modelRadius(model:number){return model===swiftModel?1.326:model===cycleModel?.379:model===sidecarModel?.898:model===coachModel?1.33:model===bikeModel?.493:model===7?1.28:model===1?1.16:1.02}
export class Driver implements Pose{
 x=0;z=0;y=0;yaw=0;vx=0;vz=0;vy=0
 mode:Mode='car';ski=false;siren=false
 deck:Deck|null=null;swim=0
 rail:RailTrip|null=null
 crouch=false;duck=0
 model=0;color=0;power=0
 finish=0;dents=factory()
 speed=0;side=0;roll=0;pitch=0;steering=0;wheel=0
 legs=new Legs()
 caster=0;sideWheel=0;chairView=false;aimCamera=0
 wheelie=0;frontWheel=0;trick=0
 durability=100;boost=100;boosting=false;skid=0;rpm=0;gear=1
 air=false;onRamp=false;jumpDistance=0;landed=0;step=0;impact=0
 invuln=0;drowned=false;odometer=0;grounded=true
 safe:Pose;lastRoad:Pose
 constructor(p:Pose){this.safe=this.lastRoad={...p};this.move(p)}
 move(p:Pose){
  this.legs=new Legs()
  this.ski=this.siren=false;this.rail=null;this.chairView=false;this.aimCamera=this.caster=0
  this.crouch=false;this.duck=0;this.deck=null;this.swim=this.wheelie=this.frontWheel=this.trick=0
  this.x=p.x;this.z=p.z;this.yaw=p.yaw;this.y=p.y
  this.speed=this.side=this.vx=this.vz=this.vy=this.steering=this.roll=this.pitch=0
  this.air=this.onRamp=this.drowned=this.boosting=false
  this.skid=this.jumpDistance=this.impact=this.landed=this.rpm=0;this.gear=1;this.grounded=true;this.invuln=.65
 }
 pose():Pose{return {x:this.x,z:this.z,y:this.y,yaw:this.yaw}}
 car():CarPose{return {...this.pose(),model:this.model,color:this.color,finish:this.finish,dents:[...this.dents]}}
 get kmh(){return round(hypot(this.vx,this.vz)*3.6)}
 get bus(){return this.model===coachModel&&this.mode==='car'}
 get truck(){return this.model===swiftModel&&this.mode==='car'}
 get large(){return this.bus||this.truck}
 get bicycle(){return this.model===cycleModel&&this.mode==='car'}
 get sidecar(){return this.model===sidecarModel&&this.mode==='car'}
 get bike(){return this.model===bikeModel&&this.mode==='car'}
 get radius(){return this.mode==='foot'?.38:this.mode==='boat'?1.8:this.mode==='heli'?1.65:modelRadius(this.model)}
 get name(){return this.mode==='foot'?'林岚  LIN':this.ski?'蓝火  B-07':this.mode==='boat'?boatName:this.mode==='heli'?heliName:cars[this.model].name}
 hit(strength:number,nx=sin(this.yaw),nz=-cos(this.yaw),axle=0){
  if(this.invuln>0||strength<2.4)return
  this.impact=max(this.impact,strength)
  if(this.mode==='car'&&!this.bike&&!this.large&&!this.sidecar&&!this.bicycle)deform(this.dents,strength,this.yaw,nx,nz,axle)
  if(this.mode!=='foot')this.durability=max(0,this.durability-min(32,max(0,strength-4)*.79))
  this.invuln=.34
 }
 private drive(dt:number,k:Input,wet:number,offroad:boolean){
  const spec=cars[this.model],s=sin(this.yaw),c=cos(this.yaw)
  let f=this.vx*s-this.vz*c,l=this.vx*c+this.vz*s
  const v=abs(f),braking=k.gas*f<0&&v>1,drift=k.brake&&v>5
  this.steering=decay(this.steering,k.steer,k.steer?7.7:11,dt)
  this.boosting=k.boost&&k.gas>0&&f>1&&this.boost>.2&&!this.air
  this.boost=clamp(this.boost+dt*(this.boosting?-30:k.boost?.04:3.4+10*this.skid),0,100)
  const force=spec.power*(1+.088*this.power)*(this.durability<18?.72:1)
  const vmax=spec.limit*(1+.044*this.power)
  const resistance=(offroad?.87:.56)+.011*v+force*(v/vmax)**2
  const drag=resistance+(k.brake?14:0)
  const traction=spec.grip*(1-.24*wet)*(offroad?.74:1)
  if(!this.air){
   if(braking)f-=Math.sign(f)*min(v,dt*24*abs(k.gas))
   else f+=dt*k.gas*force*(k.gas<0?.7:1)*(1-.33*smooth(9,16,-f))
   f-=Math.sign(f)*min(abs(f),drag*dt)
   if(this.boosting)f+=dt*19
   f=clamp(f,-15,vmax*1.32)
   const turnRate=clamp(v/6)*(1.95/(1+v*.024))*spec.steer*(drift?1.48:1)
   const yawStep=this.steering*turnRate*Math.sign(f)*dt
   this.yaw=wrap(this.yaw+yawStep)
   const newF=f*cos(yawStep)+l*sin(yawStep)
   l=l*cos(yawStep)-f*sin(yawStep)
   f=newF
   l=decay(l,0,traction*(drift?2.35:10.8),dt)
   if(offroad&&f>27)f=decay(f,27,1.7,dt)
  }else this.yaw+=this.steering*dt*.34
  this.speed=f;this.side=l
  this.vx=sin(this.yaw)*f+cos(this.yaw)*l
  this.vz=-cos(this.yaw)*f+sin(this.yaw)*l
  this.skid=clamp((abs(l)-2.65)/8+(drift?.55:0)+(braking&&v>11?.21:0))
  this.wheel+=f*dt/.35
  this.gear=f<-.5?-1:min(6,1+Math.floor(v/10.8))
  this.rpm=decay(this.rpm,.14+clamp(v/52)*.37+(v%10.8)/10.8*.31+abs(k.gas)*.16,10,dt)
  this.roll=decay(this.roll,this.steering*clamp(v/18)*.073,6,dt)
  if(!this.air&&!this.onRamp)this.pitch=decay(this.pitch,(braking?-.052:k.gas*.02)+(this.boosting?.025:0),6,dt)
 }
 private ride(dt:number,k:Input,wet:number,offroad:boolean){
  const spec=cars[bikeModel],s=sin(this.yaw),c=cos(this.yaw)
  let f=this.vx*s-this.vz*c,l=this.vx*c+this.vz*s
  const v=abs(f),braking=k.gas*f<0&&v>.6,rearLock=k.brake&&v>4
  const power=spec.power*(1+.073*this.power)*(this.durability<18?.72:1),limit=spec.limit*(1+.036*this.power)
  const surface=(1-.235*wet)*(offroad?.66:1)
  this.steering=decay(this.steering,k.steer,k.steer?8.62:11.23,dt)
  this.boosting=k.boost&&k.gas>.25&&!k.brake&&f>1&&this.boost>.2&&!this.air
  this.boost=clamp(this.boost+dt*(this.boosting?-35:k.boost?.04:3.4+7*this.skid),0,100)
  // Throttle wheelie from 15 km/h. As the front tyre unloads, steering authority
  // transfers to the lean. Heavy steering or a tap on the rear brake sets it down.
  const lift=k.lift<-.43&&k.gas>.27&&!k.brake&&!this.air&&!this.onRamp&&!offroad?
   smooth(4.2,10,f)*(1-smooth(39,53,f))*(1-smooth(.2,.95,abs(this.steering))):0
  this.wheelie=decay(this.wheelie,lift*(.528+.052*sin(this.wheel*.055)),k.brake?10:lift?5.66:5.27,dt)
  if(!this.air){
   if(braking)f-=Math.sign(f)*min(v,dt*(20+surface*6)*abs(k.gas))
   else f+=dt*k.gas*(k.gas<0?3.4:power*min(1,surface+.17))
   f-=Math.sign(f)*min(abs(f),dt*(.58+.019*v+power*(v/limit)**2+(k.brake?16.55:0)))
   if(this.boosting)f+=dt*18.5
   f=clamp(f,-4.3,limit*1.28)
   if(offroad&&f>21)f=decay(f,21,2.27,dt)
   const sweep=min(v*.342,2.57/(1+.028*v))*(rearLock?1.26:1)*(1-1.44*this.wheelie)*this.steering
   const angle=sweep*Math.sign(f)*dt
   this.yaw=wrap(this.yaw+angle)
   const forward=f*cos(angle)+l*sin(angle)
   l=decay(l*cos(angle)-f*sin(angle),0,surface*(rearLock?4.16:18.6),dt)
   f=forward
   this.roll=decay(this.roll,clamp(-Math.atan(sweep*v/18),-.879,.879),8.7,dt)
   if(!this.onRamp)this.pitch=decay(this.pitch,braking?-.054:k.brake?-.023:k.gas*.014,9,dt)
  }else{
   this.yaw+=this.steering*.25*dt
   this.roll=decay(this.roll,-this.steering*.42,4,dt)
  }
  this.speed=f;this.side=l
  this.vx=sin(this.yaw)*f+cos(this.yaw)*l;this.vz=-cos(this.yaw)*f+sin(this.yaw)*l
  this.skid=clamp((abs(l)-2.3)/8+(rearLock?.62:0)+(braking&&v>13?.17:0))
  this.wheel+=f*(rearLock?.14:1)*dt/.338
  this.frontWheel+=f*dt*(1-.92*this.wheelie)/.323
  this.gear=f<-.5?-1:min(6,1+Math.floor(v/11.38))
  const rev=.082+clamp(v/59)*.393+clamp((v-(this.gear-1)*11.38)/11.38)*.364+max(0,k.gas)*.155
  this.rpm=decay(this.rpm,rev,16,dt)
 }
 private coach(dt:number,k:Input,wet:number,offroad:boolean){
  // Rigid chassis with a fixed rear bogie and speed-sensitive steering.
  const ladder=this.truck,spacing=ladder?5.47:5.95
  const vx=this.vx,vz=this.vz
  let f=vx*sin(this.yaw)-vz*cos(this.yaw)
  const v=abs(f),limit=ladder?(offroad?12.7:32.81):offroad?8.1:20.6,braking=k.gas*f<0&&v>.18
  const drag=.166+(ladder?5.45:3.26)*(v/limit)**2
  this.steering=decay(this.steering,k.steer,k.steer?4.56:7.95,dt)
  if(braking)f-=Math.sign(f)*min(v,dt*((ladder?8.46:6.69)-wet)*abs(k.gas))
  else f+=k.gas*dt*(k.gas<0?2.47:ladder?5.76:3.54)
  f-=Math.sign(f)*min(abs(f),dt*(drag+(k.brake?11.2:0)))
  f=clamp(f,-5.2,ladder?33.42:22)
  const steer=(ladder?.662:.606)*this.steering/(1+(ladder?.00216:.0035)*v*v)
  const sweep=f*Math.tan(steer)/spacing
  const yaw=this.yaw
  this.yaw=wrap(yaw+sweep*dt)
  const slip=clamp(sweep*2.47,-2.4,2.4)
  this.vx=sin(this.yaw)*f+cos(this.yaw)*slip
  this.vz=-cos(this.yaw)*f+sin(this.yaw)*slip
  this.wheel+=dt*f/(ladder?tyre:wheelRadius)
  this.speed=f;this.side=slip;this.gear=f<-.24?-1:1;this.rpm=decay(this.rpm,.11+.77*v/(ladder?33:21),5,dt)
  this.boosting=false;this.skid=0
  this.roll=decay(this.roll,clamp(sweep*f*.0075,-.082,.082),5.3,dt)
  this.pitch=decay(this.pitch,(braking?-.025:k.brake&&v>1?-.043:k.gas*.012),7,dt)
 }
 private walk(dt:number,k:Input){
  if(k.jump||k.boost||this.swim>.04)this.crouch=false
  this.duck=decay(this.duck,this.crouch?1:0,13,dt)
  const v=(this.crouch?2.72:k.boost?8.3:4.3)*(1-this.swim*.59),len=max(1,hypot(k.gas,k.steer))
  const p=offset(at(0,0),k.view,v*k.gas/len,v*k.steer/len)
  this.vx=decay(this.vx,p.x,12,dt);this.vz=decay(this.vz,p.z,12,dt)
  this.speed=hypot(this.vx,this.vz);this.side=0
  if(this.speed>.25)this.yaw=turn(this.yaw,atan2(this.vx,-this.vz),13,dt)
  this.step+=this.speed*dt*1.93
  if(k.jump&&!this.air&&this.swim<.29){this.vy=6.9;this.air=true}
 }
 private sail(dt:number,k:Input){
  this.steering=decay(this.steering,k.steer,6,dt)
  this.speed=clamp(this.speed+dt*(k.gas*(k.boost?18:13)-this.speed*(k.brake?2.4:.33)),-9,k.boost?48:36)
  this.yaw+=this.steering*(this.speed<-.4?-1:1)*dt*(.72+.48*clamp(abs(this.speed)/10))
  this.vx=decay(this.vx,sin(this.yaw)*this.speed,3.4,dt);this.vz=decay(this.vz,-cos(this.yaw)*this.speed,3.4,dt)
  this.roll=decay(this.roll,this.steering*.22,4,dt);this.step+=dt*(2+abs(this.speed)*.1)
  this.pitch=.025+.07*clamp(this.speed/30)+.038*sin(this.step)
  this.y=-1.65+.095*sin(this.step*.75);this.rpm=abs(this.speed)/45
 }
 private fly(dt:number,k:Input){
  this.yaw+=k.steer*dt*1.37
  const v=k.boost?66:43
  this.vy=decay(this.vy,k.lift*17,4.4,dt)
  const p=offset(at(0,0),this.yaw,v*k.gas,24*k.strafe)
  this.vx=decay(this.vx,p.x,k.brake?5:1.48,dt);this.vz=decay(this.vz,p.z,k.brake?5:1.48,dt)
  this.speed=hypot(this.vx,this.vz);this.side=k.strafe
  this.y=clamp(this.y+this.vy*dt,0,370)
  this.roll=decay(this.roll,(-k.steer-k.strafe)*.23,4.1,dt);this.pitch=decay(this.pitch,-k.gas*.23,4.1,dt)
  this.step+=dt*34;this.rpm=.52+this.speed*.006
 }
 update(w:World,k:Input,wet:number,dt:number,launchPads=ramps){
  this.invuln=max(0,this.invuln-dt);this.landed=this.impact=0;this.drowned=false
  const prev={x:this.x,z:this.z},mode=this.mode
  if((this.deck||this.rail)&&mode==='foot'){
   this.walk(dt,k)
   this.x+=this.vx*dt;this.z+=this.vz*dt
   if(this.rail)platformBounds(this,this.rail.id,this.rail.dir)
   else if(this.deck)constrainDeck(this,this.deck)
   this.vx=(this.x-prev.x)/dt;this.vz=(this.z-prev.z)/dt
   this.speed=dist(this,prev)/dt;this.odometer+=dist(this,prev)
   const floor=this.deck?deckY(this.deck):platformHeight
   if(this.air){
    this.vy-=16*dt;this.y+=this.vy*dt
    if(this.y<=floor){this.air=false;this.vy=0;this.y=floor}
   }else this.y=floor
   this.swim=decay(this.swim,!this.air&&(this.deck==='roof'&&inPool(this)||this.deck==='crescent'&&inPlunge(this))?1:0,11,dt)
   return
  }
  const road=w.road.nearest(this,true)
  const offroad=road.d>ROAD&&!inGrounds(this)&&!koonLane(this)&&!ridingLine(this)
  if(this.large)this.coach(dt,k,wet,offroad)
  else if(this.bike)this.ride(dt,k,wet,offroad)
  else if(this.bicycle){
   const grade=clamp((w.ground(offset(this,this.yaw,1.12),this.y)-w.ground(offset(this,this.yaw,-1.12),this.y))/2.24,-.263,.263)
   pedal(this,k,dt,wet,offroad,grade)
  }
  else if(this.sidecar)stepPandan(this,k,dt,wet,offroad)
  else if(mode==='car')this.drive(dt,k,wet,offroad)
  else if(mode==='foot')this.walk(dt,k)
  else if(mode==='boat')this.sail(dt,k)
  else this.fly(dt,k)
  this.x+=this.vx*dt;this.z+=this.vz*dt
  if(mode==='foot'&&inAmber(this))glide(this,dt)
  this.odometer+=dist(this,prev)
  if(mode==='boat'){
   if(!water(this.x,this.z)||this.x< -1520||this.x>eastSea||this.z< -1380||this.z>starSeaLimit||road.d<11&&road.y<1.1||this.x<-930&&w.inside(this,1.98,0)||shipHit(this)||eastPier(this)||swimmers(this,2.472)||offDock(this,2)||touchesSailboat(this)||offLimits(this)){
    this.x=prev.x;this.z=prev.z;this.hit(abs(this.speed)*.65)
    this.vx*=-.36;this.vz*=-.36;this.speed*=-.36
   }
   return
  }
  if(mode==='heli'){
   const ground=water(this.x,this.z)?max(w.ground(this),3):w.ground(this)
   this.y=max(this.y,ground)
   this.x=clamp(this.x,-1540,eastSea+20);this.z=clamp(this.z,-1420,starSeaLimit+30)
   for(const b of w.near(this))if(abs(b.x-this.x)<b.w*.5+2&&abs(b.z-this.z)<b.d*.5+2&&this.y<b.h+.2&&(!b.clearance||this.y+3.6>b.clearance)){
    if(this.y>b.h-1)this.y=b.h+.2
    else{this.x=prev.x;this.z=prev.z;this.hit(this.speed*.55);this.vx*=-.2;this.vz*=-.2}
   }
   this.grounded=this.y<.6&&!water(this.x,this.z)
   return
  }
  if(mode==='foot'&&this.z>881&&this.z<971&&deckStep(this,prev,dt))return
  if(mode==='foot'&&this.z<611&&this.z>353&&(this.swim>0||this.x>2172)){
   this.swim=decay(this.swim,this.air?0:immersed(this,baths),10.256,dt)
   if(this.swim<.001)this.swim=0
  }
  if(mode==='foot'&&this.z>665&&this.z<887&&this.x>1502){
   if(atRope(prev)&&waterline(prev)>0&&!atRope(this)){
    this.x=prev.x;this.z=prev.z;this.vx=this.vz=0
   }
   this.swim=decay(this.swim,atRope(this)?smooth(-1.2,3.7,waterline(this)):0,9,dt)
   if(this.swim<.001)this.swim=0
  }
  if(mode==='foot'&&this.z>1760){
   if(prev.z>1800)pierEdge(this,prev)
   // Keep swimmers within the buoy line, clear of the shipping channel.
   if(swimmingZone(prev)&&beachDepth(prev)>0&&!swimmingZone(this)){
    this.x=prev.x;this.z=prev.z;this.vx=this.vz=0
   }
   this.swim=decay(this.swim,coastFoot(this),9,dt)
   if(this.swim<.001)this.swim=0
  }
  const nearest=w.road.nearest(this,true)
  if(atQuay(prev))shoreStop(this)
  if(mode==='foot'&&galleryLand(prev.x,prev.z)&&water(this.x,this.z)){
   const d=dist(this,lotus)
   if(d<26.91){
    this.x=lotus.x+(this.x-lotus.x)*26.32/d
    this.z=lotus.z+(this.z-lotus.z)*26.32/d
   }else this.x=clamp(this.x,36.33,49.67)
  }
  const spiral=inGrounds(this)
  if(spiral)protect(this,prev)
  let ground=w.ground(this)
  const baySwim=mode==='foot'&&(this.z>1760&&swimmingZone(this)&&beachDepth(this)>0||atRope(this)&&waterline(this)>0)
  if(baySwim)ground=-1.73-.17*this.swim+.043*sin(this.step*1.5)
  // A collar outside a raised edge keeps the vertical interval intact
  // for collision response on high-speed contacts.
  if(spiral&&this.y>3.02&&ground<.3&&inTower(prev))ground=w.ground(prev,this.y)
  const r=this.radius,edge=nearest.e
  if(edge.kind&&nearest.d>ROAD-r&&nearest.d<ROAD+4&&nearest.t>.005&&nearest.t<.995&&water(this.x,this.z)&&!this.air){
   const nx=(this.x-nearest.p.x)/nearest.d,nz=(this.z-nearest.p.z)/nearest.d
   this.x=nearest.p.x+nx*(ROAD-r-.05);this.z=nearest.p.z+nz*(ROAD-r-.05)
   this.rebound(nx,nz,.1);ground=nearest.y
  }
  if(!baySwim&&!this.air&&!(mode==='foot'&&berth(this.x,this.z))&&water(this.x,this.z)&&nearest.d>ROAD+.1){
   this.drowned=true
   return
  }
  let ramp=false
  if(mode==='car'){
   if(!this.large)for(const q of launchPads){
    if(dist2(this,q)>105)continue
    const dx=this.x-q.x,dz=this.z-q.z
    const d=sin(q.yaw)*dx-cos(q.yaw)*dz
    if(abs(d)<=7&&abs(dx*cos(q.yaw)+dz*sin(q.yaw))<3.15&&cos(this.yaw-q.yaw)>.45){
     ramp=true;ground+=(d+7)*.21;this.pitch=decay(this.pitch,.20,14,dt)
    }
   }
   if(!ramp&&this.onRamp&&this.speed>8){this.air=true;this.vy=this.speed*.225+1.9;this.jumpDistance=0}
   this.onRamp=ramp
   if(!ramp&&!this.air&&nearest.d<=ROAD&&edge.kind){
    const du=1/edge.length
    const slope=(height(edge,clamp(nearest.t+du))-height(edge,clamp(nearest.t-du)))*.5
    this.pitch=decay(this.pitch,slope*cos(this.yaw-edge.yaw),13,dt)
   }
  }
  if(this.air){
   this.vy-=dt*16;this.y+=this.vy*dt;this.jumpDistance+=dt*abs(this.speed)
   if(mode==='car')this.pitch=decay(this.pitch,clamp(this.vy*.024,-.17,.24),5,dt)
   if(this.y<=ground&&(this.vy<=0||inAmber(this))){
    this.air=false;this.vy=0;this.y=ground;this.landed=this.jumpDistance;this.jumpDistance=0
   }
  }else this.y=ground
  if(mode==='car'&&!this.air&&this.z>1206&&nearest.d>ROAD){
   const rise=w.ground(offset(this,this.yaw,1.12))-w.ground(offset(this,this.yaw,-1.12))
   this.pitch=decay(this.pitch,clamp(rise/2.24,-.69,.69),20,dt)
  }
  if(spiral&&mode==='car'&&onHelix(this)&&!this.air)this.pitch=decay(this.pitch,camSlope(this,this.y,this.yaw,1.23),31,dt)
  if(this.bike){
   const extend=this.air&&k.lift<-.43&&this.vy>-10&&this.y-ground>1.43
   this.trick=decay(this.trick,extend?1:0,extend?7.7:14,dt)
  }
  if(!this.air&&nearest.d<8&&!ramp){
   this.lastRoad=this.pose()
   if(nearest.d<7.5&&!this.invuln){
    const dir=cos(this.yaw-nearest.e.yaw)>=0
    this.safe=roadPose(nearest.e,dir?nearest.t:1-nearest.t,dir)
   }
  }
  if(spiral&&!this.air)this.parkingStep(w,prev)
  else this.obstacles(w)
 }
 // The motorcycle can move farther than its own radius each tick. Split
 // the swept path before a rail can be reached from its far side.
 private parkingStep(w:World,prev:P){
  const dx=this.x-prev.x,dz=this.z-prev.z
  const steps=max(1,Math.ceil(hypot(dx,dz)/.276))
  this.x=prev.x;this.z=prev.z
  for(let i=0;i<steps;i++){
   const from={x:this.x,z:this.z}
   this.x+=dx/steps;this.z+=dz/steps
   protect(this,from);this.obstacles(w)
   if(this.y>2.79&&inTower(from)&&!inTower(this)){
    this.x=from.x;this.z=from.z
    this.vx=this.vz=this.speed=this.side=0
    break
   }
  }
  this.y=w.ground(this)
 }
 obstacles(w:World){
  const r=this.radius
  for(const a of (this.bus?bodyOffsets:this.truck?bodyRuns:this.sidecar?[-.25,.25]:this.bicycle?[-.46,.46]:this.bike?[-.603,.603]:this.mode==='car'?[-1.12,1.12]:[0])){
   const p=offset(this,this.yaw,a)
   for(const b of w.near(p)){
    if(b===w.restingEngine&&this.truck)continue
    if(b.h<this.y+.05||b.clearance&&this.y+(this.large?4.48:1.94)<b.clearance)continue
    const dx=p.x-b.x,dz=p.z-b.z
    const overlapX=b.w*.5+r-abs(dx),overlapZ=b.d*.5+r-abs(dz)
    if(overlapX<=0||overlapZ<=0)continue
    const nx=overlapX<overlapZ?Math.sign(dx)||1:0,nz=nx?0:Math.sign(dz)||1
    const d=min(overlapX,overlapZ)+.001
    this.x+=nx*d;this.z+=nz*d;this.rebound(-nx,-nz,.19,a)
   }
  }
 }
 rebound(nx:number,nz:number,bounce:number,axle=0){
  const d=nx*this.vx+nz*this.vz
  if(d<=0)return
  this.vx-=(1+bounce)*d*nx;this.vz-=(1+bounce)*d*nz
  this.hit(d,nx,nz,axle)
 }
}
export function landingPose(w:World,p:P,yaw:number):Pose|undefined{
 for(const s of [1,-1])for(const d of [2.1,3,4,5,6,8])for(const f of [0,-1,1]){
  const q=offset(p,yaw,f,s*d)
  if(inGrounds(p)||inAmber(p)){
   const h=(p as Partial<Pose>).y??w.ground(p),y=w.ground(q,h)
   if(abs(y-h)>.681||w.inside(q,.481,y))continue
   return {...q,yaw,y}
  }
  if(w.canStand(q,.48)&&(!water(q.x,q.z)||w.road.nearest(q,true).d<8.9))return {...q,yaw,y:w.ground(q)}
 }
 return undefined
}
