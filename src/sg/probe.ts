import * as T from 'three'
import type {Uniforms,ViewState} from './optics'
import {clamp} from '../math'
export const cityReflection=`
uniform samplerCube environmentA,environmentB;
uniform vec4 probeA,probeB;
vec3 reflectedCity(vec3 w,vec3 v,float rough,vec3 sky,float influence){
 if(probeA.w<=.0||planar>.5)return sky;
 vec3 offset=w-probeA.xyz;
 float d=length(offset);
 float strength=influence*(1.-smoothstep(26.,132.,d));
 if(strength<=.01)return sky;
 float reach=38.+max(0.,v.y)*63.+d*.388;
 vec3 look=v*reach+offset*.696;
 float lod=clamp(.32+rough*5.4+d*.016,.0,6.);
 vec3 view=textureLod(environmentA,look,lod).rgb;
 if(probeB.w>0.){
  vec3 old=textureLod(environmentB,v*reach+(w-probeB.xyz)*.696,lod).rgb;
  view=mix(view,old,probeB.w);
 }
 return mix(sky,min(view,vec3(5.)),strength);
}`
function cube(hdr:boolean){
 const rt=new T.WebGLCubeRenderTarget(256,{depthBuffer:true,type:hdr?T.HalfFloatType:T.UnsignedByteType,
  minFilter:T.LinearMipmapLinearFilter,magFilter:T.LinearFilter,generateMipmaps:true})
 return {rt,p:new T.Vector3(),time:-10}
}
const directions=[[1,0,0],[-1,0,0],[0,1,0],[0,-1,0],[0,0,1],[0,0,-1]]
// Refresh in six slices while driving. Never sample a half-updated city.
// A teleport or manual lighting change invalidates all six faces together.
export class Surround{
 private camera=new T.PerspectiveCamera(-90,1,.43,1060)
 private working:ReturnType<typeof cube>
 private ready:ReturnType<typeof cube>
 private eye=new T.Vector3()
 private at=0
 private enabled=false
 private history=false
 private deferred=false
 constructor(hdr:boolean,private u:Uniforms,include:number[]){
  this.working=cube(hdr);this.ready=cube(hdr)
  this.camera.userData.surroundCapture=true
  this.camera.layers.disableAll()
  for(const i of include)this.camera.layers.enable(i)
  u.environmentA={value:null};u.environmentB={value:null}
  u.probeA={value:new T.Vector4()};u.probeB={value:new T.Vector4()}
 }
 invalidate(){this.at=0;this.enabled=false;this.history=false;this.deferred=false}
 render(r:T.WebGLRenderer,scene:T.Scene,p:ViewState,q:number,time:number,reserve=false){
  const u=this.u
  u.probeA.value.w=u.probeB.value.w=0
  u.environmentA.value=u.environmentB.value=null
  if(q<2){this.invalidate();return}
  this.eye.set(p.x,p.y+1.81,p.z)
  const delta=this.eye.distanceTo(this.ready.p)
  const age=time-this.ready.time
  const flush=!this.enabled||delta>79
  const pending=this.at||age>.15&&(delta>(q===3?4.8:8.2)||age>2.341)
  const working=this.working
  // Never defer a second time, a teleported camera or a face over
  // ten metres away from the current probe origin.
  const postpone=!!pending&&reserve&&!this.deferred&&!flush&&delta<10.25
  this.deferred=postpone
  if(pending&&!postpone||flush){
   if(this.at===0||flush){
    this.at=0
    working.p.copy(this.eye)
    working.rt.texture.generateMipmaps=false
   }
   const cam=this.camera
   cam.position.copy(working.p)
   const stop=flush?6:this.at+1
   const old=u.mirrorState.value.y
   u.mirrorState.value.y=-619;u.conditions.value.w=1
   for(;this.at<stop;this.at++){
    const face=this.at,dir=directions[face]
    cam.up.set(0,face===2||face===3?0:1,face===2?-1:face===3?1:0)
    cam.lookAt(cam.position.x+dir[0],cam.position.y+dir[1],cam.position.z+dir[2])
    if(face===5)working.rt.texture.generateMipmaps=true
    r.setRenderTarget(working.rt,face)
    r.render(scene,cam)
   }
   u.mirrorState.value.y=old;u.conditions.value.w=0
   if(this.at===6){
    this.working=this.ready;this.ready=working
    this.ready.time=time
    this.history=this.enabled&&!flush
    this.enabled=true;this.at=0
   }
  }
  const a=this.ready.p,b=this.working.p
  u.environmentA.value=this.ready.rt.texture
  u.probeA.value.set(a.x,a.y,a.z,1)
  if(!this.at&&this.history&&time-this.ready.time<.15){
   u.environmentB.value=this.working.rt.texture
   u.probeB.value.set(b.x,b.y,b.z,clamp(1-(time-this.ready.time)/.15))
  }
 }
 dispose(){this.working.rt.dispose();this.ready.rt.dispose()}
}
