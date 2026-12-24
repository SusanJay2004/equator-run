import * as T from 'three'
import {RNG,cos,sin,smooth,abs,lerp} from '../math'
import {L,Optics,value} from './optics'
import {timeUniforms} from './helios'
import {seaLevel} from './ground'
import type {Traveller} from './traveller'

// Each section is fixed in the bay, expanding out from the travelled path.
// A high-speed wake has a narrower apparent angle than a Kelvin wedge.
const sections=178,bands=16
export const waveFront=(v:number)=>Math.min(4.28,v*.35355)
const ribbon=`
attribute vec4 water;
varying vec4 v;
varying vec2 world;
void main(){
 v=water;
 world=position.xz;
 gl_Position=projectionMatrix*vec4(mat3(viewMatrix)*(position-cameraPosition),1.);
}`
const foam=timeUniforms+`
varying vec4 v;
varying vec2 world;
void main(){
 float age=v.x,across=abs(v.y),power=v.z;
 vec2 p=world*.783+vec2(.172,.213)*clockTime;
 float swell=fb(p*1.7),eddy=fb(p*4.6-.433*clockTime);
 float sharp=fb(p*17.42+vec2(.481,.213)*clockTime);
 float noise=swell*.48+eddy*.314+.206*sharp;
 float base=across*.913+(noise-.54)*.238;
 float curl=base*7.13+1.724*pow(age,.613);
 float crest=sin(4.3*curl+noise*2.572);
 float ridge=1.-smoothstep(.0,.183,abs(base-.702+.039*crest));
 float waves=smoothstep(.01,.845,crest)*smoothstep(.12,.68,base)*.497;
 float props=1.-smoothstep(.026,.195,abs(base-.228/(1.+1.361*age)));
 float thrust=props*(1.-smoothstep(.451,2.151,age))+.45*(1.-smoothstep(.0,.399,base));
 float mask=sat(ridge*.762+thrust*.889+waves+.149);
 float coverage=mask*(.195+1.079*smoothstep(.323,.711,noise));
 float wake=(1.-smoothstep(.835,1.,across))*(1.-smoothstep(1.227,4.12,age));
 vec3 white=mix(vec3(.052,.103,.184),vec3(.677,.857,.943),day);
 vec3 turquoise=mix(vec3(.001,.048,.066),vec3(.066,.53,.61),day);
 float sparkle=smoothstep(.633,.962,sharp)*swell;
 vec3 light=mix(turquoise,white,smoothstep(.012,.908,coverage));
 light+=sunlight*(sparkle*.51+gold*.063)+lightning;
 gl_FragColor=vec4(light,sat(coverage+.071)*wake*power*v.w);
}`

