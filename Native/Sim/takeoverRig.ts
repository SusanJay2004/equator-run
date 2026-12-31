import {Vector3,Quaternion,Euler} from 'three'
import {clamp,dist,heading,lerp,smooth,wrap} from '../../src/math'
import {placeHands,ribcage} from '../../src/sg/grip'
import {jacketContacts} from '../../src/sg/parade'
import {shoeTo} from '../../src/sg/shoeRig'
import {trafficLimit} from '../../src/sg/streetLens'
import {atMotor,type Takeover} from '../../src/sg/takeover'
import type {Traveller} from '../../src/sg/traveller'
import {Motion} from './actor'
import type {Driver} from './driver'
import {rootPose} from './motor'

const v=new Vector3(),rotation=new Quaternion(),euler=new Euler(0,0,0,'YXZ')
const blend=(from:number,to:number,u:number)=>from+wrap(to-from)*u
const lift=(a:number,b:number,t:number)=>Math.sin(Math.PI*clamp((t-a)/(b-a)))

// Derive the last pose from the vehicle's own steering wheel and pedals.
// The four actors have different arm lengths. Blending two sets of joint
// rotations keeps the wrist, elbow and shoulders connected through the sill.
class Seat{
 readonly motion:Motion
 readonly hip=new Vector3()
 readonly axis=new Quaternion()
 readonly scale:number
 readonly shoes:Vector3[]
 constructor(g:Driver,scene:Takeover,t:number){
  const c=scene.car,id=c.model
  const motor=g.cars.variant(id)
  const p:Traveller=Object.create(g.i.p)
  Object.assign(p,{x:c.x,y:c.y,z:c.z,yaw:c.yaw,model:id,mode:'car',speed:0,wheel:c.wheel,steering:0,
   pitch:0,roll:0,grade:0,bank:0,stopping:1,heave:0})
  const m=this.motion=new Motion(g.i.active)
  motor.move(p,t,0,0)
  motor.seat(m,t,0,false,new Float64Array(8))
  m.actor.flex[0].getWorldPosition(this.hip)
  m.actor.flex[0].getWorldQuaternion(this.axis)
  this.scale=m.actor.group.getWorldScale(v).x
  this.shoes=[15,18].map(j=>m.actor.flex[j].localToWorld(new Vector3(0,-.113,-.075)))
 }
 blend(m:Motion,u:number){
  const {group,scale,flex}=m.actor
  group.scale.setScalar(lerp(scale,this.scale,u))
  flex[0].position.lerp(group.worldToLocal(v.copy(this.hip)),u)
  flex[0].quaternion.slerp(rotation.copy(group.quaternion).invert().multiply(this.axis),u)
  const seated=this.motion.actor.flex
  for(let j=1;j<flex.length;j++){
   flex[j].position.lerp(seated[j].position,u)
   flex[j].quaternion.slerp(seated[j].quaternion,u)
  }
 }
}
const seats=new WeakMap<Takeover,Seat>()

