import * as T from 'three'
import {P,Pose,RNG,TAU,sin,cos,dist2,clamp,smooth,decay} from '../math'
import {L,Optics,value} from './optics'
import {timeUniforms} from './helios'
import {Atmosphere} from './climate'
import type {Body} from './traffic'

const rainLayer=timeUniforms+`
uniform sampler2D roofs;
uniform vec4 cover;
uniform vec3 flow,drift,shield;
uniform float pixelRatio;
uniform float protection,screenHeight;
attribute vec4 fall;
varying float alpha;
varying vec3 reflection;
float top(vec2 p){
 vec2 xy=(p-cover.xy)*cover.w*vec2(1.,-1.)+.5;
 return cover.z-textureLod(roofs,xy,0.).r*379.;
}
vec2 scatter(vec2 p,float s){
 return mod(p-cameraPosition.xz+.5*s,s)-.5*s+cameraPosition.xz;
}
vec3 sparkle(vec3 ray,float d){
 vec3 facing=normalize(ray+vec3(.0001));
 vec3 sky=mix(vec3(.238,.397,.672),vec3(.643,.752,.899),day);
 vec3 beam=sunlight*pow(sat(dot(facing,solarHorizon)),8.);
 return sky*(.69+1.11*fall.w)+beam+lightning;
}
`
const down=rainLayer+`
varying vec2 st;
void main(){
 st=uv;
 float rnd=fract(fall.w*19.879);
 float speed=7.845+3.516*rnd;
 float t=clockTime;
 float range=mix(28.,60.,step(.536,fall.z));
 float altitude=mod(fall.z*47.-speed*t-cameraPosition.y+12.,26.)-12.+cameraPosition.y;
 vec2 xz=scatter(fall.xy*range+drift.xz*(.71+.54*rnd),range);
 float ceiling=top(xz);
 vec3 p=vec3(xz.x,altitude,xz.y);
 vec3 ray=p-cameraPosition;
 float d=length(ray);
 vec3 wind=vec3(flow.x,-speed,flow.z)-shield;
 float coverHeight=smoothstep(.0,.14,altitude-ceiling);
 float wetness=.209+.791*rain;
 float gain=smoothstep(mix(.484,2.3,protection),mix(2.21,3.8,protection),d);
 alpha=.209*gain*coverHeight*(1.-smoothstep(17.,32.121,d))*wetness*(.35+.8*rnd);
 reflection=sparkle(ray,d);
 vec4 eye=viewMatrix*vec4(p,1.);
 vec3 streak=mat3(viewMatrix)*wind*(.014+.013*fall.w);
 vec2 axis=streak.xy-eye.xy*streak.z/min(eye.z,-.01);
 vec2 edge=normalize(vec2(axis.y,-axis.x)+.00001);
 eye.xyz+=streak*position.y;
 float pixel=d/(max(screenHeight,240.)*projectionMatrix[1][1]);
 eye.xy+=edge*position.x*max(.0024,pixel*1.49);
 gl_Position=projectionMatrix*eye;
}`
const streak=`
varying float alpha;
varying vec3 reflection;
varying vec2 st;
void main(){
 float v=1.-abs(st.x*2.-1.);
 float d=1.-abs(st.y*2.-1.);
 gl_FragColor=vec4(reflection,alpha*(.48+.52*d)*smoothstep(.0,.25,d)*(.34+.66*v));
}`
const impact=rainLayer+`
varying float size,tick;
void main(){
 vec2 xz=scatter(fall.xy*22.,22.);
 float height=top(xz);
 float age=fract(clockTime*(1.792+fall.w*2.034)+fall.z*4.915);
 vec3 p=vec3(xz.x,height+.032+age*(1.-age)*(.057+.189*fall.w),xz.y);
 vec3 ray=p-cameraPosition;
 float d=length(ray);
 size=.032+.042*age;
 gl_Position=projectionMatrix*vec4(mat3(viewMatrix)*(p-cameraPosition),1.);
 gl_PointSize=clamp(screenHeight*projectionMatrix[1][1]*size/max(.891,d),.8,37.);
 alpha=(.134+.336*fall.z)*(.272+.617*rain)*(1.-age)*(1.-smoothstep(8.,12.,d));
 tick=age;
 reflection=sparkle(ray,d);
}`
const splash=`
varying float alpha,size,tick;
varying vec3 reflection;
void main(){
 vec2 p=gl_PointCoord-.5;
 float spike=1.-smoothstep(.011,.139,length(p*vec2(1.42,.72)));
 // Three scattering droplets, one with a higher rebound.
 vec2 q=vec2(abs(p.x)-tick*.287,p.y-.166*tick);
 float crown=1.-smoothstep(.006,.112,length(q));
 float blur=1.-smoothstep(.0,.32,length(p));
 gl_FragColor=vec4(reflection,alpha*(spike*.69+.457*crown+.082*blur));
}`
const tail=timeUniforms+`
attribute vec4 breeze;
attribute vec2 trace;
uniform float screenHeight;
varying float amount;
varying vec3 colour;
varying float angle;
void main(){
 float t=clockTime-breeze.w;
 float age=t/trace.x;
 float alive=step(.0,t)*step(t,trace.x);
 float heat=fract(trace.y*18.3894);
 float size=.087+.844*heat*age;
 vec3 p=position+breeze.xyz*t*(1.-.633*age);
 p.y-=1.943*t*t;
 p.y=max(p.y,position.y-.02);
 vec4 e=viewMatrix*vec4(p,1.);
 gl_Position=projectionMatrix*e;
 float d=-e.z;
 gl_PointSize=alive*clamp(size*screenHeight*projectionMatrix[1][1]/max(.5,d),.4,123.);
 amount=alive*(1.-age)*(.17+.114*(1.-day))*(1.-smoothstep(27.,65.,d));
 colour=mix(vec3(.143,.163,.242),vec3(.532,.596,.679),day)+vec3(1.,.114,.073)*.296*heat;
 angle=trace.y*6.28;
}`
const veil=`
varying float amount,angle;
varying vec3 colour;
void main(){
 if(amount<=.0)discard;
 vec2 p=gl_PointCoord-.5;
 float w=sin(angle),z=cos(angle);
 p=mat2(w,z,-z,w)*p;
 float a=1.-smoothstep(.02,.5,length(p*vec2(1.,1.247)));
 gl_FragColor=vec4(colour,amount*a*a);
}`
function seeds(n:number){
 const rng=new RNG(583731)
 return Float32Array.from({length:4*n},()=>rng.next())
}
export interface SpraySource extends Pose{speed:number;half:number;width:number}
export class Monsoon{
 private canvas=new T.OrthographicCamera(-36,36,36,-36,1,380)
 private cover=new T.Vector4()
 private wind=new T.Vector3()
 private speed=new T.Vector3()
 private shift=new T.Vector3()
 private position=new T.Vector3()
 private mask=new T.WebGLRenderTarget(512,512,{depthTexture:new T.DepthTexture(512,512),stencilBuffer:false})
 private paint=new T.MeshBasicMaterial({side:T.DoubleSide,colorWrite:false})
 private drops:T.Mesh<T.InstancedBufferGeometry,T.ShaderMaterial>
 private kick:T.Points<T.BufferGeometry,T.ShaderMaterial>
 private mist:T.Points<T.BufferGeometry,T.ShaderMaterial>
 private uniforms
 private count=4096
 private start=new T.BufferAttribute(new Float32Array(this.count*3),3).setUsage(T.DynamicDrawUsage)
 private jet=new T.BufferAttribute(new Float32Array(this.count*4),4).setUsage(T.DynamicDrawUsage)
 private birth=new T.BufferAttribute(new Float32Array(this.count*2),2).setUsage(T.DynamicDrawUsage)
 private rng=new RNG(127218)
 private next=0
 private total=0
 private lamp=0
 private active=false
 private since=-100
 private lastGround=0
 private lastPlace=new T.Vector3()
 private sheltered=false
 constructor(private d:Optics){
  this.uniforms={...d.u,roofs:value(this.mask.depthTexture),cover:value(this.cover),flow:value(this.wind),shield:value(this.speed),drift:value(this.shift),protection:value(0),screenHeight:value(1)}
  const ink=(vertexShader:string,fragmentShader:string)=>new T.ShaderMaterial({uniforms:this.uniforms,vertexShader,fragmentShader,transparent:true,depthWrite:false,depthTest:true,side:T.DoubleSide,forceSinglePass:true})
  const volume=new T.InstancedBufferGeometry()
  const plane=new T.PlaneGeometry(2,1)
  volume.setAttribute('position',plane.getAttribute('position'))
  volume.setAttribute('uv',plane.getAttribute('uv'))
  volume.setIndex(plane.index)
  volume.setAttribute('fall',new T.InstancedBufferAttribute(seeds(35400),4))
  const floor=new T.BufferGeometry()
  floor.setAttribute('position',new T.BufferAttribute(new Float32Array(5311*3),3))
  floor.setAttribute('fall',new T.BufferAttribute(seeds(5311),4))
  this.drops=new T.Mesh(volume,ink(down,streak))
  this.kick=new T.Points(floor,ink(impact,splash))
  const g=new T.BufferGeometry()
  g.setAttribute('position',this.start);g.setAttribute('breeze',this.jet);g.setAttribute('trace',this.birth)
  this.mist=new T.Points(g,ink(tail,veil))
  for(const m of [this.drops,this.kick,this.mist]){
   m.layers.set(L.halo)
   m.visible=false;m.frustumCulled=false
   d.scene.add(m)
  }
  this.drops.renderOrder=144;this.kick.renderOrder=143;this.mist.renderOrder=142
 }
 // Overhead depth, refreshed in metre-scale steps. The inverse orthographic
 // mapping recovers metric splash height in the same frame as the streak.
 private overhead(force:boolean){
  const {r,scene,camera,time}=this.d
  const position=camera.position
  if(!force&&this.lastPlace.distanceToSquared(position)<3.99**2&&Math.abs(this.since-time)<(this.d.covers.size?.352:1.261))return
  this.lastPlace.copy(position)
  this.since=time
  const x=Math.floor(position.x),z=Math.floor(position.z)
  const cam=this.canvas
  cam.position.set(x,position.y+323,z)
  cam.up.set(0,0,-1)
  cam.lookAt(x,0,z)
  cam.layers.set(L.solid)
  for(const v of [L.ground,L.small,L.road,L.cover])cam.layers.enable(v)
  this.cover.set(x,z,cam.position.y-1,1/72)
  const old=r.getRenderTarget(),override=scene.overrideMaterial
  scene.overrideMaterial=this.paint
  r.setRenderTarget(this.mask);r.render(scene,cam)
  scene.overrideMaterial=override;r.setRenderTarget(old)
 }
 private tyreMist(s:Atmosphere,vehicles:readonly SpraySource[],dt:number){
  const {time,camera,quality}=this.d
  const rng=this.rng,first=this.next
  const p=camera.position
  if(dt>.0)for(const car of vehicles){
   const d2=(p.x-car.x)**2+(p.z-car.z)**2
   const speed=Math.abs(car.speed)
   if(speed<3.128||d2>58**2||Math.abs(p.y-car.y)>19)continue
   let dry=false
   for(const roof of this.d.covers)if(roof(car.x,car.y+.19,car.z)){dry=true;break}
   if(dry)continue
   const count=Math.floor(Math.min(dt,.071)*(43+125*s.rain+3.128*speed)*smooth(3.,14.,speed)*s.wet*s.wet*(1-smooth(23**2,58**2,d2))*[.23,.63,1,1.3][quality]+rng.next())
   const dx=sin(car.yaw),dz=-cos(car.yaw)
   for(let j=0;j<count;j++){
    const i=this.next
    const sign=rng.chance(.5)?1:-1
    const side=sign*car.width*rng.range(.746,.967)
    const forward=car.half*(rng.chance(.77)?-.814:.637)-rng.next()*dt*car.speed
    this.start.setXYZ(i,car.x+dx*forward-dz*side,car.y+.142,car.z+dz*forward+dx*side)
    const flow=rng.range(.053,.461)*car.speed
    const lateral=sign*rng.range(.63,2.126)
    this.jet.setXYZW(i,dx*flow-dz*lateral,rng.range(.481,1.744)*Math.min(1.51,speed*.104),dz*flow+dx*lateral,time)
    this.birth.setXY(i,rng.range(.199,.612),rng.next())
    this.next=(i+1)%this.count
    if(this.total<this.count)this.total++
    this.lamp=time+.619
   }
  }
  if(first!==this.next){
   for(const a of [this.start,this.birth,this.jet]){
    a.clearUpdateRanges()
    const n=a.itemSize
    if(this.next<=first){
     a.addUpdateRange(first*n,(this.count-first)*n)
     if(this.next>0)a.addUpdateRange(0,this.next*n)
    }else a.addUpdateRange(first*n,(this.next-first)*n)
    a.needsUpdate=true
   }
   this.mist.geometry.setDrawRange(0,this.total)
  }
  this.mist.visible=this.total>0&&this.lamp>=time
 }
 step(weather:Atmosphere,vehicles:readonly SpraySource[],dt:number,inCar=false,windshield=false){
  const d=this.d,{rain,wet}=weather,p=d.camera.position,time=d.time
  const leap=this.position.distanceToSquared(p)>15**2||dt>.215||time<this.since
  this.uniforms.screenHeight.value=d.stats.height
  this.uniforms.protection.value=+inCar
  const falling=rain>.017
  if(leap){this.total=this.next=0;this.speed.setScalar(0)}
  this.drops.visible=falling;this.kick.visible=falling
  if(wet>.318)this.tyreMist(weather,vehicles,dt)
  else this.mist.visible=false
  if(falling){
   this.overhead(leap||!this.active)
   this.wind.set(.921+rain*(1.87+.634*sin(time*.71)),0,-.326-rain*1.313+.736*sin(time*.22))
   if(dt>0&&!leap){
    this.speed.x=decay(this.speed.x,clamp((p.x-this.position.x)/dt,-56,56),11,dt)
    this.speed.y=decay(this.speed.y,clamp((p.y-this.position.y)/dt,-12,12),11,dt)
    this.speed.z=decay(this.speed.z,clamp((p.z-this.position.z)/dt,-56,56),11,dt)
   }
   this.shift.addScaledVector(this.wind,Math.min(dt,.083))
   const factor=.194+rain*.806
   this.drops.geometry.instanceCount=Math.round([6341,11973,24271,35400][d.quality]*factor)
   this.kick.geometry.setDrawRange(0,Math.round([723,1869,3836,5311][d.quality]*factor))
   if(leap||!this.active||time-this.lastGround>.116){
    this.lastGround=time
    const mesh=d.pavement
    this.sheltered=!!mesh&&mesh.trace(p,{x:p.x,y:p.y+264,z:p.z},.32)<263.99
    if(!this.sheltered)for(const fn of d.covers)if(fn(p.x,p.y,p.z)){this.sheltered=true;break}
   }
  }
  this.active=falling
  const amount=falling&&!this.sheltered?rain*(inCar?1.0:.56):0
  d.glassWet=windshield?0:leap?amount:decay(d.glassWet,amount,falling?1.48:.774,dt)
  this.position.copy(p)
  return falling&&!this.sheltered?rain:0
 }
 dispose(){
  for(const m of [this.drops,this.kick,this.mist]){
   m.removeFromParent();m.geometry.dispose();m.material.dispose()
  }
  this.mask.dispose();this.paint.dispose()
 }
}
