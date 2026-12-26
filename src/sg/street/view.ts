import * as T from 'three'
import type {Session} from '../client/main'
import {clamp,sin,cos,wrap} from '../../math'
import {color} from '../../geometry'
import {detailTexture} from '../media'
import {houseSurfaces} from './finish'
import {letterpress} from './letterpress'
import {roomFragment,roomVertex,paneFragment} from './shader'
import {value,vec,type Uniforms} from '../optics'
import {frameOpening} from './window'
import type {Aperture} from '../tenants'
import {Kit} from './kit'
import {wardrobe,seating,type Seat} from './seating'
import {posePatron,personalItem} from './patrons'
import {staffStyle,type Fittings} from './fittings'
import {shopModel} from './shopModel'
import type {FloorPlan} from './plan'
import {Performer,type Action} from '../performer'

function occlusion(p:FloorPlan){
 const n=384,data=new Uint8Array(n*n)
 data.fill(255)
 for(const b of p.blocks){
  const W=b.width*.5,D=b.depth*.5,h=clamp(b.height*.514,.35,1)
  const x0=Math.max(0,Math.floor(n*(.5+(b.x-W-.87)/p.width)))
  const x1=Math.min(n,Math.ceil(n*(.5+(b.x+W+.87)/p.width)))
  const y0=Math.max(0,Math.floor(n*(1+(b.z-D-.87)/p.depth)))
  const y1=Math.min(n,Math.ceil(n*(1+(b.z+D+.87)/p.depth)))
  for(let y=y0;y<y1;y++)for(let x=x0;x<x1;x++){
   const dx=Math.abs(((x+.5)/n-.5)*p.width-b.x)-W,dz=Math.abs(((y+.5)/n-1)*p.depth-b.z)-D
   const d=Math.hypot(Math.max(0,dx),Math.max(0,dz))
   const f=(.282+h*.143)*Math.exp(-d*7.42)+h*.184*Math.exp(-d*3.023)
   data[x+n*y]*=1-f
  }
 }
 return detailTexture(new T.DataTexture(data,n,n,T.RedFormat),false,1)
}
class SunPass{
 readonly map:T.WebGLRenderTarget
 readonly vp=new T.Matrix4()
 readonly camera:T.OrthographicCamera
 constructor(n:number,p:FloorPlan,dir:T.Vector3){
  const span=Math.max(p.depth,p.width)*.71
  const camera=this.camera=new T.OrthographicCamera(-span,span,span,-span,1,51)
  const anchor=vec(0,1,-p.depth*.5)
  camera.position.copy(dir).normalize().multiplyScalar(24).add(anchor)
  camera.lookAt(anchor);camera.updateMatrixWorld()
  this.vp.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse)
  const depth=new T.DepthTexture(n,n,T.UnsignedIntType)
  depth.compareFunction=T.LessEqualCompare
  depth.magFilter=depth.minFilter=T.LinearFilter
  this.map=new T.WebGLRenderTarget(n,n,{format:T.RedFormat,depthTexture:depth})
 }
}
// Oblique near planes keep the moving street beyond the storefront and
// remove the underside of the floor from the reflected camera.
function clip(camera:T.PerspectiveCamera,plane:T.Plane){
 const a=plane.clone().applyMatrix4(camera.matrixWorldInverse)
 const v=new T.Vector4(a.normal.x,a.normal.y,a.normal.z,a.constant)
 const q=new T.Vector4(Math.sign(v.x),Math.sign(v.y),1,1).applyMatrix4(camera.projectionMatrixInverse)
 const f=v.dot(q)
 if(f<.002)return false
 v.multiplyScalar(2/f)
 const m=camera.projectionMatrix.elements
 m[2]=v.x;m[6]=v.y;m[10]=v.z+1;m[14]=v.w
 camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert()
 return true
}

