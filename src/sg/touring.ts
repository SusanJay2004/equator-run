import * as T from 'three'
import {Batch} from '../geometry'
import {hinge} from './hinge'
import {bintang,roadsterPane} from '../bintang'
import {pedals} from './cabin'
import {Wipers} from './blades'
import {cityShell} from './streetBody'
import {placement,roadCabin} from './roadCabin'
import {decodeFinish} from '../finish'
import {clamp,cos,sin} from '../math'
import {Lacquer,K} from './lacquer'
import {polished} from './workshop'
import {Console} from './console'
import {actorLayers} from './costume'
import {grip} from './grip'
import {footwell} from './shoeRig'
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
 readonly m:{front:number;back:number;r:number;track:number;length:number}
 readonly wipers?:Wipers
 private pilot?:ReturnType<typeof placement>
 private liner?:T.Mesh
 private opened=0
 private wing=vec()
 private rear=vec()
 readonly helm:T.Mesh
 readonly glass:T.Mesh
 readonly shell:T.Mesh
 readonly cabin:T.Mesh
 get wheelStyle(){return this.rim}
 private swing?:(amount:number)=>void
 private mounts:ReturnType<typeof cityShell>['mounts']=[]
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
  const base=this.paintwork=new Lacquer(d)
  const ink=base.enamel
  if(id===12){
   const wheel=new Batch()
   const b=bintang(id,wheel,true),c=b.spec
   const {length,track,r,spacing}=c
   this.m={length,track,r,front:-spacing,back:spacing}
   this.shell=polished(b.shell,ink,words,'EQR 6')
   this.glass=polished(b.glass,base.screen)
   const tag=this.glass.geometry.getAttribute('surface')
   for(let j=0;j<tag.count;j++)tag.setX(j,K.screen)
   this.wipers=new Wipers({pane:roadsterPane},ink,K.black,K.alloy)
   this.shape.add(this.wipers.mesh)
   this.helm=polished(wheel,ink)
   this.helm.position.set(.391,1.023,-.264)
   this.helm.geometry.translate(-.391,-1.023,.264)
   this.eye.set(.391,1.202,.206)
   this.dashboard.set(0,.898,-.409)
   this.wing.set(1.073,1.028,-.477)
   this.rear.set(0,1.258,-.381)
   pedals(b.cabin,.391,.146,.287,.714)
   this.shape.add(this.cabin=polished(b.cabin,ink,words))
  }else{
   const {spec,body,glass,wing,screen,mounts}=cityShell(id,words)
   this.mounts=mounts
   const {half:length,track,radius:r,front,back}=spec
   this.m={length,track,r,front,back}
   const seat=this.pilot=placement(spec)
   base.lining.set(spec.beam+.022,spec.glass0-.017)
   const {cabin,wheel,trim}=roadCabin(spec,words)
   this.shell=new T.Mesh(body,ink)
   this.glass=new T.Mesh(glass,base.screen)
   this.glass.renderOrder=9
   this.helm=new T.Mesh(wheel,ink)
   this.helm.position.fromArray(seat.wheel)
   this.eye.fromArray(seat.eye)
   this.wing.fromArray(wing)
   this.rear.fromArray(seat.rear)
   this.dashboard.fromArray(seat.cluster)
   this.wipers=new Wipers(screen,ink,K.black,K.alloy)
   this.shape.add(this.cabin=new T.Mesh(cabin,ink),this.wipers.mesh)
   if(trim)this.shape.add(this.liner=new T.Mesh(trim,ink))
  }
  this.group.add(this.shape)
  this.shape.add(this.shell,this.glass,this.helm)
  actorLayers(this.group)
  this.paint(colour,finish)
  this.pose({steering:0,wheel:0,speed:0})
 }
 doorsOpen(amount:number){
  if(this.id!==5)return
  if(!this.swing&&(this.active||amount>.001)){
   this.swing=hinge(this.shell,this.glass,this.liner!,this.mounts)
   this.liner=undefined
  }
  this.swing?.(this.opened=amount)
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
  const {r,track}=this.m,material=this.paintwork.rolling
  for(const front of [true,false])for(const side of [-1,1]){
   const z=front?this.m.front:this.m.back
   const {rim,caliper}=forging({r,z,track,width:this.pilot?.219:.212,arch:r+.07},side,this.rim,false)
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
  this.helm.rotation.set(this.pilot?-.235:0,0,-steer*1.172,'XYZ')
  this.paintwork.washer.z=Math.abs(p.speed)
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
  const pilot=this.pilot
  const fit=(pilot?.fit??.935)*(1-driver.cut.male*.024)
  group.scale.setScalar(fit)
  if(pilot)group.position.set(pilot.x,pilot.hip-fit*.357,pilot.z)
  else group.position.set(.391,.23,.146)
  group.rotation.set(0,0,0)
  driver.pose({clock:t,phase:0,speed:0,seated:1,look:steer*.136})
  flex[0].position.set(0,.357,0)
  flex[0].rotation.set(.085,0,0)
  flex[1].rotation.x=.048
  flex[2].rotation.x=.071
  flex[3].rotation.x=-.096
  flex[4].rotation.x=-.086
  footwell(driver,pilot?.floor??.287,pilot?.ahead??.714,this.posture?.brake)
  if(pilot)grip(driver,this.helm)
  else grip(driver,this.helm,.188,.033)
 }
 sweep(t:number,rain:number){
  if(!this.wipers)return
  this.paintwork.washer.x=this.wipers.move(t,rain)
  this.paintwork.washer.w=rain
  this.glass.visible=!this.active||rain>.012
  this.swing?.(this.opened)
 }
 inside(active:boolean){
  this.active=active
  this.paintwork.washer.y=+active
  this.glass.visible=!active||this.paintwork.washer.w>.012
  if(active&&this.id===5&&!this.swing)this.doorsOpen(0)
  else this.swing?.(this.opened)
  if(active&&!this.display&&typeof document!=='undefined'){
   this.display=new Console(this.d,this.group,this.shape,false,{id:this.id,cluster:this.dashboard,wing:this.wing,
    rear:this.rear.y,z:this.rear.z,dials:this.pilot?new T.Vector3().fromArray(this.pilot.dials):undefined})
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
