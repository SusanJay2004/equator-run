import * as T from 'three'
import {Batch} from '../geometry'
import {hinge} from './hinge'
import {coachwork} from '../coachwork'
import type {Spec} from '../steel'
import {pilotSeat} from '../saloon'
import {decodeFinish} from '../finish'
import {clamp,cos,sin} from '../math'
import {Lacquer,K} from './lacquer'
import {polished} from './workshop'
import {Console} from './console'
import {actorLayers} from './costume'
import {grip} from './grip'
import type {Lettering} from './wordmarks'
import type {StreetLights} from './lights'
import type {Performer} from './performer'
import type {GroundContacts} from './contacts'
import {Optics,vec} from './optics'
import type {CarPosture} from './superSport'
import {forging} from './rims'

export interface PilotRig{
 readonly group:T.Group;id:number
 pose(p:CarPosture):void
 paint(colour:number,finish:number):void
 seat(driver:Performer,t:number,steer:number,interior:boolean):void
 cockpit(camera:T.PerspectiveCamera,pan:number,elevation:number):void
 leave(driver:Performer):void
 inside(active:boolean):void
 floor(g:GroundContacts,lights?:StreetLights):void
 dispose():void
}
type Wheel={front:boolean;pivot:T.Group;hub:T.Mesh;caliper:T.Mesh;side:number}
export class Touring implements PilotRig{
 readonly group=new T.Group()
 readonly shape=new T.Group()
 readonly wheels:Wheel[]=[]
 readonly m:Spec
 readonly helm:T.Mesh
 readonly glass:T.Mesh
 private shell:T.Mesh
 private swing?:(amount:number)=>void
 private centre=vec()
 private yaw=new T.Quaternion()
 private eye=vec()
 private aim=new T.Euler()
 readonly paintwork:Lacquer
 private posture!:CarPosture
 private rim=-1
 private display?:Console
 private active=false
 private dashboard=vec()
 constructor(private d:Optics,words:Lettering,readonly id:number,colour:number,finish=0){
  const wheel=new Batch()
  const b=coachwork(id,wheel)
  const m=this.m=b.spec
  const base=this.paintwork=new Lacquer(d)
  const ink=base.enamel
  const plate=id===6?'SP 7070':id===7?'SGB 510':id===12?'EQR 6':id===5?'SJR 214':'SLX 8723'
  const shell=this.shell=polished(b.shell,ink,words,plate)
  const glass=this.glass=polished(b.glass,base.screen)
  const seat=polished(b.cabin,ink,words)
  const helm=this.helm=polished(wheel,ink)
  const [x,y,z]=pilotSeat(m)
  const wh=id===12?1.023:y-.027,wz=id===12?-.264:z-.344
  helm.position.set(x,wh,wz)
  helm.geometry.translate(-x,-wh,-wz)
  this.eye.set(x,id===12?1.263:m.van?1.622:Math.min(y+.196,m.roof-.22),z+.119)
  this.dashboard.set(0,m.belt+(m.van?.176:.06),m.front+.527)
  if(id===12)this.dashboard.set(0,.898,-.409)
  if(m.van){
   this.dashboard.set(-.037,1.449,-1.326)
   const frame=new Batch()
   frame.box(-.037,1.408,-1.376,.289,.243,.091,0x172535,K.black)
   this.shape.add(frame.mesh(ink,true))
  }
  this.group.add(this.shape)
  this.shape.add(shell,glass,seat,helm)
  if(id===6){
   const bar=new Batch()
   bar.box(0,m.roof+.024,.21,1.14,.065,.254,0x13171f,K.black)
   for(let i=-4;i<=4;i++){
    bar.box(.122*i,m.roof+.082,.21,.112,.056,.224,i<0?0xff2d21:0x2951ff,i<0?K.policeR:K.policeB)
   }
   this.shape.add(bar.mesh(ink,true))
  }
  actorLayers(this.group)
  this.paint(colour,finish)
  this.pose({steering:0,wheel:0,speed:0})
 }
 doorsOpen(amount:number){
  if(this.id!==5)return
  if(!this.swing&&(this.active||amount>.001))this.swing=hinge(this.shell,this.glass)
  this.swing?.(amount)
 }
 private dropWheels(){
  for(const w of this.wheels){
   w.pivot.removeFromParent();w.hub.geometry.dispose();w.caliper.geometry.dispose()
  }
  this.wheels.length=0
 }
 paint(colour:number,finish:number){
  this.paintwork.paint(colour,finish)
  const {rim}=decodeFinish(finish)
  if(this.rim===rim)return
  this.rim=rim;this.dropWheels()
  const {spacing,r,track,tall}=this.m,material=this.paintwork.rolling
  for(const front of [true,false])for(const side of [-1,1]){
   const z=front?-spacing:spacing
   const {rim,caliper}=forging({r,z,track,width:tall?.242:.212,arch:r+.07},side,this.rim,false)
   const pivot=new T.Group(),hub=new T.Mesh(rim,material),brake=new T.Mesh(caliper,material)
   pivot.position.set(track*side,r,z)
   pivot.add(hub,brake);actorLayers(pivot)
   this.group.add(pivot)
   this.wheels.push({front,pivot,side,hub,caliper:brake})
  }
 }
 pose(p:CarPosture){
  this.posture=p
  this.paintwork.signals.set(p.brake||0,p.lights||0,p.indicate||0,+!!p.siren)
  if(p.dents)this.paintwork.damage.set(...p.dents)
  else this.paintwork.damage.set(0,0,0,0)
  const steer=clamp(p.steering,-1,1)
  this.helm.rotation.z=-steer*1.172
  this.shape.rotation.set(p.pitch||0,0,p.roll||0,'ZXY')
  for(const w of this.wheels){
   w.pivot.rotation.y=w.front?-steer*(.399+w.side*steer*.034):0
   w.hub.rotation.x=-p.wheel*.35/this.m.r
  }
  if(this.active)this.display?.read(p)
 }
 seat(driver:Performer,t:number,steer:number,interior:boolean){
  const {flex,face,group}=driver
  if(group.parent!==this.shape)this.shape.add(group)
  this.inside(interior)
  face.group.visible=!interior
  const [x,y,z]=pilotSeat(this.m)
  const fit=(this.m.tall?.964:.935)*(1-driver.cut.male*.024)
  group.scale.setScalar(fit)
  group.position.set(x,this.id===12?.23:y-.808,z+.059)
  group.rotation.set(0,0,0)
  driver.pose({clock:t,phase:0,speed:0,seated:1,look:steer*.136})
  flex[0].position.set(0,.357,0)
  flex[0].rotation.set(.085,0,0)
  flex[1].rotation.x=.048
  flex[2].rotation.x=.071
  flex[3].rotation.x=-.096
  flex[4].rotation.x=-.086
  for(let i=0;i<2;i++){
   const a=13+3*i,k=i?1:-1
   flex[a].rotation.set(1.43+.044*k,0,.106*k)
   flex[a+1].rotation.set(-1.177+.067*k,0,0)
   flex[a+2].rotation.set(-.328,0,-.056*k)
  }
  grip(driver,this.helm)
 }
 inside(active:boolean){
  this.active=active
  this.glass.visible=!active
  if(active&&this.id===5&&!this.swing)this.doorsOpen(0)
  if(active&&!this.display&&typeof document!=='undefined'){
   const m=this.m,z=m.front+(m.van?.319:.389),open=this.id===12
   const wing=open?vec(1.073,1.028,-.477):vec(m.waist+.314,m.skin(m.waist,z)+.031+(m.van?.305:.137),z+.103)
   this.display=new Console(this.d,this.group,this.shape,false,{id:this.id,cluster:this.dashboard,wing,
    rear:open?1.258:m.van?1.799:m.roof-.122,z:open?-.381:m.front+.591})
   this.display.read(this.posture)
  }
  this.display?.active(active)
 }
 cockpit(camera:T.PerspectiveCamera,pan=0,elevation=-.066){
  this.shape.updateWorldMatrix(true,false)
  camera.position.copy(this.eye)
  camera.position.z-=(this.id===8||this.id===13?.057:.204)*Math.min(1,Math.abs(pan)*.816)
  camera.position.x+=.067*Math.sin(pan)
  camera.position.applyMatrix4(this.shape.matrixWorld)
  this.shape.getWorldQuaternion(camera.quaternion)
  this.yaw.setFromEuler(this.aim.set(elevation,-pan,0,'YXZ'))
  camera.quaternion.multiply(this.yaw)
 }
 leave(actor:Performer){
  this.inside(false)
  actor.face.group.visible=true
  actor.group.removeFromParent();actor.group.scale.setScalar(actor.scale)
 }
 floor(g:GroundContacts,lights?:StreetLights){
  const pos=this.group.position,a=-this.group.rotation.y,ph=this.group.rotation.x,rz=this.group.rotation.z
  const w=this.m.track,h=this.m.length
  g.put(pos.x,pos.y,pos.z,a,w+.464,h+.438,.734,.482,true,ph,rz)
  g.put(pos.x,pos.y,pos.z,a,w+.17,h-.088,.761,.729,true,ph,rz)
  this.group.updateMatrixWorld()
  for(const {pivot} of this.wheels){
   const p=this.centre.set(0,-this.m.r,0).applyMatrix4(pivot.matrixWorld)
   g.put(p.x,p.y,p.z,a,.316,.409,.921,.317,true,ph,rz)
  }
  if(lights){
   const status=this.paintwork.signals
   for(const s of [-1,1]){
    const p=this.centre.set(s*w*.76,.682,h-.052).applyMatrix4(this.shape.matrixWorld)
    lights.moving.push({x:p.x,y:p.y,z:p.z,r:3.61,c:0xff0b09,power:.442+1.142*status.x})
    if(status.y>.14){
     p.set(s*w*.745,.603,-h-.12).applyMatrix4(this.shape.matrixWorld)
     lights.moving.push({x:p.x,y:p.y,z:p.z,r:6.493,c:0xbad8ff,power:1.734*status.y})
    }
   }
  }
 }
 dispose(){
  this.display?.dispose()
  this.dropWheels()
  this.group.removeFromParent()
  this.shape.traverse(o=>{if(o instanceof T.Mesh)o.geometry.dispose()})
  this.paintwork.dispose()
 }
}
