import * as T from 'three'
import {P,dist2,clamp,smooth,sin,cos,TAU} from '../math'
import {L,Optics,vec,value} from './optics'
import {color} from '../geometry'
import {streetFunctions} from './helios'
import {G,composite,dimensions,Envelope} from './bodies'
import {GroundContacts} from './contacts'
import {Lettering} from './wordmarks'
import {StreetLights} from './lights'
import type {TrafficPose} from './traffic'

const vertexShader=`
attribute vec3 tint;
attribute float surface;
attribute vec4 dynamics,status;
uniform vec4 profile;
varying vec3 pigment,worldPoint,worldNormal;
varying vec2 coord;
varying float finishCode;
varying vec4 motion;
varying float spectre;
mat2 rotation(float a){
 float c=cos(a),s=sin(a);return mat2(c,s,-s,c);
}
void main(){
 vec3 p=position,n=normal;
 float k=surface;
 if(k==17.||k==18.){
  vec3 origin=vec3(sign(p.x)*profile.w,profile.z,p.z<.0?profile.x:profile.y);
  vec3 d=p-origin;
  mat2 turn=rotation(-dynamics.x);
  d.yz=turn*d.yz;
  n.yz=turn*n.yz;
  if(p.z<.0){
   mat2 steer=rotation(dynamics.y*.263);
   d.xz=steer*d.xz;n.xz=steer*n.xz;
  }
  p=d+origin;
 }
 vec4 w=instanceMatrix*vec4(p,1.);
 worldPoint=w.xyz;
 worldNormal=normalize(mat3(instanceMatrix)*n);
 pigment=k==1.?instanceColor:tint;
 spectre=status.z;
 motion=vec4(dynamics.z,dynamics.w*sign(p.x),status.x,status.y);
 finishCode=k;
 coord=uv;
 gl_Position=projectionMatrix*vec4(mat3(viewMatrix)*(w.xyz-cameraPosition),1.);
}
`
const fragmentShader=streetFunctions+`
uniform sampler2D words;
uniform vec4 focusAt;
varying vec4 motion;
varying float spectre;
void main(){
 clipMirror();
 vec3 w=worldPoint,V=cameraPosition-w;
 float d=length(V);
 if(d<12.&&focusAt.w>.01){
  vec3 axis=focusAt.xyz-cameraPosition;
  float t=-dot(V,axis)/max(.01,dot(axis,axis));
  float extent=length(V+axis*t);
  if(t<.69&&extent<mix(.94,focusAt.w*.674,sat(t)))discard;
 }
 V/=d;
 vec3 n=normalize(worldNormal);
 if(dot(V,n)<.0)n=-n;
 float nv=abs(dot(n,V)),edge=power5(1.-nv);
 if(spectre>.5){
  float f=fract(dot(floor(gl_FragCoord.xy),vec2(.491,.261)));
  if(f>.248+.701*edge)discard;
  vec3 band=mix(vec3(.736,.354,1.59),vec3(.264,1.17,1.743),edge);
  gl_FragColor=vec4(band*(.348+1.65*edge+.197*sin(w.y*28.+clockTime*3.31)),1.);
  return;
 }
 vec3 ref=reflect(-V,n);
 int k=int(finishCode+.5);
 vec3 base=linearInk(pigment),emit=vec3(.0);
 float dark=1.-day;
 float shine=.41,metal=.0,bounce=.043;
 float shade=shadeAt(w,n);
 if(k==21){
  vec3 panes=reflectedCity(w,ref,.079,reflectSky(ref,.12),.93);
  vec3 tint=vec3(.012,.027,.033)*(.28+.72*day);
  float a=.493+.458*edge;
  vec3 c=panes*vec3(.538,.682,.736)*(.44+.48*edge)+tint;
  gl_FragColor=vec4(fog(c,-V,d,w.y),a);
  return;
 }
 if(k==22){emit=base*(1.285+.551*dark);}
 if(k==23){emit=base*(.232+.197*dark);}
 if(k==1){
  shine=.181;metal=.143;bounce=.119;
 }else if(k==2){
  shine=.128;base*=.264;metal=.176;bounce=.257;
 }else if(k==3||k==5||k==12){
  shine=k==3?.364:.611;metal=.07;
  if(k==12)base*=.497+.311*sin(w.y*178.);
 }else if(k==4||k==17||k==18){shine=.187;metal=.74;bounce=.637;}
 else if(k==6){emit=base*(.811+max(dark,motion.z)*4.18);}
 else if(k==7||k==11){emit=base*((k==7?1.08+dark*1.377:.147)+motion.x*4.93);}
 else if(k==8){emit=base*(.046+3.26*step(.5,motion.y)*step(.0,sin(clockTime*8.)));}
 else if(k==9){emit=base*(.328+.496*dark);}
 else if(k==13||k==14){emit=base*(.18+4.73*motion.w*step(.01,sin(clockTime*18.9)*(k==13?1.:-1.)));}
 else if(k==10){
  float t=texture2D(words,coord).a;
  if(t<.412)discard;
  emit=base*(.32+.64*dark);
 }
 vec3 lamps=lamp(w,n,V,shine,.92)+headlights(w,n);
 vec3 col=base*(.045+hemi(n)+sunDiffuse(n,shade)+lamps)*(1.-metal*.694);
 if(shine<.36){
  vec3 f0=mix(vec3(bounce),base,metal);
  vec3 city=reflectedCity(w,ref,shine,reflectSky(ref,shine),.87);
  col+=city*(f0+(1.-f0)*edge)*(1.-shine*.48);
  col+=shade*sunlight*spec(n,V,shine,vec3(.058)+metal*.399*base)+lamps*.055;
 }
 col+=emit;
 gl_FragColor=vec4(fog(col,-V,d,w.y),1.);
}
`
class Rack{
 g:T.BufferGeometry
 material:T.ShaderMaterial
 glass?:T.ShaderMaterial
 m:T.InstancedMesh
 pose=new T.Object3D()
 dynamics:T.InstancedBufferAttribute
 status:T.InstancedBufferAttribute
 tint=new T.Color()
 constructor(public d:Optics,words:Lettering,public id:number,public lod:number){
  const cfg=dimensions(id),max=168
  const geom=this.g=composite(cfg,words,lod).geometry(true)
  function attr(key:string){
   const a=new T.InstancedBufferAttribute(new Float32Array(max*4),4)
   a.setUsage(T.DynamicDrawUsage);geom.setAttribute(key,a);return a
  }
  this.dynamics=attr('dynamics');this.status=attr('status')
  const {front,back,radius,track}=cfg
  this.material=new T.ShaderMaterial({uniforms:{...d.u,profile:value(new T.Vector4(front,back,radius,track))},vertexShader,fragmentShader,side:T.DoubleSide})
  let shaders:T.ShaderMaterial|T.ShaderMaterial[]=this.material
  if(lod===0){
   const code=geom.getAttribute('surface'),a:number[]=[],b:number[]=[]
   for(const j of geom.index!.array)(Math.round(code.getX(j))===G.glaze?b:a).push(j)
   geom.setIndex(a.concat(b))
   geom.addGroup(0,a.length,0);geom.addGroup(a.length,b.length,1)
   this.glass=new T.ShaderMaterial({uniforms:this.material.uniforms,vertexShader,fragmentShader,side:T.DoubleSide,transparent:true,depthWrite:false,forceSinglePass:true})
   shaders=[this.material,this.glass]
  }
  const m=this.m=new T.InstancedMesh(geom,shaders,max)
  m.setColorAt(0,this.tint)
  m.frustumCulled=false;m.visible=false
  m.instanceMatrix.setUsage(T.DynamicDrawUsage)
  m.instanceColor!.setUsage(T.DynamicDrawUsage)
  m.layers.set(lod===2?L.glass:L.people)
  m.count=0
  d.scene.add(m)
 }
 add(c:TrafficPose){
  const m=this.m,i=m.count
  if(i>=m.instanceMatrix.count)return
  this.pose.position.set(c.x,c.y,c.z)
  this.pose.rotation.set(c.pitch,-c.yaw,c.roll,'YXZ')
  this.pose.updateMatrix()
  m.setMatrixAt(i,this.pose.matrix)
  this.tint.setRGB(...color(c.color))
  m.setColorAt(i,this.tint)
  this.dynamics.setXYZW(i,c.wheel,c.steering,c.brake,c.indicate)
  this.status.setXYZW(i,c.lights,+c.siren,c.echo?1:0,0)
  m.count++
 }
 commit(){
  const m=this.m
  m.visible=m.count>0
  if(!m.visible)return
  for(const a of [m.instanceMatrix,m.instanceColor!,this.dynamics,this.status]){
   a.clearUpdateRanges()
   a.addUpdateRange(0,m.count*a.itemSize)
   a.needsUpdate=true
  }
 }
 dispose(){
  this.m.removeFromParent();this.m.dispose()
  this.material.dispose();this.glass?.dispose();this.g.dispose()
 }
}
export class FleetView{
 private groups=new Map<number,Rack>()
 constructor(private d:Optics,private words:Lettering){}
 private group(m:number,l:number){
  const key=m*3+l
  const old=this.groups.get(key)
  if(old)return old
  const box=new Rack(this.d,this.words,m,l)
  this.groups.set(key,box)
  return box
 }
 prepare(){
  // Include both instanced pass variants in shader compilation even if
  // no motorist starts close enough to need transparent glass.
  this.group(14,0)
 }
 async prime(){
  // Generate all street silhouettes while the GPU compiles the scene.
  // The first taxi, sports coupe or double-decker to come around a corner
  // should cost just one instance, including its high resolution cabin.
  for(const lod of [0,1,2])for(const id of [14,8,2,5,1,4,15,16,17,7,6]){
   if(this.groups.has(id*3+lod))continue
   this.group(id,lod)
   await new Promise<void>(resolve=>setTimeout(resolve,0))
  }
 }
 begin(){
  for(const a of this.groups.values())a.m.count=0
 }
 add(car:TrafficPose,eye:P&{y?:number},spots:GroundContacts,lights:StreetLights){
  const q=this.d.quality
  const distance=Math.sqrt(dist2(car,eye)+(car.y-(eye.y??car.y))**2)
  const l=distance<[12,19,33,48][q]?0:distance<[38,61,108,155][q]?1:2
  const visible=distance<9||this.d.rearView||this.d.visibility.seen(car.x,car.y+1,car.z,car.half+1.5)
  if(visible)this.group(car.model,l).add(car)
  else if(l!==2&&distance<91)this.group(car.model,1).add(car)
  if(distance<108&&!car.echo){
   const h=car.half,w=car.width
   spots.put(car.x,car.y+.002,car.z,car.yaw,w+.296,h+.41,.731,.644,true,car.pitch,0)
   if(l<1||distance<24){
    const d=dimensions(car.model)
    const a=cos(car.yaw),b=sin(car.yaw)
    for(const z of [d.front,d.back])for(const k of [-1,1]){
     const x=d.track*k
     spots.put(car.x+x*a-z*b,car.y-z*car.pitch,car.z+z*a+x*b,car.yaw,.293,.388,.867,.31,true,car.pitch)
    }
   }
  }
  if(distance<67){
   const sx=sin(car.yaw),cz=-cos(car.yaw)
   const a=car.half+.19
   if(car.lights>.171)lights.moving.push({x:car.x+a*sx,y:car.y+.617,z:car.z+a*cz,c:0xcae9ff,power:1.04*car.lights,r:5.13})
   const h=a-.098
   lights.moving.push({x:car.x-h*sx,y:car.y+.739,z:car.z-h*cz,c:0xff1703,power:.332+1.451*car.brake,r:3.571})
  }
 }
 finish(){for(const g of this.groups.values())g.commit()}
 dispose(){for(const r of this.groups.values())r.dispose();this.groups.clear()}
}
