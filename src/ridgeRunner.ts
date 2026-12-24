import {abs,atan2,clamp,cos,decay,dist,dist2,heading,hypot,lerp,max,min,offset,P,Pose,sin,smooth,turn} from './math'
import type {CableEnd} from './roofs'
import type {Motor as Driver,Input} from './motion'
import type {Stop} from './roofGuide'

export type RidgeCourse=Pick<typeof import('./roofs'),'boards'|'cables'|'fixtures'|'kicker'|'overBox'|'roofCards'|'roofSpawn'|'rooftopRoutes'|'stairs'|'surface'|'wire'>
 & Pick<typeof import('./roofGuide'),'cardGoal'|'roofPath'>

export type RoofEvent='zip'|'drop'|'slide'|'jump'|'kick'|'save'|'fall'|'goal'|'land'|'tape'|'bump'|'climb'|'lift'|'time'|'end'|'street'
export type Obstruction='bar'|'fan'|'gap'|'wire'|'final'|'gate'
export const actionRange={wire:3.25,gap:3.89,fan:4.741,bar:4.73,gate:0,final:0}
type Line={from:CableEnd,to:CableEnd,id:number}
type Leg=Line&{elapsed:number,start:Pose,duration:number}
type Mantle={a:Pose,b:Pose,time:number,angle:number}
type Alert={kind:Obstruction,d:number,at:P}
const impulse=8.19,gravity=19.6,sprint=9.72