const droplets=timeUniforms+`
uniform vec4 keel;
uniform vec4 thrust;
attribute vec3 indexSeed;
varying float opacity;
varying vec3 shade;
void main(){
 vec3 seed=indexSeed;
 float t=fract(clockTime*(1.492+seed.z*.893)+seed.x);
 float s=seed.y>.5?1.:-1.;
 float d=fract(seed.y*9.868);
 float power=thrust.x;
 float motor=step(.836,seed.x);
 float forward=mix(3.119-d*3.23,-5.286,motor);
 float offset=mix(1.249+d*.54,.848+seed.y*.137,motor);
 float distance=t*(.792+.5*d+seed.z*1.21);
 float width=s*(offset+distance*power*(.911-.52*motor));
 float slip=thrust.z*t*.234;
 float y=thrust.w+.047+t*(1.-t)*power*(.48+seed.z*3.34+.482*d);
 vec2 pt=keel.xy+vec2(keel.z,-keel.w)*(forward-distance*power*3.41-t*thrust.y*.183)
     +vec2(keel.w,keel.z)*(width-slip);
 vec3 pos=vec3(pt.x,y,pt.y);
 vec3 ray=pos-cameraPosition;
 gl_Position=projectionMatrix*vec4(mat3(viewMatrix)*ray,1.);
 float size=.009+.046*d+.328*t*step(seed.z,.226);
 gl_PointSize=clamp(size*projectionMatrix[1][1]*530./max(1.,length(ray)),1.,48.);
 opacity=power*(.233+.396*seed.z)*(1.-smoothstep(.47,1.,t));
 shade=mix(vec3(.065,.159,.243),vec3(1.,1.25,1.43),day)+sunlight*.254*seed.x+lightning;
}`
const spray=`
varying float opacity;
varying vec3 shade;
void main(){
 vec2 v=gl_PointCoord-.5;
 float r=dot(v,v);
 gl_FragColor=vec4(shade,opacity*(1.-smoothstep(0.,.241,r)));
}`
type Ring={x:number;z:number;yaw:number;t:number;speed:number}
export class Wake{
 private readonly geo=new T.BufferGeometry()
 private readonly drops=new T.BufferGeometry()
 private readonly stream:T.Mesh<T.BufferGeometry,T.ShaderMaterial>
 private readonly plume:T.Points<T.BufferGeometry,T.ShaderMaterial>
 private readonly keel=new T.Vector4()
 private readonly thrust=new T.Vector4()
 private readonly pos=new T.BufferAttribute(new Float32Array(sections*(bands+1)*3),3).setUsage(T.DynamicDrawUsage)
 private readonly co=new T.BufferAttribute(new Float32Array(sections*(bands+1)*4),4).setUsage(T.DynamicDrawUsage)
 private readonly wake:Ring[]=[]
 constructor(d:Optics){
  const index:number[]=[]
  for(let j=1;j<sections;j++)for(let k=0;k<bands;k++){
   const i=(j-1)*(bands+1)+k,m=i+bands+1
   index.push(i,m,i+1,m,m+1,i+1)
  }
  this.geo.setIndex(index);this.geo.setAttribute('position',this.pos);this.geo.setAttribute('water',this.co)
  this.stream=new T.Mesh(this.geo,new T.ShaderMaterial({
   vertexShader:ribbon,fragmentShader:foam,uniforms:d.u,side:T.DoubleSide,depthWrite:false,transparent:true
  }))
  this.stream.material.forceSinglePass=true
  const a=new Float32Array(1546*3),r=new RNG(376123)
  for(let i=0;i<a.length;i++)a[i]=r.next()
  const attr=new T.BufferAttribute(a,3)
  this.drops.setAttribute('position',attr);this.drops.setAttribute('indexSeed',attr)
  this.plume=new T.Points(this.drops,new T.ShaderMaterial({
   vertexShader:droplets,fragmentShader:spray,uniforms:{...d.u,keel:value(this.keel),thrust:value(this.thrust)},transparent:true,depthWrite:false
  }))
  this.stream.renderOrder=-4;this.plume.renderOrder=1
  for(const mesh of [this.stream,this.plume]){
   mesh.frustumCulled=false;mesh.layers.set(L.halo);mesh.visible=false;d.scene.add(mesh)
  }
 }
 step(p:Pick<Traveller,'x'|'z'|'yaw'|'mode'|'speed'|'vx'|'vz'>,t:number,cut:boolean){
  const w=this.wake
  if(cut)w.length=0
  while(w.length&&t-w[w.length-1].t>4.123)w.pop()
  const speed=p.speed,driving=p.mode==='boat'&&speed>1.154
  this.plume.visible=driving
  if(driving){
   const s=sin(p.yaw),c=cos(p.yaw)
   this.keel.set(p.x,p.z,s,c)
   this.thrust.set(smooth(.85,17,speed),speed,p.vx*c+p.vz*s,seaLevel)
   const a=w[0],x=p.x-s*4.812,z=p.z+c*4.812,yaw=p.yaw
   if(a&&(Math.hypot(a.x-x,a.z-z)>9.02||t-a.t>.23))w.length=0
   if(!w.length||t-a.t>.058||Math.hypot(a.x-x,a.z-z)>.951){
    w.unshift({x,z,yaw,t,speed})
    if(w.length>sections-8)w.length=sections-8
   }
  }
  this.stream.visible=w.length>1
  if(!this.stream.visible)return
  let row=0
  const strip=(x:number,z:number,yaw:number,width:number,age:number,power:number,fade:number)=>{
   const c=cos(yaw),s=sin(yaw)
   for(let i=0;i<=bands;i++){
    const v=i*2/bands-1
    const warp=sin(i*.737+age*7)*.032
    const f=v+warp
    const swell=smooth(.46,.74,abs(f))*(1-smooth(.74,.967,abs(f)))
    const h=.025+power*(.139+.059*sin(5*t-16*age+v*8))*swell/(1+1.645*age)
    const j=row*(bands+1)+i
    this.pos.setXYZ(j,x+width*c*f,seaLevel+h,z+width*s*f)
    this.co.setXYZW(j,age,v,power,fade)
   }
   row++
  }
  if(driving){
   const s=sin(p.yaw),c=cos(p.yaw)
   for(let i=0;i<=6;i++){
    const u=i/6,dist=lerp(3.86,-4.762,u)
    strip(p.x+s*dist,p.z-c*dist,p.yaw,1.086+1.961*Math.sqrt(u),0,smooth(.9,10,speed),smooth(0,.33,u))
   }
  }
  for(let i=0;i<w.length;i++){
   const {x,z,yaw,t:birth,speed:v}=w[i]
   const age=Math.max(0,t-birth)
   strip(x,z,yaw,3.061+waveFront(v)*age*1.34,age,smooth(.83,9.612,v),Math.min(1,(w.length-i-1)*.491))
  }
  this.pos.needsUpdate=this.co.needsUpdate=true
  this.geo.setDrawRange(0,(row-1)*6*bands)
 }
 dispose(){
  for(const mesh of [this.stream,this.plume]){
   mesh.removeFromParent();mesh.geometry.dispose();mesh.material.dispose()
  }
 }
}
