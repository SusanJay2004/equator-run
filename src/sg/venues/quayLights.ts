import * as T from 'three'
import {Batch} from '../../geometry'
import {tavern} from '../../riverPlan'
import {clubRoom} from '../../wakeHouse'
import {audible,crate,energy,type NightSet} from '../../nightSet'
import {stepInside} from '../../clubCrowd'
import covers from '../../../assets/club-sleeves.webp'
import {L,value} from '../optics'
import {streetFunctions,streetVertex} from '../helios'
import {grasp} from '../grasp'
import type {Emitter} from '../lights'
import type {Walker} from '../parade'
import type {Performer} from '../performer'
import type {Stage} from './stage'

// The light wall, floor, and moving heads sample one show state. Themes
// are layered before a pulse is applied so a stationary fader is stable.
const lightFrame=`
uniform vec4 master;
uniform vec4 channels;
uniform vec3 leftLED,rightLED;
vec3 accent(float f){
 vec3 a=mix(leftLED,rightLED,master.x);
 vec3 b=vec3(a.b,a.r,a.g);
 return mix(a,b,smoothstep(-.89,1.,cos(f)));
}
vec3 project(vec2 p,float beat){
 float a=atan(p.y,p.x);
 float r=length(p);
 float phase=a*5.+r*6.-beat*.61;
 float swirl=sin(phase)*.143;
 float flower=r+.18*cos(a*3.+beat*.382);
 float band=cos((flower+swirl)*17.-beat*2.+master.y*.743);
 float thread=pow(.5+.5*band,16.);
 float arc=1.-smoothstep(.018,.039,abs(sin(flower*13.-beat*.88+a)));
 float halo=exp(-2.63*abs(flower-.742-master.w*.11+swirl));
 vec3 q=accent(r*6.-beat*.53+a*2.);
 vec3 core=mix(q,q.zyx,master.z*.373);
 float oblique=cos(7.*p.x+4.*p.y+.852*beat);
 vec3 lum=q*thread*.636*channels.y+halo*core*(channels.x*.64+master.z*.53);
 lum+=.647*arc*q.yxz*channels.z;
 lum+=core.zxy*.389*channels.w*pow(.5+.5*oblique,15.);
 return lum;
}
`
const visualRoom=streetFunctions+lightFrame+`
varying vec3 studio;
uniform sampler2D albums;
uniform float cueBeat;
void main(){
 clipMirror();
 float k=floor(finishCode+.5);
 vec3 v=normalize(cameraPosition-worldPoint),n=normalize(worldNormal);
 vec3 ink=linearInk(pigment);
 float nv=sat(dot(n,v)),rim=power5(1.-nv);
 bool glass=k==71.||k==89.||k==70.||k==3.;
 float rough=glass?.181:.521;
 vec3 c=ink*(vec3(.099,.081,.151)+.096*n.y)+lamp(worldPoint,n,v,rough,.864)*(ink+.037);
 vec3 p=studio;
 if(k==110.){
  vec3 art=texture2D(albums,coord).rgb;
  c=art*(.562+.411*master.z);
 }
 if(k==87.||k==112.){
  if(planar>.5)discard;
  vec2 tile=p.xz*.972;
  vec2 joint=abs(fract(tile)-.5);
  float grout=smoothstep(.471,.495,max(joint.x,joint.y));
  float j=fb(tile*45.);
  float centre=smoothstep(.26,6.61,length(p.xz));
  vec2 ripple=vec2(j-.5,fb(tile*13.)-.5)*.0023;
  vec3 base=accent(p.x*.374+p.z*.421+cueBeat*.661);
  vec3 sparkle=reflection(worldPoint,ripple,.146,base*.215);
  vec2 disc=(floor(tile)+.5)*.16;
  vec3 backing=project(disc,cueBeat);
  vec3 glassFloor=base*.011+backing*(.034+.066*master.z);
  c=vec3(.004,.003,.012)+sparkle*(.181+rim*.56)*(.61+.41*j)+(k==112.?glassFloor:ink*.171)*(.91+centre*.13);
  c+=grout*.017*accent(tile.x*.244+tile.y*.636+cueBeat*.71);
  c*=1.-.59*grout;
 }
 if(k==111.){
  vec2 matrix=vec2(228.,83.);
  vec2 uv=(floor(coord*matrix)+.5)/matrix;
  float dotLed=smoothstep(.52,.93,1.-length(fract(coord*matrix)-.5));
  float factor=mix(.615+.763*dotLed,.855,smoothstep(.056,1.,length(fwidth(coord*matrix))));
  vec2 uvScreen=(uv-.5)*vec2(4.36,1.68);
  vec3 wall=project(uvScreen,cueBeat)*1.127;
  c=factor*(wall+.005)*(.547+.431*master.z);
 }
 if(k==113.||k==33.||k==13.||k==14.)c+=ink*(.353+.472*master.z+.187*sin(.313*p.x+cueBeat*.8));
 if(k==19.||k==20.||k==21.)c=accent(.513*cueBeat+p.x*.731)*.312;
 if(glass){
  vec3 bounce=accent(dot(reflect(-v,n),vec3(.163,3.357,1.276))+cueBeat*.324);
  c+=bounce*ink*(.118+.958*rim)+vec3(.018,.017,.031);
 }
 float dist=distance(worldPoint,cameraPosition);
 float veil=.077*(1.-exp(-.031*dist));
 c+=accent(cueBeat*.352+p.x*.073)*veil;
 gl_FragColor=vec4(c,1.);
}
`
const shaftVertex=`
varying vec3 point,normalWS,tone;
varying vec2 beam;
void main(){
 vec4 w=modelMatrix*instanceMatrix*vec4(position,1.);
 point=w.xyz;
 normalWS=normalize(mat3(modelMatrix)*mat3(instanceMatrix)*vec3(normal.x,0.,normal.z));
 tone=instanceColor;
 beam=uv;
 gl_Position=projectionMatrix*vec4(mat3(viewMatrix)*(w.xyz-cameraPosition),1.);
}`
const shaftFragment=`
varying vec3 point,normalWS,tone;
varying vec2 beam;
uniform float cueBeat;
void main(){
 vec3 eye=normalize(cameraPosition-point);
 float side=clamp(abs(dot(eye,normalWS)),0.,1.);
 float puff=.757+.174*sin(point.y*7.3+point.z*2.15+cueBeat*.81)+.062*sin(point.x*3.6-cueBeat*.39);
 float strength=(.058+.321*pow(beam.y,3.))*(.04+side)*puff;
 gl_FragColor=vec4(tone,strength*smoothstep(.0,.36,distance(cameraPosition,point)));
}`

