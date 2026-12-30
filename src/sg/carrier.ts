import * as T from 'three'
import type {GroundContacts} from './contacts'
import type {StreetLights} from './lights'
import type {CarPosture} from './superSport'
import {MultiDisplay} from './multiDisplay'
import {Lacquer} from './lacquer'
import {grip} from './grip'
import {actorLayers} from './costume'
import {Optics,vec} from './optics'
import {Performer} from './performer'
import type {PilotRig} from './touring'
import {Batch} from '../geometry'
import {clamp} from '../math'

// Shared mounting points for the motor launch, rotorcraft and utility cabs.
// World, sprung chassis and mounted control are kept in separate spaces.
export abstract class Carrier implements PilotRig{
 readonly group=new T.Group()
 readonly chassis=new T.Group()
 readonly paintwork:Lacquer
 protected eye=vec()
 protected seatPose=vec()
 protected glass=new T.Group()
 protected control=new T.Group()
 protected pilot?:Performer
 protected gauge?:MultiDisplay
 protected pan=new T.Quaternion()
 protected aim=new T.Euler()
 protected posture!:CarPosture
 protected seatScale=.938
 protected open=false
 protected bars=.166
 protected resting=.033
 protected gloveAngle=1.733
 protected view=false
 protected paintId:number
 constructor(readonly d:Optics,readonly id:number,colour:number,finish=0){
  this.group.add(this.chassis)
  this.chassis.add(this.glass,this.control)
  this.paintwork=new Lacquer(d)
  this.paintId=colour
  this.paint(colour,finish)
 }
 protected attach(b:Batch,g?:Batch){
  if(b.count)this.chassis.add(b.mesh(this.paintwork.enamel,true))
  if(g?.count){
   const shade=g.mesh(this.paintwork.screen,true)
   shade.renderOrder=9
   this.glass.add(shade)
  }
  actorLayers(this.group)
  this.pose({speed:0,steering:0,wheel:0})
 }
 paint(c:number,finish:number){this.paintwork.paint(c,finish);this.paintId=c}
 pose(p:CarPosture){
  this.posture=p
  if(this.gauge&&this.view)this.gauge.display(p)
  this.paintwork.signals.set(p.brake||0,p.lights||0,p.indicate||0,+!!p.siren)
  this.control.rotation.z=-clamp(p.steering,-1,1)*.994
  this.chassis.rotation.set(p.pitch||0,0,p.roll||0,'ZXY')
 }
 seat(m:Performer,t:number,steer:number,interior:boolean){
  this.pilot=m;this.inside(interior)
  const {flex:b,group}=m
  if(group.parent!==this.chassis)this.chassis.add(group)
  group.position.copy(this.seatPose)
  group.rotation.set(0,0,0)
  group.scale.setScalar(this.seatScale*(1.-m.cut.male*.016))
  m.pose({clock:t,phase:0,speed:0,seated:1,look:.204*steer})
  const jet=this.id===-3
  b[0].position.set(0,jet?.415:.357,0);b[0].rotation.set(.01,0,0)
  b[1].rotation.x=.03;b[2].rotation.x=.052;b[3].rotation.x=-.073;b[4].rotation.x=-.067
  for(let i=0;i<2;i++){
   const n=13+3*i,k=i?1:-1
   if(jet){
    // High knees above the raised keel, with feet extended to the
    // rudder pedals and enough room through a full deflection of the yoke.
    b[n].rotation.set(1.941,-k*.365,k*.022,'YXZ')
    b[n+1].rotation.set(-.787,k*.212,0,'YXZ')
    b[n+2].rotation.set(-.911,k*.083,-k*.041)
    continue
   }
   b[n].rotation.set(1.515-.02*k,0,.132*k)
   b[n+1].rotation.set(-1.331+.06*k,0,0)
   b[n+2].rotation.set(-.22,0,-.061*k)
  }
  grip(m,this.control,this.bars,this.resting,this.gloveAngle)
 }
 inside(active:boolean){
  this.view=active
  if(this.gauge){
   this.gauge.screen.visible=active
   if(active&&this.posture)this.gauge.display(this.posture)
  }
  this.glass.visible=!active||this.open
  if(this.pilot)this.pilot.face.group.visible=!active
 }
 cockpit(camera:T.PerspectiveCamera,pan=0,elevation=-.066){
  this.chassis.updateWorldMatrix(true,false)
  camera.position.copy(this.eye).applyMatrix4(this.chassis.matrixWorld)
  this.chassis.getWorldQuaternion(camera.quaternion)
  camera.quaternion.multiply(this.pan.setFromEuler(this.aim.set(elevation,-pan,0,'YXZ')))
 }
 leave(actor:Performer){
  this.inside(false)
  this.pilot=undefined
  actor.face.group.visible=true
  actor.group.removeFromParent();actor.group.scale.setScalar(actor.scale)
 }
 floor(_g:GroundContacts,_lights?:StreetLights){}
 dispose(){
  if(this.pilot)this.leave(this.pilot)
  this.group.removeFromParent()
  this.group.traverse(o=>{if(o instanceof T.Mesh)o.geometry.dispose()})
  this.gauge?.dispose()
  this.paintwork.dispose()
 }
}
