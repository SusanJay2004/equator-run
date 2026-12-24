import * as T from 'three'
import type {Guidance,Marker} from '../guidance'
import {laneCount} from '../network'
import type {Pickup} from './radioSites'
import type {Step} from './story'
import {clamp,dist,Pose,lerp,offset} from '../../math'
import {L,Optics} from '../optics'

const vs=`
attribute vec4 local;
varying vec4 mark;
varying float meters;
void main(){
 mark=local;
 vec4 c=modelViewMatrix*vec4(position,1.);
 meters=-c.z;
 gl_Position=projectionMatrix*c;
}`
const fs=`
uniform float sec;
varying float meters;
varying vec4 mark;
float bar(float d,float width){return 1.-smoothstep(width-fwidth(d),width+fwidth(d)+.003,abs(d));}
void main(){
 vec2 p=mark.xy;
 float idx=mark.z,a=0.,power=1.;
 vec3 col=vec3(.17,1.006,.93);
 if(idx<.5){
  float d=p.y-.405+.974*abs(p.x);
  float shade=(1.-smoothstep(.825,.944,abs(p.x)));
  float band=bar(d,.186)*shade;
  float edge=bar(d+.422,.053)*shade;
  float wave=.782+.218*cos(2.*sec+mark.w);
  a=(band+edge*.69+shade*.42*exp(-3.96*abs(d)))*wave;
  a*=smoothstep(5.,9.,meters)*(1.-smoothstep(83.,172.,meters));
  col=mix(col,vec3(.7,1.,1.),band*.6);
  power=.981+.67*band;
 }else if(idx>5.5){
  col=vec3(1.08,.24,.754);
  if(idx>6.5){
   float r=length(p);
   a=(bar(r-.741,.022)+.224*bar(r-.89,.031))*(.558+.412*sin(sec*2.1));
   a+=.422*(1.-smoothstep(.12,.771,r));
  }else{
   // The tape has a translucent housing and two rotating silver reels.
   p.y-=.12*sin(sec*2.09);
   vec2 d=abs(p)-vec2(.718,.399);
   float frame=length(max(d,0.))+min(max(d.x,d.y),0.)-.054;
   vec2 reel=vec2(abs(p.x)-.321,p.y-.068);
   float hole=length(reel);
   float tick=.5+.5*sin(6.*atan(reel.x,reel.y)-3.*sec);
   float light=bar(frame,.019)+bar(hole-.178,.017)+bar(hole-.083,.026)*tick;
   light+=bar(p.y-.298,.018)*step(abs(p.x),.67);
   light+=bar(p.y+.268,.029)*step(abs(p.x),.49);
   light+=bar(p.y-.061,.042)*step(abs(p.x),.123);
   col=mix(vec3(.207,.045,.212),vec3(1.356,.289,.911),smoothstep(-.191,.054,frame));
   col=mix(col,vec3(1.51,.827,1.19),clamp(light,0.,1.));
   a=(1.-smoothstep(.013,.054,frame))*.73+light+.423*exp(-abs(frame)*11.);
  }
  power=1.11;
 }else{
  col=vec3(1.,1.03,.104);
  if(idx>2.5&&idx<4.5)col=vec3(.062,.915,1.11);
  float r=length(p);
  if(idx>1.5&&idx<2.5){
   float x=1.-abs(p.x);
   a=(.02+pow(x,4.)*.119+.062*bar(p.x,.079))*pow((1.-p.y)*.5,1.38);
   a+=bar(p.x,.04)*.022;
  }else if(idx>4.5){
   a=.1+.76*max(bar(abs(p.x)-.952,.049),bar(abs(p.y)-.981,.018));
   a+=.72*bar(p.y-.568,.017)*step(abs(p.x),.64);
  }else if(idx>3.5){
   a=max(bar(abs(p.x)-.246,.064)*step(abs(p.y),.37),bar(p.y,.071)*step(abs(p.x),.25));
   a+=bar(r-.618,.04);
  }else{
   float arc=atan(p.x,p.y)*3.;
   float rim=bar(r-.872,.015);
   float split=smoothstep(.074,.34,abs(sin(arc+.27*sec)));
   float pulse=fract(sec*.54);
   float body=bar(r-.717-.115*pulse,.044)*.303*(1.-pulse);
   a=.193*(1.-smoothstep(.162,.926,r))+split*rim+body;
   a+=bar(r-.969,.006)*.52;
   if(idx>2.5)a+=bar(r-.918,.024)*step(.01,sin(arc*7.+2.*sec))*.4;
   power=1.219+rim*.98;
  }
 }
 if(a<.008)discard;
 gl_FragColor=vec4(col*power,min(.977,a));
}`
const max=72
const vec=(x:number,y:number,z:number)=>({x,y,z})
type XYZ=ReturnType<typeof vec>

