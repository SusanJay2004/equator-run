import {abs,clamp,dist,hypot,lerp,max,min,offset,round,sin,smooth,wrap,type Pose} from './math'
import {BasketRig,WaterLine,acrossWall,offWall,onWall,hinge,moveTo,gap,
 type Aim,type Spray,type XYZ,type Stream} from './swiftRig'
import {calls,dockPoint,closePivot,rankFor,type Call} from './alarms'
import {DispatchGuide,readyEngine} from './dispatchGuide'
import {swift} from './firePlot'
import {neutral,type Motor as Driver,type Input} from './motion'
import type {World} from './world'

export type DispatchStage='drive'|'park'|'set'|'wash'|'lift'|'board'|'down'|'street'|'fold'|'done'
export type HeatSpot=Aim&{size:number;heat:number;wet:number;out:number}
export type DispatchFX='lift'|'lock'|'alarm'|'cold'|'valve'|'board'|'home'|'cat'|'low'|'turn'|'ready'|'line'|'rescue'
export type ShiftBook={scores:number[];fast:number[];cleared:number[];paint:number}
export const routeCount=calls.length
export const validShift=(n:number)=>Number.isInteger(n)&&n>=0&&n<routeCount*2
export const liveries=['海峡红','深海蓝','香槟金']
export const requireStars=[0,6,15]
export function badges(book:ShiftBook){return book.scores.reduce((s,n)=>s+rankFor(n),0)}
export function readShift(raw?:Partial<ShiftBook>|null):ShiftBook{
 const list=(q:unknown,hi:number)=>Array.from({length:2*routeCount},(_,i)=>{
  const n=Array.isArray(q)?q[i]:0
  return Number.isInteger(n)&&n>0?min(n,hi):0
 })
 const scores=list(raw?.scores,100),fast=list(raw?.fast,3_600_000),cleared=list(raw?.cleared,99999)
 const book={scores,fast,cleared,paint:0},paint=raw?.paint
 if(typeof paint==='number'&&Number.isInteger(paint)&&badges(book)>=requireStars[paint])book.paint=paint
 return book
}
export type ServiceCard={
 id:number;time:number;score:number;stars:number;best:number;newBest:boolean;money:number
 bumps:number;resets:number;waste:number;success:number;quickest:boolean;gain:number
}
export const boardTime=1.52,leaveTime=1.636,parkingTime=1.36
export const windowGap=.434
const park=(p:Driver)=>{p.speed=p.side=p.vx=p.vy=p.vz=p.pitch=p.roll=p.steering=p.impact=0;p.siren=false}
const held=(k:Input)=>!!(k.brake||k.fire||k.jump)
export class FireShift{
 call:Call
 guide:DispatchGuide
 rig=new BasketRig(swift)
 water=new WaterLine()
 radio:DispatchFX[]=[]
 spots:HeatSpot[]=[]
 stage:DispatchStage='drive'
 age=0
 elapsed=0
 clock=0
 driveTime=0
 camera=0
 cursor:Aim={u:0,y:8}
 stream?:Stream
 aimMode=false
 aimHold=false
 primed=false
 cooled=0
 saved=0
 approach=0
 bumps=0
 over=0
 onTarget=0
 total=0
 cleanDrive=true
 private start:Pose=swift
 private neutralAxes=false
 private neutralHand=false
 private lastBump=-10
 private near=0
 private spent=false
 private nozzleGoal:XYZ
 private landing:XYZ
 private climbGoal:XYZ
 private still=0
 constructor(public track:number,public paint=0,incident?:Call){
  if(!validShift(track))throw RangeError('dispatch')
  const c=this.call=incident??calls[track%routeCount]
  this.guide=new DispatchGuide(c)
  this.spots=c.heat.map(a=>({...a,heat:1,wet:0,out:-1}))
  const pivot=hinge(c.truck)
  const height=c.heat.reduce((y,q)=>y+q.y,0)/c.heat.length
  this.nozzleGoal=onWall(c.wall,{u:0,y:height-1.284},offWall(c.wall,pivot)*.578)
  this.landing={...offset(pivot,c.wall.yaw+Math.PI,8.59,.548),y:c.truck.y+.549}
  this.climbGoal=this.nozzleGoal
  this.cursor.y=height
 }
 get storm(){return this.track>=routeCount}
 get par(){return this.call.par+(this.storm?3:0)}
 get driving(){return this.stage==='drive'}
 get working(){return this.stage==='wash'||this.stage==='lift'}
 get ready(){return this.stage==='done'}
 get focus(){return this.call.seats[min(this.saved,this.call.seats.length-1)]}
 get target(){return this.stage==='lift'?onWall(this.call.wall,dockPoint(this.focus),closePivot):
  onWall(this.call.wall,this.cursor,windowGap)}
 get mark(){return onWall(this.call.wall,this.cursor,this.stage==='wash'?windowGap:closePivot)}
 get floor(){return this.rig.floor(this.call.truck)}
 get steps(){return this.saved+this.cooled}
 get currentHeat(){return this.spots.reduce((s,q)=>s+q.heat,0)}
 get seatGap(){return gap(this.floor,onWall(this.call.wall,dockPoint(this.focus),closePivot))}
 get onLift(){return this.stage==='board'||this.stage==='down'||this.stage==='street'}
 get gate(){return this.stage==='board'?smooth(0,.237,this.age)*(1-smooth(1.184,boardTime,this.age)):
  this.stage==='street'?smooth(0,.247,this.age)*(1-smooth(1.27,leaveTime,this.age)):0}
 get door(){return this.landing}
 get breeze(){return this.call.wind*(1+.166*sin(this.clock*.6))*(this.storm?1.483:1)}
 get telemetry(){return this.total>.1?clamp(this.onTarget/this.total):1}
 get rest(){return this.still}
 get highlight(){
  let best=this.storm?1.046:1.655,k=-1
  for(const [i,q] of this.spots.entries())if(q.heat>0){
   const d=hypot(q.u-this.cursor.u,q.y-this.cursor.y)
   if(d<best){best=d;k=i}
  }
  return k
 }
 get aligned(){const q=dockPoint(this.focus);return hypot(q.u-this.cursor.u,q.y-this.cursor.y)<(this.storm?.386:.688)}
 run(p:Driver){readyEngine(p);this.radio.push('alarm')}
 reset(p:Driver,w:World){
  if(this.driving){
   this.guide.reset(p,w)
   this.rig.reset(p);this.cleanDrive=false
   return true
  }
  if(this.working){this.aimHold=false;this.aimMode=false;this.seek()}
  return false
 }
 changeView(){this.camera=(this.camera+1)%3}
 togglePilot(p:Driver){
  if(this.driving){
   this.guide.assisted=!this.guide.assisted
   if(this.guide.assisted){this.guide.moving=true;this.guide.siren=p.siren=true}
  }else this.aimMode=!this.aimMode
 }
 toggleSiren(p:Driver){
  if(this.driving){p.siren=this.guide.siren=!this.guide.siren;this.radio.push('turn')}
 }
 use(p:Driver){
  if(this.driving){
   if(this.guide.ready(p))this.latch(p)
   else if(!this.guide.moving)this.guide.moving=true
  }else if(this.working){
   this.aimHold=!this.aimHold;this.neutralHand=true
  }
 }
 cancelAim(){
  this.aimHold=false
  this.primed=false
  this.neutralAxes=false;this.neutralHand=false
 }
 steer(p:Driver,k:Input,dt:number){
  if(!this.driving)return neutral()
  return this.guide.controls(p,k,dt)
 }
 private change(stage:DispatchStage){
  this.stage=stage;this.age=this.still=this.near=0
  this.cancelAim()
 }
 private latch(p:Driver){
  this.start=p.pose()
  this.driveTime=this.elapsed
  this.camera=0;park(p);this.change('park')
  this.radio.push('lock')
 }
 point(u:number,y:number){
  if(!this.working)return
  const bound=this.call.width*.5+.39
  this.cursor.u=clamp(u,-bound,bound)
  this.cursor.y=clamp(y,4.645,this.call.top-.756)
  this.still=0
 }
 seek(){
  if(this.stage==='wash'){
   const i=this.highlight
   for(let n=1;n<=this.spots.length;n++){
    const j=(i+n)%this.spots.length,q=this.spots[j]
    if(q.heat>0){this.point(q.u,q.y);this.radio.push('lock');return}
   }
  }else if(this.stage==='lift'){
   const q=dockPoint(this.focus)
   this.point(q.u,q.y);this.radio.push('lock')
  }
 }
 private work(k:Input,dt:number){
  const x=k.steer,y=k.gas
  if(!held(k))this.neutralHand=true
  if(abs(x)+abs(y)<.107)this.neutralAxes=true
  this.still+=dt
  if(this.neutralAxes&&(x||y)){
   const speed=(k.boost?2.63:this.aimMode?5.08:8.827)*dt/max(1,hypot(x,y))
   this.point(this.cursor.u+x*speed,this.cursor.y+y*speed)
  }
  this.primed=this.aimHold||this.neutralHand&&held(k)
 }
 private applyWater=(q:Spray,amount:number)=>{
  if(this.stage!=='wash')return
  const x=acrossWall(this.call.wall,q.end),y=q.end.y-this.call.wall.y
  let connected=false
  for(const a of this.spots){
   const d=hypot(x-a.u,y-a.y)
   const contact=1-smooth(this.storm?.524:.914,this.storm?1.56:2.14,d)
   if(!contact||a.heat<=0)continue
   connected=true
   a.wet=1
   a.heat=max(0,a.heat-amount*contact*(this.storm?.728:1.033)/a.size)
   if(a.heat===0){
    a.out=this.clock;this.cooled++
    this.radio.push('cold')
   }
  }
  this.total+=amount
  if(connected)this.onTarget+=amount
 }
 private thermal(dt:number){
  const s=this.storm
  for(let j=0;j<this.spots.length;j++){
   const q=this.spots[j]
   q.wet=max(0,q.wet-dt*(s?1.206:.75))
   // A blackened window stays cold. Leaving a flame half quenched
   // exposes it to the next gust from a neighbouring window.
   if(s&&this.stage==='wash'&&q.heat>0&&q.heat<1&&!q.wet){
    let gain=.037
    for(let i=0;i<this.spots.length;i++){
     const p=this.spots[i]
     if(i!==j&&p.heat>.18&&hypot(p.u-q.u,p.y-q.y)<6.4)gain+=p.heat*.032
    }
    q.heat=min(1,q.heat+dt*gain*(1+.51*sin(this.clock*1.933-j)))
   }
  }
 }
 private extend(){
  this.change('lift');this.radio.push('lift')
  this.approach=0
  this.rig.pan=this.rig.tilt=0
  this.cursor={u:0,y:this.nozzleGoal.y-this.call.wall.y+1.22}
 }
 private reach(p:Driver,dt:number){
  const {wall}=this.call,q=dockPoint(this.focus)
  const closing=this.primed&&this.aligned
  this.approach=moveTo(this.approach,closing?1:0,dt*(closing?.858:1.633))
  const u=lerp(this.cursor.u,q.u,this.approach)
  const y=lerp(this.cursor.y,q.y,this.approach)
  const stand=closePivot+3.958*(1-smooth(0,1,this.approach))
  this.climbGoal=onWall(wall,{u,y},stand)
  this.rig.follow(p,wall,this.climbGoal,dt)
  this.near=closing&&this.seatGap<.154?this.near+dt:0
  if(this.near>.218){
   this.change('board')
   this.radio.push(this.focus.skin===1?'cat':'board')
  }
 }
 update(p:Driver,k:Input,dt:number){
  const rig=this.rig,c=this.call,g=this.guide
  this.age+=dt;this.clock+=dt
  if((!this.driving||g.moving)&&this.stage!=='fold'&&!this.ready)this.elapsed+=dt
  this.thermal(dt)
  if(this.driving){
   if(p.impact>3.6&&this.clock-this.lastBump>.88){
    this.bumps++;this.lastBump=this.clock
   }
   rig.yaw=p.yaw
   if(!g.assisted)this.cleanDrive=false
   if(g.autoPark(p))this.latch(p)
   return
  }
  if(this.stage==='park'){
   const q=this.start,f=smooth(0,parkingTime,this.age)
   const x=lerp(q.x,c.truck.x,f),z=lerp(q.z,c.truck.z,f)
   p.wheel+=dist(p,{x,z})/.563
   p.x=x;p.z=z;p.y=lerp(q.y,c.truck.y,f)
   p.yaw=q.yaw+wrap(c.truck.yaw-q.yaw)*f
   rig.yaw=p.yaw
   if(this.age>=parkingTime){
    p.move(c.truck);rig.reset(p)
    this.change('set');this.radio.push('line')
   }
   return
  }
  if(this.working)this.work(k,dt)
  const pump=this.stage==='wash'&&this.primed
  const prev=rig.overload
  rig.pump(dt,pump)
  if(rig.overload&&!prev){this.over++;this.radio.push('low')}
  if(prev&&!rig.overload)this.radio.push('ready')
  const deploying=this.stage==='set'
  if(deploying){
   if(rig.deploy(dt)&&rig.follow(p,c.wall,this.nozzleGoal,dt)){
    this.change('wash');this.radio.push('valve')
    if(!this.storm)this.seek()
   }
  }
  if(this.stage==='wash'){
   if(!deploying)rig.follow(p,c.wall,this.nozzleGoal,dt)
   this.stream=rig.aim(p,this.mark,this.breeze)
  }else this.stream=undefined
  this.water.advance(dt,this.stream,rig.flow,this.applyWater)
  if(this.stage==='wash'){
   if(this.cooled===this.spots.length)this.extend()
  }else if(this.stage==='lift'){
   this.reach(p,dt)
  }else if(this.stage==='board'){
   rig.follow(p,c.wall,this.climbGoal,dt)
   if(this.age>=boardTime)this.change('down')
  }else if(this.stage==='down'){
   if(rig.follow(p,c.wall,this.landing,dt)){
    this.change('street');this.radio.push('home')
   }
  }else if(this.stage==='street'){
   rig.follow(p,c.wall,this.landing,dt)
   if(this.age>=leaveTime){
    this.saved++
    if(this.saved===c.seats.length){
     this.change('fold');this.radio.push('rescue')
    }else this.extend()
   }
  }else if(this.stage==='fold'){
   if(rig.pack(p,dt))this.change('done')
  }
 }
 result(book:ShiftBook):ServiceCard|undefined{
  if(this.spent||!this.ready)return
  this.spent=true
  const id=this.track,prev=book.scores[id]
  const waste=round(100*(1-this.telemetry))
  const time=round(this.elapsed*1000)
  const resets=this.guide.recoveries,bumps=this.bumps
  // Credit normal cut-off latency. Water already airborne on a change
  // of aim continues along the old trajectory until it meets the wall.
  const lost=max(0,waste-29)*.34+this.over*1.45+bumps*3.129+resets*7.765
  const score=clamp(round(100-lost-max(0,this.elapsed-this.par)*.513),35,100)
  const best=max(score,prev),stars=rankFor(score),gain=rankFor(best)-rankFor(prev)
  const money=(prev?0:215+this.call.id*74+(this.storm?253:0))+(best-prev)*(this.storm?5:3)+gain*110
  const quickest=!book.fast[id]||time<book.fast[id]
  book.scores[id]=best;book.cleared[id]=min(99999,book.cleared[id]+1)
  if(quickest)book.fast[id]=time
  return {id,time,score,stars,best,newBest:best>prev,quickest,money,bumps,resets,waste,success:this.saved,gain}
 }
}
