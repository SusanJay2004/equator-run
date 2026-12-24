import * as T from 'three'
import {abs,clamp,cos,lerp,max,min,offset,sin,smooth,TAU} from './math'
import {apron,amY,inAmber,stepRise} from './amberPlan'
import {loadPosters,loadSky,makeSigns,noiseTexture,loadInteriors,loadMurals,loadFood} from './textures'
import {bloomFragment,cityFragment,cityVertex,postFragment,quadVertex,skyFragment,skyVertex} from './shaders'
import {Batch,color} from './geometry'
import {groupSurfaces,mixedPass} from './surfacePass'
import {marks} from './marks'
import {wayfinding} from './wayfinding'
import {loadGalleria,loadPaving,loadFestival} from './textures'
import {loadGelam} from './bussorah'
import type {Sight} from './sight'
import {Driver,paint} from './vehicles'
import {Cockpit} from './cockpit'
import {Enamel} from './autoglass'
import {decodeFinish,pinstripe} from './finish'

import {GROUND,FX,PLAYER,SKY,SMALL,DETAIL,FINE,REFLECT,SHADE,PASSERS,COACH} from './layers'
export * from './layers'
export const SUN_ONLY=12,GROVE=13
export type Lighting={time:number;hour:number;rain:number;wet:number;flash:number;damage:number;alert:number;boost:number;braking:number;filter:number;focal?:number;aperture?:number}
export type Quality=0|1|2
const v3=(x=0,y=0,z=0)=>new T.Vector3(x,y,z)
const tint=(c:number|string)=>new T.Vector3(...color(c))
const rt=(hdr:boolean,depth=false)=>new T.WebGLRenderTarget(4,4,{type:hdr?T.HalfFloatType:T.UnsignedByteType,depthBuffer:depth})
const full=(fragmentShader:string,uniforms:T.ShaderMaterialParameters['uniforms'])=>new T.ShaderMaterial({vertexShader:quadVertex,fragmentShader,uniforms,depthTest:false,depthWrite:false})
export class Display{
 sight?:Sight
 renderer:T.WebGLRenderer
 camera=new T.PerspectiveCamera(61,1,.12,3400)
 scene=new T.Scene()
 quality:Quality=2;scale=1
 sky:T.Mesh
 mat:T.ShaderMaterial
 shore:T.ShaderMaterial
 private finishes:T.ShaderMaterial[]
 private prop:T.ShaderMaterial
 enamel:Enamel
 parkedDriver:Driver|null=null
 cabLive=false
 truckCab=false
 uniforms:any
 private mirrorCam=new T.PerspectiveCamera()
 private lastMirror=-100
 private lastShadow=-100
 private shadowTarget=new T.Vector3()
 private shadowSun=new T.Vector3()
 private reflectPos=new T.Vector3()
 private reflectRot=new T.Quaternion()
 private reflectHeight=NaN
 private reflectFov=-1
 private sunCam=new T.OrthographicCamera(-85,85,85,-85,1,520)
 private depth=new T.MeshBasicMaterial({side:T.DoubleSide,colorWrite:false})
 private shadow=new T.WebGLRenderTarget(1536,1536,{depthTexture:new T.DepthTexture(1536,1536,T.UnsignedIntType)})
 private reflections=rt(false,true)
 private color:T.WebGLRenderTarget
 private frame=rt(false)
 private blur:T.WebGLRenderTarget
 private glow:T.WebGLRenderTarget
 private plane=new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial())
 private ortho=new T.OrthographicCamera(-1,1,1,-1,0,1)
 private bloomPass:T.ShaderMaterial
 private output:T.ShaderMaterial
 width=1;height=1
 private hdr:boolean
 private frames=0
 private cockpit?:Cockpit
 inCar=false
 helmet=false
 rearView=new T.WebGLRenderTarget(442,104,{depthBuffer:true})
 private rear=new T.PerspectiveCamera(23,4.25,.26,830)
 private lastRear=-10
 radio=1
 private look=v3()
 private tmp=v3()
 private screenSize=new T.Vector2()
 private mirrorVP=new T.Matrix4()
 private shadowVP=new T.Matrix4()
 metrics={draws:0,tris:0}
 constructor(public canvas:HTMLCanvasElement){
  const r=this.renderer=new T.WebGLRenderer({canvas,alpha:false,antialias:false,powerPreference:'high-performance',preserveDrawingBuffer:false,stencil:false})
  r.info.autoReset=false;r.setClearColor(0x203146);r.setPixelRatio(1)
  this.camera.layers.enableAll()
  this.camera.layers.disable(SUN_ONLY)
  this.sunCam.layers.set(0);this.sunCam.layers.enable(PLAYER);this.sunCam.layers.enable(SMALL)
  this.sunCam.layers.enable(SUN_ONLY)
  this.hdr=!!r.extensions.get('EXT_color_buffer_float')
  this.color=rt(this.hdr,true);this.glow=rt(this.hdr);this.blur=rt(this.hdr)
  this.color.depthTexture=new T.DepthTexture(4,4,T.UnsignedIntType)
  const u=this.uniforms={
   uTime:{value:0},uDay:{value:.5},uDusk:{value:1},uWet:{value:.45},uRain:{value:0},uFlash:{value:0},
   uShow:{value:new T.Vector4()},
   uClub:{value:new T.Vector4(0,0,.7,.2)},
   uLaunch:{value:[new T.Vector4(),new T.Vector4()]},
   uSwell:{value:new T.Vector4(0,0,0,0)},uWake:{value:Array.from({length:4},()=>new T.Vector4())},
   uLaneTrail:{value:Array.from({length:6},()=>new T.Vector4())},
   uWakePower:{value:new T.Vector4(0,0,0,0)},
   uBlaze:{value:Array.from({length:3},()=>new T.Vector4(0,0,0,0))},
   uGimbal:{value:new T.Vector4(0,0,0,0)},uAim:{value:new T.Vector4()},uAxisEnd:{value:v3()},
   uWatchA:{value:new T.Vector4(0,0,0,0)},uWatchB:{value:new T.Vector4(0,0,0,0)},uPulse:{value:new T.Vector4(0,0,0,0)},
   uTorch:{value:new T.Vector4(0,0,0,0)},uTorchEnd:{value:v3(0,0,-1)},
   uUnderglow:{value:v3()},
   uSun:{value:v3()},uSolar:{value:v3()},uMoon:{value:v3()},uLight:{value:v3()},uZenith:{value:v3()},uHorizon:{value:v3()},uFog:{value:1},
   uCar:{value:v3()},uHeading:{value:v3()},uDownwash:{value:0},uBike:{value:0},uBrake:{value:0},uBoost:{value:0},uAlert:{value:0},uPaint:{value:tint(paint[0])},
   uAds:{value:loadPosters()},uClouds:{value:loadSky()},uSigns:{value:makeSigns()},uNoise:{value:noiseTexture()},uInside:{value:loadInteriors()},
   uMurals:{value:loadMurals()},uFood:{value:loadFood()},uPrint:{value:marks()},
   uGalleria:{value:loadGalleria()},uPaving:{value:loadPaving()},uWay:{value:wayfinding()},uFestival:{value:loadFestival()},
   uGelam:{value:loadGelam()},
   uShadows:{value:0},uShadowTex:{value:null},uShadowVP:{value:this.shadowVP},
   uMirrorVP:{value:this.mirrorVP},uMirror:{value:null},uMirrorOn:{value:0},uMirrorY:{value:0},uMirrorPass:{value:0}
  }
  const material=(defines:Record<string,number>)=>new T.ShaderMaterial({
   defines,vertexShader:cityVertex,fragmentShader:cityFragment,side:T.DoubleSide,uniforms:u
  })
  this.mat=material({})
  this.shore=material({ER_SHORE:1})
  this.finishes=[this.mat,this.shore,material({ER_DETAIL:1})]
  this.prop=material({ER_PROP:1})
  this.enamel=new Enamel(this)
  this.sky=new T.Mesh(new T.SphereGeometry(8,28,16),new T.ShaderMaterial({vertexShader:skyVertex,fragmentShader:skyFragment,side:T.BackSide,depthWrite:false,depthTest:true,uniforms:u}))
  this.sky.frustumCulled=false;this.sky.renderOrder=100;this.sky.layers.set(SKY);this.scene.add(this.sky)
  this.output=full(postFragment,{source:{value:this.color.texture},bloom:{value:this.glow.texture},wide:{value:this.blur.texture},resolution:{value:this.screenSize},
   zMap:{value:this.color.depthTexture},lens:{value:new T.Vector4()},aoAmount:{value:0},quality:{value:1},optics:{value:new T.Vector2()},
   time:u.uTime,rain:u.uRain,strength:{value:.28},damage:{value:0},speed:{value:0},grade:{value:0}})
  this.bloomPass=full(bloomFragment,{source:{value:null},stride:{value:new T.Vector2()},threshold:{value:.9}})
  this.plane.frustumCulled=false
  this.resize()
 }
 // Ordinary vehicle and actor meshes use mat directly. Static batches
 // and props with architectural surfaces also use the shore/detail passes.
 finish(g:T.BufferGeometry){
  const pass=groupSurfaces(g)
  return pass===mixedPass?this.finishes:this.finishes[pass]
 }
 model(b:Batch,compact=false){
  const g=b.geometry(compact)
  return new T.Mesh(g,this.finish(g))
 }
 isFinish(m:T.Material|T.Material[]){
  return m===this.finishes||this.finishes.some(item=>item===m)
 }
 // All small repeated props use one colour-capable instanced program.
 // White defaults let unpainted props share it without changing their tint.
 copies(geometry:T.BufferGeometry,count:number){
  const mesh=new T.InstancedMesh(geometry,this.prop,count)
  mesh.instanceColor=new T.InstancedBufferAttribute(new Float32Array(count*3).fill(1),3)
  return mesh
 }
 // Queue the large city shader and grading passes while the CPUs are still
 // assembling buildings. Reuse the material instances for the first frame.
 prepare(){
  // The city is always rendered into a linear offscreen target. Preparing
  // it against the canvas would compile a different output colour variant.
  this.renderer.setRenderTarget(this.frame)
  const sample=new T.Group()
  for(const m of this.finishes)sample.add(new T.Mesh(this.sky.geometry,m))
  sample.add(this.copies(this.sky.geometry,1))
  this.renderer.compile(sample,this.camera,this.scene)
  this.renderer.compile(this.scene,this.camera)
  for(const material of [this.output,this.bloomPass]){
   this.plane.material=material
   this.renderer.compile(this.plane,this.ortho)
  }
  this.renderer.setRenderTarget(null)
  this.plane.material=this.output
  this.renderer.compile(this.plane,this.ortho)
 }
 prepareStreet(people:T.ShaderMaterial){
  // Queue shadow variants and the first pedestrians, shutters and signs
  // even when the player's first view is the open bay.
  const r=this.renderer
  r.setRenderTarget(this.frame)
  const extras=new T.Group()
  extras.add(new T.Mesh(this.sky.geometry,this.depth),new T.Mesh(this.sky.geometry,people))
  for(const colored of [false,true]){
   const m=new T.InstancedMesh(this.sky.geometry,this.depth,1)
   if(colored)m.setColorAt(0,new T.Color(1,1,1))
   extras.add(m)
  }
  r.compile(extras,this.camera,this.scene)
  r.compile(this.scene,this.camera)
  r.setRenderTarget(null)
 }
 resize(quality:Quality=this.quality,scale=this.scale,print?:[number,number],adaptive=false){
  this.quality=quality;this.scale=scale;this.lastMirror=this.lastShadow=-100
  // These passes may be skipped at night or on low quality. Do not let a
  // sampler re-upload a disposed depth texture at its previous resolution
  // before the next shadow pass has allocated the resized attachments.
  this.uniforms.uShadowTex.value=null
  this.uniforms.uMirror.value=null
  const [cw,ch]=print??[innerWidth,innerHeight]
  const ratio=print?1:min(devicePixelRatio,Math.sqrt([.84,1.64,2.85][quality]*1e6/(cw*ch)))*scale
  this.width=Math.max(2,Math.round(cw*ratio));this.height=Math.max(2,Math.round(ch*ratio))
  const w=this.width,h=this.height
  // Changing the browser's drawing buffer flushes all queued GPU work.
  // Adaptive quality only reallocates offscreen buffers. The last pass
  // blits the graded frame to the original drawing buffer without a readback.
  if(!adaptive&&(this.canvas.width!==w||this.canvas.height!==h))this.renderer.setSize(w,h,false)
  this.screenSize.set(w,h)
  this.frame.setSize(w,h)
  this.camera.aspect=cw/ch;this.camera.updateProjectionMatrix()
  this.color.setSize(w,h)
  const down=quality===2?4:6
  this.glow.setSize(Math.ceil(w/down),Math.ceil(h/down));this.blur.setSize(this.glow.width,this.glow.height)
  this.reflections.setSize(Math.ceil(w/(quality===2?2.1:3.4)),Math.ceil(h/(quality===2?2.1:3.4)))
  const shadowSize=quality===2?1280:896
  this.shadow.setSize(shadowSize,shadowSize)
 }
 private lighting(p:Driver,state:Lighting){
  const u=this.uniforms,t=state.hour,r=state.rain
  const s=sin((t-6.45)/24*TAU),day=smooth(-.205,.225,s),dusk=1-smooth(.025,.39,abs(s))
  // Rotate through midday and midnight continuously, including when
  // the player scrubs past the clock seam in the photo studio.
  const spin=smooth(-3,3,t)+smooth(21,27,t)+smooth(9.4,14.6,t)
  const angle=1.045+Math.PI*spin+s*.27
  const rise=s*1.39+.098,arc=(t<12?t+24:t)-18.578
  const azimuth=-.712-arc*.174
  u.uDay.value=day;u.uDusk.value=dusk
  u.uSun.value.set(sin(angle),max(.085,rise),-cos(angle)).normalize()
  u.uSolar.value.set(sin(angle),rise,-cos(angle)).normalize()
  u.uMoon.value.set(sin(azimuth),.73*sin(arc*.246)-.007,-cos(azimuth)).normalize()
  u.uLight.value.copy(tint(0x768cd8)).lerp(tint(0xfff4e4),day).lerp(tint(0xffad6d),dusk)
  u.uHorizon.value.copy(tint(0x32456a)).lerp(tint(0xc3e1ef),day).lerp(tint(0xf79473),dusk).lerp(tint(day>.4?0x929fae:0x273853),r*.84)
  u.uZenith.value.copy(tint(0x061127)).lerp(tint(0x2886bb),day).lerp(tint(0x164371),dusk).lerp(tint(day>.4?0x3e536c:0x081427),r*.87)
  u.uTime.value=state.time;u.uWet.value=state.wet;u.uRain.value=r;u.uFlash.value=state.flash
  u.uFog.value=this.quality===0?1.36:1
  const overhang=p.bus?3.68:p.truck?2.757:0
  u.uCar.value.set(p.x+overhang*sin(p.yaw),p.mode==='foot'?p.y+40:p.y,p.z-overhang*cos(p.yaw))
  u.uDownwash.value=p.mode==='heli'?1-smooth(11,45,p.y):0
  u.uBike.value=p.sidecar?.63:p.bicycle?1.072:p.bike?1:0
  u.uHeading.value.set(sin(p.yaw),0,-cos(p.yaw))
  u.uBrake.value=state.braking;u.uBoost.value=p.bicycle?0:state.boost;u.uAlert.value=state.alert
  u.uPaint.value.set(...color(paint[p.color]||paint[0]))
  const finish=decodeFinish(p.finish)
  if(finish.neon&&p.mode==='car'&&!p.bus&&!p.bike){
   u.uUnderglow.value.set(...color(pinstripe[finish.accent])).multiplyScalar(1.29-.59*day+.37*state.boost)
  }else u.uUnderglow.value.set(0,0,0)
  const out=this.output.uniforms
  const cam=this.camera,m=cam.projectionMatrix.elements
  out.lens.value.set(2/m[0],2/m[5],1/cam.near,1/cam.far)
  out.optics.value.set(state.focal||0,state.aperture||0)
  out.quality.value=this.quality
  out.aoAmount.value=this.quality===2&&!this.inCar?.91:0
  out.speed.value=state.focal?0:state.boost+.35*clamp((p.kmh-120)/140);out.grade.value=state.filter
  out.damage.value=state.damage;out.strength.value=this.quality?(.32+.28*(1-day))*(this.hdr?1:.88):0
 }
 private shadows(p:Driver){
  const u=this.uniforms,cam=this.sunCam,r=this.renderer,scene=this.scene
  // Night street lights use the static irradiance map. When there is no
  // directional light left, its depth pass cannot change any surface.
  const high=this.quality===2,key=(.58*u.uDay.value+.19*u.uDusk.value)*(1-.66*u.uRain.value)
  u.uShadows.value=this.quality&&key>(high?.065:.124)?1:0
  if(!u.uShadows.value)return
  const zoom=p.ski?2.469:1
  if(cam.zoom!==zoom){cam.zoom=zoom;cam.updateProjectionMatrix();this.lastShadow=-100}
  const age=this.frames-this.lastShadow
  const moved=(p.x-this.shadowTarget.x)**2+(p.y-this.shadowTarget.y)**2+(p.z-this.shadowTarget.z)**2
  const skip=high?(key>.28?2:3):(key>.28?3:4)
  if(age<skip&&moved<(high?.734:2.1)&&this.shadowSun.distanceToSquared(u.uSun.value)<.000011)return
  this.lastShadow=this.frames
  this.shadowTarget.set(p.x,p.y,p.z);this.shadowSun.copy(u.uSun.value)
  if(high)cam.layers.enable(SHADE)
  else cam.layers.disable(SHADE)
  const dir=this.tmp.copy(u.uSun.value)
  dir.y=max(.54,dir.y);dir.normalize()
  const center=this.look.set(Math.round(p.x*2)/2,Math.round(p.y),Math.round(p.z*2)/2)
  cam.position.copy(center).addScaledVector(dir,254);cam.lookAt(center);cam.updateMatrixWorld()
  this.shadowVP.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse)
  scene.overrideMaterial=this.depth;r.setRenderTarget(this.shadow);r.render(scene,cam);scene.overrideMaterial=null
  u.uShadowTex.value=this.shadow.depthTexture
 }
 private mirror(p:Driver){
  const r=this.renderer,cam=this.camera,mirror=this.mirrorCam,u=this.uniforms
  const mall=p.mode==='foot'&&p.y<18.83&&inAmber(p,-.55)
  const h=mall?amY(clamp(Math.floor((p.y-apron+.118)/stepRise),0,2)):p.mode==='boat'||p.y>1.6&&p.mode!=='foot'?-1.7:0
  u.uMirrorY.value=h
  u.uMirrorOn.value=this.quality>0&&cam.position.y>h+.05&&!(p.rail?.aboard&&p.rail.view<3&&Math.abs(cam.position.z-p.rail.train.z)<1.6)?1:0
  if(u.uMirrorOn.value===0)return
  // Reuse the previous projected image for slow movement. The exact view
  // projection that produced it stays bound until we draw the next mirror.
  const high=this.quality===2,age=this.frames-this.lastMirror
  if(age<(high?2:3)&&this.reflectHeight===h&&abs(cam.fov-this.reflectFov)<.75&&
     this.reflectPos.distanceToSquared(cam.position)<(high?1.4:8.2)&&
     abs(this.reflectRot.dot(cam.quaternion))>(high?.99983:.9991))return
  this.reflectPos.copy(cam.position);this.reflectRot.copy(cam.quaternion)
  this.reflectHeight=h;this.reflectFov=cam.fov;this.lastMirror=this.frames
  mirror.copy(cam);mirror.layers.set(0);mirror.layers.enable(SKY);mirror.layers.enable(REFLECT)
  if(mall){mirror.layers.enable(DETAIL);mirror.layers.enable(PLAYER);mirror.layers.enable(PASSERS)}
  mirror.far=min(cam.far,mall?218:high?1050:714);mirror.updateProjectionMatrix()
  if(high){mirror.layers.enable(SMALL);mirror.layers.enable(GROVE)}
  if((high||this.enamel.showroom)&&p.mode==='car'&&p.y<1.6&&u.uWet.value>.275&&!this.inCar)mirror.layers.enable(COACH)
  mirror.position.y=2*h-cam.position.y
  cam.getWorldDirection(this.look);this.look.y*=-1
  mirror.up.copy(cam.up);mirror.lookAt(this.look.add(mirror.position));mirror.updateMatrixWorld()
  this.mirrorVP.multiplyMatrices(mirror.projectionMatrix,mirror.matrixWorldInverse)
  u.uMirror.value=null;u.uMirrorPass.value=1
  r.setRenderTarget(this.reflections);r.render(this.scene,mirror)
  u.uMirror.value=this.reflections.texture;u.uMirrorPass.value=0
 }
 // A single rear lens feeds either dashboard or both handlebar mirrors.
 // Player geometry and reflective surfaces are excluded from this pass.
 private rearPass(p:Driver,t:number){
  if(abs(t-this.lastRear)<(this.quality===0?.141:.068))return
  const a=offset(p,p.yaw,p.sidecar?-.87:p.bike?-.68:p.truck?-5.068:-2.46,p.sidecar?.253:p.bike?0:.19),b=offset(p,p.yaw,-95,.19)
  const lens=this.rear,u=this.uniforms
  lens.layers.set(0)
  for(const z of [GROUND,SKY,SMALL,GROVE,PASSERS])lens.layers.enable(z)
  if(this.quality===2)lens.layers.enable(DETAIL)
  lens.position.set(a.x,p.y+(p.bike||p.sidecar?1.23:p.truck?2.252:1.37),a.z)
  lens.lookAt(b.x,p.y-1.65,b.z)
  if(p.bike)lens.rotateZ(-p.roll*.41)
  lens.updateMatrixWorld()
  const previous=u.uMirrorOn.value
  u.uMirrorOn.value=0
  this.renderer.setRenderTarget(this.rearView);this.renderer.render(this.scene,lens)
  u.uMirrorOn.value=previous
  this.lastRear=t
 }
 render(p:Driver,state:Lighting,macro=false){
  this.frames++
  const r=this.renderer,cam=this.camera
  const car=this.parkedDriver??p
  r.info.reset();this.lighting(car,state)
  if(macro)this.uniforms.uMirrorOn.value=this.uniforms.uShadows.value=0
  else{this.shadows(p);this.enamel.update(car,state);this.mirror(car)}
  if(this.inCar||this.helmet||this.cabLive||this.truckCab)this.rearPass(p,state.time)
  if(this.inCar){
   this.cockpit??=new Cockpit(this)
   this.cockpit.prepare(p,state,this.radio)
  }
  r.setRenderTarget(this.color);r.render(this.scene,cam)
  if(this.inCar)this.cockpit!.draw()
  if(this.quality){
   const b=this.bloomPass.uniforms
   this.plane.material=this.bloomPass
   b.source.value=this.color.texture;b.threshold.value=this.hdr?.99:.865;b.stride.value.set(1/this.blur.width,0)
   r.setRenderTarget(this.blur);r.render(this.plane,this.ortho)
   b.source.value=this.blur.texture;b.threshold.value=-.4;b.stride.value.set(0,1/this.glow.height)
   r.setRenderTarget(this.glow);r.render(this.plane,this.ortho)
  }
  if(state.focal&&state.aperture){
   // Reuse the now-idle horizontal bloom target as the wide-aperture mip.
   const b=this.bloomPass.uniforms
   this.plane.material=this.bloomPass
   b.source.value=this.color.texture;b.threshold.value=-3
   b.stride.value.set(.283/this.blur.width,.283/this.blur.height)
   r.setRenderTarget(this.blur);r.render(this.plane,this.ortho)
  }
  const {width:w,height:h,canvas}=this
  // Prime the scaled presentation path during the loading screen. Some
  // drivers defer final linking and attachment creation until a real draw.
  const scale=this.frames===1||w!==canvas.width||h!==canvas.height
  this.plane.material=this.output
  r.setRenderTarget(scale?this.frame:null);r.render(this.plane,this.ortho)
  if(scale){
   const gl=r.getContext() as WebGL2RenderingContext
   gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER,null)
   gl.blitFramebuffer(0,0,w,h,0,0,canvas.width,canvas.height,gl.COLOR_BUFFER_BIT,gl.LINEAR)
   // Rebind both READ and DRAW. Three still tracks the source FBO here.
   r.setRenderTarget(null)
  }
  this.metrics.draws=r.info.render.calls;this.metrics.tris=r.info.render.triangles
 }
}