function localLights(s:Stage){
 const out:Emitter[]=[],origin=new T.Vector3()
 const add=(x:number,y:number,z:number,r:number,c:number,power:number)=>{
  const p=origin.set(x,y,z).applyQuaternion(s.scene.quaternion).add(s.offset)
  out.push({x:p.x,y:p.y,z:p.z,r,c,power})
 }
 add(.2,3.17,5.32,9.173,0xffc092,.733)
 add(1.318,2.675,10.92,6.31,0x4687ff,.479)
 add(-2.38,3.492,9.14,6.79,0xff2cb2,.312)
 add(-2,3.49,1.274,9.633,0x55e5ff,2)
 add(3.431,3.57,-2.181,8.192,0xff4088,1.85)
 const b=new Batch(),m=new Batch(),f=new Batch()
 clubRoom({glow:(p,r,c,v)=>add(p.z-tavern.z,3.471,tavern.x-p.x,r,Number(c),v*.89)},b,m,f)
 b.box(0,3.32,-12.591,26.116,6.159,.171,0x1a1331,105)
 for(let i=-12;i<=12;i++){
  b.box(i,3.241,-12.391,.167,6.081,.281,0x393349,70)
  b.box(i,3.181,-12.221,.058,3.16+1.246*Math.cos(i*.928),.061,i%2?0x429dff:0xff2972,113)
 }
 b.box(0,1.681,-12.049,4.864,3.223,.24,0x171e32,70)
 m.box(0,2.85,-11.885,1.69,.344,.039,0x348663,113)
 return {lights:out,b,m,f}
}

