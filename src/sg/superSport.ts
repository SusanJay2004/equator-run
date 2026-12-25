import {Console} from './console'
import {Wipers} from './blades'
import {grip} from './grip'
import type {Performer} from './performer'
import * as T from 'three'
import {L,Optics,vec} from './optics'
import {Coach} from './coach'
import {K,Lacquer} from './lacquer'
import {shell} from './hull'
import {cabin,atWheel,wheelH,hipX,bucketZ} from './cabin'
import {ends} from './fairing'
import {forging} from './rims'
import {Lettering} from './wordmarks'
import {GroundContacts} from './contacts'
import {StreetLights} from './lights'
import {actorLayers} from './costume'
import {decodeFinish,Dent} from '../finish'
import {sin,cos,clamp,lerp,smooth} from '../math'
export interface CarPosture{
 steering:number;wheel:number;speed:number;pitch?:number;roll?:number;sink?:number
 brake?:number;lights?:number;indicate?:number;siren?:boolean;dents?:Dent;spoiler?:number
}
export class SuperSport{
 readonly group=new T.Group()
 readonly shape=new T.Group()
 readonly shell:T.Mesh
 readonly cabin:T.Mesh
 readonly glass:T.Mesh
 readonly fin:T.Mesh
 readonly control:T.Mesh
 readonly lacquer:Lacquer
 readonly wipers?:Wipers
 readonly template:Coach
 readonly wheels:{pivot:T.Group,hub:T.Mesh,brake:T.Mesh,i:number,side:number}[]=[]
 readonly wheelsGeo=new Map<string,{rim:T.BufferGeometry,caliper:T.BufferGeometry}>()
 private wheelKey=-1
 private spot=vec()
 private cabinView=false
 private instruments?:Console
 private posture!:CarPosture
 constructor(readonly d:Optics,w:Lettering,readonly id:number,colour:number,finish=0,readonly quality=0){
  const c=this.template=new Coach(id,w,quality)
  this.lacquer=new Lacquer(d)
  shell(c);ends(c);cabin(c)
  const {enamel,screen}=this.lacquer
  this.shell=c.b.mesh(enamel,true)
  this.glass=c.glass.mesh(screen,true)
  this.cabin=c.cabin.mesh(enamel,true)
  this.fin=c.fin.mesh(enamel,true)
  this.control=c.wheel.mesh(enamel,true)
  this.control.position.set(hipX,wheelH(c.fast)+.019,atWheel(c.fast)+.119)
  this.glass.renderOrder=9
  this.shape.add(this.cabin,this.shell,this.glass,this.fin,this.control)
  if(c.hero){
   this.wipers=new Wipers(c,enamel,K.black,K.alloy)
   this.shape.add(this.wipers.mesh)
  }
  this.group.add(this.shape)
  this.paint(colour,finish)
  this.pose({steering:0,wheel:0,speed:0})
  actorLayers(this.group)
  this.cabin.layers.set(L.cabin);this.control.layers.set(L.cabin)
 }
 paint(colour:number,finish:number){
  const c=this.template
  this.lacquer.paint(colour,finish)
  const {rim}=decodeFinish(finish)
  if(this.wheelKey===rim)return
  this.wheelKey=rim
  for(const {pivot} of this.wheels)pivot.removeFromParent()
  this.wheels.length=0
  for(const [i,axis] of c.axles.entries())for(const side of [-1,1]){
   const k=[rim,i,side].join(':')
   let g=this.wheelsGeo.get(k)
   if(!g){g=forging(axis,side,rim,c.fast,c.hero);this.wheelsGeo.set(k,g)}
   const pivot=new T.Group()
   pivot.position.set(side*axis.track,axis.r,axis.z)
   const hub=new T.Mesh(g.rim,this.lacquer.rolling),brake=new T.Mesh(g.caliper,this.lacquer.rolling)
   pivot.add(brake,hub)
   this.group.add(pivot)
   actorLayers(pivot)
   this.wheels.push({pivot,hub,brake,i,side})
  }
 }
 pose(p:CarPosture){
  this.posture=p
  this.lacquer.washer.z=Math.abs(p.speed)
  if(this.cabinView)this.instruments?.read(p)
  const c=this.template,l=this.lacquer
  const steer=clamp(p.steering,-1,1)
  l.signals.set(p.brake||0,p.lights||0,p.indicate||0,+!!p.siren)
  if(p.dents)l.damage.set(...p.dents)
  else l.damage.set(0,0,0,0)
  for(const {pivot,i,hub,side} of this.wheels){
   const turn=i===0?-steer*(.424+.041*side*steer):0
   pivot.rotation.set(0,turn,.019*side,'YXZ')
   // Negative scrub radius, with the hub moving slightly inward near lock.
   pivot.position.x=side*(c.axles[i].track-.031*Math.abs(turn))
   hub.rotation.x=-p.wheel*(i===0?1:c.spec.front.r/c.spec.rear.r)
  }
  this.shape.rotation.set(p.pitch||0,0,p.roll||0,'ZXY')
  this.shape.position.y=p.sink||0
  this.control.rotation.set(-.273,0,-steer*1.172,'XYZ')
  const raise=p.spoiler??smooth(18,56,Math.abs(p.speed))
  this.fin.position.set(0,(c.fast?.986:.851)+raise*(c.fast?.05:.087),c.spec.tail-.191)
  this.fin.rotation.x=-.117*raise
 }
 // The rig stays in vehicle space to avoid animation jitter when crossing
 // the eastern/western extents of the island.
 seat(driver:Performer,t:number,steer=0,interior=false){
  const {group,flex,face,cut}=driver
  const fast=this.template.fast
  if(group.parent!==this.shape){this.shape.add(group);actorLayers(group,L.cabin)}
  const fit=(fast?.816:.869)*(1.-cut.male*.018)
  const y=(fast?.132:.16)-(driver.id===2?.019:0)
  group.scale.setScalar(fit)
  group.position.set(hipX,y,bucketZ(fast))
  group.rotation.set(0,0,0)
  face.group.visible=!interior
  this.inside(interior)
  driver.pose({clock:t,phase:0,speed:0,seated:1,look:.171*steer})
  const base=flex[0]
  base.rotation.set(.067,0,0)
  base.position.set(0,.35,0)
  flex[1].rotation.x=.058
  flex[2].rotation.x=.028
  flex[3].rotation.x=-.074
  flex[4].rotation.x=-.068
  for(let i=0;i<2;i++){
   const k=i?1:-1,leg=13+3*i
   flex[leg].rotation.set(1.783+.027*k,0,.053*k)
   flex[leg+1].rotation.set(-.966+.114*k,0,0)
   flex[leg+2].rotation.set(-.362,0,-.04*k)
  }
  grip(driver,this.control)
 }
 cockpit(camera:T.PerspectiveCamera,pan=0,elevation=-.066){
  const fast=this.template.fast
  const point=this.spot.set(hipX,fast?.909:.979,bucketZ(fast)+.036)
  this.shape.updateWorldMatrix(true,false)
  camera.position.copy(point.applyMatrix4(this.shape.matrixWorld))
  this.shape.getWorldQuaternion(camera.quaternion)
  this.aim.setFromEuler(this.euler.set(elevation,-pan,0,'YXZ'))
  camera.quaternion.multiply(this.aim)
 }
 leave(driver:Performer){
  this.inside(false)
  driver.face.group.visible=true
  driver.group.removeFromParent();actorLayers(driver.group);driver.group.scale.setScalar(driver.scale)
 }
 private aim=new T.Quaternion()
 private euler=new T.Euler()
 sweep(t:number,rain:number){
  const state=this.lacquer.washer
  state.w=rain
  state.x=this.wipers?.move(t,rain)??0
  this.glass.visible=!this.cabinView||rain>.012
 }
 inside(active:boolean){
  this.cabinView=active
  this.lacquer.washer.y=+active
  this.glass.visible=!active||this.lacquer.washer.w>.012
  if(active&&!this.instruments&&typeof document!=='undefined'){
   this.instruments=new Console(this.d,this.group,this.shape,this.template.fast)
   this.instruments.read(this.posture)
  }
  this.instruments?.active(active)
 }
 floor(g:GroundContacts,glow?:StreetLights){
  const pos=this.group.position,a=-this.group.rotation.y,ph=this.group.rotation.x,rz=this.group.rotation.z
  g.put(pos.x,pos.y,pos.z,a,1.576,2.873,.632,.48,true,ph,rz)
  g.put(pos.x,pos.y,pos.z,a,1.098,2.322,.752,.686,true,ph,rz)
  this.group.updateMatrixWorld()
  for(const {pivot,i} of this.wheels){
   const p=this.spot.set(0,-this.template.axles[i].r,0).applyMatrix4(pivot.matrixWorld)
   g.put(p.x,p.y,p.z,a,.305,.376,.927,.283,true,ph,rz)
  }
  if(glow){
   const status=this.lacquer.signals
   for(const s of [-1,1]){
    const p=this.spot.set(s*.66,.543,this.template.spec.tail-.066).applyMatrix4(this.shape.matrixWorld)
    glow.moving.push({x:p.x,y:p.y,z:p.z,r:3.84,c:0xff0c02,power:.534+1.004*status.x})
    if(status.y>.05){
     p.set(s*.68,.498,this.template.spec.nose-.059).applyMatrix4(this.shape.matrixWorld)
     glow.moving.push({x:p.x,y:p.y,z:p.z,r:6.31,c:0xc5eeff,power:status.y*1.974})
    }
   }
  }
 }
 dispose(){
  this.wipers?.dispose()
  this.instruments?.dispose()
  this.group.removeFromParent()
  this.shell.geometry.dispose();this.cabin.geometry.dispose();this.glass.geometry.dispose()
  this.fin.geometry.dispose();this.control.geometry.dispose()
  for(const g of this.wheelsGeo.values()){g.caliper.dispose();g.rim.dispose()}
  this.wheelsGeo.clear();this.lacquer.dispose()
 }
}
