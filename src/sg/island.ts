import {Takeover} from './takeover'
import {slideVehicles,parkedPitch} from './impulse'
import {Mode,CarPose,Input,paint,neutral,cars} from '../motion'
import {P,Pose,dist2,abs,min,max,smooth,sin,cos,wrap,lerp,clamp} from '../math'
import {factory} from '../finish'
import {Atlas} from './atlas'
import {Roadbed} from './roadbed'
import {Network} from './network'
import {StreetEncounter} from './encounter'
import {Footing} from './footing'
import {Pavement} from './pavement'
import {cape,fieldPoint} from './cape'
import {AccessPoint,boundsOf,within} from './access'
import {Ramp,Traveller} from './traveller'
import {atQuay,deckVisit,parkedView} from './baySpace'
import {bend,carGate,levelOf} from '../spiral'
import {Traffic,Body,Commuter,type TrafficPose} from './traffic'
import {guestAt} from './inbetween'
import {Pedestrians} from './pedestrians'
import {Atmosphere} from './climate'
import {Follow} from './follow'

import type {CabinDamage} from './trafficSeats'
export type Parked=CarPose&{mode:Exclude<Mode,'foot'>;durability:number;boost:number;power:number;paintCode?:number;id:number;runningLights?:number;plate?:number;damage?:CabinDamage}
export type Visit={point:P;yaw?:number;y?:number;mode?:Mode;model?:number;onLane?:boolean}
export interface Account{
 model:number;colors:number[];tune:number[];finishes:number[];kit?:number
}
export const demoAccount=()=>({model:0,colors:cars.map(c=>+c.color),tune:cars.map(()=>0),finishes:cars.map(()=>0)})
export const goldenShoe={x:-412.46,z:887.10,yaw:.555}
export const avatarPaint=(n:number)=>parseInt((paint[n]||paint[0]).slice(1),16)
const groundPose=(p:Pose)=>({x:p.x,z:p.z,y:p.y,yaw:p.yaw})
export interface TripResult{message?:string;vehicle?:string;effect?:'enter'|'exit'|'snap'}
/** Geographic state is independent of the renderer, so the same fixed-rate
 * integrator can be exercised with the headless road and traffic tests. */
const channels=['x','y','z','step','stride','axisX','axisF','ankleTurn','driveLean','crossLean','kerb','lean','grade','heave','bank','radioHeight','wheel','pitch','roll','steering','frontWheel','sideWheel','wheelie','duck','swim'] as const
export class Island{
 readonly r:Roadbed
 readonly n:Network
 readonly mesh=new Pavement()
 readonly pavement:Footing
 readonly access:AccessPoint
 readonly traffic:Traffic
 readonly crowd:Pedestrians
 readonly street=new StreetEncounter(this)
 readonly p:Traveller
 readonly follow=new Follow()
 readonly sky=new Atmosphere()
 readonly parked:Parked[]=[]
 readonly ramps:Ramp[]=[]
 readonly others:Body[]=[]
 readonly playerGroup:Body[]=[]
 private parkedId=1
 private gate=0
 private cityTick=0
 private parkedShell=new WeakMap<Parked,Body>()
 private staticCars:Body[]=[]
 private toAvoid:Body[]=[]
 private currentPaint?:number
 private currentId=0
 // Cosmetic identity follows a vehicle when its traffic object is
 // replaced by an independently driven rig and then a parked mesh.
 currentPlate=8191
 currentDamage?:CabinDamage
 readonly input=neutral()
 clock=0
 step=0
 lastTick=1/60
 revision=0
 active=0
 takeover?:Takeover
 door=0
 doorSpace?:readonly Body[]
 boarding=0
 busIndex=-1
 stage?: (visit:P)=>void
 quality=2
 population=1
 trafficScale=.60
 onReset?:(why:string)=>void
 get paintCode(){return this.currentPaint??avatarPaint(this.p.color)}
 constructor(readonly atlas:Atlas,readonly profile:Account=demoAccount()){
  this.r=new Roadbed(atlas)
  this.n=new Network(this.r)
  this.pavement=new Footing(this.r,this.mesh)
  this.access=new AccessPoint(this.n,this.pavement)
  this.traffic=new Traffic(this.n)
  this.crowd=new Pedestrians(this.pavement)
  const home={...goldenShoe,y:this.r.floor(goldenShoe.x,goldenShoe.z)}
  this.p=new Traveller(this.access,home)
  this.applyCar()
  this.p.place(home)
  this.follow.set(home.yaw)
 }

