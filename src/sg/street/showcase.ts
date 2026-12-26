import * as T from 'three'
import {cos,sin,smooth} from '../../math'
import type {Session} from '../client/main'
import type {Entrance} from '../doorways'
import type {Aperture} from '../tenants'
import {L,type Optics,vec} from '../optics'
import {assemble,type Parcel} from './fittings'
import {floorPlan,type FloorPlan} from './plan'
import {ShopView} from './view'
import {houseSurfaces} from './finish'

import {startFitter} from './fittingRoom'

// The ordinary display still fills a distant shop, or a device running
// without background threads. Only the near window uses a live camera.
class WindowView{
 private map:T.WebGLRenderTarget
 private slot:Aperture
 private mesh:T.Mesh<T.PlaneGeometry,T.ShaderMaterial>
 private eye=vec(1e5,1e5,1e5)
 private sunlight=vec()
 private facing=vec()
 private direction=vec()
 private clip=new T.Frustum()
 private vp=new T.Matrix4()
 private bound=new T.Sphere()
 private start=0
 private last=-1e5
 constructor(private d:Optics,readonly room:ShopView){
  const door=room.plan.door,pane=door.opening!
  const frame=pane.rear??pane
  const {x,top,bottom,width}=frame,h=top-bottom
  this.slot={...frame,inset:frame.inset-.018}
  const size=d.quality>=3?1496:1040
  const ratio=Math.min(1,size/width*h/717)
  this.map=new T.WebGLRenderTarget(size,Math.round(717*ratio),{
   type:d.hdr?T.HalfFloatType:T.UnsignedByteType,depthBuffer:true,stencilBuffer:false
  })
  const mat=new T.ShaderMaterial({
   vertexShader:`varying vec2 pane;
    void main(){
     pane=uv;
     gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
    }`,
   fragmentShader:`varying vec2 pane;
    uniform sampler2D shop;
    uniform float opacity;
    void main(){
     vec2 sq=min(pane,1.-pane);
     float edge=smoothstep(0.,.139,min(sq.y,1.68*sq.x));
     vec3 light=texture2D(shop,pane).rgb;
     gl_FragColor=vec4(light*(.676+.291*edge)+vec3(.006,.009,.012),opacity);
    }`,
   uniforms:{shop:{value:this.map.texture},opacity:{value:0}},transparent:true,depthWrite:false
  })
  const m=this.mesh=new T.Mesh(new T.PlaneGeometry(width,h),mat)
  m.position.set(x,(top+bottom)*.5,-this.slot.inset).applyMatrix4(room.origin)
  m.quaternion.setFromRotationMatrix(room.origin)
  this.facing.set(sin(door.yaw),0,-cos(door.yaw))
  this.bound.set(m.position,Math.hypot(width,h)*.5)
  m.layers.set(L.glass);m.renderOrder=3;m.visible=false
  d.scene.add(m)
  d.storefront=this
 }
 render(){
  const d=this.d,c=d.camera,m=this.mesh,now=performance.now()
  m.visible=false
  if(d.interior||d.quality<2||!this.room.surface.ready.value)return
  const dist=this.direction.subVectors(c.position,m.position).length()
  const cosView=this.facing.dot(this.direction)/Math.max(.001,dist)
  if(cosView<.167||dist>15.51)return
  this.vp.multiplyMatrices(c.projectionMatrix,c.matrixWorldInverse)
  if(!this.clip.setFromProjectionMatrix(this.vp).intersectsSphere(this.bound))return
  if(now-this.last>82||c.position.distanceToSquared(this.eye)>.000023||
   this.sunlight.distanceToSquared(d.u.solarHorizon.value)>.0001){
   if(!this.room.glimpse(this.slot,this.map))return
   this.last=now;this.eye.copy(c.position);this.sunlight.copy(d.u.solarHorizon.value)
  }
  if(!this.start)this.start=now
  const weight=smooth(.17,.47,cosView)*smooth(.0,406,now-this.start)*(1-smooth(9.7,15.5,dist))
  m.material.uniforms.opacity.value=weight*.986
  m.visible=weight>.001
 }
 detach(){
  if(this.d.storefront===this)this.d.storefront=undefined
  this.mesh.removeFromParent()
  this.mesh.geometry.dispose();this.mesh.material.dispose();this.map.dispose()
 }
}

