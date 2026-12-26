import {Sunbreaks} from './sunbreak'
import {Almanac} from './ephemeris'
import {Visibility} from './sight'
import {tenancies} from './windowField'
import type {Pavement} from './pavement'
import {Temporal} from './temporal'
import {Surround} from './probe'
import * as T from 'three'
import type {Atmosphere} from './climate'
import type {Materials} from './media'
import {at,clamp,cos,lerp,P,sin,smooth} from '../math'
import {celestial,atmosphere,streetVertex} from './helios'
import {fullVertex,scatter,finalGrade} from './film'

export const L={solid:0,ground:1,road:2,shade:3,halo:4,sky:5,people:6,far:7,small:8,glass:9,ghost:10,sea:11,garden:12,ui:13,onlyShadow:14,crowd:15,cover:16,cabin:17,opaque:18}
export const vec=(x=0,y=0,z=0)=>new T.Vector3(x,y,z)
export const value=<T>(v:T)=>({value:v})
export type Uniforms=Record<string,T.IUniform>
export const screen=(fragmentShader:string,uniforms:Uniforms)=>new T.ShaderMaterial({vertexShader:fullVertex,fragmentShader,depthTest:false,depthWrite:false,uniforms})
export interface ViewState extends P{y:number,yaw:number,headlamps?:number,altitude?:number}
export type Lens={focal:number,aperture:number}
export type Fidelity=0|1|2|3
export const qualityTitles=['轻量','均衡','高画质','超清']
export type Stats={tris:number,calls:number,width:number,height:number,fps:number,shadow:boolean,mirror:boolean}
function enable(cam:T.Camera,ids:number[]){
 cam.layers.disableAll()
 for(const id of ids)cam.layers.enable(id)
}
function lightPass(span:number,depth:number){
 const camera=new T.OrthographicCamera(-span,span,span,-span,1,depth),map=new T.WebGLRenderTarget(4,4,{
  format:T.RedFormat,depthTexture:new T.DepthTexture(4,4,T.UnsignedIntType),depthBuffer:true,stencilBuffer:false,generateMipmaps:false
 })
 const tex=map.depthTexture!
 tex.compareFunction=T.LessEqualCompare
 tex.magFilter=tex.minFilter=T.LinearFilter
 return {camera,map,transform:new T.Matrix4(),last:-100,p:vec(),dir:vec()}
}
export class Optics{
 r:T.WebGLRenderer
 scene=new T.Scene()
 readonly visibility=new Visibility(this.scene)
 camera=new T.PerspectiveCamera(61,1,.115,6500)
 sky:T.Mesh
 private history=new Temporal()
 get rigid(){return this.temporal&&this.hdr&&this.quality>1?this.history.rigid:undefined}
 temporal=true
 private surround:Surround
 private colour:T.WebGLRenderTarget
 private reflected:T.WebGLRenderTarget
 private medium:T.WebGLRenderTarget
 private small:T.WebGLRenderTarget
 private haze:T.WebGLRenderTarget
 rearView?:{render:()=>void}
 // A storefront replaces only the opaque view. Keep the city's physical
 // exposure, bloom and temporal history for both sides of the window.
 storefront?:{render():void}
 interior?:{outdoors:boolean;compose:(camera:T.PerspectiveCamera,target:T.WebGLRenderTarget)=>void}
 private mirror=new T.PerspectiveCamera()
 // A disabled light still needs an initialized comparison texture.
 // Some WebGL drivers validate the sampler even if the shader branch skips it.
 private unlit=(()=>{
  const depth=new T.DepthTexture(1,1,T.UnsignedIntType)
  depth.compareFunction=T.LessEqualCompare
  depth.needsUpdate=true
  return depth
 })()
 private near=lightPass(75,740)
 private shadowCache=lightPass(75,740).map
 private shadowStamp=-100
 private staticFbo:WebGLFramebuffer|null=null
 private dynamicFbo:WebGLFramebuffer|null=null
 private previousEye=vec()
 private far=lightPass(507,1580)
 private depth=new T.MeshBasicMaterial({side:T.DoubleSide,colorWrite:false})
 prepass=true
 private coverage=new T.ShaderMaterial({
  defines:{COVERAGE_ONLY:1},vertexShader:streetVertex,
  fragmentShader:'void main(){gl_FragColor=vec4(0.);}',
  side:T.DoubleSide,colorWrite:false
 })
 private bloom:T.ShaderMaterial
 private tone:T.ShaderMaterial
 private screenCam=new T.OrthographicCamera(-1,1,1,-1,0,1)
 private fullscreen=new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial())
 readonly u:Uniforms
 readonly hdr:boolean
 pavement?:Pavement
 readonly stats:Stats={tris:0,calls:0,width:0,height:0,fps:0,shadow:false,mirror:false}
 canopyDepth?:T.ShaderMaterial
 crowdDepth?:T.ShaderMaterial
 quality:Fidelity=2
 printing=false
 scale=1
 displayScale=1
 exposure=1
 saturation=1.006
 nightBoost=1
 glassWet=0
 readonly covers=new Set<(x:number,y:number,z:number)=>boolean>()
 stock=0
 focus:Lens={focal:0,aperture:0}
 time=0
 readonly almanac=new Almanac()
 private cloudShade:Sunbreaks
 private count=0
 private mirrorFrame=-100
 private look=vec()
 private target=vec()
 private reflectedEye=vec()
 private reflectedFacing=new T.Quaternion()
 private solarScreen=vec()
 private lastPhase=0
 constructor(public canvas:HTMLCanvasElement,public maps:Materials){
  this.cloudShade=new Sunbreaks(maps.volume.image.data as Uint8Array)
  const r=this.r=new T.WebGLRenderer({canvas,alpha:false,antialias:false,powerPreference:'high-performance',preserveDrawingBuffer:false,stencil:false})
  r.setPixelRatio(1);r.setClearColor(0x162437);r.info.autoReset=false
  // A single transform snapshot feeds every cascade, reflection and view.
  this.scene.matrixWorldAutoUpdate=false;this.scene.matrixAutoUpdate=false
  this.hdr=r.extensions.has('EXT_color_buffer_float')
  const type=this.hdr?T.HalfFloatType:T.UnsignedByteType
  const rt=(needDepth=false,mip=false)=>new T.WebGLRenderTarget(4,4,{depthBuffer:needDepth,stencilBuffer:false,type,generateMipmaps:mip,minFilter:mip?T.LinearMipmapLinearFilter:T.LinearFilter})
  this.colour=rt(true)
  this.colour.depthTexture=new T.DepthTexture(4,4,T.UnsignedIntType)
  this.reflected=rt(true,true)
  this.reflected.depthTexture=new T.DepthTexture(4,4,T.UnsignedIntType)
  this.medium=rt();this.small=rt();this.haze=rt()
  this.camera.layers.enableAll();this.camera.layers.disable(L.onlyShadow)
  const u=this.u={
   workplaces:value(tenancies(false)),apartments:value(tenancies(true)),occupied:value(new T.Vector2(1,1)),
   poolGuest:value(new T.Vector4()),uLaneTrail:value(Array.from({length:6},()=>new T.Vector4(0,0,0,0))),
   focusAt:value(new T.Vector4(0,0,0,0)),litRoom:value(0),lightTiles:value(null),lightOrigin:value(new T.Vector2()),clockTime:value(0),solarHorizon:value(vec()),keyDir:value(vec()),sunlight:value(vec()),ambient:value(vec()),deckLight:value(vec()),aerial:value(vec()),zenith:value(vec()),
   cloudEye:value(new T.Vector4()),stratus:value(maps.volume),insolation:value(this.cloudShade.rows),strike:value(new T.Vector2()),
   moonOrb:value(this.almanac.moon),moonPole:value(this.almanac.pole),libration:value(this.almanac.libration),planet:value(this.almanac.wandering),maria:value(maps.moon),
   conditions:value(new T.Vector4()),weather:value(new T.Vector4()),domeDay:value(maps.sky),domeDawn:value(maps.dawn),
   nearDepth:value(this.unlit),farDepth:value(this.unlit),streetMirror:value(null),mirrorDepth:value(null),mirrorDrift:value(new T.Vector4()),shadows:value(new T.Vector4()),
   nearSun:value(this.near.transform),farSun:value(this.far.transform),mirrorClip:value(new T.Matrix4()),mirrorState:value(new T.Vector4()),
   headPos:value(vec()),headDir:value(vec()),headOn:value(0),
   asphalt:value(maps.road),tarNormal:value(maps.grain),packedArm:value(maps.rough),
   concrete:value(maps.concrete),rockMap:value(maps.rock),granite:value(maps.pave),tileNormal:value(maps.pits),tileArm:value(maps.pigment),
   billboards:value(maps.billboards),branches:value(maps.branches),canopies:value(maps.canopies),skylineRooms:value(maps.skylineRooms),windows:value(maps.rooms),retail:value(maps.retail),passage:value(maps.passage),murals:value(maps.murals),posters:value(maps.ads),pixelRatio:value(1)
  }
  this.surround=new Surround(this.hdr,u,[L.solid,L.far,L.small,L.ground,L.road,L.sea,L.garden,L.glass,L.sky])
  this.sky=new T.Mesh(new T.SphereGeometry(25,24,16),new T.ShaderMaterial({uniforms:u,vertexShader:celestial,fragmentShader:atmosphere,depthWrite:false,side:T.BackSide}))
  this.sky.frustumCulled=false;this.sky.renderOrder=200;this.sky.layers.set(L.sky);this.scene.add(this.sky)
  this.fullscreen.frustumCulled=false
  this.bloom=screen(scatter,{source:value(null),pixel:value(new T.Vector2()),cut:value(1)})
  this.tone=screen(finalGrade,{
   source:value(this.colour.texture),depth:value(this.colour.depthTexture),
   glow:value(this.medium.texture),spill:value(this.small.texture),air:value(this.haze.texture),
   invSize:value(new T.Vector2()),viewLens:value(new T.Vector4()),contrast:value(1.063),vivid:value(1.),flicker:value(1),
   time:u.clockTime,bloom:value(.25),ao:value(1),sharpness:value(.045),downpour:value(0),sunSpot:value(vec()),stock:value(0),focus:value(new T.Vector2())
  })
  this.resize()
 }
 resize(q:Fidelity=this.quality,scale=this.scale,w=innerWidth,h=innerHeight,print=false,display=scale){
  this.quality=q;this.scale=scale;this.printing=print;this.displayScale=display
  this.history.reset()
  if(q<2)this.history.shrink()
  this.mirrorFrame=this.near.last=this.far.last=-100
  const base=print?1:Math.min(devicePixelRatio*(q===3?1.21:1),Math.sqrt([.88,1.7,3.43,8.4][q]*1e6/(w*h)))
  const ratio=print?1:base*scale
  const W=Math.max(12,Math.round(w*ratio)),H=Math.max(12,Math.round(h*ratio))
  this.stats.width=W;this.stats.height=H
  // Resizing the drawing buffer forces Chromium to drain its GPU queue.
  // The final colour grade can upscale directly into a stable drawing buffer.
  const outW=display===scale||print?W:Math.max(12,Math.round(w*base*display))
  const outH=display===scale||print?H:Math.max(12,Math.round(h*base*display))
  if(outW!==this.canvas.width||outH!==this.canvas.height)this.r.setSize(outW,outH,false)
  this.u.pixelRatio.value=ratio
  const sizes=[512,1024,2048,3072],far=[256,1024,2048,3072]
  this.u.nearDepth.value=this.u.farDepth.value=this.unlit;this.u.streetMirror.value=this.u.mirrorDepth.value=null
  const width=sizes[q],widthFar=far[q]
  this.staticFbo=this.dynamicFbo=null
  this.shadowCache.setSize(width,width);this.near.map.setSize(width,width);this.far.map.setSize(widthFar,widthFar)
  this.colour.setSize(W,H)
  this.reflected.setSize(Math.ceil(W/[5,3.5,2,1.45][q]),Math.ceil(H/[5,3.5,2,1.45][q]))
  for(const [i,target] of [this.medium,this.small,this.haze].entries()){
   const step=[3,7,16][i]
   target.setSize(Math.ceil(W/step),Math.ceil(H/step))
  }
  this.camera.aspect=w/h;this.camera.updateProjectionMatrix();this.tone.uniforms.invSize.value.set(1/W,1/H)
 }
 private adjust(s:Atmosphere,p:ViewState){
  this.almanac.update(s.epoch,p)
  const eye=this.camera.position
  this.u.cloudEye.value.set(eye.x,eye.y,eye.z,this.quality)
  const a=s.sun,u=this.u,m=this.tone.uniforms
  const f=smooth(-.154,.114,a.y),amber=(1-smooth(.043,.327,Math.abs(a.y)))*smooth(-.17,-.034,a.y)
  this.cloudShade.update(s,eye.x,eye.z,f,this.time,this.quality)
  u.strike.value.set(sin(s.bolt),-cos(s.bolt))
  const strength=1-smooth(.18,1.,s.cloud)*.538
  const dim=strength*(1-.818*s.rain)
  const mix=(to:T.Vector3,night:number[],day:number[],dusk:number[],rain:number[])=>{
   const l=(i:number)=>lerp(lerp(lerp(night[i],day[i],f),dusk[i],amber),rain[i]*(.128+.872*f),s.rain*.874)
   to.set(l(0),l(1),l(2))
  }
  u.clockTime.value=this.time;u.solarHorizon.value.set(a.x,a.y,a.z)
  u.keyDir.value.set(a.x,Math.max(.069,a.y),a.z).normalize()
  u.weather.value.set(f,amber,s.wet,s.rain)
  const hour=s.hour<4?s.hour+24:s.hour
  u.occupied.value.set(.16+.84*smooth(5.23,8.57,hour)*(1-smooth(20.37,24.6,hour)),
   .26+.74*smooth(4.48,6.92,hour)*(1-smooth(22.04,26.44,hour)))
  u.conditions.value.set(s.cloud,s.haze,s.flash,0)
  const direct=(.31+smooth(-.122,.26,a.y)*1.236)*smooth(-.081,.035,a.y)*dim
  u.sunlight.value.set(1.25+amber*.603,1.11-.524*amber,.947-.765*amber).multiplyScalar(direct)
  mix(u.ambient.value,[.035,.065,.128],[.408,.516,.679],[.372,.314,.372],[.246,.311,.402])
  mix(u.deckLight.value,[.017,.025,.044],[.187,.202,.22],[.171,.157,.178],[.126,.183,.239])
  mix(u.aerial.value,[.018,.043,.095],[.512,.647,.864],[.639,.331,.285],[.466,.554,.684])
  mix(u.zenith.value,[.003,.011,.049],[.127,.354,.697],[.081,.152,.359],[.175,.238,.35])
  const bounce=this.cloudShade.rows.elements[4]
  u.ambient.value.multiplyScalar(.941+.087*bounce)
  u.ambient.value.addScalar(.325*s.flash);u.deckLight.value.addScalar(.18*s.flash)
  u.headPos.value.set(p.x,p.y+.68,p.z)
  u.headDir.value.set(sin(p.yaw),-.042,-cos(p.yaw))
  u.headOn.value=(p.headlamps||0)*(1-.84*f+.52*s.rain)
  m.vivid.value=this.saturation;m.ao.value=[.0,.64,.99,1.074][this.quality];m.bloom.value=(.206+.128*(1.-f)-.037*amber)*(this.hdr?1:.63)
  m.flicker.value=this.exposure*lerp(1.412*this.nightBoost,.822,f)*(1-.179*amber)
  // A shop renders the street through its portal, but the final lens is
  // indoors. Keep the outdoor wetness for the moment the player exits.
  m.downpour.value=this.interior?0:this.glassWet
  this.lastPhase=f*this.cloudShade.rows.elements[4]
 }
 private occlusion(pass:ReturnType<typeof lightPass>,p:ViewState,high:boolean){
  const dir=this.u.keyDir.value as T.Vector3,cam=pass.camera,r=this.r
  const steps=this.count-pass.last
  const shift=pass.p.distanceToSquared(this.target.set(p.x,p.y,p.z))
  const dot=pass.dir.dot(dir)
  if(high&&steps<24&&shift<24**2&&dot>.99998)return
  if(!high&&this.quality<3&&steps<(this.quality===2?2:3)&&this.previousEye.distanceToSquared(this.target)<1.12&&dot>.99995)return
  if(!high)this.previousEye.copy(this.target)
  // The static light-space image is stable while the driver crosses a
  // lane. Restore it before drawing moving silhouettes into the same depth
  // texture. This also avoids another comparison sampler in every shader.
  const cache=this.shadowCache
  const refresh=high||pass.last<0||shift>9.3**2||dot<.9999992||this.count-this.shadowStamp>=21
  pass.last=this.count
  if(refresh){
   pass.p.set(p.x,p.y,p.z);pass.dir.copy(dir)
   this.target.copy(pass.p)
   // Stabilise both cascades in light space. Aligning world X and Z
   // instead would make vertical fins crawl as a car crosses a corner.
   const aerial=(p.altitude||0)>34
   if(high){
    const width=aerial?1181:507
    if(cam.right!==width){
     cam.top=cam.right=width;cam.bottom=cam.left=-width
     cam.far=aerial?3450:1580
     cam.updateProjectionMatrix()
    }
    if(aerial)this.target.y-=.62*(p.altitude||0)
   }
   const dist=high?aerial?1887:835:411
   cam.position.copy(this.target).addScaledVector(dir,dist);cam.lookAt(this.target);cam.updateMatrixWorld()
   const tx=cam.right*2/pass.map.width,v=this.look.copy(this.target).applyQuaternion(cam.quaternion.clone().invert())
   v.x=tx*Math.round(v.x/tx);v.y=tx*Math.round(v.y/tx)
   this.target.copy(v).applyQuaternion(cam.quaternion)
   cam.position.copy(this.target).addScaledVector(dir,dist);cam.updateMatrixWorld()
   pass.transform.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse)
   enable(cam,high?[L.solid,L.far,L.shade,L.onlyShadow]:[L.solid,L.shade,L.onlyShadow,L.small])
   this.scene.overrideMaterial=this.depth
   r.setRenderTarget(high?pass.map:cache);r.render(this.scene,cam)
   if(this.canopyDepth){
    this.scene.overrideMaterial=this.canopyDepth
    cam.layers.set(L.garden)
    r.autoClear=false
    r.render(this.scene,cam)
    r.autoClear=true
   }
   if(!high)this.shadowStamp=this.count
  }
  if(!high){
   // Both targets are ordinary single-sample depth buffers of equal
   // size. Cache their actual WebGL bindings until resize, avoiding
   // synchronous pixel-unpack state queries on every moving shadow.
   const gl=r.getContext() as WebGL2RenderingContext
   if(!this.staticFbo){
    r.setRenderTarget(cache)
    this.staticFbo=gl.getParameter(gl.DRAW_FRAMEBUFFER_BINDING)
   }
   r.setRenderTarget(pass.map)
   this.dynamicFbo??=gl.getParameter(gl.DRAW_FRAMEBUFFER_BINDING)
   const edge=cache.width
   gl.bindFramebuffer(gl.READ_FRAMEBUFFER,this.staticFbo)
   gl.blitFramebuffer(0,0,edge,edge,0,0,edge,edge,gl.DEPTH_BUFFER_BIT,gl.NEAREST)
   gl.bindFramebuffer(gl.READ_FRAMEBUFFER,this.dynamicFbo)
   r.autoClear=false
   cam.layers.set(L.people)
   this.scene.overrideMaterial=this.depth
   r.render(this.scene,cam)
   if(this.crowdDepth){
    cam.layers.set(L.crowd)
    this.scene.overrideMaterial=this.crowdDepth
    r.render(this.scene,cam)
   }
   r.autoClear=true
  }
  this.scene.overrideMaterial=null
 }
 private reflect(p:ViewState,mirrorY:number){
  const r=this.r,cam=this.camera,m=this.mirror,u=this.u
  // Projective lookup uses the matrix of the last *rendered* mirror.
  // Reuse a frame during small camera movements. Keep fast turns,
  // changing lens or a rising waterline in sync with the main view.
  const full=this.quality>=3
  const slow=this.quality===1?4:2
  const step=this.target.subVectors(cam.position,this.reflectedEye)
  const length=step.lengthSq()
  const axial=cam.getWorldDirection(this.look).dot(step)
  const motion=length+4.6*Math.max(0,length-axial*axial)
  const moved=motion>(full?.886:this.quality===2?2.18:3.417)
  const turned=Math.abs(this.reflectedFacing.dot(cam.quaternion))<(full?.999971:.99983)
  const drift=u.mirrorDrift.value as T.Vector4
  drift.set(0,0,0,0)
  if(!this.printing&&this.count-this.mirrorFrame<slow&&!moved&&!turned&&Math.abs(m.fov-cam.fov)<.079&&Math.abs(u.mirrorState.value.y-mirrorY)<(full?.031:.063)){
   if(length>.00001){
    const eye=cam.position
    drift.set(eye.x,2*mirrorY-eye.y,eye.z,1).applyMatrix4(u.mirrorClip.value)
    drift.z=drift.w;drift.w=1
   }
   return
  }
  this.mirrorFrame=this.count
  this.reflectedEye.copy(cam.position);this.reflectedFacing.copy(cam.quaternion)
  m.copy(cam)
  enable(m,[L.sky,L.solid,L.shade,L.far,L.garden,L.people])
  if(this.quality>1){m.layers.enable(L.small);m.layers.enable(L.glass);m.layers.enable(L.crowd)}
  m.far=Math.min(cam.far,this.quality===1?1280:2780)
  m.updateProjectionMatrix()
  m.position.y=2*mirrorY-cam.position.y
  cam.getWorldDirection(this.look);this.look.y*=-1
  m.lookAt(this.look.add(m.position));m.updateMatrixWorld()
  u.mirrorClip.value.multiplyMatrices(m.projectionMatrix,m.matrixWorldInverse)
  u.mirrorState.value.set(0,mirrorY,1/m.near,1/m.far)
  u.conditions.value.w=1;u.streetMirror.value=u.mirrorDepth.value=null
  r.setRenderTarget(this.reflected)
  r.render(this.scene,m)
  u.conditions.value.w=0;u.streetMirror.value=this.reflected.texture
  u.mirrorDepth.value=this.reflected.depthTexture
 }
 // Submit the shaders available without terrain geometry while the CPU
 // constructs the near blocks. The full compile below still checks all
 // variants, including the override and instance programs.
 submit(solids:T.Material[]){
  const r=this.r,filters=new T.Scene()
  for(const mat of [...solids,this.bloom,this.history.material])filters.add(new T.Mesh(this.fullscreen.geometry,mat))
  r.setRenderTarget(this.colour)
  r.compile(filters,this.screenCam)
  r.compile(this.scene,this.camera)
  r.setRenderTarget(null)
  this.fullscreen.material=this.tone
  r.compile(this.fullscreen,this.screenCam)
  ;(r.getContext() as WebGL2RenderingContext).flush()
 }
 // Queue all visible material variants together. On drivers supporting
 // KHR_parallel_shader_compile the browser can display progress and respond
 // to input while the driver links programs. Use the final framebuffer's
 // linear colour space for exactly the variants we draw.
 async compile(points:T.Material[]=[],meshes:T.Material[]=[]){
  const r=this.r
  this.scene.updateMatrixWorld()
  const filters=new T.Scene()
  for(const m of [this.bloom,this.history.material,this.depth,this.coverage,this.canopyDepth,this.crowdDepth,...meshes]){
   if(m)filters.add(new T.Mesh(this.fullscreen.geometry,m))
  }
  for(const m of points)filters.add(new T.Points(this.fullscreen.geometry,m))
  // THREE compiles a distinct depth program for instance transforms and
  // a third one for coloured instances. They occur even in shadow-only
  // passes, where no visible object references these override materials.
  const variants:T.InstancedMesh[]=[]
  for(const m of [this.depth,this.depth,this.canopyDepth]){
   if(!m)continue
   const item=new T.InstancedMesh(this.fullscreen.geometry,m,1)
   if(variants.length===1)item.setColorAt(0,new T.Color())
   filters.add(item)
   variants.push(item)
  }
  r.setRenderTarget(this.colour)
  const batch=[r.compileAsync(this.scene,this.camera),r.compileAsync(filters,this.screenCam)]
  r.setRenderTarget(null)
  this.fullscreen.material=this.tone
  batch.push(r.compileAsync(this.fullscreen,this.screenCam))
  await Promise.all(batch)
  // compileAsync waits for linking. Three still defers uniform and attribute
  // reflection until first use. Do that before a moving GPU queue can stall
  // on the first gl.getProgramInfoLog for a fountain or traffic material.
  for(const program of r.info.programs??[]){
   program.getUniforms()
   program.getAttributes()
  }
  for(const obj of variants)obj.dispose()
  // ANGLE may specialise a render target pipeline on its first actual
  // draw. Do this on a tiny buffer for a later quality upgrade.
  if(this.hdr&&(!this.temporal||this.quality<2)){
   const test=new T.WebGLRenderTarget(8,8,{type:T.HalfFloatType,depthBuffer:true,depthTexture:new T.DepthTexture(8,8)})
   r.setRenderTarget(test);r.clear()
   this.history.begin(this.camera,test)
   this.history.resolve(r,this.camera,test,this.fullscreen,this.screenCam)
   this.history.shrink()
   this.fullscreen.material=this.tone
   r.setRenderTarget(null)
   test.dispose()
  }
 }
 render(p:ViewState,sky:Atmosphere,mirrorY=0,framing?:T.Matrix4,sectionY?:number){
  const r=this.r,cam=this.camera,u=this.u,q=this.quality
  this.count++
  // For the vertical training camera, cut precisely between the target
  // vehicle and the next floor. Keep the real building in all other passes.
  const nearPlane=sectionY!==undefined?Math.max(.154,cam.position.y-sectionY):framing?.071:cam.position.y-p.y>43?1.42:cam.position.y-p.y>14?.43:.154
  if(cam.near!==nearPlane){cam.near=nearPlane;cam.updateProjectionMatrix()}
  if(framing){
   const e=cam.projectionMatrix.elements
   e[8]=framing.elements[8];e[9]=framing.elements[9]
   cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert()
  }
  cam.updateMatrixWorld()
  this.scene.updateMatrixWorld()
  this.visibility.begin(cam,this.mirror,mirrorY,q)
  this.adjust(sky,p)
  r.info.reset()
  const outside=!this.interior||this.interior.outdoors
  const shadows=this.stats.shadow=outside&&q>0&&sky.sun.alt> -2&&u.sunlight.value.x>.084
  const cascade=shadows&&q>=2
  if(shadows){
   this.occlusion(this.near,p,false)
   if(cascade)this.occlusion(this.far,p,true)
  }
  u.nearDepth.value=shadows?this.near.map.depthTexture:this.unlit;u.farDepth.value=cascade?this.far.map.depthTexture:this.unlit
  u.shadows.value.set(+shadows,+cascade,1/this.near.map.width,1/this.far.map.width)
  const mirror=this.stats.mirror=!this.interior&&q>0&&cam.position.y>mirrorY+.066&&cam.position.y-mirrorY<193&&(sky.wet>.07||q>1||mirrorY<-.32)
  // Interleave expensive probe faces with full planar reflection frames.
  const reserve=mirror&&this.count-this.mirrorFrame>=2&&!this.printing
  this.storefront?.render()
  if(outside)this.surround.render(r,this.scene,p,q,this.time,reserve)
  if(mirror)this.reflect(p,mirrorY)
  u.mirrorState.value.x=+mirror
  this.rearView?.render()
  const antialias=this.temporal&&q>1&&this.hdr
  if(antialias)this.history.begin(cam,this.colour)
  r.setRenderTarget(this.colour)
  if(this.interior)this.interior.compose(cam,this.colour)
  else if(this.prepass&&q<=1&&cam.layers.isEnabled(L.opaque)&&!this.scene.overrideMaterial){
   // Hidden windows/street furniture are expensive on integrated GPUs.
   // Use the *same* vertex transform and LOD selection for both passes.
   const mask=cam.layers.mask,clear=r.autoClear
   try{
    cam.layers.set(L.opaque)
    if(mask&(1<<L.road))cam.layers.enable(L.road)
    this.scene.overrideMaterial=this.coverage
    r.render(this.scene,cam)
    this.scene.overrideMaterial=null
    cam.layers.mask=mask
    r.autoClear=false
    r.render(this.scene,cam)
   }finally{
    cam.layers.mask=mask
    this.scene.overrideMaterial=null
    r.autoClear=clear
   }
  }else r.render(this.scene,cam)
  const resolved=antialias?this.history.resolve(r,cam,this.colour,this.fullscreen,this.screenCam):this.colour
  this.tone.uniforms.source.value=resolved.texture
  this.tone.uniforms.sharpness.value=antialias?.068:.023
  this.fullscreen.material=this.bloom
  const m=this.bloom.uniforms
  let src=resolved
  for(const rt of [this.medium,this.small,this.haze]){
   m.source.value=src.texture;m.pixel.value.set(1/rt.width,1/rt.height);m.cut.value=src===resolved?(this.hdr?.92:.77):0
   r.setRenderTarget(rt);r.render(this.fullscreen,this.screenCam);src=rt
  }
  const out=this.tone.uniforms,M=cam.projectionMatrix.elements
  out.viewLens.value.set(2/M[0],2/M[5],1/cam.near,1/cam.far)
  out.stock.value=this.stock
  out.focus.value.set(this.focus.focal,this.focus.aperture)
  const s=this.solarScreen.copy(this.u.solarHorizon.value).multiplyScalar(1525).add(cam.position).project(cam)
  out.sunSpot.value.set(.5+s.x*.5,.5+s.y*.5,!this.interior&&s.z<1&&Math.abs(s.x)<1.35&&Math.abs(s.y)<1.25?this.lastPhase*(1-sky.rain):0)
  this.fullscreen.material=this.tone
  r.setRenderTarget(null);r.render(this.fullscreen,this.screenCam)
  this.stats.tris=r.info.render.triangles;this.stats.calls=r.info.render.calls
 }
 // Read one log-encoded distance from the live depth attachment. This
 // avoids downloading the full frame or guessing focus from bounding boxes.
 private rangefinder?:T.ShaderMaterial
 private distanceBuffer?:T.WebGLRenderTarget
 readMetres(x=.5,y=.5){
  const r=this.r,cam=this.camera
  const target=this.distanceBuffer??=new T.WebGLRenderTarget(1,1,{depthBuffer:false})
  const m=this.rangefinder??=screen(`
   uniform sampler2D depth;
   uniform vec4 lens;
   void main(){
    float z=textureLod(depth,lens.xy,0.).x;
    float d=1./mix(lens.z,lens.w,z);
    float enc=clamp(log2(1.+d)/13.,0.,1.)*255.;
    gl_FragColor=vec4(floor(enc)/255.,fract(enc),.0,1.);
   }`,{depth:value(null),lens:value(new T.Vector4())})
  m.uniforms.depth.value=this.colour.depthTexture
  m.uniforms.lens.value.set(x,1-y,1/cam.near,1/cam.far)
  const pixel=new Uint8Array(4),old=r.getRenderTarget()
  this.fullscreen.material=m;r.setRenderTarget(target)
  r.render(this.fullscreen,this.screenCam)
  r.readRenderTargetPixels(target,0,0,1,1,pixel);r.setRenderTarget(old)
  this.fullscreen.material=this.tone
  return Math.pow(2,(pixel[0]+pixel[1]/255)*13/255)-1
 }
 invalidate(){this.history.reset();this.surround.invalidate();this.near.last=this.far.last=this.mirrorFrame=-100}
 dispose(){
  for(const target of [this.reflected,this.colour,this.shadowCache,this.near.map,this.far.map,this.medium,this.small,this.haze])target.dispose()
  this.rangefinder?.dispose();this.distanceBuffer?.dispose()
  this.unlit.dispose();this.canopyDepth?.dispose();this.bloom.dispose();this.tone.dispose();this.depth.dispose();this.coverage.dispose();this.fullscreen.geometry.dispose()
  this.sky.geometry.dispose()
  const sky=this.sky.material as T.ShaderMaterial
  sky.dispose()
  for(const map of Object.values(this.maps))map.dispose()
  this.u.workplaces.value.dispose();this.u.apartments.value.dispose()
  this.history.dispose();this.surround.dispose();this.r.dispose()
 }
}
