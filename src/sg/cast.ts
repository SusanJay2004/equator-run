import {clamp,abs,lerp,offset,dist2,wrap,cos,sin,smooth} from '../math'
import {showDetail,drawLevel} from './screenDetail'
import {Planted,JumpTrack} from './stride'
import {Mode} from '../motion'
import {Island,Parked,avatarPaint} from './island'
import {TrafficPose} from './traffic'
import {Performer} from './performer'
import {readyLead} from './street/fittingRoom'
import {Faces} from './facialMesh'
import {Fabric} from './fabric'
import {Lettering} from './wordmarks'
import {SuperSport} from './superSport'
import {Touring,type PilotRig} from './touring'
import {TwoWheels} from './twoWheels'
import {Heavy} from './heavy'
import {Petrel} from './petrel'
import {Falcon} from './falcon'
import {Mako} from './mako'
const rideId=(mode:Mode,model:number)=>mode==='boat'?-1:mode==='heli'?-2:mode==='plane'?-3:model
const bodyFinish=(model:number,color:number)=>model===-1?0x009ba4:model===-2?0xb5c0c8:model===-3?0xd6dfdd:color
const isCar=(id:number)=>id>=-3&&id<=13
export const frameFor=(id:number)=>id===8||id===13?Heavy:id===-3?Petrel:id===-2?Falcon:id===-1?Mako:id===0||id===3?SuperSport:id>=9&&id<=11?TwoWheels:Touring
import {Optics} from './optics'
import {GroundContacts} from './contacts'
import {StreetLights} from './lights'
import {FleetView} from './fleet'
import {boundsOf} from './access'

export function vehicleRig(d:Optics,w:Lettering,id:number,paint:number,finish:number,data:Faces){
 return id===8?new Heavy(d,w,id,paint,finish,data):new (frameFor(id))(d,w,id,paint,finish)
}

