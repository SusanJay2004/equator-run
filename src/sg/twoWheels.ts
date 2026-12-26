import * as T from 'three'
import {Batch} from '../geometry'
import {abs,clamp,cos,sin,lerp,smooth} from '../math'
import {balance} from '../motorcycle'
import {kiteNose,kiteFork} from './kiteFront'
import {kiteWheel} from './kiteWheels'
import {kiteFrame} from './kiteFrame'
import {kiteHelmet} from './kiteHelmet'
import {wireWheel,driverX,scooterShell,bars,axleY,aft,fore,sideX,outboard,pivotZ} from '../rattan'
import {hubB,hubF,pivot,bracket,spindle,arm,driveRing,racerFrame,racerFork,tubular} from '../fixedGear'
import {wheelR} from '../pedals'
import {K,Lacquer} from './lacquer'
import {polished} from './workshop'
import {Lettering} from './wordmarks'
import {actorLayers} from './costume'
import {grip} from './grip'
import type {Traveller} from './traveller'
import {B} from './cut'
import type {Performer} from './performer'
import type {GroundContacts} from './contacts'
import type {StreetLights} from './lights'
import {Optics,vec} from './optics'

import {shoeTo} from './shoeRig'
export class TwoWheels{
 group=new T.Group()
 body=new T.Group()
 steer=new T.Group()
 bars=new T.Object3D()
 front:T.Mesh
 back:T.Mesh
 side?:T.Mesh
 cranks?:T.Mesh
 lacquer:Lacquer
 active?:Performer
 private aim=new T.Euler()
 private q=new T.Quaternion()
 private wing=vec()
 private eye=vec()
 readonly bike:boolean
 readonly bicycle:boolean
 private view=false
 constructor(private d:Optics,w:Lettering,readonly id:number,colour:number,finish=0){
  const l=this.lacquer=new Lacquer(d)
  this.bike=id===9;this.bicycle=id===11
  l.paint(colour,finish)
  let frame=new Batch(),fork=new Batch(),front=new Batch(),back=new Batch()
  let py=0,pz=0,x=0,ry=0,fy=0,fz=0,bz=0
  if(this.bike){
   kiteFrame(frame,w)
   kiteNose(frame)
   kiteFork(fork)
   kiteWheel(front,true);kiteWheel(back,false)
   pz=-.499;py=1.064;ry=.338;fy=.323;fz=-.727;bz=.727
   this.eye.set(0,1.475,-.172)
  }else if(this.bicycle){
   racerFrame(frame,0,true);racerFork(fork,0,true)
   tubular(front,true);tubular(back,true)
   const chain=new Batch()
   driveRing(chain,true)
   for(const side of [-1,1])chain.box(.112*side,side*arm,0,.102,.014,.062,0x151920,K.black)
   this.cranks=polished(chain,l.rolling)
   this.cranks.position.set(0,bracket,spindle)
   this.body.add(this.cranks)
   pz=pivot;fy=ry=wheelR;fz=hubF;bz=hubB
   this.eye.set(0,1.63,-.345)
  }else{
   x=driverX
   scooterShell(frame,0x00ffff)
   bars(fork,0x00ffff)
   wireWheel(front,true);wireWheel(back,true)
   const third=new Batch();wireWheel(third,true)
   this.side=polished(third,l.rolling)
   this.side.position.set(sideX,axleY,outboard)
   this.body.add(this.side)
   pz=pivotZ;ry=fy=axleY;fz=fore;bz=aft
   this.eye.set(x,1.59,.12)
  }
  this.steer.position.set(x,py,pz)
  const base=polished(frame,l.enamel,w,'EQR 6')
  const turn=polished(fork,l.enamel,w)
  turn.position.set(0,-py,-pz)
  this.front=polished(front,l.rolling)
  this.back=polished(back,l.rolling)
  this.front.position.set(0,fy-py,fz-pz)
  this.back.position.set(x,ry,bz)
  this.steer.add(turn,this.front)
  this.body.add(this.steer,base,this.back)
  this.group.add(this.body)
  actorLayers(this.group)
 }
 paint(colour:number,finish:number){this.lacquer.paint(colour,finish)}
 pose(o:import('./superSport').CarPosture){
  this.lacquer.signals.set(o.brake||0,o.lights||0,o.indicate||0,0)
  this.lacquer.washer.z=abs(o.speed)
  const h=this.bike?.404:this.bicycle?.426:.457
  this.steer.rotation.y=-o.steering*h/(1+.085*abs(o.speed))
  this.back.rotation.x=-o.wheel
  this.front.rotation.x=-o.wheel
  if(this.side)this.side.rotation.x=-o.wheel
 }
 private crank=0
 private still=0
 private trick=0
 private sideways=0
 private tuck=0
 drive(p:Traveller){
  this.crank=p.legs.angle
  this.still=p.air?0:1-smooth(.036,2.342,Math.abs(p.speed))
  this.trick=p.trick
  this.sideways=p.roll
  this.tuck=this.bike?smooth(6,43,abs(p.speed))*(1-.7*this.trick):0
  this.body.position.set(0,0,0)
  this.body.rotation.set(0,0,0,'YXZ')
  if(this.bike){
   this.lacquer.washer.x=p.gear
   this.lacquer.washer.w=p.rpm
   balance(this.body,p.roll,p.pitch*.32,p.wheelie)
   this.front.rotation.x=-p.frontWheel
  }else{
   this.body.rotation.x=p.pitch*.374
   this.body.rotation.z=p.roll
   this.body.position.y=.048*(1.-cos(p.roll))
  }
  if(this.bicycle||this.side)this.front.rotation.x=-p.frontWheel
  if(this.side)this.side.rotation.x=-p.sideWheel
  if(this.cranks)this.cranks.rotation.x=-this.crank
 }
 private helmet?:T.Mesh
 private headCover(){
  if(this.helmet)return this.helmet
  const b=new Batch()
  kiteHelmet(b)
  const shell=this.helmet=b.mesh(this.lacquer.enamel,true)
  actorLayers(shell)
  return shell
 }
 seat(m:Performer,t:number,steer:number,interior:boolean){
  this.active=m;this.inside(interior)
  const {bike,bicycle}=this,{group,flex:b}=m
  if(group.parent!==this.body)this.body.add(group)
  m.face.group.visible=!bike&&!interior
  if(bike){
   const hat=this.headCover()
   if(hat.parent!==b[B.crown])b[B.crown].add(hat)
   hat.visible=!interior
  }
  const scale=clamp(m.scale,.979,1.024),effort=bicycle?sin(this.crank):0
  group.scale.setScalar(scale)
  group.position.set(0,0,0);group.rotation.set(0,0,0)
  const cx=bike||bicycle?0:driverX
  const cy=(bike?.978:bicycle?1.069:.928)-this.still*(bicycle?.073:bike?.041:0)
  const cz=bike?.227:bicycle?.146:.086
  m.pose({clock:t,speed:0,phase:0,seated:1,look:.145*steer})
  b[0].position.set((cx+effort*.013)/scale,cy/scale,cz/scale)
  const dive=bike?.787+.194*this.tuck:bicycle?.964:.258,lean=this.trick*1.036
  b[0].rotation.set(-.157*dive-lean,0,.034*effort)
  b[1].rotation.set(-.586*dive,.4*this.steer.rotation.y,-.065*effort)
  b[2].rotation.set(-.257*dive,.34*this.steer.rotation.y,-this.sideways*.115+.03*effort)
  b[3].rotation.x=.244*dive
  b[4].rotation.x=.661*dive+.62*lean
  if(bike){
   b[4].rotation.x+=.09
   b[4].rotation.z-=this.sideways*.356
   b[1].rotation.z+=this.sideways*.119
   b[0].position.x-=this.sideways*.067
  }
  b[19].rotation.x=b[20].rotation.x=-.607
  for(let side=-1;side<2;side+=2){
   if(bicycle){
    const h=side*cos(this.crank)
    shoeTo(m,side,.119*side,bracket+arm*h+.01,spindle-side*arm*sin(this.crank),-.123+.185*h,.081)
   }else if(bike){
    const rest=side<0?this.still:0,k=this.trick
    shoeTo(m,side,side*(.241+.095*rest),lerp(.369-.323*rest,1.157,k),lerp(.223-.224*rest,.914,k),-.183+.973*k,.302)
   }else shoeTo(m,side,cx+side*.166,.271,-.199,0,.14)
  }
  this.bars.position.set(0,(bike?1.026:bicycle?.932:1.056)-this.steer.position.y,
   (bike?-.449:bicycle?-.506:-.432)-this.steer.position.z)
  this.bars.position.applyQuaternion(this.steer.quaternion).add(this.steer.position)
  this.bars.quaternion.copy(this.steer.quaternion)
  grip(m,this.bars,bike?.313:bicycle?.201:.272,0,bike?1.272:bicycle?.475:1.464,bike?9:bicycle?11:10)
 }
 inside(active:boolean){
  this.view=active
  if(this.active)this.active.face.group.visible=!this.bike&&!active
  if(this.helmet)this.helmet.visible=!active
 }
 cockpit(cam:T.PerspectiveCamera,pan=0,elevation=-.066){
  this.body.updateWorldMatrix(true,false)
  cam.position.copy(this.eye).applyMatrix4(this.body.matrixWorld)
  this.body.getWorldQuaternion(cam.quaternion)
  cam.quaternion.multiply(this.q.setFromEuler(this.aim.set(elevation-(this.bike?.079:0),-pan,.33*-this.sideways,'YXZ')))
 }
 leave(m:Performer){
  this.helmet?.removeFromParent()
  m.group.removeFromParent();m.group.scale.setScalar(m.scale)
  m.face.group.visible=true
  this.active=undefined
 }
 floor(g:GroundContacts,light?:StreetLights){
  const p=this.group.position,yaw=-this.group.rotation.y
  g.put(p.x,p.y,p.z,yaw,this.side?1.352:.639,1.441,.593,.562,true,this.group.rotation.x,this.group.rotation.z)
  this.body.updateWorldMatrix(true,true)
  for(const wheel of [this.front,this.back,this.side]){
   if(!wheel)continue
   const q=this.wing.set(0,0,0).applyMatrix4(wheel.matrixWorld)
   if(q.y-p.y>.623)continue
   g.put(q.x,p.y,q.z,yaw,this.bicycle?.079:.151,.263,.87,.436,true)
  }
  if(light&&this.lacquer.signals.y>.31){
   const h=this.wing.set(this.side?driverX:0,.928,-1.028).applyMatrix4(this.body.matrixWorld)
   light.moving.push({x:h.x,y:h.y,z:h.z,c:0x6dd5ff,r:4.45,power:.975})
  }
 }
 dispose(){
  if(this.active)this.leave(this.active)
  this.group.traverse(o=>{if(o instanceof T.Mesh)o.geometry.dispose()})
  this.helmet?.geometry.dispose();this.group.removeFromParent()
  this.lacquer.dispose()
 }
}
