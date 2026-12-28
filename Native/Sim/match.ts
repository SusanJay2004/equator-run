import {Euler,Quaternion,Vector3,PerspectiveCamera,Group} from 'three'
import {Excursion,lens} from './excursion'
import {Motion} from './actor'
import {animateHuman,prop3} from './windRig'
import type {Input} from '../../src/motion'
import type {P} from '../../src/math'
import type {Frame} from './desk'
import type {SceneProps} from './sceneProps'
import type {Moment} from '../../src/sg/moment'
import type {Waypoint} from '../../src/sg/places'
import type {Cue} from '../../src/sg/soundCues'
import type {Driver} from './driver'

type Pt=P&{y:number}
export const command=(k:string)=>k==='Space'||k==='Enter'?k:k==='Shift'?'ShiftLeft':/^(Up|Down|Left|Right)$/.test(k)?'Arrow'+k:/^\d$/.test(k)?'Digit'+k:'Key'+k
export abstract class Match extends Excursion{
 readonly focus=new Group()
 readonly cam=new PerspectiveCamera(56,16/9,.04,15000)
 readonly hero:Motion
 private receipt?:Moment
 get finished(){return !!this.receipt}
 constructor(g:Driver,readonly door:Waypoint,at:Pt,origin:P={x:0,z:0},readonly heading=0){
  super(g)
  const stage=this.focus
  stage.rotation.y=-heading
  stage.position.set(-origin.x,0,-origin.z).applyQuaternion(stage.quaternion).add(new Vector3(at.x,at.y,at.z))
  stage.updateMatrixWorld()
  this.hero=new Motion(g.i.active)
 }
 point(v:Pt){
  return new Vector3(v.x,v.y,v.z).applyMatrix4(this.focus.matrixWorld)
 }
 start(){
  const {i}=this.g
  this.restore=i.borrow()
  i.p.mode='foot'
  i.follow.set(this.door.yaw??0,0)
  i.p.speed=0
  this.cut()
 }
 protected frame(model:Motion=this.hero,kit?:number){
  model.stand();model.reset();this.focus.add(model.actor.group)
  if(model!==this.hero)this.players.push({model,kit:kit??0})
  return model.actor
 }
 compose(a:Frame,dt:number){
  this.players.length=0
  this.cam.aspect=this.g.camera.aspect
  this.pose(a,dt)
  const c=this.cam,v=this.point(c.position)
  const e=new Euler().setFromQuaternion(this.focus.quaternion.clone().multiply(c.quaternion),'YXZ')
  lens(a,{x:v.x,y:v.y,z:v.z,yaw:-e.y,pitch:e.x,roll:e.z,fov:c.fov})
  // A venue with a completely off-screen performer must still stream
  // the ground beneath the set, never the transform of an unused rig.
  if(a.hide&&!this.hero.actor.group.parent){
   a.place.set([-v.z*100,v.x*100,v.y*100,0,0,0,1,this.hero.actor.scale])
  }else animateHuman(this.hero,a)
 }
 protected shape(s:SceneProps,id:number,mesh:number,p:Pt,rot:Quaternion,scale=1){
  prop3(s,id,mesh,this.point(p),this.focus.quaternion.clone().multiply(rot),scale)
 }
 protected sound(c:Cue,gain=.2,rate=1){this.g.sound.effect(c,gain,rate)}
 protected finish(label:string,detail:string,body:string,reward:number){
  if(this.receipt)return
  this.receipt={header:'本场成绩',label,detail,body,prompt:'E  返回街面',award:reward?'+S$ '+reward:''}
  this.g.save.profile.money+=reward;this.g.changes++
  this.sound('unlock',.33,1.369)
 }
 exit():Waypoint|undefined{return this.door}
 status():Moment{return this.receipt??this.info()}
 key(k:string){
  if(this.finished){if(k==='E'||k==='Enter')this.g.endTour();return}
  this.press(k)
 }
 step(k:Input,dt:number){if(!this.finished)this.play(k,dt)}
 protected abstract press(k:string):void
 protected abstract play(k:Input,dt:number):void
 protected abstract info():Moment
 protected abstract pose(a:Frame,dt:number):void
}