// One active address, one worker job. A late answer belongs to the old
// shop and must never replace the fixtures or clerk of a new address.
export class Showcase{
 private worker?:Worker
 private failed=false
 private routeId=''
 private target?:Entrance
 private busy?:FloorPlan
 private ready?:{plan:FloorPlan;parcel:Parcel}
 private glass?:WindowView
 private timer=0
 private selectedAt=0
 private complete?:()=>void
 constructor(private a:Session){}
 private close(){
  clearTimeout(this.timer)
  this.worker?.terminate()
  this.worker=undefined;this.busy=undefined
  this.complete?.()
 }
 private reset(){
  this.glass?.detach();this.glass?.room.dispose()
  this.ready=undefined;this.target=undefined;this.glass=undefined
  this.complete?.()
 }
 private stop(){
  this.failed=true
  this.close();this.reset()
 }
 private start(){
  if(this.worker||this.failed)return
  const thread=this.worker=startFitter('equator-furnishings',this.a.r.v.cast.data)
  if(!thread){this.failed=true;return}
  thread.onmessage=({data}:MessageEvent<Parcel|null>)=>{
   if(this.worker!==thread)return
   const plan=this.busy
   this.busy=undefined
   if(!data||!plan){this.stop();return}
   if(this.target?.id===plan.door.id){
    this.ready={plan,parcel:data}
    this.complete?.()
   }
   if(this.routeId)this.request()
  }
  thread.onmessageerror=()=>this.stop()
  thread.onerror=e=>{e.preventDefault();this.stop()}
 }
 private request(){
  if(!this.target||this.ready||this.glass||this.busy||this.failed)return
  this.start()
  if(!this.worker)return
  this.busy=floorPlan(this.target)
  this.worker.postMessage(this.busy)
  clearTimeout(this.timer)
  this.timer=window.setTimeout(()=>this.close(),45000)
 }
 route(d:Entrance){
  if(this.a.touch||this.failed)return
  this.routeId=d.id
  if(d.id!==this.target?.id){this.reset();this.target=d}
  this.request()
  houseSurfaces(this.a.r.d,false)
 }
 async arriving(id:string){
  if(id!==this.routeId||this.ready||this.glass||!this.busy||this.failed)return
  await new Promise<void>(resolve=>{
   const timer=window.setTimeout(()=>this.complete?.(),690)
   this.complete=()=>{clearTimeout(timer);this.complete=undefined;resolve()}
  })
 }
 take(d:Entrance){
  this.routeId=''
  const target=this.target?.id===d.id
  const glass=target?this.glass:undefined,ready=target?this.ready:undefined
  if(glass){glass.detach();this.glass=undefined}
  this.reset()
  if(!glass&&!ready)return
  this.a.r.d.invalidate()
  return glass?.room??new ShopView(this.a,ready!.plan,assemble(ready!.parcel))
 }
 frame(now:number,door?:Entrance){
  if(this.routeId&&!this.a.busy)this.routeId=''
  if(this.failed)return
  if(!door||this.a.touch){if(this.target)this.reset();return}
  if(door.id!==this.target?.id){
   this.reset();this.target=door;this.selectedAt=now
  }
  if(!this.ready&&!this.glass&&now-this.selectedAt>135)this.request()
  const d=this.a.r.d
  if(this.ready&&d.quality>=2&&door.opening){
   const {plan,parcel}=this.ready
   this.ready=undefined
   this.glass=new WindowView(d,new ShopView(this.a,plan,assemble(parcel)))
  }
 }
}