// Solve against the actual sill in car coordinates *after* the shoulder
// reaches for the door. Interpolating bent leg rotations alone sends the
// ankle through the wheel or saddle as the pelvis turns through ninety degrees.
function board(m:Motion,scene:Takeover,target:Seat,t:number){
 const {car,seat,bike,hinge}=scene,{actor}=m,{group,flex}=actor
 const weight=bike?smooth(1.116,1.253,t)*(1-smooth(1.853,2.081,t)):
  smooth(1.693,1.822,t)*(1-smooth(2.609,2.863,t))
 if(weight<=0)return
 for(const side of [-1,1]){
  const lead=side<0
  const j=lead?13:16,to=target.shoes[+!lead]
  const saved=flex.slice(j,j+3).map(joint=>joint.quaternion.clone())
  const high=car.model===7
  let x:number,y:number,z:number,pitch:number,spread:number,inward:number
  if(bike){
   const cross=smooth(1.305,1.774,t)
   const sweep=smooth(1.213,1.436,t)*(1-smooth(1.66,1.946,t))
   inward=lead?smooth(1.669,1.936,t):smooth(1.473,1.897,t)
   x=lead?lerp(.569,-.389,cross):.552
   y=lead?.013+1.059*sweep:.008+.077*lift(1.471,1.982,t)
   z=lead?.334+.398*sweep:.208
   pitch=lead?-.243*sweep:.117*inward
   spread=lead?.246+.665*sweep:.316
  }else{
   const dt=t-(lead?0:.228)
   const rise=smooth(1.817,2.098,dt),slide=smooth(1.983,2.334,dt)
   inward=smooth(2.237,2.521,dt)
   const tread=hinge.bottom+(high?.107:.101)
   x=lerp(car.width+(lead?.182:.341),car.width-.431,slide)
   y=.012+tread*rise+.058*lift(1.928,2.412,dt)
   z=seat.z+(lead?.031:.184)-(high?.023:.098)*rise
   pitch=-.152*lift(1.846,2.367,dt)+.134*inward
   spread=.227+.309*rise
  }
  const spot=atMotor(car,x,z,y)
  const goal=group.worldToLocal(v.set(spot.x,spot.y,spot.z).lerp(to,inward))
  goal.multiplyScalar(group.scale.x).add(group.position)
  shoeTo(actor,side,goal.x,goal.y,goal.z,pitch,spread)
  for(let h=0;h<3;h++)flex[j+h].quaternion.slerp(saved[h],1-weight)
 }
}