// Camera-depth tested translucent marks. All positions are sampled from
// physical route legs, with the same vertical reference as the tyres.
export class Trace{
 private position=new T.BufferAttribute(new Float32Array(max*12),3).setUsage(T.DynamicDrawUsage)
 private local=new T.BufferAttribute(new Float32Array(max*16),4).setUsage(T.DynamicDrawUsage)
 private geom=new T.BufferGeometry()
 private mat=new T.ShaderMaterial({
  vertexShader:vs,fragmentShader:fs,side:T.DoubleSide,transparent:true,depthWrite:false,
  uniforms:{sec:{value:0}},polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1
 })
 private mesh=new T.Mesh(this.geom,this.mat)
 private count=0
 private last=-200
 private goal?:Marker
 private tape?:Pickup
 constructor(private d:Optics,private nav:Guidance){
  const ids:number[]=[]
  for(let j=0;j<4*max;j+=4)ids.push(j,j+1,j+2,j,j+2,j+3)
  this.geom.setAttribute('position',this.position)
  this.geom.setAttribute('local',this.local)
  this.geom.setIndex(ids)
  this.mesh.visible=false;this.mesh.frustumCulled=false;this.mesh.renderOrder=291
  this.mesh.layers.set(L.ui)
  this.mat.forceSinglePass=true
  d.scene.add(this.mesh)
 }
 private quad(a:XYZ,b:XYZ,c:XYZ,e:XYZ,tag:number,v=0){
  if(this.count>=max)return
  const k=this.count++*4
  this.position.setXYZ(k,a.x,a.y,a.z)
  this.position.setXYZ(k+1,b.x,b.y,b.z)
  this.position.setXYZ(k+2,c.x,c.y,c.z)
  this.position.setXYZ(k+3,e.x,e.y,e.z)
  this.local.setXYZW(k,-1,-1,tag,v)
  this.local.setXYZW(k+1,1,-1,tag,v)
  this.local.setXYZW(k+2,1,1,tag,v)
  this.local.setXYZW(k+3,-1,1,tag,v)
 }
 private square(p:Pose,r:number,m:number,h:number){
  const corner=(u:number,v:number)=>({...offset(p,p.yaw,v*r,u*r),y:p.y+h})
  this.quad(corner(-1,-1),corner(1,-1),corner(1,1),corner(-1,1),m)
 }
 private rise(p:XYZ,span:number,height:number,yaw:number,type:number){
  const a=offset(p,yaw,0,-span),b=offset(p,yaw,0,span)
  this.quad({...a,y:p.y},{...b,y:p.y},{...b,y:p.y+height},{...a,y:p.y+height},type)
 }
 private arrows(){
  const {route,progress,i}=this.nav
  if(!route||i.p.mode!=='car'||this.nav.final)return
  const n=i.n
  let at=0,last=-1
  const first=Math.max(0,progress-4),stop=Math.min(route.length-5,progress+169)
  const stride=7.75
  let target=Math.ceil(first/stride)*stride
  for(const l of route.legs){
   const length=Math.abs(l.end-l.start),end=at+length
   if(at>=stop)break
   if(end<target){at=end;continue}
   const way=n.street(l.e)
   const lanes=laneCount(way),lane=Math.floor((lanes-1)*.5)
   const span=clamp(.596+way.width*.024,.654,1.013)
   while(target<end&&target<stop){
    const d=Math.abs(l.start-n.start[l.e])+target-at
    const q=n.position(l.e,d,lane)
    const corner=(x:number,z:number)=>{
     const r=offset(q,q.yaw,z*span*1.471,x*span)
     const h=i.pavement.wheel(r.x,r.z,q.y,.51)
     return {...r,y:(Math.abs(h-q.y)<.463?h:q.y)+.092}
    }
    // Never interpolate the road mesh between two disconnected ramps.
    if(last<0||target-last>stride*.82){
     this.quad(corner(-1,-1),corner(1,-1),corner(1,1),corner(-1,1),0,-target*.088)
     last=target
    }
    target+=stride
   }
   at=end
  }
 }
 private target(t:Marker&Partial<Step>){
  const {i}=this.nav,p=i.p
  const d=dist(p,t)
  if(d>1750||d<156&&t.id.startsWith('tape-')||d<48&&t.id.startsWith('pit-'))return
  const goal={x:t.x,z:t.z,y:t.y??i.pavement.at(t.x,t.z),yaw:t.yaw??0}
  if(t.mode==='heli'&&t.direct&&goal.y<0&&d<116)return
  if(t.altitude){
   // Meridian rings face the approaching aircraft, above street traffic.
   const towards=Math.atan2(t.x-p.x,p.z-t.z)
   this.rise({...goal,y:t.altitude-5},37,74,towards,3)
   return
  }
  if('code' in t&&typeof t.code==='string'&&(t.code==='CAB'||/^\d{5}$/.test(t.code))){
   const corner=(u:number,v:number)=>{
    const x=offset(goal,goal.yaw,(t.code==='CAB'?3.74:8.28)*v,(t.code==='CAB'?1.369:1.719)*u)
    const h=i.pavement.wheel(x.x,x.z,goal.y,.923)
    return {...x,y:(Math.abs(h-goal.y)<1.21?h:goal.y)+.096}
   }
   this.quad(corner(-1,-1),corner(1,-1),corner(1,1),corner(-1,1),5)
  }else if(t.mode==='heli'&&t.direct){
   this.square(goal,11.3,3,.522);this.square(goal,10.1,4,.558)
  }else if(t.trigger==='land'){
   this.square(goal,8.7,1,.18);this.square(goal,8.7,4,.212)
  }else if(t.mode==='boat'){
   this.square(goal,18,3,.532)
   for(const u of t.direct?[-23,23]:[-11,11]){
    const s=offset(goal,goal.yaw,0,u),a=Math.atan2(s.x-p.x,p.z-s.z)
    this.rise({...s,y:goal.y},2.19,9.4,a,2)
   }
  }else this.square(goal,t.mode==='foot'?2.34:5,1,.137)
  const h=t.mode==='foot'?7:30
  this.rise(goal,lerp(1.27,6,clamp(d/313)),h,Math.atan2(t.x-p.x,p.z-t.z),2)
 }
 run(on:boolean,tape?:Pickup){
  const t=this.nav.goal,i=this.nav.i
  if(!on||!t&&!tape){this.mesh.visible=false;this.tape=this.goal=undefined;return}
  this.mat.uniforms.sec.value=i.clock
  if(this.goal===t&&this.tape===tape&&i.clock-this.last<.086)return
  this.goal=t;this.tape=tape;this.last=i.clock
  this.count=0
  if(t){this.arrows();this.target(t)}
  if(tape){
   const p=i.p,d=dist(p,tape),s=clamp(d*.047,.81,2.838)*(tape.mode==='boat'?1.58:1)
   this.square(tape,2.221,7,tape.mode==='boat'?.322:.224)
   this.rise({...tape,y:tape.y+1.769-s*.32},s,1.86*s,Math.atan2(tape.x-p.x,p.z-tape.z),6)
  }
  this.mesh.visible=this.count>0
  this.geom.setDrawRange(0,this.count*6)
  this.position.needsUpdate=this.local.needsUpdate=true
 }
 dispose(){
  this.d.scene.remove(this.mesh)
  this.geom.dispose();this.mat.dispose()
 }
}
