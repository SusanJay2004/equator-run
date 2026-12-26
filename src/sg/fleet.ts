import * as T from 'three'
import {P,dist2,clamp,smooth,sin,cos,TAU} from '../math'
import {L,Optics,vec,value} from './optics'
import {color} from '../geometry'
import {streetFunctions} from './helios'
import {vehicleGlass} from './rigidHistory'
import {G,composite,dimensions,Envelope,rimStyle} from './bodies'
import {GroundContacts} from './contacts'
import {Lettering} from './wordmarks'
import {StreetLights} from './lights'
import {driverAxis} from './trafficCabin'
import type {Faces} from './facialMesh'
import type {TrafficPose} from './traffic'

const vertexShader=`
attribute vec3 tint;
attribute float surface;
attribute vec4 dynamics,status;
uniform vec4 profile;
uniform vec2 neck;
uniform float glassRange;
varying float distantGlass;
varying vec3 pigment,worldPoint,worldNormal;
varying vec2 coord;
varying float finishCode;
varying vec4 motion;
varying float spectre,frameCode,wheelAngle,sweep;
mat2 rotation(float a){
 float c=cos(a),s=sin(a);return mat2(c,s,-s,c);
}
void main(){
 vec3 p=position,n=normal;
 float k=surface;
 coord=uv;
 wheelAngle=dynamics.x;sweep=status.z;
 distantGlass=0.;
 if(k==21.){
  float gap=distance(instanceMatrix[3].xyz+vec3(0.,.86,0.),cameraPosition);
  distantGlass=smoothstep(.59,.895,gap/glassRange);
 }
 if(k==17.||k==18.||k==24.){
  vec3 origin=vec3(sign(p.x)*profile.w,profile.z,p.z<.0?profile.x:profile.y);
  vec3 d=p-origin;
  coord=d.yz/profile.z;
  if(p.z<.0){
   mat2 steer=rotation(dynamics.y*.263);
   d.xz=steer*d.xz;n.xz=steer*n.xz;
  }
  p=d+origin;
 }
 if(k==25.||k==28.||k==29.||k==30.){
  if(p.x>0.){
   mat2 glance=rotation(.287*dynamics.y);
   p.xz=neck+glance*(p.xz-neck);
   n.xz=glance*n.xz;
  }
  if(k>27.)k=k==28.?23.:k==29.?2.:4.;
 }
 if(k==31.)k=25.;
 vec4 w=instanceMatrix*vec4(p,1.);
 worldPoint=w.xyz;
 worldNormal=normalize(mat3(instanceMatrix)*n);
 pigment=k==1.?instanceColor:tint;
 if(k==27.){
  // The same vehicle model can carry different fabrics. The car ID is
  // stable across repacking, culling, and LOD changes.
  float v=fract(-status.y*17.+step(p.x,0.)*.349);
  vec3 yarn=v<.25?vec3(.25,.27,.32):v<.5?vec3(.24,.63,.59):v<.75?vec3(.76,.51,.38):vec3(.82,.79,.68);
  pigment=mix(tint,yarn*clamp(dot(tint,vec3(.64)),.646,1.32),.68);
  k=23.;
 }
 spectre=status.z<0.?1.:0.;frameCode=status.w;
 motion=vec4(dynamics.z,dynamics.w*sign(p.x),status.x,max(0.,status.y));
 finishCode=k;
 gl_Position=projectionMatrix*vec4(mat3(viewMatrix)*(w.xyz-cameraPosition),1.);
}
`
const fragmentShader=streetFunctions+`
uniform sampler2D words;
uniform sampler2D riderAtlas;
uniform vec4 rimDesign;
uniform bool deckGlass;
varying float distantGlass;
// Exact box integral of a repeating band, including full periods. Filter
// the spoke width over its sweep while the shutter is open. This keeps
// fast wheels from appearing to reverse as the game frame rate changes.
float sector(float phase,float w){
 float x=phase+.5;
 return 2.*w*floor(x)+clamp(fract(x)-(.5-w),0.,2.*w);
}
float rollBand(float phase,float w,float blur){
 float b=max(.002,blur);
 float coverage=sat((sector(phase+b,w)-sector(phase-b,w))/(2.*b));
 return mix(coverage,2.*w,smoothstep(.23,.434,b));
}

uniform vec4 focusAt;
varying vec4 motion;
varying float spectre,frameCode,wheelAngle,sweep;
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
 if(k==18){
  float spokes=rimDesign.y;
  vec2 local=coord/(rimDesign.x*.919);
  float r=length(local);
  float aa=clamp(.54*fwidth(r),.003,.22);
  const float one=1./6.28318531;
  float phase=(atan(local.y,local.x+.0001)+wheelAngle)*one;
  float spin=phase*spokes;
  float texel=.587*spokes*one*length(fwidth(local))/max(.139,r);
  float shutter=.5*spokes*one*max(0.,sweep);
  float filterWidth=texel+shutter;
  float blade=spin+rimDesign.w*(1.-r);
  float fork=.047+.071*smoothstep(.36,.93,r);
  float wide=mix(.128,.061,smoothstep(.22,.977,r));
  float bar=rollBand(blade,wide,filterWidth);
  if(rimDesign.z>.5){
   float splitA=rollBand(blade-fork,wide*.64,filterWidth);
   float splitB=rollBand(blade+fork,wide*.64,filterWidth);
   bar=min(1.,splitA+splitB);
  }
  float hub=1.-smoothstep(.248-aa,.248+aa,r);
  float lip=smoothstep(.948-aa,.948+aa,r);
  float boltRing=1.-smoothstep(.026,.043+aa,abs(r-.174));
  float bolt=rollBand(phase*5.,.128,filterWidth*5./spokes)*boltRing;
  float boltHead=rollBand(phase*5.,.068,filterWidth*5./spokes)*(1.-smoothstep(.012,.026+aa,abs(r-.174)));
  float drum=1.-smoothstep(.762-aa,.762+aa,r);
  float groove=.5+.5*sin(r*149.1);
  float holes=(1.-smoothstep(.014,.026+aa,abs(r-.658)))*rollBand(phase*19.,.198,filterWidth*19./spokes);
  // Calipers stay on the upright, independent of wheel rotation.
  vec2 brake=mat2(.93,.367,-.367,.93)*local;
  vec2 taper=abs(vec2(brake.x,brake.y-.617+.84*brake.x*brake.x))-vec2(.229,.061);
  float block=1.-smoothstep(.051-aa,.068+aa,length(max(vec2(0.),taper)));
  float marks=1.-smoothstep(.01,.032+aa,length(vec2(abs(brake.x)-.189,brake.y-.601)));
  float vein=exp(-pow(abs(brake.y-.639)/.038,2.)-pow(abs(brake.x)/.099,2.));
  vec3 rotor=mix(vec3(.007,.009,.012),vec3(.119,.132,.151)*(.832+.172*groove*(1.-sat(31.*aa))),drum);
  rotor*=1.-.779*holes;
  vec3 caliper=spokes<5.9?vec3(.356,.029,.012):vec3(.053,.064,.081);
  caliper*=.656+.475*smoothstep(.51,.677,brake.y)+.267*cos(31.*brake.x);
  caliper+=vec3(.43,.421,.406)*(.516*marks+.68*vein)*(1.-smoothstep(.018,.116,aa));
  rotor=mix(rotor,caliper,block);
  float polish=rollBand(blade-.041,.021,filterWidth);
  vec3 rim=base*(.579+.362*(1.-r)+polish*.438);
  rim+=vec3(.156,.175,.199)*lip;
  rim*=.661+.346*smoothstep(-.84,.65,local.x);
  float metalArea=max(hub,max(lip,bar));
  base=mix(rotor,rim,metalArea);
  base*=1.-.941*bolt;
  base+=vec3(.182,.201,.267)*boltHead;
  base*=.747+.24*(1.-smoothstep(.793,.914,r))+.145*lip;
  base=mix(base,vec3(.021,.029,.037),1.-smoothstep(.082,.116,r));
  shine=.421-.202*metalArea;
  bounce=.037+.176*metalArea;metal=.16+.603*metalArea;
 }else if(k==17){
  shine=.225;bounce=.223;metal=.698;
 }else if(k==24){
  float s=length(coord);
  float cycles=(atan(coord.y,coord.x+.0001)+wheelAngle)*15.2789;
  float softness=clamp(8.1*max(sweep,0.)+14.51*length(fwidth(coord)),0.,1.);
  float tread=rollBand(cycles,.119,max(.071,softness*.75));
  float rim=rimDesign.x;
  float ring=1.-smoothstep(.002,.012,abs(s-rim-.061));
  float bead=1.-smoothstep(.007,.027,abs(s-.915));
  base*=.852+.137*ring+.181*bead;
  base*=1.-.36*tread*(1.-softness)*smoothstep(.873,.968,s);
  shine=.661;metal=.017;
 }
 vec4 windowLight=vec4(0.);
 if(k==21){
  // Fade to the opaque window material just before the interior drops
  // out. Shade only the outward face of the curved passenger-car shell.
  if(!deckGlass&&dot(worldNormal,V)<=0.)discard;
  if(distantGlass<1.){
   vec3 panes=reflectedCity(w,ref,.079,reflectSky(ref,.12),.93);
   vec3 tint=vec3(.012,.027,.033)*(.28+.72*day);
   float a=.468+.501*edge;
   vec3 c=panes*vec3(.538,.682,.736)*(.472+.48*edge)+tint;
   windowLight=vec4(fog(c,-V,d,w.y),a);
   if(distantGlass<.001){
    gl_FragColor=windowLight;
    return;
   }
  }
 }
 if(k==22){emit=base*(1.285+.551*dark);}
 if(k==23||k==25||k==26){
  if(k==25)base*=linearInk(texture2D(riderAtlas,coord).rgb);
  emit=base*(.196+.141*dark);
 }
 if(k==1){
  shine=.181;metal=.143;bounce=.119;
 }else if(k==2||k==21){
  shine=.128;base*=.264;metal=.176;bounce=.257;
 }else if(k==3||k==5||k==12){
  shine=k==3?.364:.611;metal=.07;
  if(k==12)base*=.497+.311*sin(w.y*178.);
 }else if(k==4){shine=.187;metal=.74;bounce=.637;}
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
 vec3 colour=fog(col,-V,d,w.y);
 gl_FragColor=k==21?mix(windowLight,vec4(colour,1.),distantGlass):vec4(colour,frameCode);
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
 constructor(public d:Optics,words:Lettering,public id:number,public lod:number,faces?:Faces){
  const cfg=dimensions(id),max=168
  const geom=this.g=composite(cfg,words,lod,false,faces).geometry(true)
  function attr(key:string){
   const a=new T.InstancedBufferAttribute(new Float32Array(max*4),4)
   a.setUsage(T.DynamicDrawUsage);geom.setAttribute(key,a);return a
  }
  this.dynamics=attr('dynamics');this.status=attr('status')
  const {front,back,radius,track}=cfg
  const {disk,spokes,split,turn}=rimStyle(id)
  const rimDesign=value(new T.Vector4(disk,spokes,Number(split),turn))
  this.material=new T.ShaderMaterial({uniforms:{...d.u,neck:value(new T.Vector2(...driverAxis(cfg))),riderAtlas:value(d.maps?.complexions),rimDesign,deckGlass:value(id===8),glassRange:value(nearRange[d.quality]),profile:value(new T.Vector4(front,back,radius,track))},vertexShader,fragmentShader,side:T.DoubleSide})
  let shaders:T.ShaderMaterial|T.ShaderMaterial[]=this.material
  if(lod===0){
   const code=geom.getAttribute('surface'),a:number[]=[],b:number[]=[]
   for(const j of geom.index!.array)(Math.round(code.getX(j))===G.glaze?b:a).push(j)
   geom.setIndex(a.concat(b))
   geom.addGroup(0,a.length,0);geom.addGroup(a.length,b.length,1)
   this.glass=new T.ShaderMaterial({...vehicleGlass,uniforms:this.material.uniforms,vertexShader,fragmentShader,side:T.DoubleSide,transparent:true,depthWrite:false,forceSinglePass:true})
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
 add(c:TrafficPose,dt=1/60){
  const m=this.m,i=m.count
  if(i>=m.instanceMatrix.count)return
  this.pose.position.set(c.x,c.y,c.z)
  this.pose.rotation.set(c.pitch,-c.yaw,c.roll,'YXZ')
  this.pose.updateMatrix()
  m.setMatrixAt(i,this.pose.matrix)
  this.tint.setRGB(...color(c.color))
  m.setColorAt(i,this.tint)
  this.dynamics.setXYZW(i,c.wheel,c.steering,c.brake,c.indicate)
  const code=this.d.rigid?.mark(c,this.pose.matrix,this.id*3+this.lod)??1
  const arc=Math.abs(c.speed)*dt*.726/this.material.uniforms.profile.value.z
  this.status.setXYZW(i,c.lights,c.siren?1:-(c.id&127)/128,c.echo?-1:arc,code)
  m.count++
 }
 commit(){
  const m=this.m
  m.visible=m.count>0
  if(!m.visible)return
  this.material.uniforms.glassRange.value=nearRange[this.d.quality]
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
const nearRange=[12,19,33,48],midRange=[38,61,108,155]
export function trafficDetail(distance:number,q:number,last?:number){
 const close=nearRange[q]*(last===undefined?1:last===0?1.106:.909)
 const mid=midRange[q]*(last===undefined?1:last===2?.91:1.103)
 return distance<close?0:distance<mid?1:2
}
export class FleetView{
 private groups=new Map<number,Rack>()
 private levels=new WeakMap<TrafficPose,number>()
 constructor(private d:Optics,private words:Lettering,private faces?:Faces){}
 private group(m:number,l:number){
  const key=m*3+l
  const old=this.groups.get(key)
  if(old)return old
  const box=new Rack(this.d,this.words,m,l,this.faces)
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
 upload(){
  // compileAsync links a shader but does not send any vertex or index
  // data. Submitting a zero-instance rack binds its real VAOs and buffers
  // without drawing a triangle. Keep the title's visibility/order intact.
  const r=this.d.r,camera=this.d.camera.clone(),previous=r.getRenderTarget()
  const target=new T.WebGLRenderTarget(1,1,{depthBuffer:false})
  camera.layers.enableAll()
  try{
   r.setRenderTarget(target)
   for(const {m} of this.groups.values()){
    const {visible,count,boundingSphere}=m
    m.count=0;m.visible=true
    try{r.render(m,camera)}
    finally{
     m.count=count;m.visible=visible;m.boundingSphere=boundingSphere
    }
   }
  }finally{
   r.setRenderTarget(previous)
   target.dispose()
  }
 }
 private previous=-1
 private exposure=1/60
 begin(){
  // Use an average over several frames. Simulation ticks and display
  // updates may be out of phase on both slow and fast monitors.
  const dt=this.d.time-this.previous
  this.previous=this.d.time
  this.exposure=dt<0||dt>.109?1/60:clamp(.864*this.exposure+.136*dt,1/194,1/24)
  this.d.rigid?.begin()
  for(const a of this.groups.values())a.m.count=0
 }
 add(car:TrafficPose,eye:P&{y?:number},spots:GroundContacts,lights:StreetLights){
  const q=this.d.quality
  const distance=Math.sqrt(dist2(car,eye)+(car.y-(eye.y??car.y))**2)
  const camera=this.d.camera.position
  const gap=Math.sqrt(dist2(car,camera)+(car.y+.86-camera.y)**2)
  const prior=this.levels.get(car)
  const l=trafficDetail(gap,q,prior)
  if(l!==prior)this.levels.set(car,l)
  const visible=gap<9||this.d.rearView||this.d.visibility.seen(car.x,car.y+1,car.z,car.half+1.5)
  // Occlusion culling can be marginal at a street corner. Keep the
  // existing level for nearby receivers and their mirror silhouettes.
  if(visible||l===0||l===1&&gap<91)this.group(car.model,l).add(car,this.exposure)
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