export function takePose(g:Driver,scene:Takeover,m:Motion,clock:number){
 const {bike,car,seat,owner,grip,reach,duck,shut}=scene,t=scene.time
 if(t<-.146)return
 const {actor}=m,{group,flex:b}=actor
 const s=smooth(-.146,.06,t)
 const brace=lift(scene.transfer-.046,scene.finish+.237,t)
 const mount=bike?lift(1.197,2.064,t):0
 const open=lift(-.079,.714,t)
 const tuck=smooth(bike?1.266:2.052,bike?2.057:2.844,t)
 const bend=clamp(duck+.56*open+.36*reach)
 b[0].position.y-=.087*open+.109*reach+.071*brace+.131*duck+clamp((.983-scene.knob().y+car.y)*.477,0,.172)*grip
 b[0].rotation.y+=-.227*open+.246*brace
 b[0].rotation.x-=.154*bend
 b[1].rotation.x-=.329*bend+.147*mount+.246*grip
 b[2].rotation.x-=.279*bend-.086*brace
 b[2].rotation.y+=.196*open-.242*reach
 b[3].rotation.x+=.149*bend
 b[4].rotation.x+=.199*bend-.17*open
 b[4].rotation.y+=-.228*open-.173*brace+.494*scene.pull*(1-tuck)
 m.expr.w=clamp(m.expr.w+.123*brace)
 // Rotate around the pelvis to bring the shoulder into reach. An extra
 // squat covers low handles. Do not stretch the upper arm or forearm.
 const leanTo=(edge:{x:number,y:number,z:number},weight:number,inside=false)=>{
  if(weight<=0)return
  const wrist=group.worldToLocal(new Vector3(edge.x,edge.y,edge.z))
  const angle=inside?1.168:1.248
  const q=rotation.setFromEuler(euler.set(angle,.231,-.389))
  wrist.add(v.set(.026,.089,.005).applyQuaternion(q))
  const root=b[0],base=root.position,shoulder=b[9].position.clone().applyMatrix4(ribcage(actor))
  const line=wrist.clone().sub(shoulder)
  const gap=Math.max(0,line.length()-(b[10].position.length()+b[11].position.length()-.01))
  if(gap<=0)return
  const slide=line.normalize().multiplyScalar(Math.min(gap,inside?.485:.261)*weight)
  const stem=shoulder.sub(base)
  const tilt=new Quaternion().setFromUnitVectors(stem.clone().normalize(),stem.clone().add(slide).normalize())
  const strength=inside?.674:.551
  tilt.slerp(new Quaternion(),1-Math.min(strength,(inside?.634:.373)/Math.max(.001,tilt.angleTo(new Quaternion()))))
  const remainder=slide.add(stem).sub(stem.clone().applyQuaternion(tilt))
  base.add(remainder.clampLength(0,inside?.215:.162))
  root.quaternion.premultiply(tilt)
  b[4].quaternion.premultiply(tilt.invert().slerp(new Quaternion(),.477))
 }
 if(grip>0)leanTo(scene.knob(),grip)
 const anchors=reach>0&&owner.ride?jacketContacts(owner,clock,g.i.p):undefined
 if(anchors)leanTo(anchors[1],reach)
 // Exterior foot supports the pull. The leading foot clears the running
 // board, or sweeps over the rear saddle, before the trailing foot lifts.
 for(const k of [-1,1]){
  const at=k<0?13:16
  const original=b.slice(at,at+3).map(j=>j.quaternion.clone())
  const lead=k>0
  const step=lead?lift(.186,.673,t)+lift(1.13,1.63,t):lift(.697,1.126,t)+lift(1.47,1.94,t)
  const foot=k*(.133+.068*brace+.054*open+.026*bend),z=.061*k+.12*k*brace-.102*step
  shoeTo(actor,k,group.position.x+foot,group.position.y+.009+.106*step,group.position.z+z,-.166*step,.131)
  for(let j=0;j<3;j++)b[at+j].quaternion.slerp(original[j],1-s)
 }
 let target=seats.get(scene)
 if(t>(bike?1.116:1.693)){
  if(!target){target=new Seat(g,scene,clock);seats.set(scene,target)}
  if(tuck>0)target.blend(m,tuck)
  // The tall cab has a wheel well below the step. Transfer the load to the
  // leading leg before the trailing foot leaves the road.
  b[0].position.y+=bike?.087*mount:car.model===7?.278*lift(1.786,2.787,t):0
 }
 if(shut>0)leanTo(scene.knob(true),shut,true)
 if(target)board(m,scene,target,t)
 const touch=(side:number,p:{x:number;y:number;z:number},strength:number,curl:number,angle=0)=>{
  if(strength<=0)return
  const i=side>0?1:0
  group.worldToLocal(v.set(p.x,p.y,p.z))
  ribcage(actor)
  rotation.setFromEuler(euler.set(1.248+angle,.231*side,-side*.389))
  placeHands(actor,i,v,rotation,strength,curl,.688,.236)
 }
 touch(1,scene.knob(),grip,1.21)
 if(reach>0){
  const centre=owner.ride?owner:atMotor(car,seat.x,seat.z)
  const seated=owner.ride?.sitting??1
  const h=lerp(1.254,seat.y+(bike?.304:.349),seated)
  for(const side of [-1,1]){
   const anchor=anchors?.[side>0?1:0]??atMotor({...car,x:centre.x,z:centre.z},bike?.143:.136,-side*.113,h)
   touch(side,anchor,reach*(side>0?1:.979),1.519,-.189)
  }
 }
 if(bike){
  touch(1,atMotor(car,.309,-.446,1.039),smooth(1.029,1.497,t)*(1-tuck),1.38)
  touch(-1,atMotor(car,-.309,-.446,1.039),smooth(1.286,1.749,t)*(1-tuck),1.38)
 }else{
  const ledge=atMotor(car,car.width-.134,scene.hinge.z+.086,seat.y+.487)
  touch(-1,ledge,lift(1.536,2.297,t),.547,-.283)
  touch(1,scene.knob(true),shut,1.25,-.08)
 }
 rootPose(group,g.place)
 g.place[7]=group.scale.x
}

