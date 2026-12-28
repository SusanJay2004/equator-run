import * as T from 'three'
import {clamp,lerp,sin,cos,smooth,type P} from '../../src/math'
import {B} from '../../src/sg/cut'
import {reins} from '../../src/sg/risers'
import {converted,Motion} from './actor'
import type {Frame} from './desk'
import type {SceneProps} from './sceneProps'
import type {Wings} from '../../src/glide'
import type {WingFlight} from '../../src/aerodynamics'
import type {Footing} from '../../src/sg/footing'

export const gear={mat:82,mark:83,stream:87,signal:88,canopy:91,pack:94,wing:97,toggle:100}
type Pose=P&{y:number}
export function prop3(s:SceneProps,id:number,mesh:number,p:Pose,rot:T.Quaternion,x=1,y=x,z=x,flags=0){
 const e=new T.Euler().setFromQuaternion(rot,'YXZ')
 s.put(id,mesh,p,p.y,-e.y,e.x,-e.z,x,y,z,flags)
}
export function animateHuman(m:Motion,a:Frame){
 const group=m.actor.group,q=group.getWorldQuaternion(new T.Quaternion())
 const p=group.getWorldPosition(new T.Vector3())
 a.place.set([-p.z*100,p.x*100,p.y*100,...converted(q),m.actor.scale])
 a.rig.set(m.pack())
}
export class WindRig{
 readonly frame=new T.Group()
 readonly swing=new T.Group()
 readonly canopy=new T.Group()
 readonly grips=[new T.Group(),new T.Group()]
 private pressure=0
 private visible=true
 private raised=false
 private pilot!:Motion
 constructor(readonly id:number){
  this.frame.add(this.swing,this.canopy,...this.grips)
 }
 private reset(m:Motion,spot:Pose,angle:number,helmet:boolean){
  this.visible=!helmet
  this.pilot=m
  m.stand();m.reset()
  const root=m.actor.group
  root.position.set(0,0,0)
  root.rotation.set(0,0,0)
  this.swing.add(root)
  this.frame.position.set(spot.x,spot.y,spot.z)
  this.frame.rotation.set(0,-angle,0,'YXZ')
 }
 fall(m:Motion,p:Pose,angle:number,g:Wings,settle:number){
  this.reset(m,p,angle,g.firstPerson)
  const {actor}=m,t=g.time,k=g.bank
  const pressure=this.pressure=smooth(.015,.4,t)*(1-smooth(.01,.88,g.inflate))*(1-settle)
  const open=smooth(.032,.938,g.inflate)
  const air=open*(1-settle)
  const pitch=pressure*(-Math.PI/2+g.pitch*.963)
  this.swing.rotation.set(pitch-.127*air,0,(.512*pressure+.12*air)*k,'ZXY')
  this.swing.position.y=.958*actor.scale
  actor.group.position.y=-.958*actor.scale
  actor.pose({clock:t,phase:t*2,speed:0,seated:air,look:-.237*k,pitch:.418*pressure})
  const b=actor.flex
  b[B.pelvis].rotation.x=lerp(b[B.pelvis].rotation.x,.183,pressure)
  b[B.chest].rotation.x=lerp(b[B.chest].rotation.x,-.073,pressure)
  b[B.neck].rotation.x+=pressure*.43
  for(let j=0;j<2;j++){
   const side=j?1:-1,arm=B.armL+j*4,leg=B.thighL+j*3,grip=this.grips[j]
   const mix=(v:number,w:number)=>lerp(v,w,pressure)
   const a=b[arm].rotation,x=b[arm+1].rotation
   a.set(mix(a.x,-.137+k*side*.054),mix(a.y,side*.122),mix(a.z,side*1.203),'ZXY')
   x.set(mix(x.x,.112),mix(x.y,.011*side),mix(x.z,-.057*side))
   const h=b[leg].rotation,y=b[leg+1].rotation,z=b[leg+2].rotation
   h.x=mix(lerp(h.x,.721+side*(.171+.077*sin(t*3)),air),-.136)
   h.z=mix(h.z,side*.265)
   y.x=mix(lerp(y.x,-.493-.047*side,air),-.087)
   z.x=mix(lerp(z.x,-.189,air),-.863)
   grip.position.set(.315*side,1.591-.318*air*Math.max(0,k*side+g.flap),-.256)
  }
  this.raised=open>.67&&settle<.68
  if(this.raised)reins(actor,this.grips)
  const spread=smooth(.039,.992,g.inflate)*(1-smooth(.11,1,settle))
  this.canopy.visible=g.inflate>.018&&settle<.971
  this.canopy.scale.set(.081+.919*spread,.12+.88*spread,.317+.683*spread)
  this.canopy.rotation.set(.024*sin(t*2.363)+.37*(1-spread)-.118*g.flap,0,g.bank*.367*spread,'ZXY')
  this.canopy.position.set(-.537*g.bank*spread,.921*(1-spread),.988*(1-spread))
 }
 sail(m:Motion,p:Pose&{yaw:number;pitch:number},f:WingFlight<Footing>,t:number){
  const calm=f.finished?smooth(1.37,.08,f.grace):1
  const air=smooth(0,1.193,f.time)*smooth(.01,2.932,f.height)*calm
  const shift=.043+.033*air*sin(t*1.21)+.019*air*sin(t*3.97)
  this.reset(m,{...p,y:p.y+shift},p.yaw,f.view===1)
  const actor=m.actor
  this.swing.rotation.set(-.114*air-.051*p.pitch,0,-.204*f.roll*air,'YXZ')
  const sail=this.canopy
  sail.visible=calm>.073
  sail.rotation.set(-.11*p.pitch-.075*f.flare+.016*sin(t*2.84)+1.19*(1-calm),0,-f.roll*.772*air+.021*sin(t*.926),'ZXY')
  sail.scale.set(.93+.07*calm+.005*cos(2.29*t),(.982+.019*sin(t*1.29))*(.551+.449*calm),.955+.045*cos(t*2.51))
  sail.position.set(-f.roll*air*.344,0,(1-calm)*.691)
  this.raised=calm>.28
  for(const [j,grip] of this.grips.entries()){
   const side=j?1:-1,brake=clamp(f.bank*side*.824+f.flare*.899)
   grip.position.set(.339*side-.19*f.roll,1.662-.312*brake-.042*air,-.257-.053*brake)
   grip.rotation.z=-f.roll*.36+side*.131
  }
  actor.pose({clock:t,phase:f.time,speed:0,seated:air,look:-.354*f.bank,pitch:.164*air})
  const b=actor.flex
  b[0].position.set(0,actor.cut.pelvis-.016-.025*air,0)
  for(let n=0;n<2;n++){
   const k=B.thighL+3*n,u=n?1:-1
   b[k].rotation.x=lerp(b[k].rotation.x,.941+.114*u+.116*sin(f.time*2.35+u),air)
   b[k+1].rotation.x=lerp(b[k+1].rotation.x,-.596+.094*u,air)
   b[k+2].rotation.x=lerp(b[k+2].rotation.x,-.212,air)
  }
  if(this.raised)reins(actor,this.grips)
 }
 props(s:SceneProps){
  if(!this.visible||!this.pilot)return
  const add=(key:number,type:number,o:T.Object3D,width=1)=>{
   const scale=o.scale
   prop3(s,key,type,o.getWorldPosition(new T.Vector3()),o.getWorldQuaternion(new T.Quaternion()),scale.x*width,scale.y,scale.z)
  }
  add(810,gear.pack+this.id,this.pilot.actor.group)
  if(this.pressure>.36)add(811,gear.wing+this.id,this.pilot.actor.group,.38+.62*this.pressure)
  if(this.canopy.visible)add(812,gear.canopy+this.id,this.canopy)
  if(this.raised)for(let i=0;i<2;i++)add(813+i,gear.toggle+i,this.grips[i])
 }
}