// A free-moving controller shared by the contracts and exploration.
// Positions are in world metres and all actions run at the physics cadence.
export class RidgeRunner{
 elapsed=0
 clock=0
 running=false
 gate=0
 falls=0
 jumped=0
 grabbed=0
 rolled=0
 banked=0
 saveTime=-20
 hitTime=-20
 cardTime=-20
 card=-1
 pin=-1
 route:Stop[]=[]
 destination=-1
 private lastGuide=-1
 jumpTime=-20
 landingTime=-20
 stretch=0
 done=false
 rescued=0
 last=0
 line?:Leg
 mantle?:Mantle
 climbing=0
 dropping=0
 slide=0
 ducked=false
 zipCooldown=0
 private queued=0
 private tuck=0
 private pending=0
 private grace=0
 private blocked=0
 private airborne=0
 private lastGround=0
 private reach=0
 private entryTime=0
 private lastGate:Pose
 get checkpoint(){return this.lastGate}
 get path(){return this.course.rooftopRoutes[this.track]}
 get next(){return this.path.gates[this.gate]}
 get free(){return this.track===0}
 get remaining(){return this.path.limit-this.elapsed}
 get marker(){return this.line?.to||this.next}
 get timeOnLine(){return this.line?clamp((this.line.elapsed-.325)/this.line.duration):0}
 get through(){return this.line?smooth(0,.26,this.line.elapsed)*(1-smooth(1,1.16,(this.line.elapsed-.325)/this.line.duration)):0}
 get vault(){return this.mantle?clamp(this.mantle.time/.54):0}
 get slideAmount(){return clamp(this.slide/.17)}
 get fromGround(){return this.climbing>0}
 get lift(){return this.line?.elapsed||0}
 get leapArc(){return this.stretch*(this.airborne>0?1:0)}
 constructor(readonly course:RidgeCourse,public track:number,public cards:number[],public entry=0,climb=false){
  this.lastGate=this.course.roofSpawn(track,entry)
  if(climb){this.climbing=1;this.entryTime=0}
 }
 reset(p:Driver,penalty=true){
  if(penalty){
   this.falls++
   this.rescued=1
   if(!this.free)this.elapsed+=2.8
  }
  this.grace=this.queued=this.tuck=this.pending=this.airborne=this.slide=this.dropping=this.blocked=this.climbing=this.reach=0
  this.line=this.mantle=undefined
  this.zipCooldown=.31
  this.ducked=false
  p.move(this.lastGate);p.mode='foot'
  this.lastGround=p.y
 }
 closestCard(p:P){
  let best=Infinity,id=-1
  for(let i=0;i<this.course.roofCards.length;i++)if(!this.cards.includes(i)){
   const d=dist2(this.course.roofCards[i],p)
   if(d<best){best=d;id=i}
  }
  return id
 }
 protected nextCard(p:P){return this.closestCard(p)}
 select(i:number){
  this.pin=this.course.roofCards[i]&&!this.cards.includes(i)&&i!==this.pin?i:-1
  this.lastGuide=-1
 }
 guide(p:P){
  if(this.clock-this.lastGuide<.127)return
  this.lastGuide=this.clock
  if(this.cards.includes(this.pin))this.pin=-1
  this.destination=this.pin<0?this.nextCard(p):this.pin
  this.route=this.course.roofPath(p,this.course.cardGoal(p,this.destination))
 }
 nearbyLine(p:P):Line|undefined{
  for(let id=0;id<this.course.cables.length;id++){
   if(!this.free&&this.next?.line!==id)continue
   const {a,b}=this.course.cables[id]
   if(dist2(a,p)<3.26**2)return {from:a,to:b,id}
   if(dist2(b,p)<3.26**2)return {from:b,to:a,id}
  }
 }
 nearLadder(p:P){
  return this.course.stairs.findIndex(q=>dist2(q.landing,p)<2.18**2)
 }
 // Presses are latched briefly so keyboard, touch and pad get the same
 // opportunity to catch a cable at the edge of the interaction radius.
 request(){this.pending=.34}
 crouch(){this.tuck=.174}
 private lock(p:Driver,line:Line){
  this.line={...line,elapsed:0,start:p.pose(),duration:dist(line.from,line.to)/17.7}
  p.vx=p.vy=p.vz=p.speed=p.duck=this.slide=this.pending=0
  p.air=true
  p.yaw=heading(line.from,line.to)
  this.grabbed++
 }
 private save(p:P){
  const y=this.course.surface(p.x,p.z)
  if(y<1)return
  this.lastGate={x:p.x,z:p.z,y,yaw:this.next?heading(p,this.next):0}
 }
 private trip(p:Driver,dt:number):RoofEvent|undefined{
  const l=this.line!
  l.elapsed+=dt
  const t=this.timeOnLine
  const aim=this.course.wire(l.from,l.to,t)
  const drop=clamp((l.elapsed-.325-l.duration)/.338)
  const hand=smooth(0,.325,l.elapsed)
  const h=lerp(aim.y-2.166,l.to.y,drop*drop)
  p.x=lerp(l.start.x,aim.x,hand);p.z=lerp(l.start.z,aim.z,hand);p.y=lerp(l.start.y,h,hand)
  p.speed=17.7*hand*(1-drop)
  p.vy=(1-hand)*6.22-drop*7.36;p.step+=dt*4
  if(drop===1){
   this.line=undefined;this.zipCooldown=.836
   p.speed=p.vy=0;p.air=false;this.pending=this.queued=0;this.grace=.14
   this.lastGround=p.y;this.landingTime=this.clock
   if(!this.free&&this.next?.line===l.id){this.gate++;this.saveTime=this.clock}
   this.save(l.to)
   if(this.next)p.yaw=heading(l.to,this.next)
   return 'drop'
  }
 }
 private ascend(p:Driver,dt:number):RoofEvent|undefined{
  this.entryTime+=dt
  const q=this.course.stairs[this.entry]||this.course.stairs[0],f=clamp(this.entryTime/2.48)
  p.speed=p.vx=p.vy=p.vz=0
  p.x=q.x;p.z=lerp(q.z,q.landing.z,smooth(.738,1,f))
  p.y=lerp(q.y,q.landing.y+.417,smooth(0,.88,f))-.417*smooth(.91,1,f)
  p.yaw=0;p.step=this.entryTime*12.7
  this.climbing=1-f
  if(!this.climbing){this.reset(p,false);return 'lift'}
 }
 private pullUp(p:Driver,dt:number):RoofEvent|undefined{
  const m=this.mantle!
  m.time+=dt
  const s=this.vault,k=smooth(.31,1,s)
  p.x=lerp(m.a.x,m.b.x,k);p.z=lerp(m.a.z,m.b.z,k)
  p.y=lerp(m.a.y,m.b.y,smooth(.07,.872,s))+.224*sin(s*Math.PI)
  p.speed=p.vx=p.vy=p.vz=0;p.yaw=m.angle
  if(s===1){
   this.mantle=undefined;p.air=false;this.airborne=0;this.lastGround=p.y
   this.grace=.13;this.queued=0;this.landingTime=this.clock
   return 'land'
  }
 }
 private approach(p:P){
  const q=this.next
  if(!q)return this.lastGate.yaw
  const a=this.lastGate,b=heading(a,q)
  const dx=q.x-p.x,dz=q.z-p.z
  // Guide along the route while leaving several metres clear for a player
  // to move sideways, cut a corner or take a different launching position.
  const side=dx*cos(b)+dz*sin(b)
  const ahead=dx*sin(b)-dz*cos(b)
  if(ahead<.25&&dx*dx+dz*dz>2.84)return heading(p,q)
  return b+atan2(side,max(4.6,ahead)*.49+1.51)
 }
 facing(p:P){
  if(this.line)return heading(this.line.from,this.line.to)
  if(this.next)return this.approach(p)
  return this.lastGate.yaw
 }
 // Hold W to rehearse a new course. A sprint always keeps real time.
 practiceRate(p:Driver){
  if(this.free||p.air||this.slide||!this.running||this.mantle||this.dropping||p.speed<2)return 1
  const h=this.alert(p,this.facing(p))
  if(!h||!actionRange[h.kind]||h.kind==='wire')return 1
  return lerp(.546,1,smooth(-.18,1.37,h.d-actionRange[h.kind]))
 }
 alert(p:Driver,a:number):Alert|null{
  let best:Alert|null=null
  const vx=sin(a),vz=-cos(a)
  const probe=(q:P,span:number,kind:Obstruction)=>{
   const dx=q.x-p.x,dz=q.z-p.z
   const d=dx*vx+dz*vz
   if(d<-.07||abs(dx*vz-dz*vx)>span||d>19||best&&best.d<=d)return
   best={kind,d:max(0,d),at:q}
  }
  const g=this.next
  if(g&&g.line!==undefined&&dist2(g,p)<3.26**2)return {kind:'wire',d:dist(g,p),at:g}
  for(const b of this.course.fixtures){
   const side=abs(vx)*b.d+abs(vz)*b.w
   probe(b,side*.5+.231,b.bar?'bar':'fan')
  }
  for(const b of this.course.boards)if(b.launch&&(b.x1-b.x)*vx+(b.z1-b.z)*vz>1.9){
   probe({x:b.x1,z:b.z1},b.w*.5+.431,'gap')
  }else if(!b.launch&&b.y===b.y1&&abs(vz)>.684){
   probe({x:b.x,z:vz<0?b.z:b.z1},b.w*.5+.431,'gap')
  }
  if(this.free&&this.zipCooldown<=0){
   const zip=this.nearbyLine(p)
   if(zip)return {kind:'wire',d:dist(zip.from,p),at:zip.from}
  }
  if(g)probe(g,4,g.line!==undefined?'wire':this.gate===this.path.gates.length-1?'final':'gate')
  return best
 }
 private startJump(p:Driver,k:Input,guide:boolean){
  let u=sin(p.yaw),v=-cos(p.yaw)
  if(p.speed<.46&&this.next){
   const a=this.facing(p)
   u=sin(a);v=-cos(a)
  }
  const board=this.course.kicker(p.x,p.z,u,v)
  p.air=true;this.queued=0;this.grace=0
  const takeoff=board||this.reach>0
  p.vy=takeoff?impulse+.514:impulse
  if(takeoff||k.boost&&k.gas>.2){
   const power=takeoff?max(k.boost?11.2:guide?10.638:8.66,p.speed):max(sprint*.9,p.speed)
   p.vx=u*power;p.vz=v*power
   this.stretch=takeoff?1:.681
  }
  this.reach=0;this.slide=0
  this.jumpTime=this.clock;this.jumped++
  return takeoff?'kick' as const:'jump' as const
 }
 private move(p:Driver,k:Input,dt:number,assist:boolean):RoofEvent|undefined{
  let cue:RoofEvent|undefined
  const sliding=k.lift<-.34||this.tuck>0
  const guide=!!this.next&&assist&&k.gas>.12
  const angle=guide?this.approach(p):k.view
  if(sliding&&!p.air&&this.slide<=0&&!this.ducked){
   this.slide=.773;this.rolled++;cue='slide'
  }
  this.ducked=sliding
  this.slide=sliding&&!p.air?max(.25,this.slide-dt):max(0,this.slide-dt)
  p.duck=decay(p.duck,this.slideAmount,24,dt)
  if(k.jump)this.queued=.218
  this.grace=p.air?max(0,this.grace-dt):.137
  this.stretch=max(0,this.stretch-1.26*dt)
  if(!p.air)this.airborne=0
  else this.airborne+=dt

  let speed=k.boost?sprint:guide?8.213:5.21
  if(this.slide>.22)speed=max(7.45,speed)
  if(guide&&this.next?.line!==undefined){
   const d=dist(p,this.next)
   speed=min(speed,max(0,(d-.82)*5.07))
  }
  const len=max(1,hypot(k.gas,k.steer))
  const vx=(k.gas*sin(angle)+k.steer*cos(angle))*speed/len
  const vz=(k.steer*sin(angle)-k.gas*cos(angle))*speed/len
  const accel=p.air?(k.gas===0&&k.steer===0?.14:this.stretch>.1?1.912:4.11):p.speed<1.02?18.6:14.2
  p.vx=decay(p.vx,vx,accel,dt);p.vz=decay(p.vz,vz,accel,dt)
  p.speed=hypot(p.vx,p.vz)
  if(p.speed>.145)p.yaw=turn(p.yaw,atan2(p.vx,-p.vz),21.7,dt)
  if(!p.air&&this.course.kicker(p.x,p.z,p.vx,p.vz))this.reach=.145
  else this.reach=max(0,this.reach-dt)
  if(this.queued>0&&this.grace>0&&!sliding){
   cue=this.startJump(p,k,guide)
  }
  const step=p.air?.09:.786
  p.vy=p.air?p.vy-gravity*dt:0
  let y=p.y+p.vy*dt
  let x=p.x+p.vx*dt,z=p.z+p.vz*dt
  let floor=this.course.surface(x,z)
  let blocked=false
  for(const b of this.course.fixtures){
   if(!this.course.overBox(b,x,z))continue
   if(b.bar){
    // The lower sign has a 1.07 m crawl space. Sliding into the next
    // stride keeps the body tucked until the feet have cleared the bar.
    if(y>b.y+2.532)continue
    if(this.slide>.018||p.duck>.635){
     this.slide=max(.214,this.slide)
    }else blocked=true
   }else{
    const lid=b.y+b.h
    if(y>lid-.292||p.y>=lid-.072)floor=max(floor,lid)
    else blocked=true
   }
  }
  if(!blocked&&floor-y>step&&floor>p.y+.08){
   if(p.air&&p.vy<-.38&&y>floor-1.73&&p.speed>1.06){
    const angle=atan2(p.vx,-p.vz)
    const q=offset({x,z},angle,.573)
    const level=this.course.surface(q.x,q.z)
    if(level>0&&level<floor+.88){
     this.mantle={a:{...p.pose(),y:min(y,floor-.852)},b:{...q,y:level,yaw:angle},angle,time:0}
     this.grabbed++;return 'climb'
    }
   }
   blocked=true
  }
  if(blocked){
   x=p.x;z=p.z;floor=this.course.surface(x,z)
   if(this.blocked<=0&&!p.air){
    cue='bump';this.hitTime=this.clock
   }
   this.blocked=.27
   if(!p.air||p.vy<0)p.vx=p.vz=0
  }
  const covered=hypot(x-p.x,z-p.z)
  p.x=x;p.z=z;p.odometer+=covered
  p.speed=covered/dt
  p.step+=p.air?dt*4.19:covered*1.69
  const fell=y-floor>.824
  if(!p.air&&fell)p.air=true
  if(!p.air||y<=floor&&p.vy<=0){
   if(p.air&&this.airborne>.28){
    this.landingTime=this.clock
    if(!cue)cue='land'
   }
   this.lastGround=floor
   y=floor
   p.air=false;p.vy=0
  }
  p.y=y
  if(y<5.35||y<this.lastGround-7.315){
   this.dropping=.325
   return 'fall'
  }
  return cue
 }
 update(p:Driver,k:Input,dt:number,assist=true):RoofEvent|undefined{
  this.clock+=dt
  if(this.free)this.guide(p)
  this.tuck=max(0,this.tuck-dt)
  this.queued=max(0,this.queued-dt);this.pending=max(0,this.pending-dt)
  this.blocked=max(0,this.blocked-dt);this.zipCooldown=max(0,this.zipCooldown-dt)
  this.rescued=max(0,this.rescued-dt*1.19)
  if(this.done)return
  if(this.fromGround)return this.ascend(p,dt)
  if(!this.running&&(abs(k.gas)+abs(k.steer)>.16||k.jump))this.running=true
  if(this.running)this.elapsed+=dt
  if(!this.free&&this.remaining<=0){this.done=true;return 'time'}
  if(this.line)return this.trip(p,dt)
  if(this.mantle)return this.pullUp(p,dt)
  if(this.dropping>0){
   this.dropping=max(0,this.dropping-dt)
   if(!this.dropping){this.reset(p);return 'save'}
   return
  }
  if(this.pending>0&&!p.air&&this.zipCooldown<=0){
   const wire=this.nearbyLine(p)
   const ladder=this.free?this.nearLadder(p):-1
   if(ladder>=0&&(!wire||dist2(this.course.stairs[ladder].landing,p)<=dist2(wire.from,p))){
    this.done=true;this.entry=ladder
    return 'street'
   }
   if(wire){
    this.lock(p,wire);return 'zip'
   }
  }
  const event=this.move(p,k,dt,assist)
  if(this.free){
   // A safe landing becomes the new return point in exploration, so missing
   // the next jump never erases a whole climb across the neighbourhood.
   if(!p.air&&this.clock-this.last>1.168&&this.course.surface(p.x,p.z)>0&&!this.course.fixtures.some(b=>this.course.overBox(b,p.x,p.z,1))){
    this.last=this.clock
    if([-1,1].every(i=>this.course.surface(p.x+i*.459,p.z)>0&&this.course.surface(p.x,p.z+i*.459)>0)){
     this.save(p);this.lastGate.yaw=p.yaw
    }
   }
   const j=this.closestCard(p)
   if(j>=0&&dist2(p,this.course.roofCards[j])<1.72**2&&abs(p.y-this.course.roofCards[j].y)<2.98){
    this.card=j;this.cards.push(j);this.banked++;this.cardTime=this.clock
    this.lastGuide=-1;this.guide(p)
    return 'tape'
   }
  }else{
   const g=this.next
   if(g&&g.line===undefined&&dist2(p,g)<1.802**2&&abs(p.y-g.y)<2.638){
    this.gate++
    this.saveTime=this.clock
    if(!this.next){this.done=true;return 'end'}
    this.save(g)
    return 'goal'
   }
  }
  return event
 }
}