 // A loan car or demonstration should leave the owned vehicle, current
 // paint, parked cars and safe return point intact, including roof levels.
 borrow(){
  const p=this.p
  const point=p.pose(),all=this.parked.slice(),oldId=this.currentId,oldPaint=this.currentPaint,oldPlate=this.currentPlate,oldDamage=this.currentDamage
  const state={...p.car(),mode:p.mode,durability:p.durability,power:p.power,boost:p.boost,safe:p.safe,lastRoad:p.lastRoad}
  const mode=this.follow.mode,yaw=this.follow.yaw
  let used=false
  return ()=>{
   if(used)return
   used=true
   this.currentId=oldId;this.currentPaint=oldPaint;this.currentPlate=oldPlate;this.currentDamage=oldDamage
   this.parked.splice(0,this.parked.length,...all)
   p.mode=state.mode;p.model=state.model;p.place(point)
   Object.assign(p,state)
   this.stage?.(p)
   this.traffic.clear();this.crowd.clear()
   this.sync();this.follow.set(yaw,mode)
  }
 }
 applyCar(model=this.profile.model){
  const p=this.p,db=this.profile
  if(!cars[model])model=0
  p.model=model;p.color=db.colors[model]??cars[model].color;p.power=db.tune[model]||0
  p.finish=db.finishes[model]||0;p.dents=factory();p.durability=p.boost=100
  this.currentPaint=undefined;this.currentId=0;this.currentPlate=8191;this.currentDamage=undefined
 }
 sync(snap=true){
  const p=this.p
  if(snap){this.follow.set(p.yaw);this.revision++}
  this.mesh.update(p)
  this.sky.step(p,0,Date.now(),snap)
  this.rebuild()
 }
 private fieldSupplied=false
 private rebuild(){
  const p=this.p
  if(!this.fieldSupplied&&dist2(p,cape)<1140**2){
   this.fieldSupplied=true
   const supply=(mode:Parked['mode'],x:number,z:number,yaw:number,model:number,paintCode:number)=>{
    const at=fieldPoint(x,z)
    if(dist2(p,at)<14**2||this.parked.some(c=>dist2(c,at)<14**2))return
    this.parked.push({...p.car(),...at,model,yaw,mode,paintCode,y:cape.y+.029,finish:0,
     power:0,boost:100,durability:100,id:this.parkedId++})
   }
   // Both serviceable trainers face the apron. Keep the through taxi
   // lines clear no matter which one was selected at the map.
   supply('plane',83,70,cape.yaw-Math.PI*.5,0,0xd6dfdd)
   supply('plane',79,143,cape.yaw-Math.PI*.5,0,0x557887)
   if(p.mode!=='heli')supply('heli',77,-147,cape.yaw-.401,0,0x394f55)
   supply('car',111,-18,cape.yaw,7,0x4d635b)
   supply('car',120,-18,cape.yaw,4,0x9faaa4)
  }
  this.staticCars.length=0
  for(const c of this.parked)if(dist2(c,p)<478**2){
   let shell=this.parkedShell.get(c)
   if(!shell){
    shell=boundsOf(c,c.model,c.mode)
    if(c.mode==='car'){
     shell.mobile=true;shell.parkedOwner=c
     shell.damage=c.damage??={wounded:0,killed:0,empty:0}
    }
    this.parkedShell.set(c,shell)
   }
   shell.x=c.x;shell.z=c.z;shell.y=c.y;shell.yaw=c.yaw
   if(shell.parkedOwner)shell.pitch=parkedPitch(this.pavement,c)
   this.staticCars.push(shell)
  }
  this.refresh()
 }
 private refresh(){
  this.toAvoid.length=this.playerGroup.length=0
  this.toAvoid.push(...this.staticCars,...this.others)
  for(const a of this.street.medical.calls)if(a.van)this.toAvoid.push(a.van)
  this.playerGroup.push(this.p.body(),...this.toAvoid)
 }
 get blockers():readonly Body[]{return this.toAvoid}
 get trafficNow(){return [...this.toAvoid,...this.traffic.cars]}
 private inView:Body[]=[]
 // Match the transforms sent to the renderer, including the part of a
 // tick between an impact and the next tyre contact. Never move the rig
 // or the physical collision body while placing a camera.
 lensBodies(view:Pose,fraction:number){
  const result=this.inView
  result.length=0
  for(const c of this.toAvoid){
   if(dist2(view,c)>48*48||abs(view.y-c.y)>39)continue
   if(c.parkedOwner&&c.slide){
    const v=this.sampleParked(c.parkedOwner as Parked,fraction)
    result.push({...c,...v,pitch:parkedPitch(this.pavement,v)})
   }else if('id' in c&&'wheel' in c)result.push(guestAt(c as TrafficPose,this.clock,fraction))
   else result.push(c)
  }
  for(const c of this.traffic.cars)if(dist2(view,c)<=48*48&&abs(view.y-c.y)<=39)result.push(c.samplePose(fraction))
  return result
 }
 // Resolve a destination after the block's actual geometry is resident.
 // Fast travel and saved poses both use this. Do not import old x/z pairs.
 visit(v:Visit){
  const {p}=this
  const q=v.point,mode=v.mode||'car',yaw=v.yaw??0
  if(!within(q))return false
  const model=v.model??this.profile.model
  if(!cars[model])return false
  this.stage?.(q)
  let spot:Pose|undefined
  if(mode==='car'){
   if(!v.onLane){
    const candidate={x:q.x,z:q.z,yaw,y:v.y??this.pavement.at(q.x,q.z)}
    if(this.access.clear(candidate,model))spot=candidate
   }
   spot??=this.access.lane(q,{heading:v.yaw,model,radius:1750})
  }else if(mode==='foot'){
   spot=this.access.plaza(q,yaw,v.y,28)
  }else if(mode==='boat'){
   if(this.pavement.wet(q.x,q.z,-1.37,true))spot={x:q.x,z:q.z,y:-1.349,yaw}
  }else{
   spot={x:q.x,z:q.z,y:v.y??max(this.pavement.at(q.x,q.z)+.251,2.42),yaw}
  }
  if(!spot){this.stage?.(p);return false}
  if(dist2(spot,q)>42**2){
   this.stage?.(spot)
   if(mode==='car'&&!this.access.clear(spot,model)){
    const b=this.access.lane(spot,{heading:spot.yaw,model})
    if(!b){this.stage?.(p);return false}
    spot=b
   }
  }
  this.cancelTakeover()
  this.parked.length=0
  this.fieldSupplied=false
  this.street.clear()
  this.crowd.clear();this.traffic.clear()
  this.applyCar(model);p.mode=mode;p.place(spot)
  if(mode==='car')p.lastRoad=p.pose()
  if(p.flying){
   const surface=this.pavement.at(p.x,p.z,p.y,.25,4)
   p.grounded=p.y<=surface+.12&&!this.pavement.wet(p.x,p.z,p.y)
   p.radioHeight=p.grounded?0:Math.max(.05,p.y-surface)
   if(mode==='plane'&&!p.grounded){
    p.speed=107;p.vx=Math.sin(p.yaw)*p.speed;p.vz=-Math.cos(p.yaw)*p.speed;p.rpm=.71
   }
  }
  this.sync()
  return true
 }
 private take(z:Parked){
  const p=this.p
  p.mode=z.mode;p.model=z.model;p.color=z.color;p.power=z.power
  this.currentPaint=z.paintCode;this.currentId=z.id;this.currentPlate=z.plate??-z.id;this.currentDamage=z.damage
  p.place(groundPose(z))
  p.durability=z.durability;p.boost=z.boost;p.finish=z.finish||0
  p.dents=z.dents?[...z.dents]:factory()
  this.sync(false);this.follow.set(p.yaw)
 }
 nearest(){
  const p=this.p
  const range=(c:Pose,h:number,w:number)=>{
   const x=p.x-c.x,z=p.z-c.z
   const ax=max(0,abs(sin(c.yaw)*x-cos(c.yaw)*z)-h)
   const az=max(0,abs(cos(c.yaw)*x+sin(c.yaw)*z)-w)
   return Math.hypot(ax,az)
  }
  const reachable=(c:Pose)=>{
   // Check at handle and shoulder height so a closed pane or a wall
   // cannot be crossed by selecting a car on the other side.
   for(const height of [1.12,.838]){
    const a={x:p.x,y:p.y+height,z:p.z},b={x:c.x,y:c.y+height,z:c.z}
    if(this.mesh.trace(a,b,.037)>=Math.hypot(a.x-b.x,a.y-b.y,a.z-b.z)-.023)return true
   }
   return false
  }
  let best=2.914,ride:Commuter|Parked|undefined
  for(const c of this.parked){
   if(abs(p.y-c.y)>(c.mode==='boat'?3.41:1.8))continue
   const b=boundsOf(c,c.model,c.mode)
   const d=range(b,b.half,b.width)*(c.mode==='boat'?.382:1)
   if(d<best&&reachable(c)){best=d;ride=c}
  }
  for(const c of this.traffic.cars){
   if(c.held||Math.abs(c.speed)>4.85||(c.damage&&c.damage.wounded&~c.damage.empty)||c.slide&&Math.hypot(c.slide.x,c.slide.z)>3.69||c.model===8||abs(p.y-c.y)>1.56)continue
   const d=range(c,c.half,c.width)
   if(d<best&&reachable(c)){best=d;ride=c}
  }
  return ride
 }
 cancelTakeover(){
  const a=this.takeover
  if(!a)return
  a.release(this,false)
  this.takeover=undefined
  this.crowd.kerb=this.doorSpace
 }
 private accept(c:Commuter){
  const v=c.model
  this.traffic.cars.splice(this.traffic.cars.indexOf(c),1)
  this.take({...groundPose(c),id:this.parkedId++,plate:c.id,damage:c.damage,mode:'car',model:v,color:cars[v].color,
   paintCode:c.color,durability:100,power:0,boost:100})
  this.p.wheel=c.wheel;this.p.steering=c.steering
 }
 toggle():TripResult{
  if(this.takeover)return {}
  const p=this.p
  if(p.mode==='foot'){
   const c=this.nearest()
   if(p.air||!c)return {message:'到车门边按 F，也可以按 R 叫车'}
   if('mode' in c){
    this.parked.splice(this.parked.indexOf(c),1)
    this.take(c)
    return {message:p.flying?'已登机':'已上车',vehicle:p.name,effect:'enter'}
   }
   if(c.damage&&c.damage.empty&1){
    this.accept(c)
    return {message:'已上车',vehicle:p.name,effect:'enter'}
   }
   if(p.roof||p.swim>.14)return {message:'站到车旁再按 F'}
   const a=Takeover.plan(this,c)
   if(!a)return {message:'主驾旁没有空位，等车挪开再试'}
   this.takeover=a
   this.street.hands.clear()
   p.crouch=false
   return {}
  }
  if(p.flying&&!p.grounded)return {message:'先找一块空地降落'}
  if(p.kmh>35||p.air)return {message:'减到 35 km/h 以下再下车'}
  const to=this.access.exit(p.body(),this.street.landingSpace(),p.mode==='boat')
  if(!to)return {message:p.mode==='boat'?'靠近码头再上岸':'两边都被挡住了，往前开一点'}
  if(this.parked.length>12)this.parked.shift()
  this.parked.push({...p.car(),mode:p.mode,paintCode:this.currentPaint,boost:p.boost,
   power:p.power,durability:p.durability,id:this.currentId||this.parkedId++,plate:this.currentPlate,damage:this.currentDamage})
  this.currentDamage=undefined
  p.mode='foot';p.place(to);p.durability=100
  this.sync(false);this.follow.set(p.yaw)
  return {message:'已下车',effect:'exit'}
 }
 recall(model=this.profile.model):TripResult{
  const p=this.p
  if((p.mode==='foot'||p.mode==='car')&&deckVisit(p)){
   const q=atQuay(carGate(levelOf(p.y)))
   if(this.access.clear(q,model)&&this.visit({point:q,model,mode:'car',y:q.y,yaw:q.yaw}))return {message:'本层交车',vehicle:p.name,effect:'snap'}
  }
  let spot=this.access.lane(p,{heading:p.yaw,model,radius:1584,traffic:this.traffic.cars})
  if(!spot&&within(p.lastRoad)&&this.access.clear(p.lastRoad,model))spot=p.lastRoad
  spot??=this.access.lane(goldenShoe,{heading:goldenShoe.yaw,model})
  if(!spot)return {message:'附近找不到可用车道'}
  const success=this.visit({point:spot,y:spot.y,yaw:spot.yaw,mode:'car',model})
  return success?{message:'座驾已就位',vehicle:p.name,effect:'snap'}:{message:'附近没有安全车位'}
 }
 private reset(why:string){
  const p=this.p
  const safe=p.safe
  const mode=p.mode
  if(mode==='car'&&within(safe)&&this.access.clear(safe,p.model)){
   this.visit({point:safe,y:safe.y,yaw:safe.yaw,mode,model:p.model})
  }else if(this.recall().effect!=='snap')this.visit({point:goldenShoe,yaw:goldenShoe.yaw,onLane:true})
  this.onReset?.(why)
 }
 private previous?:Traveller
 private view?:Traveller
 private remember(){
  const live=this.p,old=this.previous??=Object.create(live) as Traveller
  old.mode=live.mode;old.model=live.model;old.yaw=live.yaw
  for(const key of channels)old[key]=live[key]
 }
 sampleDriver(fraction=1):Traveller{
  const p=this.p,a=this.previous
  if(!a||a.model!==p.model||a.mode!==p.mode||fraction>=1||dist2(a,p)>16||abs(a.y-p.y)>2.31)return p
  const v=this.view??=Object.create(p) as Traveller,t=clamp(fraction)
  for(const key of channels)v[key]=lerp(a[key],p[key],t)
  v.yaw=p.mode==='foot'?p.yaw:a.yaw+wrap(p.yaw-a.yaw)*t
  return v
 }
 sampleParked(v:Parked,fraction=1){
  const b=this.parkedShell.get(v),m=b?.rolling
  if(!b||!m||!b.slide)return {x:v.x,y:v.y,z:v.z,yaw:v.yaw,wheel:m?.wheel??0,speed:0}
  const a=m.from,t=clamp(fraction)
  return {x:lerp(a.x,v.x,t),y:lerp(a.y,v.y,t),z:lerp(a.z,v.z,t),
   yaw:a.yaw+wrap(v.yaw-a.yaw)*t,wheel:m.wheel-m.turn*(1-t),speed:b.speed}
 }
 private flow(dt:number,people:number,control?:Input){
  const p=this.p,t=this.clock,q=this.quality
  const day=smooth(4,8,this.sky.hour)*(1-smooth(20,23.98,this.sky.hour))
  const rush=1-.228*(1-day)
  const count=this.population*(.387+.613*day)
  this.refresh()
  const space=this.takeover?.space??this.doorSpace
  this.crowd.kerb=space
  const group=space?[...this.playerGroup,...space]:this.playerGroup
  const protectedSpace=this.street.medical.protectedSpace
  const blocks=[...group,...this.crowd.obstacles,...protectedSpace]
  const ride=p.roof
  const saved=ride?{x:ride.x,z:ride.z,y:ride.y,yaw:ride.yaw}:undefined
  this.traffic.update(dt,t,p,blocks,q,this.trafficScale*rush)
  slideVehicles(dt,this.pavement,this.traffic.cars,this.playerGroup,ride)
  if(ride&&saved)p.carryOn(ride,saved)
  // A collision transfers speed at the point of contact. Integrate
  // the recipient on the next tick, alongside the player's new speed.
  if(control){
   const k=p.mode==='car'&&deckVisit(p)?bend(parkedView(p),control):control
   p.travel(k,this.sky.wet,dt,this.trafficNow,this.ramps)
   if(p.drowned||p.durability<=0||!within(p)){
    this.reset(p.drowned?'车辆落水，已返回安全车道':'已返回安全车道')
   }
   group[0]=this.playerGroup[0]=p.body()
  }
  if(people)this.crowd.update(people,t,p,[...group,...protectedSpace,...this.traffic.cars],q,this.sky.rain,count)
 }
 populate(){this.previous=undefined;this.flow(1/60,1/60)}
 advance(control:Input,dt:number,drive=true,street=drive){
  const p=this.p
  // Start a stride with the rear shoe already loaded. Do not resume
  // an arbitrary mid-swing phase left over from the last stop or car.
  if(drive&&p.mode==='foot'&&!p.air&&p.swim<.04&&p.speed<.018&&p.stride<.018){
   const reverse=control.gas<0
   const left=(this.active===1||this.active===2)!==reverse
   p.step=Math.PI*((left?1:0)+.522)
  }
  if(drive)this.remember()
  else this.previous=undefined
  this.lastTick=dt;this.clock+=dt;this.step++
  this.gate+=dt;this.cityTick+=dt
  if(this.gate>.799){this.gate=0;this.rebuild()}
  // Side-by-side traffic shares the player's fixed tick. Decisions
  // for pedestrians can remain at 30 Hz without judder in car motion.
  const people=this.cityTick>=1/30-.00001?min(this.cityTick,.05):0
  const a=this.takeover
  const status=drive&&a?a.tick(this,dt):undefined
  this.flow(dt,people,drive&&!a?control:undefined)
  if(people)this.cityTick=0
  this.street.step(dt,a?undefined:this.previous,street&&drive&&!a,a?undefined:control)
  if(a&&status==='complete'){
   a.release(this,true)
   this.takeover=undefined
   this.crowd.kerb=this.doorSpace
   this.accept(a.car)
   this.previous=undefined
  }else if(status==='abort')this.cancelTakeover()
 }
}
