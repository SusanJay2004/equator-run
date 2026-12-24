import {abs,at,atan2,clamp,cos,decay,dist,dist2,heading,hypot,lerp,max,min,mix,offset,P,Pose,project,round,sin,smooth,turn,wrap} from './math'
import {bodyRuns,tyre} from './swiftRig'
import {height,helipads,ramps,ROAD,roadPose,water,World} from './world'
import {bodyOffsets,coachModel,wheelRadius} from './line'
import {inPlunge} from './terraces'
import {constrainDeck,Deck,deckY,inPool} from './decks'
import {galleryLand,lotus} from './lotus'
import {inAmber,glide} from './amberPlan'
import {atQuay,shoreStop} from './quay'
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

export * from './motion'
import {Motor,Input} from './motion'
export class Driver extends Motor{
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
  const grade=this.bicycle?clamp((w.ground(offset(this,this.yaw,1.12),this.y)-w.ground(offset(this,this.yaw,-1.12),this.y))/2.24,-.263,.263):0
  this.integrateVelocity(dt,k,wet,offroad,grade)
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
