import {jawAt,type Speech} from './ownerCalls'
import {linkJoint} from '../twoLinks'
import {Stroke} from './crawl'
import {railHeight} from './stretcherPath'
import {counterPose} from './counter'
import {exitPose} from './cabinAid'
import {TurnSteps,recover,stepMetres} from './stride'
import {steps} from './rhythm'
import type {Pose} from '../math'
import * as T from 'three'
import {clamp,cos,sin,lerp,smooth,TAU} from '../math'
import {palette,cuts,cut} from '../wardrobe'
import {unitHash} from './atlas'
import type {GroundContacts} from './contacts'

export type TableBeat={
 side:number;hand:number;nod:number;smile:number;lean:number;tilt:number
 attend:number;speech:number;jaw:number
}
export interface Walker extends Pose{
 talk?:TableBeat
 speech?:Speech
 board?:{fold:number;duck:number;progress:number;tilt:T.Quaternion}
 seed:number;look:number;speed:number;phase:number
 role?:'clerk'|'security'|'delivery'|'medic'
 care?:{tend:number;grip:number;cot:Pose;contact?:Pose;reach?:number}
 response?:import('./encounter').Response
 style?:number;officer?:boolean;helmet?:boolean
 passenger?:{face:number;coat:number}
 ride?:import('./takeover').OccupantPose
 means?:'resident'|'executive';removed?:boolean
 phone?:boolean;umbrella?:boolean;idle?:number
 seat?:number;routine?:number;clockBias?:number;swim?:number
}
export const wardrobe=(a:Walker)=>a.style??cut(a.seed)
const stature=(seed:number,female:boolean)=>(female?.991:1.061)*(.955+.107*unitHash(seed+28))
function cycle(speed:number){
 // Distance per full left/right cycle, in unscaled body space. Cadence
 // increases first, then flight time as a walk becomes a run.
 const walk=.519+.674*smooth(.018,1.044,speed)+.154*smooth(1.117,1.83,speed)
 return lerp(walk,2*stepMetres(speed),smooth(1.12,1.91,speed))
}
export function gait(a:Walker,meters:number){
 const height=stature(a.seed,!!cuts[wardrobe(a)][2])
 return meters*TAU/(height*cycle(a.speed))
}
// During support the planted foot moves by exactly the distance the root
// advanced. At the ends of support it rolls around the heel and toe. During
// swing a cubic return matches both velocities, with no pop at phase wrap.
const footfall={forward:0,ankle:0,lift:0}
function shoe(phase:number,k:number,m:number,run:number,length:number){
 let t=phase/TAU-(k>0?.25:.75)
 t-=Math.floor(t+.5)
 const support=Math.min(.61,.67/length)
 const flat=Math.min(.307,Math.max(.256,length*.094))
 let forward=-t*length,ankle=0,lift=0
 if(Math.abs(t)<=support*.5){
  ankle=.226*smooth(flat,.335,forward)-.369*smooth(flat,.335,-forward)
 }else{
  const u=((t<0?t+1:t)-support*.5)/(1-support)
  forward+=length*(smooth(0,1,u)-(t<0?1:0))
  // The foot follows the same drive, recovery and extension as the
  // playable rigs, scaled to the shorter shin and individual stature.
  const swing=sin(Math.PI*u)
  if(run)forward=lerp(forward,-recover(support+u*(1-support),support,.5*support,length),run)
  const rise=smooth(.003,.347,u)*(1-smooth(.347,.908,u))
  lift=lerp(.092*swing*swing*(1+.296*cos(Math.PI*u)),.309*rise,run)
  const reach=support*.5*length
  const back=-.369*smooth(flat,.335,reach),front=.226*smooth(flat,.335,reach)
  ankle=lerp(back,front,smooth(.225,.864,u))-(.171+.647*run)*sin(Math.PI*smooth(0,.687,u))
 }
 const pivot=ankle>0?.073:-.185
 footfall.forward=m*(forward-.117*sin(ankle)+pivot*(cos(ankle)-1))+(1-m)*k*.061
 footfall.ankle=m*ankle
 footfall.lift=m*lift
 return footfall
}
const ease=new T.Quaternion()
const shoulder=new T.Vector3(),lap=new T.Vector3(),elbowPole=new T.Vector3(),gesture=new T.Vector3()
const armRest=new T.Vector3(0,-1,0),armUp=new T.Vector3(0,1,0),direction=new T.Vector3()
const swimmer=new Stroke()
const axis=new T.Vector3(),orient=new T.Matrix4(),socket=new T.Vector3()