// Ease around the driver's shoulder, keeping the hinge and both faces on
// the same side of the frame. Test the boom against traffic as well as
// walls. The prior view mode and zoom remain the player's choice.
export class AccessCamera{
 private plate=0
 private tracked?:Takeover
 private from=0
 private to=0
 private start=new Float64Array(7)
 private release=-10
 private last=new Float64Array(7)
 private blendTo(lens:Float64Array,u:number){
  for(let j=0;j<lens.length;j++){
   const a=this.last[j],b=lens[j]
   lens[j]=j===3?blend(a,b,u):lerp(a,b,u)
  }
 }
 sample(g:Driver){
  const {lens,i}=g,scene=i.takeover
  if(!scene){
   this.tracked=undefined
   if(!(i.clock-this.release<.571&&i.p.mode==='car'&&this.plate===i.currentPlate&&!i.follow.inside))return
   this.blendTo(lens,smooth(.008,.556,i.clock-this.release))
   return
  }
  const {car,bike,seat,time:t}=scene
  const p=i.p
  const u=smooth(.006,.267,scene.elapsed)
  if(this.tracked!==scene){
   this.tracked=scene
   this.start.set(lens)
   this.from=wrap(car.yaw-lens[3])
   const front=scene.path.some(a=>(a.z-car.z)*Math.cos(car.yaw)-(a.x-car.x)*Math.sin(car.yaw)<-car.half)
   const target=bike?1.947:1.347
   this.to=this.from+wrap(target-this.from)
   // Follow the same end of the car that the actor walks around.
   if(scene.approach>1.04&&this.from<0)this.to=front?target-2*Math.PI:target
  }
  const across=smooth(.046,scene.approach+.337,scene.elapsed)
  const near=smooth(-Math.min(.415,scene.approach),.369,t)
  const away=smooth(bike?1.531:2.267,scene.duration-scene.approach+.092,t)
  const rear=smooth(bike?1.086:1.942,scene.duration-scene.approach+.336,t)
  const focus=atMotor(car,lerp(car.width+.224+.428*scene.pull,.087,away),lerp(seat.z+.247,-.202,away),
   lerp(bike?.947:.644+seat.y*.568,.956,away))
  focus.x=lerp(p.x,focus.x,near)
  focus.z=lerp(p.z,focus.z,near)
  focus.y=lerp(p.y+1.016,focus.y,near)
  const glance=smooth(scene.transfer+.043,scene.finish+.637,t)
  const angle=blend(lerp(this.from,this.to,across)-(bike?.593:.482)*glance,.159,rear)-car.yaw
  const boom=lerp(lerp(3.57,bike?3.066:3.569,near)+.424*scene.pull,bike?4.19:5.96,away)
  const rise=lerp(1.076+Math.sin(Math.PI*across)*1.14,1.092+.41*seat.y+.149*scene.pull,near)
  const aim={x:focus.x+boom*Math.sin(angle),z:focus.z+boom*Math.cos(angle),y:focus.y+lerp(rise,1.603,away)}
  const bodies=i.trafficNow.filter(o=>o!==car)
  const span=Math.hypot(aim.x-focus.x,aim.y-focus.y,aim.z-focus.z)
  const limit=Math.min(i.mesh.trace(focus,aim,.129),trafficLimit(focus,aim,bodies,span))
  if(limit<span*.718){
   // A parked vehicle or barrier on the right: lift over it while the
   // subject stays in the centre, instead of pushing inside the door.
   aim.y+=1.334*clamp(2.17*(1-limit/span))
  }
  const length=Math.hypot(aim.x-focus.x,aim.y-focus.y,aim.z-focus.z)
  const range=Math.min(i.mesh.trace(focus,aim,.13),trafficLimit(focus,aim,bodies,length))
  const l=clamp((range-.043)/length)
  const now={x:lerp(focus.x,aim.x,l),y:lerp(focus.y,aim.y,l),z:lerp(focus.z,aim.z,l)}
  this.last.set(this.start)
  lens.set([-now.z*100,now.x*100,now.y*100,heading(now,focus),
   Math.atan2(focus.y-now.y,dist(now,focus)),0,lerp(lerp(54,bike?42:40,near),57,away)+18*(1-l)])
  this.blendTo(lens,u)
  this.last.set(lens)
  this.release=i.clock
  this.plate=car.id
  if(u>.172)i.follow.hide=false
 }
}
