import * as T from 'three'
import {Batch} from '../geometry'
import {abs,clamp,cos,sin,lerp,smooth} from '../math'
import {kiteKit,balance} from '../motorcycle'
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

const socket=vec(),dir=vec(),head=vec(),hinge=vec(),pole=vec(),bind=vec(),reach=vec()
const up=new T.Quaternion(),low=new T.Quaternion(),toe=new T.Quaternion(),temp=new T.Quaternion()
const pitch=new T.Euler()
/** Aim knee and ankle independently at each pedal or foot peg, preserving
 * the two rest lengths. The toe pitch compensates for crank position. */
export function shoeTo(m:Performer,side:number,x:number,y:number,z:number,tilt:number,spread:number){
 const n=side>0?B.thighR:B.thighL
 const [a,b,c]=[m.flex[n],m.flex[n+1],m.flex[n+2]]
 const base=m.flex[0]
 socket.copy(a.position).applyQuaternion(base.quaternion).add(base.position)
 const t=head.set(x,y,z).sub(m.group.position).multiplyScalar(1/m.group.scale.x)
 toe.setFromEuler(pitch.set(tilt,-.048*side,0,'YXZ'))
 t.add(reach.set(0,.113,.075).applyQuaternion(toe))
 const l1=b.position.length(),l2=c.position.length()
 dir.subVectors(t,socket)
 const d=clamp(dir.length(),.078,l1+l2-.0001)
 dir.normalize()
 const u=(l1*l1+d*d-l2*l2)/(2*d)
 const height=Math.sqrt(Math.max(0,l1*l1-u*u))
 pole.set(spread*side,.21,-1)
 pole.addScaledVector(dir,-pole.dot(dir)).normalize()
 hinge.copy(socket).addScaledVector(dir,u).addScaledVector(pole,height)
 t.copy(socket).addScaledVector(dir,d)
 up.setFromUnitVectors(bind.copy(b.position).normalize(),reach.subVectors(hinge,socket).normalize())
 low.setFromUnitVectors(bind.copy(c.position).normalize(),reach.subVectors(t,hinge).normalize())
 a.quaternion.copy(base.quaternion).invert().multiply(up)
 b.quaternion.copy(up).invert().multiply(low)
 c.quaternion.copy(low).invert().multiply(toe)
}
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
   const kit=kiteKit()
   frame=kit.frame;fork=kit.fork;front=kit.front;back=kit.back
   pz=kit.stemZ;py=kit.stemY;ry=.338;fy=.323;fz=-.727;bz=.727
   // Twin rear strokes and pulse line under the wing.
   for(const side of [-1,1]){
    frame.beam([.083*side,.982,.814],[.047*side,.968,.916],.019,0xff3405,K.tail)
    frame.beam([.183*side,.756,.436],[.238*side,.833,-.101],.009,0x57efff,K.driving)
   }
   this.eye.set(0,1.58,-.311)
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
  this.lacquer.signals.set(o.brake||0,o.lights||0,0,0)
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
 drive(p:Traveller){
  this.crank=p.legs.angle
  this.still=p.air?0:1-smooth(.036,2.342,Math.abs(p.speed))
  this.trick=p.trick
  this.sideways=p.roll
  this.body.position.set(0,0,0)
  this.body.rotation.set(0,0,0,'YXZ')
  if(this.bike){
   balance(this.body,p.roll,p.pitch*.32,p.wheelie)
   this.front.rotation.x=-p.frontWheel
  }else{
   this.body.rotation.x=p.pitch*.374
   this.body.rotation.z=p.roll
   this.body.position.y=.048*(1.-cos(p.roll))
  }
  if(this.side)this.side.rotation.x=-p.sideWheel
  if(this.cranks)this.cranks.rotation.x=-this.crank
 }
 private helmet?:T.Mesh
 private headCover(){
  if(this.helmet)return this.helmet
  const b=new Batch(),carbon=0x111829,silver=0xc2cdda,white=0xf6ffff
  b.oval(0,.084,-.011,.135,.161,.166,0xfeffff,K.coat,36,24)
  b.oval(0,.038,-.041,.132,.132,.151,carbon,K.carbon,32,23)
  b.oval(0,.105,-.067,.136,.091,.129,0x15243d,K.gloss,42,28)
  b.oval(0,.023,-.093,.108,.049,.096,white,K.coat,28,15)
  b.oval(0,.011,-.169,.062,.026,.023,carbon,K.mesh,18,12)
  for(const side of [-1,1]){
   b.tube([.119*side,.088,-.023],[.137*side,.088,-.023],.027,carbon,K.black,20)
   b.tube([.131*side,.088,-.023],[.139*side,.088,-.023],.016,silver,K.silver,16)
   for(let i=0;i<3;i++)b.beam([.126*side,.048+i*.011,.045],[.097*side,.068+i*.011,.103],.006,carbon,K.leather)
   b.beam([.117*side,.074,.065],[.016*side,.049,.148],.012,0x80ecff,K.driving)
   for(let j=0;j<28;j++){
    const path=(i:number):[number,number,number]=>{
     const a=.896+2.946*i/28
     return [.064*side,.083+.144*sin(a),-.012+.148*cos(a)]
    }
    b.beam(path(j),path(j+1),.008,carbon,K.carbon)
   }
  }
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
  const dive=bike?.787:bicycle?.964:.258,lean=this.trick*1.036
  b[0].rotation.set(-.157*dive-lean,0,.034*effort)
  b[1].rotation.set(-.586*dive,.4*this.steer.rotation.y,-.065*effort)
  b[2].rotation.set(-.257*dive,.34*this.steer.rotation.y,-this.sideways*.115+.03*effort)
  b[3].rotation.x=.244*dive
  b[4].rotation.x=.661*dive+.62*lean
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
  this.bars.position.set(0,(bike?1.026:bicycle?.941:1.069)-this.steer.position.y,
   (bike?-.449:bicycle?-.521:-.444)-this.steer.position.z)
  this.bars.position.applyQuaternion(this.steer.quaternion).add(this.steer.position)
  this.bars.quaternion.copy(this.steer.quaternion)
  grip(m,this.bars,bike?.313:bicycle?.201:.272,0,.946)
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
  cam.quaternion.multiply(this.q.setFromEuler(this.aim.set(elevation,-pan,.33*-this.sideways,'YXZ')))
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