// Use a wrist target relative to the wearer's shirt. Move the hand out
// around the ribs on the way up. Rotate the original links to retain
// the twist of the sleeve and the exact shoulder-to-elbow distance.
function restArm(k:number,height:number,carry:number,x:number,y:number,z:number){
 shoulder.setFromMatrixPosition(working)
 lap.set(0,-.303,0).applyMatrix4(hinge)
 const u=carry*(1-carry)
 gesture.set(x+.064*u*k,y,z-.391*u).applyMatrix4(chest)
 lap.lerp(gesture,carry)
 lap.addScaledVector(axis.setFromMatrixColumn(chest,2),-.312*u*(1-carry))
 // Let the forearm come forwards. Projecting the elbow ahead of
 // the ribs turns a relaxed grip into a pair of raised wings.
 const high=smooth(.183,.309,y)
 const belt=Math.abs(x)>.096
 const across=belt?0:smooth(.219+.323*high,.856+.134*high,carry)
 elbowPole.set(k*(.173+.206*across),-1,(belt?.212:.095)-(.287+.142*high)*across).transformDirection(chest)
 const bend=linkJoint(shoulder,lap,elbowPole,.268*height,.303*height)
 const blend=smooth(0,.229,carry)
 const aim=(m:T.Matrix4,a:T.Vector3,b:T.Vector3)=>{
  axis.setFromMatrixColumn(m,1).normalize().negate()
  q.setFromUnitVectors(axis,direction.subVectors(b,a).normalize())
  ease.identity().slerp(q,blend)
  q.setFromRotationMatrix(orient.extractRotation(m)).premultiply(ease)
  m.compose(a,q,scale.setScalar(height))
 }
 aim(working,shoulder,bend)
 socket.set(0,-.268,0).applyMatrix4(working)
 aim(hinge,socket,lap)
}
// Approximate thigh radius halfway to the knee, with the heel of the hand.
function styleThickness(id:number){
 return [0,1,5,6,8,12].includes(id)?.103:id===9?.094:.098
}
const v=new T.Vector3(),scale=new T.Vector3(),q=new T.Quaternion(),euler=new T.Euler()
const root=new T.Matrix4(),local=new T.Matrix4(),chest=new T.Matrix4(),working=new T.Matrix4(),hinge=new T.Matrix4(),prop=new T.Matrix4()
function part(m:T.Matrix4,x:number,y:number,z:number,a=0,b=0,c=0,s=1){
 return m.compose(v.set(x,y,z),q.setFromEuler(euler.set(a,b,c,'YXZ')),scale.setScalar(s))
}
// One transform drives the skinned torso and the two jacket contacts.
// It is also evaluated before the crowd draw so an arm never reaches for
// the previous frame of a moving shoulder.
const liftStep=(t:number,a:number,b:number)=>sin(Math.PI*clamp((t-a)/(b-a)))
function riderChest(p:Walker,clock:number,natural:number){
 const r=p.ride!,{bike,sitting:s,duck,side,flail,shout,twist}=r
 const h=lerp(natural,bike?1.022:.907,s)
 const hip=lerp(.877+.004*sin(clock*3),r.hip/h,s)-.069*flail-.051*duck+.124*r.lift
 const lean=lerp(-.076,bike?-.623:-.112,s)-.437*duck-.194*flail+.109*twist
 const swivel=side*(.279*twist+.178*flail+.039*shout*cos(clock*14))
 part(root,p.x,p.y,p.z,0,-p.yaw,0,h)
 chest.multiplyMatrices(root,part(local,0,hip,0,lean,swivel,.127*side*(twist-flail)))
 return {hip,h,lean}
}
export function jacketContacts(p:Walker,time:number,actor:{x:number,z:number}){
 const female=!!cuts[wardrobe(p)][2]
 riderChest(p,time+p.seed%361,stature(p.seed,female))
 const reach=Math.atan2(actor.x-p.x,p.z-actor.z)-p.yaw
 const width=(female?.181:.199)*(.901+.194*unitHash(p.seed+4))
 return [-1,1].map(k=>{
  const angle=reach-.856*k
  return new T.Vector3(sin(angle)*(width+.034),.397+k*.022,-cos(angle)*.154).applyMatrix4(chest)
 })
}
// Chin height in the ribcage frame. The nape skin uses the same
// pivot when interpolating towards the collar in crowd.ts.
export const jawHeight=(female:boolean)=>female?.519:.515
export const jawForward=-.025
export const stride=53
export const room=272
const muted=[0x19374b,0x18232d,0xceccc0,0x324241,0x83574a,0xc7bc9c,0x73a2ab,0x6c2d2b,0x2c3451,0x22222b,0xc4d5dd,0x427261]
export function costume(seed:number,tint:number,role?:Walker['role']){
 const c=palette(seed,tint).slice()
 if(seed%7<4)c[0]=muted[seed%muted.length]
 if(seed%11===1)c[6]=0x867973
 if(role==='security')c.splice(0,6,0x102945,0x29506d,0xa4f5ff,0x10151b,0x1d354b,0x1a1d26)
 if(role==='clerk')c.splice(0,5,0xccc2ad,0x1d5654,0xffb667,0x191914,0x201e20)
 if(role==='medic')c.splice(0,6,0x17897e,0xe5edf4,0xdde944,0x163447,0x1d4a52,0x14222c)
 if(role==='delivery')c.splice(0,5,0xce4f12,0x253646,0xe0ee57,0x191914,0x202329)
 return c
}
const startQ=new T.Quaternion(),seatQ=new T.Quaternion()
const blendMatrix=new T.Matrix4(),limbEnd=new T.Vector3()
function easeIntoSeat(a:Float32Array,at:number,walk:Float32Array,w:number){
 const read=(from:Float32Array,i:number,rot:T.Quaternion)=>{
  blendMatrix.set(from[i],from[i+1],from[i+2],0,from[i+4],from[i+5],from[i+6],0,
   from[i+8],from[i+9],from[i+10],0,0,0,0,1)
  blendMatrix.extractRotation(blendMatrix)
  rot.setFromRotationMatrix(blendMatrix).normalize()
 }
 const size=Math.hypot(a[at],a[at+4],a[at+8])
 for(let j=0;j<12;j++){
  const u=12*j,i=at+u
  read(walk,u,startQ);read(a,i,seatQ)
  const m=blendMatrix.makeRotationFromQuaternion(startQ.slerp(seatQ,w)).elements
  const parent=j===3||j===5||j===7||j===9?j-1:j===10?3:j===11?7:-1
  if(parent>=0){
   const r=at+12*parent,d=j>=10?.364:j===3||j===7?.404:.268
   limbEnd.set(a[r+3]-d*a[r+1],a[r+7]-d*a[r+5],a[r+11]-d*a[r+9])
  }
  for(let h=0;h<3;h++){
   const k=i+h*4
   a[k]=size*m[h];a[k+1]=size*m[4+h];a[k+2]=size*m[8+h]
   a[k+3]=parent>=0?limbEnd.getComponent(h):lerp(walk[u+h*4+3],a[k+3],w)
  }
 }
}
export class Parade{
 data=new Float32Array(stride*4*room)
 // Additional rotations for the two articulated hands of the last sample.
 // Positive opens the palm, negative curls the fingers around an object.
 readonly gesture=[0,0]
 private base=0
 private turns=new WeakMap<Walker,{track:TurnSteps;last:number}>()
 private pivot=[-1,1].map(k=>({x:k*.113,z:-k*.061,ankle:-k*.061,open:0,lift:0}))
 private palette=new Map<string,number[]>()
 private point=new T.Vector3()
 private write(j:number,m:T.Matrix4){
  const offset=this.base+j*12,a=this.data,e=m.elements
  for(let k=0;k<3;k++){
   const i=offset+4*k
   a[i]=e[k];a[i+1]=e[k+4];a[i+2]=e[k+8];a[i+3]=e[k+12]
  }
 }
 // The driver on an open bike, the person inside a cab and the
 // protesting pedestrian use one skeleton throughout the dismount.
 private ride(p:Walker,female:boolean,build:number,clock:number,natural:number){
  const r=p.ride!,{bike,sitting:s,duck,side,flail,shout,reach,twist}=r
  const {hip,h,lean}=riderChest(p,clock,natural)
  this.write(0,chest)
  working.multiplyMatrices(chest,part(local,0,jawHeight(female),jawForward,-lean*.837+.123*duck+.061*shout*sin(clock*17),-.516*side*twist-.163*flail+.182*shout*smooth(.76,1,r.stride),.042*shout))
  this.write(1,working)
  // Keep the sampled jaw through the transition from driver to pedestrian.
  this.data[this.base+209]=0
  this.data[this.base+210]=.934*shout+.052*twist
  const bone=(n:number,a:T.Vector3,b:T.Vector3)=>{
   q.setFromUnitVectors(armRest,direction.subVectors(b,a).normalize())
   q.multiply(ease.setFromAxisAngle(armUp,-p.yaw))
   working.compose(a,q,scale.setScalar(h))
   this.write(n,working)
  }
  for(let i=0;i<2;i++){
   const k=i*2-1,j=2+i*4,outer=k===side
   const sweep=bike&&!outer?r.lift:0
   const clear=sin(Math.PI*s)
   shoulder.set(k*.088,hip,0).applyMatrix4(root)
   const plant=liftStep(r.stride,outer?.42:.74,outer?.749:.983)
   const footY=lerp(.119,bike?.459:.264,s)+sweep*.633+.101*clear+.081*plant
   const footZ=lerp(k*(.108+.151*flail),bike?-.022:-.402,s)+.392*sweep-.159*plant
   const footX=lerp(.145+.104*flail,bike?.257:.127,s)+.096*clear
   lap.set(k*footX,footY,footZ).applyMatrix4(root)
   elbowPole.set(k*(.115+.468*twist+(bike?.32*s:0)),.319,-1).transformDirection(root)
   const bend=linkJoint(shoulder,lap,elbowPole,.404*h,.364*h)
   bone(j,shoulder,bend)
   bone(j+1,bend,lap)
   socket.set(0,-.364,0).applyMatrix4(working)
   hinge.multiplyMatrices(root,part(local,0,0,0,-.177*s+.31*sweep,-.126*k-.265*twist,0)).setPosition(socket)
   this.write(10+i,hinge)
   shoulder.set(k*(female?.18:.194)*build,.416,0).applyMatrix4(chest)
   // Catch the stumble with the outside hand. Then make two short,
   // asymmetric demands and let the hands fall before the chase.
   const time=r.protest??0
   const jab=liftStep(time,.037,.486)+.76*liftStep(time,.493,1.064)
   const insist=shout*smooth(.566,.972,r.stride)*(1-smooth(.903,1.391,time))
   const point=insist*(outer?.39*(1-jab):.478+.494*jab)
   const wag=point*sin(clock*11.2)
   // Let go of the wheel with the palms up before the knees turn.
   // Hold the forearms in front of the chest until both feet clear.
   const ward=bike?0:smooth(.001,.233,r.stride)*(1-smooth(.548,.837,r.stride))
   const x=lerp(.207+.26*flail+(outer?.23:.01)*insist-.065*point,bike?.311:.155,reach)+.093*ward
   const wheel=bike?.081:.258+.087*(1-smooth(.415,.542,r.hip))
   const y=lerp(-.083+.413*flail+.611*point+.043*wag,wheel,reach)
   const z=lerp(-.068-.278*twist-.456*point-.032*wag,bike?-.664:-.438,reach)
   lap.set(k*x,hip+y+(.394-.264*reach+(outer?.05:0))*ward,z-.138*ward).applyMatrix4(root)
   elbowPole.set(k*(.656+.292*flail+1.063*ward),-1+.645*ward,.37).transformDirection(root)
   const elbow=linkJoint(shoulder,lap,elbowPole,.268*h,.309*h)
   bone(j+2,shoulder,elbow);bone(j+3,elbow,lap)
   this.gesture[i]=-.7*reach+.39*flail+.921*point
  }
 }
 private collapse(p:Walker,contact:GroundContacts,female:boolean,build:number,clock:number,height:number){
  const r=p.response!,age=r.age,sign=r.turn,force=r.power
  const violent=smooth(.233,1.243,r.lift||0)
  const landed=.554+.227*violent
  const fallen=smooth(.026,.551,age),shock=smooth(.012,.154,age)*(1-smooth(.358,.71,age))
  const time=age-r.duration+1.452
  const brace=smooth(0,.554,time),fold=smooth(.21,.976,time),rise=smooth(.637,1.41,time)
  const lift=brace*(1-rise),roll=sign*fold*(1-rise)
  const after=Math.max(0,age-landed)
  const settle=(.019+.041*violent)*Math.max(-.146,sin(after*22))*Math.exp(-8.216*after)
  const down=fallen*(1-rise),active=down*(1-brace)
  const slopeX=(r.slopeX??0)*down,slopeZ=(r.slopeZ??0)*down
  const sx=sin(p.yaw),cz=cos(p.yaw)
  const pitchAt=Math.atan(sx*slopeX-cz*slopeZ)
  const bankAt=Math.atan((cz*slopeX+sx*slopeZ)*cos(pitchAt))
  const ground=(x:number,z:number)=>p.y+(x-p.x)*slopeX+(z-p.z)*slopeZ
  const plane=this.base+36*4
  // The dropped phone/umbrella frees one transform for the support plane.
  this.data[plane]=p.x;this.data[plane+1]=p.z
  this.data[plane+2]=slopeX;this.data[plane+3]=slopeZ
  const exit=r.cabin?exitPose(r.cabin,r.home):undefined
  const seated=exit?.sitting??0
  if(exit)height=lerp(height,.907,seated)
  part(root,p.x+(exit?.x??0),p.y+(r.air||0),p.z+(exit?.z??0),pitchAt,-p.yaw,bankAt,height)
  const low=lerp(.877,.133+.007*force,down)+settle+.146*fold*(1-rise)
  const hip=exit?lerp(low,exit.hip/height,seated):low
  // Leave the impact pose on the ground. As the pad rises the shoulders
  // settle squarely on it and the forearms rest inside the side rails.
  const bed=smooth(.037,.648,r.air||0)
  const flat=lerp(1.629+.007*force,1.591,bed)
  const pitch=lerp(lerp(-.022,flat,fallen)+.098*shock-.792*brace-1.293*fold+(2.063-flat)*rise,-.273,seated)
  const breathing=(.015-.0114*active)*sin(clock*1.93)
  const twist=sign*(.081+.093*force)
  chest.multiplyMatrices(root,part(local,-.078*roll,hip,0,pitch+breathing,
    twist*down*(1-bed)+.338*roll,-.065*active*sign*(1-bed)+.222*roll+sign*shock*.227*violent))
  this.write(0,chest)
  const tuck=1-smooth(landed-.156,landed+.112,age)
  working.multiplyMatrices(chest,part(local,0,jawHeight(female),jawForward,
   (.096-.239*tuck)*active-.132*shock-.427*lift+.021-.413*seated,
   (.24+.198*force)*active*sign+.041*sin(clock),.074*sign*down))
  this.write(1,working)
  // Grounding is local: the skull, shoulder blades and heels aren't
  // covered by a single circular shadow when a body is horizontal.
  const grounded=(1-smooth(.034,.554,r.air))*(1-seated)
  contact.put(p.x,p.y,p.z,p.yaw,.438+.151*down,.503+.453*down,.604*grounded,0,false,pitchAt,bankAt)
  if(active*grounded>.03){
   const pt=this.point.set(0,.123,.012).applyMatrix4(working)
   contact.put(pt.x,ground(pt.x,pt.z),pt.z,p.yaw,.204,.216,active*grounded*.733,0,false,pitchAt,bankAt)
   pt.set(0,.373,.059).applyMatrix4(chest)
   contact.put(pt.x,ground(pt.x,pt.z),pt.z,p.yaw,.369,.267,active*grounded*.637,0,false,pitchAt,bankAt)
  }
  for(let j=0;j<2;j++){
   const side=2*j-1,k=side*sign,i=2+j*4
   const variation=unitHash(p.seed+31*j)*.05
   const length=lerp(lerp(k>0?.514+.131*force+variation:.76-.41*variation,.202,fold),.751+.008*k,bed)
   const forward=lerp(lerp(.061*side,length,fallen)*(1-rise)+.061*side*rise,.377,seated)
   const heel=lerp(lerp(lerp(.012,k>0?.516+.238*force:1.098+.149*force,active),1.212+.107*k,bed),.278,seated)
   const kick=shock*(k>0?.037+.147*violent:.094*violent)
   const y=lerp(.118*cos(heel)+.076*sin(heel)+kick,(exit?.feet??0)/height,seated)
   const span=clamp(Math.hypot(hip-y,forward),.091,.7679)
   const u=.404,v=.364
   const a=Math.atan2(forward,hip-y)+Math.acos(clamp((u*u+span*span-v*v)/(2*u*span),-1,1))
   const knee=Math.acos(clamp((u*u+v*v-span*span)/(2*u*v),-1,1))-Math.PI
   working.multiplyMatrices(root,part(local,.088*side-.072*roll,hip,0,a,-side*lerp(.174+.077*k,.038,bed)*down,.023*side))
   this.write(i,working)
   hinge.multiplyMatrices(working,part(local,0,-u,0,knee))
   this.write(i+1,hinge)
   working.multiplyMatrices(hinge,part(local,0,-v,0,heel-knee-a,-.083*side,side*.12*active))
   this.write(j+10,working)
   if(grounded>.08){
    const h=this.point.set(0,-.116,.063).applyMatrix4(working)
    const y=ground(h.x,h.z)
    contact.put(h.x,y,h.z,p.yaw,.119,.145,grounded*.692*(1-smooth(.015,.12,h.y-y)),0,false,pitchAt,bankAt)
   }
   const protect=k>0?1:0
   const arm=lerp(-.23,-.131+.064*protect,down)+1.02*shock+lift*(protect?.962:-.041)
   const elbow=.309-.149*down+.812*shock+.412*protect*active+.633*lift
   working.multiplyMatrices(chest,part(local,side*(female?.18:.194)*build,.416,0,
    lerp(lerp(arm,.246,seated),-.004,bed),-.218*side*active*(1-bed),
    side*lerp(lerp(.163+.39*shock+(.321+.186*k)*down+.147*lift,.05,seated),.052,bed)))
   this.write(i+2,working)
   hinge.multiplyMatrices(working,part(local,0,-.268,0,lerp(lerp(elbow,1.223,seated),.308+.053*k,bed),
    -.21*side*active*(1-bed),-side*lerp(.077,.276+.074*k,bed)))
   const plant=smooth(landed+.011,landed+.204,age)*(1-smooth(.603,.827,time))*grounded
   if(plant>.001&&!protect){
    // Put the heel of the hand on the local ground plane. Solve the
    // elbow in its flexion plane instead of shortening the forearm.
    const e=hinge.elements
    const a=e[5]-e[4]*slopeX-e[6]*slopeZ
    const b=e[9]-e[8]*slopeX-e[10]*slopeZ
    const h=e[13]-ground(e[12],e[14])-.037
    const delta=Math.atan2(b,a)+Math.acos(clamp(h/(.318*Math.hypot(a,b)),-1,1))
    hinge.multiply(local.makeRotationX(clamp(delta,.005-elbow,.627)*plant))
    const hand=this.point.set(0,-.318,0).applyMatrix4(hinge)
    const y=ground(hand.x,hand.z)
    contact.put(hand.x,y,hand.z,p.yaw,.096,.131,.706*plant*(1-smooth(.035,.143,hand.y-y)),0,false,pitchAt,bankAt)
   }
   this.write(i+3,hinge)
  }
 }
 private approachBuffer?:Float32Array
 pose(p:Walker,row:number,model:number,lod:number,t:number,contact:GroundContacts,face:number,identity=p){
  const board=p.board
  if(!board||board.progress>=1.81)return this.sample(p,row,model,lod,t,contact,face,identity)
  // Ease from the final step into the reach, with the same joint lengths
  // on entry and on exit. The door can be viewed at either end of the cut.
  const start=row*stride*4,rest=this.approachBuffer??=new Float32Array(144)
  this.sample({...p,board:undefined},row,model,lod,t,contact,face,identity)
  rest.set(this.data.subarray(start,start+144))
  this.sample(p,row,model,lod,t,contact,face,identity)
  easeIntoSeat(this.data,start,rest,smooth(1.04,1.81,board.progress))
 }
 private sample(p:Walker,row:number,model:number,lod:number,t:number,contact:GroundContacts,face:number,identity:Walker){
  this.gesture[0]=this.gesture[1]=0
  const seed=p.seed,run=smooth(1.94,3.8,p.speed)
  const action=p.response
  const alarm=action?.kind==='fall'?1:action?.kind==='flee'?(1-smooth(.65,action.duration,action.age))*.92:0
  const hello=action?.kind==='hello'?smooth(.06,.445,action.age)*(1-smooth(1.51,2.23,action.age)):0
  const flinch=action?.kind==='flee'?smooth(.041,.203,action.age)*(1-smooth(.24,.734,action.age)):0
  const female=!!cuts[model][2]
  const m=smooth(.044,.973,p.speed)
  const board=p.board,fold=board?.fold??0
  const natural=stature(seed,female)
  const height=board?lerp(natural,Math.min(natural,.94),fold):natural
  const build=(.901+.194*unitHash(seed+4))
  const clock=t+seed%361,phase=p.phase,s=sin(phase),c=cos(phase)
  const length=cycle(p.speed)
  const dance=p.routine?steps(t+(p.clockBias||0),p.routine,seed):undefined
  // Once seated, roll about a fixed hip. A standing weight shift would
  // drag the whole passenger sideways over the upholstery.
  const sway=(dance?.sway??0)+(1-m)*sin(clock*.823)*.014+m*.023*s
  const swish=board?sway*(1-smooth(3.123,3.65,board.progress)):sway
  const seated=p.seat!==undefined||!!board
  const talk=seated&&!action?p.talk:undefined
  const rest=seated||dance||p.swim?0:1.-m,weight=seed%3===0?-1:1
  // Shift the pelvis towards the supporting leg. Each person has
  // persistent foot anchors, independent of the breathing cycle.
  const free=rest*(action||p.care?0:1)
  const offsetWidth=(unitHash(seed+917)*.029-.021)*free
  const staggerFoot=(unitHash(seed+149)*.027-.017)*free
  const load=weight*free*(.014+.004*sin(.49*clock))
  const scan=free*(.054*sin(.63*clock)+.036*sin(.28*clock+seed))
  const loose=free*(p.phone||p.umbrella?0:1)
  const pause=clock*(.827+.369*unitHash(seed+2031))
  const interval=8.12+5.26*unitHash(seed+615)
  const reach=loose*smooth(.31,1.33,pause%interval)*(1-smooth(interval*.54,interval*.54+1.11,pause%interval))
  const strap=p.officer?0:model===0||model===2?1:model===13?-1:0
  const serving=p.role==='clerk'&&!p.officer&&!strap&&!board&&loose>0
  const handsTogether=!strap&&!p.officer&&(serving||unitHash(seed+216)<.227)
  // A small transfer between the two hands above the apron. Keep the
  // leading wrist a little higher, clear of both the counter and the cuffs.
  const offer=serving?reach*(.51+.39*sin(clock*1.19)+.1*cos(clock*2.71)):0
  const walkingHip=.816+.057*s*s
  const movingHip=lerp(walkingHip,.747+.097*c*c,run)
  const care=p.care,tend=care?.tend??0,hold=Math.max(tend,care?.grip??0)
  const naturalHip=board?lerp(.877,.476/height,fold)-.052*board.duck:seated?(p.seat!+.098)/height:dance ? .862-dance.drop : lerp(.8781+.0011*sin(clock*1.97),movingHip,m)
  const support=care?.contact
  const crouch=support?smooth(.752,.268,support.y-p.y):0
  const hip=lerp(naturalHip,(support?.624-.169*crouch:.806-.257*tend)+.021*c*c*m,hold)
  const shrug=(dance?.angle??0)+m*.101*c
  this.base=row*stride*4
  const role=p.officer?'security':p.role
  const key=String(seed%23093)+'/'+(role||'')
  let colours=this.palette.get(key)
  if(!colours){
   colours=costume(seed,seed%12,role)
   if(this.palette.size>1200)this.palette.clear()
   this.palette.set(key,colours)
  }
  const data=this.data
  let i=this.base+39*4
  for(const c of colours){
   data[i++]=(c>>16&255)/255;data[i++]=(c>>8&255)/255;data[i++]=(c&255)/255;data[i++]=1
  }
  const blink=1-smooth(.004,.105,Math.abs(clock%(3.07+seed%7*.139)-1.516))
  data[i++]=p.y;data[i++]=seed%1993;data[i++]=blink;data[i++]=m
  data[i++]=build;data[i++]=face;data[i++]=[48.22,44.94,48.32,45.72][face];data[i++]=face%2
  data[i++]=unitHash(seed);data[i++]=unitHash(seed+17);data[i++]=alarm;data[i++]=lod===2?1:0
  // Facial motion is evaluated once per person, including while the
  // crowd list changes order. All passes see the same eyelids and jaw.
  const age=action?.age||0
  const call=action?.kind==='chase'?smooth(.027,.272,age)*(1-smooth(1.22,2.11,age)):0
  const stop=action?.kind==='chase'&&p.officer&&!action.retaliate?
   smooth(.12,.47,age)*smooth(4.88,5.62,action.duration-age)*
    (1-smooth(1.42,4.913,p.speed))*smooth(3.83,1.98,Math.hypot(action.source.x-identity.x,action.source.z-identity.z)):0
  const cover=action?.cover??0
  const spoken=hello+Math.max(call,stop*(1-.78*cover)*(.528+.392*sin(age*3.47)))
  const cadence=age*(17.71+.53*(seed%9))+.57*sin(age*4.13)
  const vowel=spoken*clamp(.284+.274*sin(cadence)+.142*sin(cadence*.397))
  const alarmed=flinch+.647*alarm*(1-flinch)
  const gaze=clock+.193*sin(clock*.653),j=Math.floor(gaze),u=smooth(.04,.139,gaze-j)
  const jaw=p.speech&&(p.ride||action?.protest||t-p.speech.start<3.14)?jawAt(p.speech,t):vowel
  data[i++]=Math.max(.741*flinch,jaw,talk?.jaw??0)
  data[i++]=Math.max(hello*(.67+.176*sin(clock*3.19)),talk?.smile??0,.213*offer)
  data[i++]=alarmed
  data[i]=lerp(sin((j-1)*2.472),sin(j*2.472),u)*(.946-.533*spoken)
  if(action?.kind==='fall'){
   data[this.base+49*4+2]=1-smooth(action.duration-1.52,action.duration-.66,action.age)
   this.collapse(p,contact,female,build,clock,height)
   return
  }
  if(p.ride){this.ride(p,female,build,clock,natural);return}
  if(board)root.compose(v.set(p.x,p.y,p.z),board.tilt,scale.setScalar(height))
  else part(root,p.x,p.y,p.z,0,-p.yaw,0,height)
  if(p.swim){
   const c=swimmer.begin(phase,clock,Math.max(1.18,p.speed))
   const y=c.hips+.012
   const localStroke=(x:number,y:number,z:number,r:T.Quaternion)=>local.compose(v.set(x,y,z),r,scale.setScalar(1))
   const angle=(a:number,b=0,d=0)=>q.setFromEuler(euler.set(a,b,d,'XYZ'))
   // Pitch before rolling around the long axis. A yaw here would sweep
   // the head sideways by half a metre on every stroke.
   chest.multiplyMatrices(root,localStroke(0,y,0,angle(c.lean,c.roll)))
   this.write(0,chest)
   const breathe=c.breathe,turn=-c.roll*.827*(1-breathe)-.995*breathe
   working.multiplyMatrices(chest,localStroke(0,jawHeight(female),jawForward,angle(.164+.169*breathe,turn,.057*breathe)))
   this.write(1,working)
   for(let k=0;k<2;k++){
    const d=k*2-1,j=2+k*4
    c.side(k)
    working.multiplyMatrices(root,localStroke(.089*d,y,0,angle(c.lean+c.thigh,-d*.04,d*c.out)))
    this.write(j,working)
    hinge.multiplyMatrices(working,part(local,0,-.404,0,c.knee))
    this.write(j+1,hinge)
    working.multiplyMatrices(hinge,part(local,0,-.364,0,c.ankle,.041*d))
    this.write(10+k,working)
    working.multiplyMatrices(chest,localStroke(d*(female?.18:.194)*build,.417+c.reach,0,c.upper))
    this.write(j+2,working)
    hinge.multiplyMatrices(working,localStroke(0,-.268,0,c.fore))
    this.write(j+3,hinge)
   }
   return
  }
  const counter=action?.retaliate&&action.kind==='chase'&&action.lastBlow!==undefined?counterPose(action):undefined
  const driveIn=counter?.drive??0,spin=counter?.twist??0
  const breath=sin(clock*(1.18+.073*(seed%5)))
  const settle=rest*sin(clock*.623+seed%8)
  const lean=board?lerp(-.056,.096,fold)-.557*board.duck:seated?-.116+.021*sin(clock*1.565)-(talk?.lean??0):-.034-.052*m-.147*run+.009*breath-.031*rest*unitHash(seed+71)
  chest.multiplyMatrices(root,part(local,swish+.017*weight*rest+.51*load,hip+.0027*breath*rest,0,lerp(lean,-.211-.621*tend,hold)-.184*driveIn+(counter?.pull??0)*.041,spin-shrug+rest*(.131+.062*sin(clock*.55))*weight+.51*scan,-.51*sway-.038*rest*weight-.029*settle-.75*load))
  this.write(0,chest)
  const down=board?-.068-.114*board.duck:dance?dance.nod:seated?-.083+.062*sin(clock*.776):p.phone?-.37:-lean*.69-.028*rest-.033*settle
  working.multiplyMatrices(chest,part(local,0,jawHeight(female),jawForward,down-.067*offer+.116*driveIn+.03*sin(clock*2.35)+(talk?.nod??0)-.149*flinch-.107*hello*(.5+.5*cos((action?.age||0)*8.2)),shrug-spin*.811+p.look-.121*rest*weight+.052*settle+scan+(seated?.212*sin(clock*.902):0),.018*cos(clock*1.43)+(talk?.tilt??0)))
  this.write(1,working)
  if(!board)contact.put(p.x,p.y,p.z,p.yaw,.446,.531,.394)
  const pivot=lod>0&&!seated&&!dance&&p.speed<.87
  if(pivot){
   let memory=this.turns.get(identity)
   if(!memory)this.turns.set(identity,memory={track:new TurnSteps(),last:t})
   if(t<memory.last||t-memory.last>.23)memory.track.reset()
   memory.last=t
   for(let i=0;i<2;i++){
    const f=this.pivot[i],k=i*2-1
    f.x=k*.113;f.z=f.ankle=-k*.061;f.lift=f.open=0
   }
   memory.track.sample(p.yaw,t,p.speed,this.pivot)
  }
  for(let i=0;i<2;i++){
   const k=i?1:-1,a=c*k
   const strideFoot=dance?.foot(k)
   const track=shoe(phase,k,m,run,length)
   const turn=pivot?this.pivot[i]:undefined
   // The inboard foot rises first. Keep the shins folded while the hips
   // clear the jamb, then extend both feet into the passenger footwell.
   const time=board?.progress??0
   const foot=board?smooth(k>0?1.873:2.21,k>0?2.517:2.918,time):0
   const settleIn=board?smooth(k>0?2.654:2.86,3.226,time):0
   const step=board?lerp(track.forward,lerp(.28+k*.029,.54+k*.049,settleIn),foot):strideFoot?strideFoot.step:seated ? .401+k*(.041+.055*cos(seed)) : track.forward+k*staggerFoot-(turn?turn.ankle+k*.061:0)
   const lift=board?(.296-.049*settleIn)*foot+(k>0?.082:.139)*sin(foot*Math.PI):strideFoot?.lift??track.lift+(turn?.lift??0)
   const ankle=seated||dance?0:track.ankle
   const sole=.117*cos(ankle)+(ankle>0?.073:-.185)*sin(ankle)
   const vertical=hip-sole-lift-.0011
   const x=swish+load+.088*k
   const across=(turn?.x??.113*k)+(offsetWidth-.018*m-.009*run)*k-x+(board?k*.029*Math.sin(foot*Math.PI):0)
   const bendOut=board?smooth(.064,.237,step)*foot:0
   const twist=-Math.atan2(across,Math.max(.001,step))*bendOut
   const stagger=across*cos(twist)+step*sin(twist)
   const forward=step*cos(twist)-across*sin(twist)
   const v=Math.hypot(vertical,stagger)
   const len=clamp(Math.hypot(forward,v),.117,.404+.364-.00035)
   const knee=Math.acos(clamp((.404**2+.364**2-len*len)/(2*.404*.364),-1,1))-Math.PI
   const thigh=Math.atan2(forward,v)+Math.acos(clamp((.404**2+len*len-.364**2)/(2*.404*len),-1,1))
   const a0=2+i*4
   const swing=Math.atan2(stagger,vertical)
   local.compose(this.point.set(x,hip,0),q.setFromEuler(euler.set(thigh,twist,swing,'YZX')),scale.setScalar(1))
   working.multiplyMatrices(root,local)
   this.write(a0,working)
   hinge.multiplyMatrices(working,part(local,0,-.404,0,knee))
   this.write(a0+1,hinge)
   // Keep the ankle connected even when the IK target is out of reach.
   const point=this.point.set(0,-.364,0).applyMatrix4(hinge)
   working.multiplyMatrices(root,part(local,0,0,0,ankle,-(.064+.079*free*unitHash(seed+647+i))*k-(turn?.open??0),0)).setPosition(point)
   this.write(10+i,working)
   if(lod>0&&!board){
    const p2=this.point.set(0,-.108,-.052).applyMatrix4(working)
    contact.put(p2.x,p.y,p2.z,p.yaw,.117,.209,clamp(.736-6*(p2.y-p.y)),.31,true)
   }
   // The torso already pitches forward. On the backswing leave the
   // elbow down and the forearm flexed, then lead the hand past the hip.
   // The chest counter-rotation carries the forward arm across the ribs.
   const drive=a+.143*s*k
   const swingWidth=.74+.084*unitHash(seed+341)
   const up=drive<0?.073*drive*drive:0
   let upper=lerp(-a*.496*m-.184,-drive*swingWidth-.036+up,run)
   let elbow=lerp(.292+.219*m,1.554-.145*a+.074*k*s,run)+.043*sin(clock*1.97)
   const item=(p.umbrella||p.phone)&&i===1
   if(seated&&!item&&!hello&&!flinch){
    // Both hands follow their own thigh as stature, chair and foot
    // position vary. The elbow pole keeps the sleeve outside the torso.
    const mid=.579+.063*sin(clock*.264+k+seed)
    shoulder.set(k*(female?.18:.194)*build,.416,0).applyMatrix4(chest)
    const padding=styleThickness(model)
    lap.set(x+.012*k,hip-.404*cos(thigh)*mid+padding,-.404*sin(thigh)*mid).applyMatrix4(root)
    if(board&&k<0){
     // The motor opens the door. Keep the outside hand on the near
     // thigh and bring it across the sill only when the hips turn.
     const tuck=smooth(1.372,1.91,time)*smooth(3.293,2.76,time)
     gesture.set(-.134,hip+.126,-.167).applyMatrix4(root)
     lap.lerp(gesture,tuck)
    }
    if(talk&&k===talk.side&&talk.hand>.001){
     // Bend from the shoulder. Keep the right/left wrist clear of the
     // chest, behind the near rim of the smallest table and above it.
     gesture.set(k*(.227+.037*sin(4.172*t)),hip+.362+.06*sin(7.676*t+seed),-.312+.047*cos(4.865*t))
     gesture.applyMatrix4(root)
     lap.lerp(gesture,talk.hand)
    }
    if(board&&k>0){
     const brace=smooth(1.79,2.131,time)*smooth(2.743,2.39,time)
     gesture.set(.104,hip+.176,-.431).applyMatrix4(root)
     lap.lerp(gesture,brace)
    }
    if(board){
     const tuck=smooth(1.91,2.403,time)
     elbowPole.set(k*lerp(.832,.046,tuck),-1,lerp(.66,-.146,tuck))
    }else elbowPole.set(.468*k,-1,.452)
    elbowPole.transformDirection(root)
    const bend=linkJoint(shoulder,lap,elbowPole,.268*height,.303*height)
    const limb=(a:T.Vector3,b:T.Vector3)=>{
     q.setFromUnitVectors(armRest,direction.subVectors(b,a).normalize())
     q.multiply(new T.Quaternion().setFromAxisAngle(armUp,-p.yaw))
     working.compose(a,q,scale.setScalar(height))
    }
    limb(shoulder,bend);this.write(a0+2,working)
    limb(bend,lap);this.write(a0+3,working)
    continue
   }
   if(!item&&!seated&&!dance&&!p.swim)this.gesture[i]=-.269*run
   if(item){upper=p.umbrella?.327:.374;elbow=p.umbrella?1.806:1.866}
   if(!item){
    upper+=rest*(-.043+.087*k*weight+.058*sin(.741*clock+k))
    elbow+=rest*(.117-.089*k*weight+.056*cos(clock*1.27+k))
   }
   let hand=seated?-.197*k:item?-.154*k:-(.092+.013*breath+.017*rest)*k
   let spread=0
   if(flinch){
    upper=lerp(upper,1.343,flinch);elbow=lerp(elbow,1.306,flinch)
    hand-=.332*flinch*k;spread=.431*flinch*k
   }
   if(hello&&i===1){
    upper=lerp(upper,1.312,hello);elbow=lerp(elbow,1.618,hello)
    spread=.64*hello
    hand+=hello*(-.119+.482*sin(action!.age*11.25))
   }
   let roll=item?(p.umbrella?-.076:.297):(.077+.223*rest)*k
   if(stop>0){
    const signal=k===(seed%2?1:-1)
    // Lead arm out, opposite forearm near the vest. The rest of the
    // patrol settles into a guard rather than mirroring the same salute.
    if(signal)this.gesture[i]=stop*(1-cover)
    const reach=signal?(1-cover)*(.935+.065*sin(clock*3.88)):0
    upper=lerp(upper,.193+1.071*reach+.116*(signal?1:-1)+.051*breath,stop)
    elbow=lerp(elbow,1.941-1.192*reach+.081*sin(clock*2.91+k),stop)
    hand=lerp(hand,-k*(.341-.179*reach),stop)
    roll=lerp(roll,k*(.183-.116*reach),stop)
    spread=k*stop*(.082-.124*reach)
   }
   if(counter&&counter.ready>0){
    this.gesture[i]=-counter.ready
    const hit=counter.side===k?driveIn:0
    const cock=counter.side===k?counter.pull:0
    const u=counter.ready
    upper=lerp(upper,.627+1.047*hit-.312*cock,u)
    elbow=lerp(elbow,2.121-1.918*hit+.037*cock,u)
    roll=lerp(roll,k*(.164-.271*hit+.092*cock),u)
    hand=lerp(hand,-k*(.203-.151*hit),u)
    spread=k*u*(.136-.258*hit+.019*cock)
   }
   const ax=(female?.18:.194)*build
   const wave=dance?.arm(k)
   if(wave){upper=wave.forward;elbow=wave.elbow}
   working.multiplyMatrices(chest,part(local,k*ax,.416-.012*rest-.005*breath*rest,.0,upper,wave?wave.roll:roll,wave?wave.out:(.113+.056*run+.011*sin(.812*clock+k)+(item?0:rest*(.012+.009*breath+.026*k*weight)))*k+spread))
   this.write(a0+2,working)
   hinge.multiplyMatrices(working,part(local,0,-.268,0,elbow,.031*k,hand))
   if(reach>.001&&(k===strap||handsTogether||p.officer&&k===weight)){
    if(strap)this.gesture[i]=-.64*reach
    const wave=sin(clock*.968+k)
    if(strap)restArm(k,height,reach,k*.043,.311+.011*wave,-.178)
    else if(p.officer)restArm(k,height,reach,k*.126,.191+.009*wave,-.179)
    else if(serving){
     const lead=k*weight
     restArm(k,height,reach,k*(.061+.021*offer),.132+.026*lead+.012*wave+.024*offer,
      -.223-.014*lead-(lead===1?.056:.019)*offer)
    }else restArm(k,height,reach,k*.026,.078+.026*k+.005*wave,-.207-.022*k)
    this.write(a0+2,working)
   }
   if(care&&hold>.001){
    this.gesture[i]=-.976*hold
    // Solve to the handles of the moving stretcher in world space, after
    // the walking cycle. This keeps each hand on its own rail on curves.
    shoulder.setFromMatrixPosition(working)
    lap.set(0,-.349,0).applyMatrix4(hinge)
    const bed=care.cot,sn=sin(bed.yaw),cs=cos(bed.yaw)
    const gripY=railHeight(tend)+.018
    gesture.set(bed.x+sn*1.144-k*.292*cs,bed.y+gripY,bed.z-cs*1.144-k*.292*sn)
    if(support){
     gesture.set(support.x+k*.186*cos(support.yaw),support.y+.054*k,
      support.z+k*.186*sin(support.yaw))
    }
    // Wait until the folded bed faces the medic before reaching. While
    // approaching, keep the forearms above and outside the knees.
    if(care.reach!==undefined&&care.reach<1){
     const ready=direction.set(.292*k,hip+.091,-.376).applyMatrix4(root)
     gesture.lerp(ready,1-care.reach)
    }
    lap.lerp(gesture,hold)
    elbowPole.set(.85*k,-.18,.48).transformDirection(root)
    const armBend=linkJoint(shoulder,lap,elbowPole,.268*height,.342*height)
    q.setFromUnitVectors(armRest,direction.subVectors(armBend,shoulder).normalize())
    q.multiply(ease.setFromAxisAngle(armUp,-p.yaw))
    working.compose(shoulder,q,scale.setScalar(height))
    this.write(a0+2,working)
    q.setFromUnitVectors(armRest,direction.subVectors(lap,armBend).normalize())
    q.multiply(ease)
    hinge.compose(armBend,q,scale.setScalar(height))
   }
   this.write(a0+3,hinge)
   if(item){
    const grip=this.point.set(0,-.294,0).applyMatrix4(hinge)
    part(prop,grip.x,grip.y+(p.umbrella?0:.043),grip.z,p.umbrella?-.086:-.303,-p.yaw-.216,p.umbrella?.063:-.04,height)
    this.write(12,prop)
   }
  }
 }
}
