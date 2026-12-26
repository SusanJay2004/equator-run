import * as T from 'three'
import type {Batch} from '../../geometry'
import {Uniforms,value} from '../optics'
import type {Session} from '../client/main'
import type {Input} from '../../motion'
import type {Performer} from '../performer'

export interface Interior{
 id:string
 tick(k:Input,dt:number):void
 draw(dt:number,fraction?:number):void
 key(code:string,e?:KeyboardEvent):void
 command(id:string,e?:Event):void
 drag?(x:number,y:number):void
 zoom?(delta:number):void
 get yaw():number
 readonly ambience?:import('../tenants').Place
 readonly footfall?:{phase:number;pace:number;floor:string}
 close():void
}

// The room uses metre coordinates. Both cameras share the same optical
// axis. Keep its own origin so floor picking and any off-centre shot
// survive a move to another district or a different storey.
export class Stage{
 readonly camera=new T.PerspectiveCamera(62,1,.071,6500)
 readonly scene=new T.Group()
 get mat(){return this.a.r.v.f.standard}
 model(b:Batch,compact=false){return new T.Mesh(b.geometry(compact),this.mat)}
 copies(g:T.BufferGeometry,count:number){
  const m=new T.InstancedMesh(g,this.mat,count)
  m.frustumCulled=false
  m.instanceMatrix.setUsage(T.DynamicDrawUsage)
  return m
 }
 readonly canvas:HTMLCanvasElement
 readonly uniforms:Uniforms
 readonly offset=new T.Vector3()
 readonly focus=new T.Vector3()
 moving?:{yaw:number;mirror:number;drive?:boolean}
 readonly lens={display:this}
 private angles=new T.Euler(0,0,0,'YXZ')
 private location=new T.Vector3()
 private orientation=new T.Quaternion()
 constructor(readonly a:Session,x:number,y:number,z:number,origin={x:0,y:0,z:0},angle=0){
  const d=a.r.d,u=d.u
  this.focus.set(x,y,z)
  this.scene.rotation.y=-angle
  this.scene.position.copy(this.offset.set(origin.x,origin.y,origin.z).applyQuaternion(this.scene.quaternion).negate().add(this.focus))
  this.camera.aspect=d.camera.aspect
  this.canvas=d.r.domElement
  const at=(src:T.IUniform,c:string)=>({get value(){return src.value[c]}})
  this.uniforms={
   uSun:u.keyDir,uLight:u.sunlight,uTime:u.clockTime,uHorizon:u.aerial,
   uShadows:at(u.shadows,'x'),uShadowTex:u.nearDepth,uShadowVP:u.nearSun,
   uDay:at(u.weather,'x'),uDusk:at(u.weather,'y'),uWet:at(u.weather,'z'),uRain:at(u.weather,'w'),uFlash:at(u.conditions,'z'),
   uLaneTrail:u.uLaneTrail,
   uMirrorOn:value(0),uMirror:value(null),uMirrorVP:value(new T.Matrix4())
  }
  d.scene.add(this.scene)
  d.invalidate()
 }
 reflow(){
  this.a.r.reflow()
  this.camera.aspect=this.a.r.d.camera.aspect
 }
 worldLens(){
  const cam=this.camera,p=this.location.copy(cam.position).applyQuaternion(this.scene.quaternion).add(this.offset)
  const r=this.angles.setFromQuaternion(this.orientation.multiplyQuaternions(this.scene.quaternion,cam.quaternion),'YXZ')
  return {x:p.x,y:p.y,z:p.z,yaw:-r.y,pitch:r.x,roll:r.z,fov:cam.fov}
 }
 draw(dt:number,act?:(body:Performer)=>void){
  const cam=this.camera
  this.a.r.render(dt,{steady:true,hide:true,pose:this.worldLens(),
   stage:{focus:this.focus,frame:cam.projectionMatrix,act,moving:this.moving}})
 }
 dispose(){
  this.scene.removeFromParent()
  const mats=new Set<T.Material>()
  this.scene.traverse(o=>{
   if(o instanceof T.Mesh||o instanceof T.Line||o instanceof T.Points){
    o.geometry?.dispose()
    if(o instanceof T.InstancedMesh)o.dispose()
    if(Array.isArray(o.material))for(const m of o.material)mats.add(m)
    else mats.add(o.material)
   }
  })
  for(const m of mats)if(m!==this.mat)m?.dispose()
  this.a.r.d.invalidate()
 }
}