export class ShopView{
 readonly scene=new T.Scene()
 readonly camera=new T.PerspectiveCamera()
 readonly focus=new T.Vector3()
 readonly origin=new T.Matrix4()
 readonly surface
 private local=new T.Matrix4()
 private angle:number
 private street=new T.Plane()
 private plate=new T.Matrix4()
 private world=new T.PerspectiveCamera()
 private frustum=new T.Frustum()
 private portal:T.Box3
 private reflected=new T.PerspectiveCamera()
 private mirror:T.WebGLRenderTarget
 private prints:T.CanvasTexture
 private contact:T.DataTexture
 private sunlight:SunPass
 private shadows:SunPass
 private u:Uniforms
 private body:T.Mesh<T.BufferGeometry,T.ShaderMaterial>
 private pane:T.Mesh<T.BufferGeometry,T.ShaderMaterial>
 private start:number
 private computed=false
 private staff?:Performer
 private patrons:{seat:Seat;body:Performer;item?:T.Mesh}[]=[]
 private direction=vec()
 private owner=vec()
 private tint=vec()
 private left=vec()
 private shade=new T.Vector4()
 private outside=new T.Vector4()
 private shadow=new T.MeshBasicMaterial({colorWrite:false,side:T.DoubleSide})
 private glass?:{plane:T.Plane;disc:T.Sphere;image:T.WebGLRenderTarget}
 private floorClip=new T.Plane(vec(0,1,0),-.021)
 outdoors=true
 private clock=0
 private player?:Performer
 constructor(private a:Session,readonly plan:FloorPlan,fit?:Fittings){
  const {door,width,height,depth,upper}=plan,d=a.r.d
  this.angle=wrap(door.yaw+Math.PI)
  this.focus.set(door.x,door.y+upper,door.z)
  this.origin.makeRotationY(-this.angle).setPosition(this.focus)
  this.local.copy(this.origin).invert()
  const normal=vec(sin(door.yaw),0,-cos(door.yaw))
  this.street.set(normal,-this.focus.dot(normal)-(door.kind==='terrace'?1.42:.778))
  this.portal=new T.Box3(vec(-width*.5,0,0),vec(width*.5,height-.314,.13))
  const kit=fit?new Kit(plan):shopModel(plan)
  this.start=fit?.start??kit.furnitureStart
  const glow=fit?.glow??kit.glow,pips=fit?.pips??kit.pips
  const atlas=this.surface=houseSurfaces(d,a.touch,true)
  this.prints=letterpress(kit,a.touch)
  this.contact=occlusion(plan)
  const n=[512,768,1024,1536][d.quality]
  const top=this.shadows=new SunPass(n,plan,vec(-.249,1,.316))
  const sun=this.sunlight=new SunPass(n,plan,vec(.343,.574,1))
  this.mirror=new T.WebGLRenderTarget(1,1,{
   type:d.hdr?T.HalfFloatType:T.UnsignedByteType,minFilter:T.LinearMipmapLinearFilter,
   magFilter:T.LinearFilter,generateMipmaps:true
  })
  const vanity=plan.parts.find(p=>p.id==='vanity')
  if(vanity){
   const n=vec(-sin(vanity.yaw),0,cos(vanity.yaw))
   const anchor=vec(vanity.x,1.84,vanity.z).addScaledVector(n,.049-.356*vanity.d)
   const image=new T.WebGLRenderTarget(1,1,{type:d.hdr?T.HalfFloatType:T.UnsignedByteType})
   this.glass={plane:new T.Plane(n,-n.dot(anchor)),disc:new T.Sphere(anchor,.955),image}
  }
  const fixtures=glow.slice(0,6).map(p=>new T.Vector4(...p))
  while(fixtures.length<6)fixtures.push(new T.Vector4())
  const lights=pips.map(p=>new T.Vector3(...p))
  while(lights.length<8)lights.push(vec())
  const u=this.u={
   glassImage:value(null),glassVP:value(new T.Matrix4()),vanity:value(0),
   fixtures:value(fixtures),fittingCount:value(Math.min(6,glow.length)),
   pigment:atlas.pigment,relief:atlas.relief,ready:atlas.ready,
   paper:value(this.prints),contact:value(this.contact),weather:d.u.weather,
   overhead:value(top.map.depthTexture),windowSun:value(sun.map.depthTexture),
   overheadVP:value(top.vp),windowVP:value(sun.vp),reflection:value(null),reflectVP:value(new T.Matrix4()),
   mirror:value(0),shadowSize:value(1/n),lights:value(lights),lightCount:value(pips.length),
   warm:value(vec(...color(kit.light))),extent:value(vec(width,height,depth)),actor:value(new T.Vector4()),
   frame:d.u.clockTime,solar:value(vec())
  }
  this.body=new T.Mesh(fit?.body??kit.geometry(),new T.ShaderMaterial({vertexShader:roomVertex,fragmentShader:roomFragment,uniforms:u,side:T.DoubleSide}))
  this.pane=new T.Mesh(fit?.pane??kit.glass.geometry(),new T.ShaderMaterial({vertexShader:roomVertex,fragmentShader:paneFragment,uniforms:u,
   side:T.DoubleSide,transparent:true,depthWrite:true,forceSinglePass:true}))
  this.scene.add(this.body,this.pane)
  if(plan.host){
   const cast=a.r.v.cast,{id,style}=staffStyle(kit)
   const staff=this.staff=new Performer(id,cast.f,cast.words,cast.data,true,style,undefined,fit?.host)
   staff.group.position.set(plan.host.x,0,plan.host.z)
   staff.group.rotation.y=Math.PI
   this.scene.add(staff.group)
  }
  for(const seat of seating(plan)){
   const cast=a.r.v.cast,{id,style}=wardrobe(plan,seat)
   const body=new Performer(id,cast.f,cast.words,cast.data,true,style,undefined,fit?.patrons[seat.slot])
   body.group.position.set(seat.x,0,seat.z)
   body.group.rotation.y=seat.yaw
   const prop=personalItem(plan,seat),item=prop?new T.Mesh(prop,this.body.material):undefined
   if(item)body.group.add(item)
   this.patrons.push({seat,body,item})
   this.scene.add(body.group)
  }
  if(!fit)d.invalidate()
 }
 draw(dt:number,q:{x:number;y:number;z:number;pitch:number;yaw:number;fov:number},
  who:{x:number;z:number;yaw:number;visible:boolean;pose:Action},talking:boolean){
  const {r,i}=this.a,d=r.d,c=this.camera
  this.surface.resume()
  c.near=.071;c.far=6500;c.fov=q.fov;c.aspect=d.camera.aspect
  c.position.set(q.x,q.y,q.z);c.rotation.set(q.pitch,-q.yaw,0,'YXZ')
  c.updateProjectionMatrix();c.updateMatrixWorld()
  const pv=this.plate.multiplyMatrices(c.projectionMatrix,c.matrixWorldInverse)
  this.outdoors=this.frustum.setFromProjectionMatrix(pv).intersectsBox(this.portal)
  const loc=this.direction.copy(c.position).applyMatrix4(this.origin)
  const lens={x:loc.x,y:loc.y,z:loc.z,yaw:q.yaw+this.angle,pitch:q.pitch,roll:0,fov:q.fov}
  this.clock+=dt
  for(const {seat,body,item} of this.patrons)posePatron(body,seat,i.clock,item)
  if(this.staff){
   const h=this.staff.group.position
   const gaze=clamp(Math.atan2(who.x-h.x,who.z-h.z),-1,1)
   this.staff.group.rotation.y=Math.PI+gaze*.461
   this.staff.pose({clock:i.clock+7,phase:0,speed:0,look:gaze*.527,greeting:talking?Math.min(1.92,this.clock):0,
    talk:talking?.527+.5*sin(i.clock*22.13):0})
  }
  const actor=this.player=r.v.cast.actor()
  const before=d.interior
  this.u.actor.value.set(who.x,0,who.z,+who.visible)
  try{
   d.interior=this
   r.render(dt,{steady:true,hide:'remove',pose:lens,stage:{focus:this.focus,frame:c.projectionMatrix,act:body=>{
    body.group.visible=false
    body.group.position.set(who.x,0,who.z)
    body.group.rotation.set(0,-who.yaw,0,'YXZ')
    body.pose(who.pose)
   }}})
  }finally{
   d.interior=before
   if(actor.group.parent===this.scene)d.scene.add(actor.group)
   actor.group.visible=false
   this.player=undefined
  }
 }
 private bake(r:T.WebGLRenderer){
  this.body.geometry.setDrawRange(this.start,Infinity)
  this.pane.visible=false
  this.scene.overrideMaterial=this.shadow
  try{
   for(const pass of [this.shadows,this.sunlight]){
    r.setRenderTarget(pass.map)
    r.render(this.scene,pass.camera)
   }
   this.computed=true
  }finally{
   this.body.geometry.setDrawRange(0,Infinity)
   this.pane.visible=true;this.scene.overrideMaterial=null
  }
 }
 private polished(target:T.WebGLRenderTarget){
  const d=this.a.r.d,r=d.r,v=this.u,c=this.camera,m=this.reflected
  v.mirror.value=0;v.reflection.value=null
  if(d.quality===0||c.rotation.x>.481||c.position.y<.12)return
  m.copy(c,false)
  m.position.y*=-1
  m.up.set(0,-1,0)
  c.getWorldDirection(this.direction)
  this.direction.y*=-1;m.lookAt(this.direction.add(m.position))
  m.updateMatrixWorld()
  if(!clip(m,this.floorClip))return
  v.reflectVP.value.multiplyMatrices(m.projectionMatrix,m.matrixWorldInverse)
  const scale=Math.min([.25,.286,.409,.533][d.quality],1200/target.width)
  this.mirror.setSize(Math.max(8,Math.round(target.width*scale)),Math.max(8,Math.round(target.height*scale)))
  r.setRenderTarget(this.mirror)
  this.pane.visible=false
  try{r.render(this.scene,m)}finally{this.pane.visible=true}
  v.reflection.value=this.mirror.texture;v.mirror.value=1
 }
 // In eye view the player's ordinary body is hidden from the primary
 // camera. Keep it in the mirror, with the same rig and animation clock.
 private vanity(target:T.WebGLRenderTarget){
  const d=this.a.r.d,r=d.r,c=this.camera,m=this.reflected,u=this.u
  u.glassImage.value=null;u.vanity.value=0
  const mirror=this.glass
  if(!mirror||!this.frustum.intersectsSphere(mirror.disc))return
  const {plane,disc,image}=mirror
  if(plane.distanceToPoint(c.position)<.105||disc.center.distanceToSquared(c.position)>22.6)return
  const scale=Math.min([.409,.516,.807,1][d.quality],1472/target.width)
  image.setSize(Math.max(8,Math.round(target.width*scale)),Math.max(8,Math.round(target.height*scale)))
  m.copy(c,false)
  m.position.addScaledVector(plane.normal,-2*plane.distanceToPoint(c.position))
  m.up.set(0,1,0).applyQuaternion(c.quaternion).reflect(plane.normal)
  m.lookAt(c.getWorldDirection(this.direction).reflect(plane.normal).add(m.position))
  m.updateMatrixWorld()
  if(!clip(m,plane))return
  u.glassVP.value.multiplyMatrices(m.projectionMatrix,m.matrixWorldInverse)
  const body=this.player!.group,show=body.visible
  body.visible=true
  r.setRenderTarget(image)
  try{r.render(this.scene,m)}finally{body.visible=show}
  u.glassImage.value=image.texture;u.vanity.value=1
 }
 compose(camera:T.PerspectiveCamera,target:T.WebGLRenderTarget){
  const d=this.a.r.d,r=d.r,c=this.camera
  let street=false
  c.layers.enableAll()
  c.projectionMatrix.copy(camera.projectionMatrix);c.projectionMatrixInverse.copy(camera.projectionMatrixInverse)
  if(this.outdoors){
   const w=this.world.copy(camera,false)
   if(clip(w,this.street)){
    r.render(d.scene,w)
    street=true
   }
  }
  if(!this.computed)this.bake(r)
  const actor=this.player!
  actor.group.visible=!!this.u.actor.value.w
  this.scene.add(actor.group)
  this.light(()=>{
   this.polished(target)
   this.vanity(target)
   r.setRenderTarget(target)
   if(street){r.autoClear=false;r.clearDepth()}
   r.render(this.scene,c)
  })
 }
 glimpse(slot:Aperture,target:T.WebGLRenderTarget){
  const clock=this.a.i.clock
  const {d}=this.a.r,r=d.r,c=this.camera,eye=this.direction.copy(d.camera.position).applyMatrix4(this.local)
  if(!frameOpening(c,eye,slot,this.plan.width,this.plan.height))return false
  const backup=r.getRenderTarget(),auto=r.autoClear
  try{
   c.layers.enableAll()
   this.staff?.pose({clock:clock+7,phase:0,speed:0})
   for(const {seat,body,item} of this.patrons)posePatron(body,seat,clock,item)
   if(!this.computed)this.bake(r)
   this.pane.visible=false
   this.u.mirror.value=0;this.u.reflection.value=null
   this.light(()=>{
    r.autoClear=true
    r.setRenderTarget(target)
    r.render(this.scene,c)
   })
   return true
  }finally{
   this.pane.visible=true
   r.setRenderTarget(backup);r.autoClear=auto
  }
 }
 private light(draw:()=>void){
  const d=this.a.r.d,u=d.u,r=d.r,clear=r.autoClear
  this.u.solar.value.copy(u.solarHorizon.value).transformDirection(this.local)
  // The room is in local metres. Replace only the directional lights used
  // by the skin and clothing, then restore the street's entire light state.
  this.owner.copy(u.keyDir.value);this.tint.copy(u.sunlight.value)
  this.shade.copy(u.shadows.value);this.outside.copy(u.weather.value)
  this.left.copy(u.aerial.value)
  try{
   u.shadows.value.set(0,0,1,1)
   u.keyDir.value.set(.413,.764,.44).normalize()
   u.sunlight.value.set(.863,.765,.612)
   const day=this.outside.x
   u.aerial.value.set(.319+.211*day,.288+.224*day,.276+.286*day)
   this.u.glassImage.value=null
   this.u.vanity.value=0
   draw()
  }finally{
   u.keyDir.value.copy(this.owner);u.sunlight.value.copy(this.tint);u.shadows.value.copy(this.shade)
   u.weather.value.copy(this.outside);u.aerial.value.copy(this.left)
   r.autoClear=clear
  }
 }
 dispose(){
  this.body.geometry.dispose();this.body.material.dispose()
  this.pane.geometry.dispose();this.pane.material.dispose()
  this.shadows.map.dispose();this.sunlight.map.dispose()
  this.shadow.dispose();this.mirror.dispose();this.glass?.image.dispose();this.contact.dispose()
  this.prints.dispose();this.prints.image.width=this.prints.image.height=1
  for(const {body,item} of this.patrons){item?.geometry.dispose();body.dispose()}
  this.patrons.length=0
  this.staff?.dispose();this.scene.clear()
 }
}
