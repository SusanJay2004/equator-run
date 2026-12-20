import * as T from 'three'
import {Batch,Ink,S,UV,V} from './geometry'
import {Scenery,StreetBuilder} from './roads'
import {DETAIL,SHADE} from './render'
import {RNG,cos,sin,TAU} from './math'
import leaves from '../assets/plants.webp'

// The branches are three-dimensional, with two or more overlapping sprays per fork.
// Wind is evaluated in world space, so adjacent plants react to the same gust.
const vertex=`
attribute vec3 tint;
attribute float surface;
uniform float uTime,uDay,uRain,uDusk;
uniform vec3 uSun;
varying vec2 tc;
varying vec3 color;
varying vec3 loc;
void main(){
 vec3 p=position;
 vec3 axis=normal;
 #ifdef USE_INSTANCING
 p=(instanceMatrix*vec4(p,1.)).xyz;
 axis=normalize(mat3(instanceMatrix)*axis);
 #endif
 float k=surface<.5?.31:1.;
 float w=sin(uTime*1.78+p.x*.175+p.z*.19)+.31*sin(uTime*4.3+p.z*.69);
 p.xz+=vec2(.108,.062)*k*w*(.53+uRain*2.5);
 tc=uv;loc=p;
 float shade=.67+.33*k;
 float dayLight=.84+.18*abs(dot(axis,uSun));
 color=tint*mix(vec3(.31,.365,.478),vec3(dayLight),uDay)*shade;
 color+=vec3(.17,.116,.078)*uDusk;
 gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
}`
const fragment=`
uniform sampler2D plants,uStreet;
uniform float uRain,uDay,uFlash,uFog;
uniform vec3 uHorizon;
varying vec2 tc;
varying vec3 color;
varying vec3 loc;
void main(){
 vec4 leaf=texture2D(plants,tc);
 float d=distance(cameraPosition,loc);
 float near=tc.y<.5?2.32:1.05;
 if(d<near)discard;
 if(d<near+1.66&&fract(dot(gl_FragCoord.xy,vec2(.7548777,.5698403)))>smoothstep(near,near+1.66,d))discard;
 if(leaf.a<.419-.17*smoothstep(41.,148.,d))discard;
 vec3 street=texture2D(uStreet,(loc.xz+1152.)/vec2(3744.,3456.)).rgb;
 vec3 c=leaf.rgb*(color+uFlash*.66+street*(1.-uDay)*.75);
 float fog=1.-exp(-max(0.,d-23.)*(.00091+uRain*.00155)*uFog);
 gl_FragColor=vec4(mix(c,uHorizon*.9,fog*.93),1.);
}`
const branchColor=[0x684937,0x4b3626,0x796351,0x59493e]
const shade=[0xb0cabe,0xc8ddb3,0xe0e4c1,0xfff5db,0xabcda4]
export function plant(b:Batch,x:number,y:number,z:number,w:number,h:number,a:number,i:number,tilt=0,ink:Ink=0xffffff){
 const u=(i%4)/4,c=cos(a)*w*.5,s=sin(a)*w*.5
 const top=i<4,uv:UV=[u+.004,top?.628:.089,u+.246,top?.921:.461]
 const dx=-sin(a)*tilt*h,dz=cos(a)*tilt*h
 const normal:V=[sin(a),.5,-cos(a)]
 b.quad([x-c,y,z-s],[x+c,y,z+s],[x+c+dx,y+h,z+s+dz],[x-c+dx,y+h,z-s+dz],ink,top?1:.31,uv,normal)
}
export function shrub(b:Batch,x:number,z:number,r:RNG,kind=4+r.int(4),size=1,y=.154){
 const a=r.range(0,TAU),h=size*(kind===4?1.26:kind===5?.83:kind===6?.805:.67)
 for(let i=-1;i<=1;i++){
  plant(b,x,y,z,size*1.47,h*r.range(.894,1.13),a+i*1.047,kind,r.range(-.29,.29))
 }
}
export function plantStreet(sc:StreetBuilder,branches:Batch,plants:Batch,beds:Batch,x:number,z:number){
 sc.attach(branches,DETAIL,427,x,z,'trunk')
 sc.attach(plants,DETAIL,423,x,z,'leaf')
 sc.attach(beds,DETAIL,227,x,z,'leaf')
}
export class Greenery{
 material:T.ShaderMaterial
 constructor(public sc:Scenery){
  const u=sc.display.uniforms
  const tex=new T.TextureLoader().load(leaves)
  this.material=new T.ShaderMaterial({
   vertexShader:vertex,fragmentShader:fragment,side:T.DoubleSide,
   uniforms:{plants:{value:tex},uStreet:u.uStreet,uTime:u.uTime,uDay:u.uDay,uRain:u.uRain,uSun:u.uSun,uDusk:u.uDusk,uHorizon:u.uHorizon,uFlash:u.uFlash,uFog:u.uFog}
  })
 }
 plantBlock(branches:Batch,plants:Batch,beds:Batch,x:number,z:number){
  const trunks=this.sc.attach(branches,DETAIL,427,x,z)
  if(trunks)trunks.layers.enable(SHADE)
  const canopy=this.sc.attach(plants,DETAIL,423,x,z)
  if(canopy)canopy.material=this.material
  const soil=this.sc.attach(beds,DETAIL,227,x,z)
  if(soil)soil.material=this.material
 }
}
export function rainTree(b:Batch,plants:Batch,x:number,z:number,h:number,r:RNG){
 const twist=r.range(0,TAU),stems=r.pick(branchColor),arms=5+r.int(2)
 const base:V=[x,0,z],fork:V=[x+sin(twist)*.4,h*.387,z+.32*cos(twist)]
 b.tube(base,fork,.036*h,stems,0,7,.027*h,false)
 b.tube(base,[x,.64,z],.057*h,stems,0,6,.035*h,false)
 const theme=r.int(4)
 for(let i=0;i<arms;i++){
  const a=twist+i*2.399,high=i===0||i===4
  const reach=(high?.14:.317)*h
  const length=reach*r.range(.85,1.28)
  const tilt=r.range(-.65,.61)
  const p:V=[fork[0]+length*.56*sin(a),h*(high?.604:.485),fork[2]+length*.56*cos(a)]
  const q:V=[fork[0]+length*sin(a+tilt*.25),h*((high?.765:.58)+r.range(-.049,.051)),fork[2]+length*cos(a+tilt*.25)]
  b.tube(fork,p,.019*h,stems,0,5,.013*h,false)
  b.tube(p,q,.013*h,stems,0,4,.006*h,false)
  const width=h*r.range(.54,.773),tint=r.pick(shade)
  const kind=(theme+Number(i%3===0))%4
  for(const s of [-1,1]){
   const aa=a+1.29*s
   const k:V=[q[0]+cos(aa)*.99,q[1]+h*.083,q[2]+sin(aa)*.99]
   b.tube(q,k,.006*h,stems,0,4,.002*h,false)
  }
  plant(plants,q[0],q[1]-.25,q[2],width,width*.536,a+tilt,kind,.16,tint)
  plant(plants,q[0],q[1]-.23,q[2],width*.927,width*.48,a+1.57,kind,-.4,tint)
  if(i%2)plant(plants,q[0],q[1]+.22,q[2],width*1.133,width*.316,a-.711,kind,.92,tint)
 }
}