export interface ActorState extends TrafficPose{
 mode:Exclude<Mode,'foot'>;parked:boolean;finish:number
}
function stationary(u:Parked):ActorState{
 return {...boundsOf(u,u.model,u.mode),id:-u.id,model:u.model,color:u.paintCode??avatarPaint(u.color),
  wheel:0,steering:0,pitch:0,roll:0,brake:0,indicate:0,lights:0,siren:false,mode:u.mode,finish:u.finish||0,parked:true}
}
export type StageBody=Pick<Island,'active'|'p'|'pavement'|'parked'|'sky'|'atlas'|'door'>&{
 street?:Pick<Island['street'],'waveSide'|'gaze'|'conversation'>
 paintCode:number
 profile:Pick<Island['profile'],'kit'>
 follow:Pick<Island['follow'],'yaw'|'inside'|'tilt'>
}
export class Cast{
 greeting=0
 streetWave=0
 eye?:import('three').PerspectiveCamera
 gesture?:import('./streetHands').Gesture
 routine=0
 private actors=new Map<number,Performer>()
 private coupe?:PilotRig
 private parked=new Map<number,PilotRig>()
 private seated?:Performer
 private frame?:ActorState
 private pilot?:PilotRig
 private old=new Set<number>()
 private supports=new Planted()
 private air=0
 private jump=new JumpTrack()
 portrait=0
 previewKit?:number
 dispatch?:{tint:number,shift:import('../fireShift').FireShift}
 private paintId=-1
 private recipe=-1
 constructor(readonly sim:StageBody,readonly d:Optics,readonly f:Fabric,readonly words:Lettering,readonly data:Faces){}
 actor(id=this.sim.active){
  let c=this.actors.get(id)
  if(!c){
   const fit=readyLead(this.words,id)
   c=new Performer(id,this.f,this.words,this.data,true,undefined,undefined,fit)
   this.actors.set(id,c)
  }
  return c
 }
 get driver(){return this.pilot}
 show(stamp:number,dt:number,spots:GroundContacts,light:StreetLights,remote=false,removed=false,p=this.sim.p){
  const sim=this.sim
  if(!remote)this.d.u.poolGuest.value.set(p.x,p.z,!removed&&p.mode==='foot'?p.swim:0,p.yaw)
  const actor=this.actor()
  actor.material.uniforms.armsOnly.value=0
  actor.wear(this.previewKit??sim.profile.kit??0,this.words,this.data)
  for(const a of this.actors.values())a.group.visible=a===actor
  const model=rideId(p.mode,p.model)
  const pilot=p.mode!=='foot'&&isCar(model)
  if(this.seated&&(this.seated!==actor||!pilot||this.coupe?.id!==model)){
   this.coupe?.leave(this.seated);this.seated=undefined
  }
  this.pilot=undefined;this.frame=undefined
  if(this.coupe)this.coupe.group.visible=false
  if(p.mode==='foot'){
   const s=actor.group
   if(s.parent!==this.d.scene)this.d.scene.add(s)
   s.scale.setScalar(actor.scale)
   s.position.set(p.x,p.y-p.swim*(.663-.208*smooth(.262,1.927,p.stride)),p.z)
   s.rotation.set(0,-p.yaw,0,'YXZ')
   actor.face.group.visible=true
   const h=p.terrain.at(p.x,p.z,p.y)
   const floor=p.air?Math.min(p.y,h):p.y
   const feet=this.supports.sample(p,actor.id,stamp,!p.air&&p.swim<.08&&p.duck<.15&&!this.routine)
   const delta=(k:number)=>{
    if(p.air||p.swim>.25)return 0
    const sole=feet[k>0?1:0]
    const q=offset(p,p.yaw,-sole.z,sole.x)
    return clamp(p.terrain.at(q.x,q.z,p.y,.213,1)-p.y,-.098,.163)
   }
   const l=delta(-1),r=delta(1)
   this.air=lerp(this.air,p.air?1:0,1-Math.exp(-17*dt))
   const angle=wrap(sim.follow.yaw-p.yaw)
   actor.pose({street:true,gesture:this.gesture,eye:this.eye,feet,axisX:p.axisX,axisF:p.axisF,greeting:this.greeting||this.streetWave,waveSide:this.streetWave&&sim.street?sim.street.waveSide:1,routine:this.routine,portrait:this.portrait,clock:stamp,speed:p.stride,phase:p.step,air:this.air,flight:this.jump.sample(p,stamp),crouch:p.duck,swim:p.swim,
    left:l,right:r,lean:p.lean,look:lerp(clamp(angle,-1,1)*.551*(1-smooth(1.5,2.62,abs(angle))),sim.street?.gaze??0,abs(sim.street?.conversation??0)),
    pitch:.346*sim.follow.tilt})
   if(!removed)actor.contact(spots,floor,1-p.swim,l,r)
   return
  }
  this.supports.reset()
  this.jump.reset()
  this.air=0
  const sky=sim.sky
  const lights=sky.sun.alt<9||sky.rain>.2||p.y<sim.atlas.height.y(p.x,p.z)-1.6?1:.093
  const tone=bodyFinish(model,this.dispatch?.tint??sim.paintCode),finish=model<0?0:p.finish
  if(pilot){
   let car=this.coupe
   if(!car||car.id!==model){
    car?.dispose()
    car=this.coupe=vehicleRig(this.d,this.words,model,tone,finish,this.data)
    this.d.scene.add(car.group)
    this.paintId=tone;this.recipe=finish
   }else if(this.paintId!==tone||this.recipe!==finish){
    car.paint(tone,finish);this.paintId=tone;this.recipe=finish
   }
   car.group.visible=true
   car.group.position.set(p.x,p.y+p.heave,p.z)
   car.group.rotation.set(p.grade,-p.yaw,p.bank,'YXZ')
   car.pose({speed:p.speed,steering:model===-2?-p.roll*3:p.steering,wheel:p.wheel,lights,brake:p.stopping,dents:p.dents,
    pitch:p.pitch*(model<0?1:.436),roll:p.roll*(model<0?1:.57),siren:p.siren})
   if(car instanceof TwoWheels)car.drive(p)
   if(this.dispatch&&p.truck&&car instanceof Heavy){
    const a=this.dispatch.shift
    car.elevate(a.rig,a.gate)
   }
   if(car instanceof Heavy||car instanceof Touring)car.doorsOpen(sim.door)
   const surface=car instanceof Touring?car.paintwork:car instanceof SuperSport||car instanceof TwoWheels?car.lacquer:undefined
   if(surface){
    car.group.updateMatrix()
    surface.frameCode.value=this.d.rigid?.mark(car,car.group.matrix)??1
   }
   car.seat(actor,stamp,p.steering,sim.follow.inside)
   if(!removed&&!p.air)car.floor(spots,light)
   this.seated=actor;this.pilot=car
  }else{
   actor.group.visible=false
   this.frame={...p.body(),model:p.model,color:tone,id:0,pitch:p.grade+p.pitch*.46,
    roll:p.bank+p.roll,brake:p.stopping,wheel:p.wheel,steering:p.steering,lights,
    siren:p.siren,indicate:0,mode:p.mode,parked:false,finish:p.finish}
  }
 }
 present(g:GroundContacts,glow:StreetLights,crowd:FleetView,hide:boolean,p=this.sim.p){
  const sim=this.sim
  if(p.mode==='foot')this.actor().group.visible=!hide
  if(this.pilot)this.pilot.group.visible=!hide
  const {camera,stats,quality,printing}=this.d
  const pixels=(at:{x:number;y:number;z:number})=>{
   const {x,y,z}=camera.position
   const d=Math.max(.23,Math.hypot(at.x-x,at.y+1.01-y,at.z-z))
   return stats.height*.5*Math.abs(camera.projectionMatrix.elements[5])/d
  }
  const density=pixels(p)
  const a=this.actor(),row=a.id*4
  if(a.group.visible){
   const compact=!printing&&density<[256,226,163,111][quality]
   showDetail(a.body.geometry,row,compact)
   const small=!printing&&density<[357,304,272,133][quality]
   showDetail(a.face.meshes[0].geometry,row+1,small)
   showDetail(a.face.meshes[1].geometry,row+2,small)
  }
  const carDetail=(car:PilotRig,density:number)=>{
   if(!(car instanceof SuperSport||car instanceof Touring))return
   const street=car instanceof Touring
   const code=(street?42:20)+car.id*2
   const scale=printing?Infinity:density
   if(car.id!==5)drawLevel(car.shell.geometry,code,scale,[182,168,125,66][quality])
   drawLevel(car.cabin.geometry,code+1,scale,[304,250,202,106][quality])
   if(car.id!==12)drawLevel(street?car.helm.geometry:car.control.geometry,72,scale,[474,382,309,153][quality])
   const style=90+car.wheelStyle*2
   for(const {hub,side} of car.wheels)drawLevel(hub.geometry,style+(side>0?1:0),scale,[254,217,182,98][quality])
  }
  if(this.pilot)carDetail(this.pilot,density)
  if(!hide&&this.frame)crowd.add(this.frame,p,g,glow)
  const stored=this.old
  stored.clear()
  for(const u of sim.parked){
   const dist=dist2(u,p)
   if(dist>189*189)continue
   const snap=stationary(u)
   const model=rideId(u.mode,u.model)
   if(isCar(model)&&(model<0||model===13||dist<96**2)){
    stored.add(u.id)
    let car=this.parked.get(u.id)
    if(!car){
     car=vehicleRig(this.d,this.words,model,bodyFinish(model,snap.color),model<0?0:snap.finish,this.data)
     this.parked.set(u.id,car)
     this.d.scene.add(car.group)
     car.group.position.set(u.x,u.y,u.z)
     const h=(d:number)=>{
      const a=offset(u,u.yaw,d)
      return clamp(sim.pavement.at(a.x,a.z,u.y,.369)-u.y,-.311,.311)
     }
     car.group.rotation.set(model<0?0:Math.atan2(h(1.33)-h(-1.33),2.66),-u.yaw,0,'YXZ')
     car.pose({speed:0,wheel:0,steering:0,dents:u.dents,lights:u.runningLights})
    }
    carDetail(car,pixels(u))
    car.floor(g)
   }else crowd.add(snap,p,g,glow)
  }
  for(const [k,v] of this.parked)if(!stored.has(k)){v.dispose();this.parked.delete(k)}
 }
 dispose(){
  for(const c of this.parked.values())c.dispose()
  for(const a of this.actors.values())a.dispose()
  this.coupe?.dispose()
  this.parked.clear();this.actors.clear()
 }
}
