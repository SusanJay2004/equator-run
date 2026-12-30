import {bearing,stepRate,jumpLead} from './stride'
import {swimRate} from './crawl'
import {Bumper} from './bumper'
import {alongside} from './roadstead'
import {Pose,P,abs,atan2,clamp,cos,decay,dist,hypot,max,min,offset,sin,smooth,wrap} from '../math'
import {Motor,Input} from '../motion'
import {limits,inShape,containsXY,Street} from './atlas'
import {ride} from './goldenMile'
import {Footing} from './footing'
import {AccessPoint,boundsOf,envelope,currentStreet} from './access'
import {Body} from './traffic'
import {skyContact} from './skyPath'
import {poolLevel} from './venues/basin'
import {motorRoof,deckContact,onPlinth,southBlock} from './baySpace'
import {padHeight} from './port'
import {seaLevel} from './ground'
import {openSites} from './interiors'

import {separation,transmit,roofLevel,rollingSpeed} from './impulse'
export {separation} from './impulse'

export interface Ramp extends Pose{half:number;width:number;rise:number}
export class Traveller extends Motor{
 grade=0;bank=0;heave=0;lean=0;stopping=0;stride=0
 radioHeight=0
 kerb=0;driveLean=0;crossLean=0
 axisX=0;axisF=1;ankleTurn=0;jumpSide=0;touchSpeed=0
 offroad=false
 roof?:Body
 lane?:Street
 timeSafe=0
 constructor(readonly access:AccessPoint,p:Pose){super(p)}
 get terrain(){return this.access.floor}
 place(p:Pose){
  this.roof=undefined
  this.move(p)
  this.kerb=this.driveLean=this.crossLean=0
  this.axisX=0;this.axisF=1;this.ankleTurn=this.jumpSide=this.touchSpeed=0
  this.radioHeight=0
  this.grade=this.bank=this.heave=this.stride=this.lean=this.stopping=this.timeSafe=0
  this.safe=this.pose()
  this.classify()
  if(this.mode==='car')this.suspend(this.terrain,1)
 }
 body(){return boundsOf(this,this.model,this.mode,this.speed)}
 private classify(){
  const q=currentStreet(this.terrain.r,this)
  this.lane=q.road
  this.offroad=q.offroad&&!onPlinth(this.x,this.z)
 }
 private suspend(f:Footing,dt:number){
  const dx=sin(this.yaw),dz=-cos(this.yaw)
  const span=this.large?3.03:this.bicycle?.543:this.bike||this.sidecar?.746:1.381
  const track=this.large?1.063:this.bicycle||this.bike?.048:this.sidecar?.651:.826
  const under=(a:number,b:number)=>{
   const x=this.x+dx*a-dz*b,z=this.z+dz*a+dx*b
   const h=f.at(x,z,this.y,.246+.166*abs(a),1.562)
   return clamp(h-this.y,-.206-.162*abs(a),.208+.162*abs(a))
  }
  const fl=under(span,-track),fr=under(span,track)
  const bl=under(-span,-track),br=under(-span,track)
  const axial=atan2(fl+fr-bl-br,4*span)
  const transverse=atan2(fr+br-fl-bl,4*track)
  const rate=min(56,25+abs(this.speed)*.884)
  this.grade=decay(this.grade,clamp(axial,-.358,.358),rate,dt)
  this.bank=decay(this.bank,clamp(transverse,-.147,.147),rate,dt)
  this.heave=decay(this.heave,clamp((fl+fr+bl+br)*.253,-.067,.152),rate,dt)
 }
 private bumper=new Bumper()
 private walls(f:Footing,half:number,width:number,top:number){
  const mesh=f.mesh
  if(!mesh)return
  const car=this.mode==='car',ped=this.mode==='foot',marine=this.mode==='boat'
  const s=sin(this.yaw),c=cos(this.yaw)
  if(car){
   const hull=this.bumper
   for(let pass=0;pass<3;pass++){
    hull.set(this,half,width,this.grade,this.bank)
    mesh.bump(this.x,this.y,this.z,width,.316,top,false,hull)
    if(hull.push<=.0001)break
    const k=hull.push+.0004
    this.x+=hull.x*k;this.z+=hull.z*k
    const v=-hull.x*this.vx-hull.z*this.vz
    this.rebound(-hull.x,-hull.z,v<6?0:.18,hull.axle)
    if(!pass&&abs(hull.axle)>.23&&v>6){
     this.yaw=wrap(this.yaw+.046*(hull.x*c+hull.z*s)*Math.sign(hull.axle)*clamp(v/31))
    }
   }
   return
  }
  const extent=max(0,half-width)
  const pieces=extent>0?max(2,Math.ceil(extent*2/(width*1.412))):0
  for(let pass=0;pass<2;pass++){
   let any=false
   for(let i=0;i<=pieces;i++){
    const u=pieces?extent*(1-2*i/pieces):0
    const y=this.y
    const x=this.x+u*s,z=this.z-u*c
    const bottom=ped?.346:marine?-.41:this.mode==='heli'?.271:.254
    const hit=mesh.bump(x,y,z,width,bottom,top,ped)
    if(hit.push<=.0001)continue
    const k=hit.push+.0004
    any=true
    this.x+=hit.x*k;this.z+=hit.z*k
    const v=-hit.x*this.vx-hit.z*this.vz
    this.rebound(-hit.x,-hit.z,ped||v<6?0:.18,u)
   }
   if(!any)break
  }
 }
 carryOn(b:Body,old:Pose){
  if(this.mode!=='foot'||this.air||this.roof!==b)return
  const a=wrap(b.yaw-old.yaw),dx=this.x-old.x,dz=this.z-old.z
  this.x=b.x+dx*cos(a)-dz*sin(a)
  this.z=b.z+dz*cos(a)+dx*sin(a)
  this.y+=b.y-old.y
  this.walls(this.terrain,.247,.246,1.733)
 }
 private traffic(obstacles:readonly Body[],half:number,width:number,top:number){
  const ped=this.mode==='foot',standing=this.roof
  let level=-Infinity
  this.roof=undefined
  for(const b of obstacles){
   const d=half+b.half+1.106
   if(abs(b.x-this.x)>d||abs(b.z-this.z)>d||b.y-this.y>top||this.y-b.y>(b.half>4?4.51:2.52))continue
   if(ped){
    const y=roofLevel(b,this.x,this.z,false,.145)
    if(y!==undefined){
     if(this.y+(b===standing?.276:.066)>=y){
      if(level<y){this.roof=b;level=y}
      continue
     }
    }else if(b.mobile&&b.model!==undefined){
     if(this.y>=b.y+envelope(b.model)[2]-.076)continue
     // Let the trailing edge of the capsule clear the door while
     // stepping off. A side impact from street height still blocks.
     if(standing===b&&this.y>b.y+.626)continue
    }
   }
   const raw=separation({x:this.x,y:this.y,z:this.z,yaw:this.yaw,width,half,speed:this.speed},b)
   if(!raw)continue
   const {x,z,push}=raw
   // Keep a side impact from placing the player through a thin wall.
   const n=Math.ceil((push+.003)/.17),step=(push+.003)/n
   for(let j=0;j<n;j++){
    const ax=this.x,az=this.z
    this.x+=x*step
    this.z+=z*step
    this.walls(this.terrain,half,width,top)
    if((this.x-ax)*x+(this.z-az)*z<step*.24)break
   }
   const v=-this.vx*x-this.vz*z+rollingSpeed(b,x,z)
   if(v>0){
    if(this.mode!=='foot')this.hit(v*.92,-x,-z,sin(this.yaw)*(b.x-this.x)-cos(this.yaw)*(b.z-this.z))
    const dv=this.mode==='car'?transmit(this.body(),b,x,z,v):v*(ped?.843:1.081)
    this.vx+=x*dv;this.vz+=z*dv
   }
  }
  return level
 }
 private aerial(f:Footing,dt:number,prev:P){
  const a=f.r.a,x=this.x,z=this.z
  let h=max(a.water(x,z)?2.42:a.height.y(x,z),f.at(x,z,this.y,.682,16))
  for(const t of a.cell(x,z).towers){
   if(!containsXY(t,x,z)||openSites.has(t.id)||!inShape(x,z,t))continue
   const base=a.height.y(t.x,t.z),roof=base+t.h
   if(base+t.base>this.y+3.04)continue
   if(roof>this.y+1.083){
    this.hit(this.speed*.78)
    this.x=prev.x;this.z=prev.z
    this.vx*=-.17;this.vz*=-.17
    return
   }
   h=max(h,roof)
  }
  const deck=padHeight(x,z)
  h=max(h,deck??-Infinity)
  this.y=max(this.y,h)
  this.grounded=this.y<=h+.043&&(deck!==undefined||!a.water(x,z))
  this.radioHeight=this.grounded?0:max(.05,this.y-h)
  if(this.mode==='plane'){
   // Ease the wing tips and nose clear on approach. The gear is
   // level for the last few centimetres, including high speed rolls.
   const slope=smooth(.024,5.7,this.radioHeight)
   this.roll=clamp(this.roll,-.85*slope,.85*slope)
   this.pitch=clamp(this.pitch,-.47*slope,.49*smooth(.035,1.44,this.radioHeight))
  }
  if(this.y===h&&this.vy<0)this.vy=0
 }
 private land(f:Footing,dt:number,ramps:readonly Ramp[],roof:number){
  const ped=this.mode==='foot'
  const x=this.x,z=this.z
  const water=f.wet(x,z,this.y)
  let ground=water?(poolLevel(x,this.y,z)??seaLevel):ped?f.at(x,z,this.y,.37):f.wheel(x,z,this.y)
  if(!ped){
   let launch=0
   for(const ramp of ramps){
    const dx=x-ramp.x,dz=z-ramp.z
    if(abs(dx)>13||abs(dz)>13||abs(this.y-ramp.y)>ramp.rise+.45)continue
    const u=sin(ramp.yaw)*dx-cos(ramp.yaw)*dz
    const v=cos(ramp.yaw)*dx+sin(ramp.yaw)*dz
    if(abs(v)>ramp.width||abs(u)>ramp.half||cos(this.yaw-ramp.yaw)<.54)continue
    const slope=ramp.rise/(2*ramp.half)
    ground=max(ground,ramp.y+slope*(u+ramp.half))
    launch=slope
   }
   if(launch){
    this.grade=decay(this.grade,Math.atan(launch),19,dt)
   }else if(this.onRamp&&this.speed>8.4){
    this.air=true
    this.vy=this.speed*max(.175,Math.tan(this.grade))+1.7
    this.jumpDistance=0
   }
   this.onRamp=!!launch
  }
  if(ped)ground=max(ground,roof)
  // Do not slide down the steep side windows in a few ticks. The
  // feet leave the roof lip and gravity carries the body past the door.
  const ledge=!this.air&&this.y-ground>(ped&&roof===ground?.061:.422)
  if(ledge){this.air=true;this.vy=0;this.jumpDistance=0}
  if(this.air){
   this.vy-=dt*16
   this.y+=this.vy*dt;this.jumpDistance+=dt*abs(this.speed)
   if(!ped){
    this.grade=decay(this.grade,clamp(this.vy*.022,-.24,.31),6,dt)
    this.bank=decay(this.bank,0,3.1,dt)
   }
   if(this.y<=ground&&this.vy<=0){
    this.touchSpeed=-this.vy
    this.y=ground;this.vy=0
    this.air=false;this.landed=this.jumpDistance;this.jumpDistance=0
   }
  }else this.y=ground
  this.grounded=!this.air&&!water
  if(ped){
   this.swim=decay(this.swim,!this.air&&water?1:0,9.36,dt)
   if(this.swim<.002)this.swim=0
  }else if(water&&!this.air)this.drowned=true
 }
 // One fixed physics tick. Large steps are partitioned in world space,
 // so a wheel, scooter or diver cannot skip through a thin wall.
 travel(k:Input,wet:number,dt:number,obstacles:readonly Body[]=[],ramps:readonly Ramp[]=[]){
  const f=this.terrain,mode=this.mode
  this.invuln=max(0,this.invuln-dt);this.touchSpeed=this.landed=this.impact=0;this.drowned=false
  const x=this.x,y=this.y,z=this.z,yaw=this.yaw
  const ped=mode==='foot',car=mode==='car'
  const pace=ped&&!k.cameraFoot?.725/max(1,hypot(k.gas,k.steer)):1
  const control=ped?{...k,gas:k.gas*pace,steer:k.steer*pace}:k
  this.stopping=decay(this.stopping,k.brake||k.gas*this.speed<-.18?1:0,13,dt)
  const oldStep=this.step,wasAir=this.air,vx0=this.vx,vz0=this.vz
  this.integrateVelocity(dt,control,motorRoof(x,this.y,z)?wet*.109:wet,this.offroad,this.grade)
  if(mode==='boat')this.y=seaLevel+.021+.076*sin(this.step*.75)
  const [half,width,height]=envelope(this.model,this.mode),top=height-this.duck*.511
  // Gather the last stride against a wall. Only the inward velocity
  // component winds down. Turning away, clearing the lip of a jump or
  // moving parallel to a wall leaves the player's own speed intact.
  if(ped&&f.mesh&&!this.air&&!this.roof&&this.swim<.1){
   const margin=1.251
   const h=f.mesh.bump(x,y,z,width+margin,.346,top,true)
   if(h.push>0){
    const incoming=-(this.vx*h.x+this.vz*h.z)
    const rate=max(0,margin-h.push)*5.32
    const ease=max(0,incoming-rate)
    this.vx+=h.x*ease;this.vz+=h.z*ease
   }
   // Read the nearest point on each car, not a box inflated at its four
   // corners. Leave an escape path beside buses and anticipate a car
   // that's still rolling towards the player's feet.
   for(const b of obstacles){
    if(b.model===undefined||b.y-y>top||y-b.y>(b.half>4?4.25:1.42))continue
    const dx=x-b.x,dz=z-b.z
    if(abs(dx)>b.half+b.width+1.6||abs(dz)>b.half+b.width+1.6)continue
    const c=cos(b.yaw),s=sin(b.yaw),u=dx*c+dz*s,v=dz*c-dx*s
    const a=u-clamp(u,-b.width,b.width),t=v-clamp(v,-b.half,b.half)
    const d=hypot(a,t)
    if(d<.01||d>width+margin)continue
    const nx=(a*c-t*s)/d,nz=(a*s+t*c)/d
    const speed=rollingSpeed(b,nx,nz)
    const rate=max(0,(d-width)*5.32-clamp(speed,-9,1.84))
    const ease=max(0,-(this.vx*nx+this.vz*nz)-rate)*smooth(0,.451,width+margin-d)
    this.vx+=nx*ease;this.vz+=nz*ease
   }
  }
  const south=(car||ped)&&southBlock(x,z)
  const n=max(1,Math.ceil(hypot(this.vx,this.vz)*dt/min(car?width<.55?.144:.176:south?.272:.594,width*.776)))
  const period=dt/n
  for(let i=0;i<n;i++){
   const prev={x:this.x,z:this.z}
   this.x=clamp(this.x+this.vx*period,limits.west+5,limits.east-5)
   this.z=clamp(this.z+this.vz*period,limits.north+5,limits.south-5)
   if(ped)ride(this,period)
   if(south)deckContact(this,prev)
   this.walls(f,half,width,top)
   if(ped&&this.y>20)skyContact(this,prev)
   const roof=this.traffic(obstacles,half,width,top)
   this.odometer+=dist(this,prev)
   if(mode==='boat'){
    const tip=offset(this,this.yaw,this.speed>=0?half*.82:-half*.82)
    if(alongside(this)||alongside(tip)||!f.wet(this.x,this.z,seaLevel,true)||!f.wet(tip.x,tip.z,seaLevel,true)){
     this.x=prev.x;this.z=prev.z
     this.hit(abs(this.speed)*.642)
     this.vx*=-.28;this.vz*=-.28;this.speed*=-.28
     break
    }
   }else if(this.flying)this.aerial(f,period,prev)
   else this.land(f,period,ramps,roof)
  }
  if(ped){
   const d=hypot(this.x-x,this.z-z)
   this.speed=min(hypot(this.vx,this.vz),d/dt)
   // A key reversal or a mouse flick changes velocity in camera space.
   // Let the body catch up without delaying input, view or collision.
   const u=hypot(this.vx,this.vz),s=sin(this.yaw),c=cos(this.yaw)
   // During braking the contact foot is still turned across the path.
   // Keep its heading until the stride relaxes instead of swivelling a
   // planted forefoot by 80 degrees as soon as a wall stops the root.
   const retain=this.stride>.772
   const lateral=this.speed>.23?(c*this.vx+s*this.vz)/u:retain?this.axisX:0
   const forward=this.speed>.23?(s*this.vx-c*this.vz)/u:retain?this.axisF:1
   const target=bearing(lateral,forward),limit=dt*11.3
   this.axisX=decay(this.axisX,lateral,18.3,dt)
   this.axisF=decay(this.axisF,forward,18.3,dt)
   this.ankleTurn+=clamp(decay(0,target-this.ankleTurn,24,dt),-limit,limit)
   this.lean=decay(this.lean,clamp(wrap(this.yaw-yaw)/(3.506*dt),-1,1)*smooth(.42,3.28,this.speed),11,dt)
   // The upper body reacts to actual acceleration after collision, not
   // to held buttons. A change of view alone cannot pitch the spine.
   const ax=(this.vx-vx0)/Math.max(.001,dt),az=(this.vz-vz0)/Math.max(.001,dt)
   const planted=!(this.air||wasAir||this.swim>.16)
   // The root is a collision location and must clear the riser
   // immediately. Carry the remaining height through the knees.
   const lift=y-this.y
   this.kerb=planted&&Math.abs(lift)<.34?clamp(decay(this.kerb+lift,0,16.81,dt),-.159,.141):0
   this.driveLean=decay(this.driveLean,planted?clamp((s*ax-c*az)/31,-1,1):0,9.81,dt)
   this.crossLean=decay(this.crossLean,planted?clamp((c*ax+s*az)/23,-1,1):0,9.26,dt)
   const rate=this.speed*stepRate(this.speed)
   const waterRate=this.swim>.001?swimRate(this.speed):rate
   this.step=oldStep+dt*(rate+this.swim*(waterRate-rate))
   if(!wasAir&&this.air)this.jumpSide=jumpLead(oldStep)
   if(wasAir&&!this.air&&this.jumpSide&&this.speed>.196&&this.swim<.087){
    // Start the support interval on the foot that is reaching forward.
    // Never advance a second shoe strike on this integration step.
    this.step+=wrap((this.jumpSide<0?Math.PI:0)+.041-this.step)
   }
   this.stride=decay(this.stride,this.speed,14,dt)
  }else if(car){
   const s=sin(this.yaw),c=cos(this.yaw)
   this.speed=this.vx*s-this.vz*c
   this.side=this.vx*c+this.vz*s
   if(!this.air&&!this.onRamp)this.suspend(f,dt)
   if(this.bike)this.trick=decay(this.trick,this.air&&k.lift<-.43&&this.vy>-10?1:0,9.71,dt)
  }
  if(car||ped)this.classify()
  if(this.grounded&&!this.offroad&&(car||ped)&&this.lane){
   this.lastRoad=this.pose()
   this.timeSafe+=dt
   if(this.timeSafe>.86&&!this.invuln&&!this.onRamp){
    const where=this.access.lane(this,{heading:this.yaw,model:this.model,tunnel:!!(this.lane.flags&32),freeway:true,service:true,radius:14})
    if(where)this.safe=where
    this.timeSafe=0
   }
  }
 }
}
