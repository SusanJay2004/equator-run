import * as T from 'three'
import {decodeFinish,factory,pinstripe} from './finish'
import {color} from './geometry'
import {Display,COACH,PLAYER} from './render'
import {paint} from './vehicles'
import type {NetPose} from './link'
import {roadWheel,calliper} from './alloy'
import {coachwork} from './coachwork'
import {wheelSpecs} from './models'
import {atWheel,likeness} from './featureCast'
import {driverHead,pilotSeat,seated} from './saloon'
import type {Spec} from './steel'

type Body={shell:T.BufferGeometry;glass:T.BufferGeometry;cabin:T.BufferGeometry;spec:Spec}
const bodies=new Map<number,Body>()
export const parts=new Map<number,T.BufferGeometry>(),brakes=new Map<number,T.BufferGeometry>()
export const drivers=new Map<number,[T.BufferGeometry,T.BufferGeometry]>()
export function carBody(id:number){
 let model=bodies.get(id)
 if(!model){
  const {shell,glass,cabin,spec}=coachwork(id)
  model={shell:shell.geometry(true),glass:glass.geometry(true),cabin:cabin.geometry(true),spec}
  bodies.set(id,model)
 }
 return model
}
export function seatKit(kit:number){
 let who=drivers.get(kit)
 if(!who){who=kit===-1?[likeness('adi'),atWheel('adi')]:[driverHead(kit),seated(kit)];drivers.set(kit,who)}
 return who
}
export function tyre(id:number,side:number,rim:number){
 const key=2*(id*4+rim)+(side>0?1:0)
 let geometry=parts.get(key)
 if(!geometry){geometry=roadWheel(id,side,rim).geometry(true);parts.set(key,geometry)}
 return geometry
}
export function caliper(id:number,side:number,front:boolean){
 const key=id*4+(side>0?2:0)+(front?0:1)
 let part=brakes.get(key)
 if(!part){part=calliper(id,side,front).geometry(true);brakes.set(key,part)}
 return part
}
// Each remote player and the lane rival have their own transforms, but share
// geometry with the player's current and previously previewed vehicles.
export class OtherCar{
 readonly root=new T.Group()
 private shape=new T.Group()
 private style:ReturnType<Display['enamel']['other']>
 private rims:T.Mesh[]=[]
 private key=-1
 private rotation=0
 private lastSpeed=0
 constructor(private d:Display,private empty=false){
  this.style=d.enamel.other()
  d.scene.add(this.root)
 }
 private assemble(id:number,rim:number,kit:number){
  this.root.clear();this.rims=[];this.shape.clear()
  const body=carBody(id),trim=this.style
  const window=new T.Mesh(body.glass,trim.glass)
  window.renderOrder=4
  this.shape.add(new T.Mesh(body.shell,trim.body),window,new T.Mesh(body.cabin,this.d.mat))
  if(!this.empty){
   const [head,clothes]=seatKit(kit),pilot=new T.Group()
   pilot.position.set(...pilotSeat(body.spec))
   pilot.add(new T.Mesh(head,this.d.mat),new T.Mesh(clothes,this.d.mat));this.shape.add(pilot)
  }
  this.root.add(this.shape)
  const wheels=wheelSpecs(id)
  for(const side of [-1,1])for(const axle of [-1,1]){
   const o=new T.Mesh(tyre(id,side,rim),this.d.mat)
   o.position.set(side*wheels.track,wheels.r,axle*wheels.spacing);this.rims.push(o)
   const brake=new T.Mesh(caliper(id,side,axle<0),this.d.mat)
   brake.position.copy(o.position);this.root.add(o,brake)
  }
  this.root.traverse(o=>{o.layers.set(PLAYER);o.layers.enable(COACH)})
 }
 show(m:NetPose,dt:number){
  const f=decodeFinish(m.finish||0),kit=m.kit||0
  const key=m.model*32+f.rim*8+kit
  if(key!==this.key){this.assemble(m.model,f.rim,kit);this.key=key}
  const u=this.style.u
  u.uStripe.value.set(...color(pinstripe[f.accent]));u.uPaint.value.set(...color(paint[m.color]))
  u.uFinish.value.set(f.coat,f.decal,f.rim,f.neon?1:0)
  u.uDents.value.set(...m.dents||factory())
  u.uPanel.value.set(m.model===1||m.model===7?2.54:m.model===2?1.99:2.306,m.model,0)
  u.uBrake.value=m.speed<this.lastSpeed-.061?1:0
  this.lastSpeed=m.speed
  this.root.visible=true;this.root.position.set(m.x,m.y+.011,m.z);this.root.rotation.y=-m.yaw
  this.shape.rotation.x=m.pitch||0;this.shape.rotation.z=m.roll||0
  this.rotation-=dt*m.speed/.35
  for(const wheel of this.rims)wheel.rotation.x=this.rotation
 }
}