export class QuayLights{
 readonly crowd:Walker[]=[]
 readonly time=value(0)
 private main=new T.Vector4()
 private channels=new T.Vector4()
 private left=new T.Color()
 private right=new T.Color()
 private tint=new T.Color()
 private origin=new T.Vector3()
 private target=new T.Vector3()
 private basis=new T.Vector3(0,1,0)
 private obj=new T.Object3D()
 private atlas=new T.TextureLoader().load(covers)
 private lamps:Emitter[]
 private beams:T.InstancedMesh
 private caps:T.InstancedMesh
 private readonly count=14
 constructor(readonly s:Stage){
  const art=localLights(s)
  this.lamps=art.lights
  this.atlas.colorSpace=T.SRGBColorSpace
  this.atlas.anisotropy=4
  const uniforms={...s.a.r.d.u,albums:value(this.atlas),master:value(this.main),channels:value(this.channels),cueBeat:this.time,
   leftLED:value(this.left),rightLED:value(this.right)}
  const m=new T.ShaderMaterial({uniforms,side:T.DoubleSide,fragmentShader:visualRoom,
   vertexShader:'varying vec3 studio;\n'+streetVertex.replace('vec3 p=position','studio=position;vec3 p=position')})
  for(const b of [art.b,art.m,art.f])s.scene.add(new T.Mesh(b.geometry(true),m))
  const shaft=new T.ShaderMaterial({uniforms,vertexShader:shaftVertex,fragmentShader:shaftFragment,
   side:T.FrontSide,transparent:true,depthWrite:false,blending:T.AdditiveBlending})
  this.beams=new T.InstancedMesh(new T.CylinderGeometry(.069,1.242,1,21,1,true),shaft,this.count)
  this.caps=new T.InstancedMesh(new T.CylinderGeometry(.155,.118,.312,13),new T.MeshBasicMaterial(),this.count)
  this.beams.layers.set(L.glass)
  this.beams.renderOrder=3
  this.caps.layers.set(L.glass)
  for(const part of [this.beams,this.caps]){
   part.frustumCulled=false
   part.instanceMatrix.setUsage(T.DynamicDrawUsage)
   part.setColorAt(0,this.left)
   s.scene.add(part)
  }
  s.a.r.v.landmarks.hosts.add(this.crowd)
  s.a.r.d.u.litRoom.value=1
  s.moving={mirror:.293,yaw:2.02372}
  stepInside(tavern,0,21,v=>{
   if(v.x>tavern.x+12.09)return
   const loc=this.origin.set(v.z-tavern.z,v.y,tavern.x-v.x).applyQuaternion(s.scene.quaternion).add(s.offset)
   this.crowd.push({x:loc.x,y:loc.y,z:loc.z,yaw:2.02372-Math.PI*.5+v.yaw+Math.sin(v.seed)*.25,seed:v.seed,look:0,speed:0,
    phase:v.step,seat:v.sit||undefined,routine:v.dance||undefined,clockBias:.63*Math.sin(v.seed*.783)})
  },true)
 }
 update(g:NightSet,hero:Performer){
  const now=g.beat,control=g.onAir,v=energy(control)
  this.time.value=now
  const t=control.slider/16,b=control.stems
  const accent=(1-now%1)**3
  this.main.set(t,audible(control),accent,control.fill)
  this.left.set(crate[control.a].color)
  this.right.set(crate[control.b].color)
  this.channels.set(b&1,b>>1&1,b>>2&1,b>>3&1)
  const scene=this.s.scene,a=this.s.a
  const fixtures=a.r.v.lights.moving
  for(let k=0;k<this.count;k++){
   const x=k%7,back=k>=7?-1:1
   this.origin.set((x-3)*2.077,5.463,back*4.918)
   const twist=now*.408+.163*x+back*1.52
   this.target.set((x-3)*1.365+3.52*Math.sin(twist),.234,-back*2.31+3.19*Math.cos(twist+x*.597))
   const d=this.obj,dist=this.origin.distanceTo(this.target)
   d.position.copy(this.origin).lerp(this.target,.5)
   d.quaternion.setFromUnitVectors(this.basis,this.target.subVectors(this.origin,this.target).normalize())
   const r=control.stems&2?.85:control.stems&1?.52:.327
   d.scale.set(r,dist,r);d.updateMatrix()
   this.beams.setMatrixAt(k,d.matrix)
   const hue=this.tint.copy(this.left).lerp(this.right,.5*t+.25+.219*Math.cos(twist))
   if(k%3===1)hue.setRGB(hue.b,hue.r,hue.g)
   if(k%3===2)hue.setRGB(hue.g,hue.b,hue.r)
   hue.multiplyScalar(v*(.413+accent*.846+control.fill*.16))
   this.beams.setColorAt(k,hue)
   d.position.copy(this.origin)
   d.scale.setScalar(1)
   d.updateMatrix()
   this.caps.setMatrixAt(k,d.matrix)
   this.caps.setColorAt(k,hue.multiplyScalar(1.853))
  }
  for(const part of [this.beams,this.caps]){
   part.instanceMatrix.needsUpdate=part.instanceColor!.needsUpdate=true
  }
  this.lamps[3].c=this.left.getHex()
  this.lamps[4].c=this.right.getHex()
  this.lamps[3].power=this.lamps[4].power=.533+accent*.368
  fixtures.push(...this.lamps)
  const shift=.097*Math.sin(now*.791)
  const p=this.origin.set(shift,1.063,8.624).applyQuaternion(scene.quaternion).add(this.s.offset)
  hero.group.position.copy(p)
  hero.group.visible=true
  hero.group.rotation.set(0,-2.02372,0)
  hero.pose({clock:g.seconds,phase:g.seconds,speed:0,crouch:.028+.116*accent,pitch:.191+.117*accent,look:.14*Math.cos(now*.398)})
  for(const k of [-1,1] as const){
   const blend=Math.min(1,4*Math.max(0,Math.abs(.5-t)-.229))
   const jog=(k===1?t>.5:t<=.5)?blend:0
   const cue=control.fill&&k<0?.106:0
   grasp(hero,k,k*(.116+.298*jog+.082*Math.sin(now*.76+k))-shift,1.092+.023*Math.cos(now*1.526)+cue,-.305-.173*jog,1,.612*k,-.88,.42)
  }
  hero.contact(a.r.v.spots,1.063,.7)
 }
 dispose(){
  this.s.a.r.v.landmarks.hosts.delete(this.crowd)
  this.s.a.r.d.u.litRoom.value=0
  this.atlas.dispose()
 }
}
