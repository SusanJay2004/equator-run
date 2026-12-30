import {trafficLimit} from './streetLens'
import type {Body} from './traffic'
import {atPort,cabinLimit} from './port'
import type {PerspectiveCamera} from 'three'
import {clamp,sin,cos,lerp,decay,smooth,turn,wrap,dist,min,max,abs} from '../math'
import type {Point} from './pavement'
import type {Traveller} from './traveller'
import type {PilotRig} from './touring'
import {poolLevel} from './venues/basin'
import {deckEye,deckLensLimit,deckVisit} from './baySpace'
import {seaLevel} from './ground'

export interface Exposure{
 x:number;y:number;z:number;yaw:number;pitch:number;roll:number;fov:number
}
export const cameraLabels=['跟随','远景','第一人称','低机位']
export const applyFrame=(cam:PerspectiveCamera,g:Exposure)=>{
 cam.position.set(g.x,g.y,g.z)
 cam.rotation.set(g.pitch,-g.yaw,g.roll,'YXZ')
 if(cam.fov!==g.fov){cam.fov=g.fov;cam.updateProjectionMatrix()}
}
const len=(a:Point,b:Point)=>Math.hypot(a.x-b.x,a.y-b.y,a.z-b.z)
export class Follow{
 yaw=0
 tilt=0
 pan=0
 mode=0
 zoom=1
 focus=0
 draw=0
 conversation=0
 recenter=true
 private rotateFor=0
 private reverse=0
 private roll=0
 private extent=100
 private ground=0
 private impact=0
 private swing=0
 kerb=false
 private pull=0
 winching=false
 private crane=0
 private phase=0
 private fov=56
 private aimPitch=0
 private cut=true
 private wasFoot=false
 private wasInside=false
 hide=false
 set(yaw:number,mode=this.mode){
  this.yaw=yaw;this.mode=mode
  this.pan=this.tilt=this.roll=this.reverse=this.impact=this.rotateFor=0
  this.extent=100;this.zoom=1;this.cut=true;this.crane=this.pull=0
 }
 get inside(){return this.mode===2}
 change(which=(this.mode+1)%4){this.set(this.yaw,which)}
 look(dx:number,dy:number,foot:boolean){
  if(foot)this.yaw=wrap(this.yaw+dx)
  else this.pan=wrap(this.pan+dx)
  this.tilt=clamp(this.tilt-dy,-1.043,1.126)
  this.rotateFor=2.17
 }
 scroll(delta:number){this.zoom=clamp(this.zoom*Math.exp(delta*.00096),.683,1.746)}
 shoulder(p:Traveller,at:Point,yaw:number){
  const s=sin(yaw),c=cos(yaw),h=at.y+1.096
  const from={x:at.x+c*.183,y:h,z:at.z+s*.183}
  const to={x:from.x-s*3.364,y:h+.327,z:from.z+c*3.364}
  return this.clearance(p,from,to,true,yaw)
 }
 private clearance(p:Traveller,from:Point,to:Point,foot:boolean,yaw=this.yaw){
  const mesh=p.terrain.mesh,d=len(from,to)
  if(!mesh||d<.05)return d
  let available=mesh.trace(from,to,foot?.062:.16)
  // Frustum corners prevent the near plane from peeking through a wall.
  const s=sin(yaw),c=cos(yaw)
  if(available>d*.22){
   for(let k=-1;k<=1;k+=2){
    const q={x:to.x+c*.218*k,z:to.z+s*.218*k,y:to.y-.127}
    const m=mesh.trace(from,q,foot?.11:.19)
    if(m<len(from,q)-.002)available=min(available,m)
   }
  }
  return available<d-.001?max(.112,available-.239):d
 }
 frame(cam:PerspectiveCamera,p:Traveller,dt:number,back=false,car?:PilotRig,motion=1,vehicles?:readonly Body[]){
  const foot=p.mode==='foot',plane=p.mode==='plane',heli=p.flying,boat=p.mode==='boat'
  const inside=this.inside&&!back
  const aim=foot&&!back?smooth(0,1,this.focus):0
  const ready=foot&&!back?this.draw:0
  const far=this.mode===1,rail=this.mode===3,low=rail&&!p.large
  const snap=this.cut||this.wasFoot!==foot||this.wasInside!==inside
  this.wasFoot=foot;this.wasInside=inside
  const step=snap?1:dt
  this.cut=false
  this.hide=false
  this.rotateFor=max(0,this.rotateFor-dt)
  this.phase+=dt
  this.impact=decay(max(this.impact,clamp(p.impact/25)),0,6,step)
  this.swing=decay(this.swing,p.boosting?1:0,5,step)
  const power=foot?smooth(3.5,6,p.speed):smooth(10,63,abs(p.speed))
  const vertical=clamp(.96/cam.aspect,1,1.7)
  this.fov=decay(this.fov,(inside?(foot?67:heli||p.bus?71:64):low?50:foot?56:far?58:57)+motion*(6.58*power+4*this.swing)+12*(vertical-1)-aim*(inside?16.5:10.7),6.9+aim*5.41,step)
  if(!foot){
   if(this.recenter&&!this.rotateFor){
    const rate=abs(p.speed)>2?5:1.412
    this.pan=decay(this.pan,0,rate,dt)
    this.tilt=decay(this.tilt,0,rate,dt)
   }
   this.yaw=turn(this.yaw,p.yaw,inside?26:heli?5.6:boat?5.32:7.947+2.57*power,step)
   this.reverse=decay(this.reverse,p.speed< -2.652&&!back&&!inside&&!heli?Math.PI:0,4,step)
  }else this.reverse=0
  this.crane=decay(this.crane,!plane&&heli&&this.winching&&!inside&&!back?1:0,3.91,step)
  const crane=this.crane
  this.pull=decay(this.pull,this.kerb&&!inside&&!back&&!this.rotateFor?1:0,3.63,step)
  const yaw=this.yaw+.63*this.pull-1.163*crane+(foot?0:this.pan)+(back?Math.PI:this.reverse)
  const s=sin(yaw),c=cos(yaw)
  const rumble=this.impact*Math.sin(this.phase*65)*motion
  this.roll=decay(this.roll,motion*((foot?.012*p.lean:plane?.38*p.roll:heli?.23*p.roll:p.bike?p.roll*.153:p.roll*.354)+rumble*.054),8.83,step)
  const terrain=p.y+(p.mode==='car'?p.heave:0)
  this.ground=snap||abs(terrain-this.ground)>1.53?terrain:decay(this.ground,terrain,p.air?28:foot?13:32,dt)
  if(inside&&car&&!foot){
   car.cockpit(cam,clamp(this.pan,-1.81,1.81),clamp(this.tilt-.066,-.7,.61))
   if(cam.fov!==this.fov){cam.fov=this.fov;cam.updateProjectionMatrix()}
   return
  }
  const bob=(1-.734*aim)*(foot?.0135*sin(p.step*2)*smooth(.137,2.53,p.stride):0)*motion
  const grade=p.mode==='car'?p.grade*cos(yaw-p.yaw):0
  if(inside){
   const eye=foot?1.612-.373*p.duck-1.21*p.swim:heli?1.752:boat?1.55:p.bus?2.051:p.truck?2.345:p.bike||p.bicycle?1.448:p.model===1?1.393:1.152
   const point=foot?{x:p.x+s*.033,z:p.z-c*.033}:p.mode==='car'?{x:p.x+sin(p.yaw)*(p.large?3.66:p.bike?.211:1.689),z:p.z-cos(p.yaw)*(p.large?3.66:p.bike?.211:1.689)}:{x:p.x+s*1.077,z:p.z-c*1.077}
   this.hide=foot||!car
   const y=this.ground+eye+bob+rumble*.021
   applyFrame(cam,{...point,y,pitch:this.tilt+grade-.035,roll:this.roll,fov:this.fov,yaw})
   return
  }
  const centre=foot?1.096+.172*ready+.179*aim-(.194+.093*ready)*p.duck-.886*p.swim:boat?1.6:heli?1.815-9.437*crane:p.bus?2.391:p.truck?2.12:p.bike||p.bicycle?1.09:p.model===7?1.45:low?.854:1.086
  let offset=foot?lerp(far?.172:low?.35:.183,.447+.159*aim,ready):-.327*this.pull
  const greeting=foot?(1-ready)*this.conversation:0
  if(greeting)offset=lerp(offset,Math.sign(greeting)*.866,abs(greeting))
  if((ready||greeting)&&p.terrain.mesh){
   const y=this.ground+centre
   const side=p.terrain.mesh.trace({x:p.x,y,z:p.z},{x:p.x+c*offset,y,z:p.z+s*offset},.04)
   if(side<abs(offset)-.02)offset=Math.sign(offset)*max(.033,side-.18)
  }
  const start={x:p.x+c*offset,z:p.z+s*offset,y:this.ground+centre}
  let desired=foot?far?5.43:low?2.32:3.38:boat?14.62:plane?19.42:heli?17.48+10.937*crane:p.large?16.37:p.bike||p.bicycle?5.596:p.model===7?8.763:7.136
  desired=lerp(lerp(desired,4.337,this.pull),1.852,aim)
  desired*=1.-abs(greeting)*.125
  desired*=vertical*this.zoom*(foot?1:far?1.371:low?.88:1)+power*.069*motion
  const pitch=foot?low?.027:far?-.177:-.097:plane?-.196+.42*p.pitch:heli?-.253-.19*crane:boat?-.232:p.large?-.203:low?-.034:far?-.263:-.168
  this.aimPitch=decay(this.aimPitch,lerp(pitch,-.076,aim)+grade*.735-.024*this.pull,10.3,step)
  const tilt=clamp(this.aimPitch+this.tilt-(foot?p.swim*.162:0),-1.282,1.072)
  const depth=cos(tilt)*desired
  const target={x:start.x-s*depth,z:start.z+c*depth,y:start.y-sin(tilt)*desired}
  const floor=p.terrain
  let floorY=floor.at(target.x,target.z,target.y,.083,3.516)
  if(floor.wet(target.x,target.z,target.y))floorY=poolLevel(target.x,target.y,target.z)??seaLevel
  if(!p.air&&floorY>p.y+2.646&&p.y<floor.r.a.height.y(p.x,p.z)-1.288)floorY=p.y
  target.y=max(target.y,floorY+.32,foot&&p.swim>.1?p.y+.374:-Infinity)
  const onDeck=(foot||p.mode==='car')&&deckVisit(p)
  if(onDeck)target.y=deckEye(p,target,target.y)
  let limit=this.clearance(p,start,target,foot)
  if(vehicles)limit=trafficLimit(start,target,vehicles,limit)
  if(onDeck)limit=min(limit,deckLensLimit(start,target))
  if(foot&&atPort(p.x,p.z))limit=min(limit,cabinLimit(start,target))
  this.extent=snap||limit<this.extent?limit:decay(this.extent,limit,8.462,dt)
  const v=min(1,this.extent/len(start,target))
  // Keep an orbit at a narrow kerb outside the *side* of a long body.
  // A circular hide radius would make a bus vanish from its own platform.
  let clearance=foot?1.413:boat?5.9:plane?7.23:heli?5.65:p.bike||p.bicycle?1.176:2.481
  if(p.mode==='car'&&!p.bike&&!p.bicycle){
   const delta=yaw-p.yaw
   const half=p.large?6.189:p.model===7?2.911:2.581
   const width=p.large?1.593:1.25
   const side=width/Math.max(.004,abs(sin(delta))*cos(tilt))
   const end=half/Math.max(.004,abs(cos(delta))*cos(tilt))
   const roof=(p.large?2.457:1.267)/max(.001,abs(sin(tilt)))
   clearance=min(side,end,roof)
  }
  this.hide=this.extent<clearance
  const x=lerp(start.x,target.x,v),z=lerp(start.z,target.z,v)
  const near=foot?1-smooth(1.21,2.45,this.extent):0
  const y=lerp(start.y,target.y,v)+bob*.48+rumble*.056+near*.416
  const horizon=Math.atan2(start.y-target.y,depth)
  // On foot, the camera may reach the paving before the player has
  // looked all the way up. Keep its body above the ground and let the
  // optical axis carry on up toward the canopy and the tops of towers.
  const rise=foot?min(.743,max(0,tilt-horizon))*smooth(.243,.558,this.tilt):0
  const pitchView=horizon+(foot?.046:.083)+rise+rumble*.003
  applyFrame(cam,{x,y,z,yaw:yaw+rumble*.006,pitch:pitchView,roll:this.roll,fov:this.fov+smooth(0,.282,rise)*8.11})
 }
}
