import * as T from 'three'
import {Batch,type V} from '../geometry'
import {RNG,sin,cos} from '../math'
import {type Studio} from './atelier'
import {timeUniforms} from './helios'
import {L} from './optics'
import {pi,sculpt,pipe} from './loft'

const raySurface=timeUniforms+`
attribute vec3 tint;
attribute float surface;
varying vec3 world,local,pigment;
varying float row;
void main(){
 vec3 p=position;
 float r=abs(p.x);
 float wave=clockTime*1.835-.357*r-.139*p.z;
 // A travelling flex moves from the shoulder towards the wing tip.
 float k=smoothstep(1.,8.821,r);
 p.x*=1.-.093*k*abs(sin(wave));
 p.y+=.474*k*r*sin(wave)+.151*r*sin(wave+.94);
 p.x+=.113*max(.0,p.z-3.)*sin(2.051*clockTime-p.z*.593);
 p.y+=.083*max(.0,p.z-3.)*sin(1.912*clockTime-p.z*.58);
 local=p;world=(modelMatrix*vec4(p,1.)).xyz;
 pigment=tint;row=surface;
 gl_Position=projectionMatrix*vec4(mat3(viewMatrix)*(world-cameraPosition),1.);
}`
const rayColour=timeUniforms+`
varying vec3 world,local,pigment;
varying float row;
void main(){
 vec3 n=normalize(cross(dFdx(world),dFdy(world)));
 vec3 eye=normalize(cameraPosition-world);
 float f=pow(1.-sat(abs(dot(n,eye))),2.);
 float rib=.5+.5*cos(local.x*2.65+local.z*4.6+4.89*clockTime);
 float plates=.48+.52*sin(local.z*9.47-clockTime+abs(local.x)*1.43);
 float dy=world.y*33.;
 float wire=smoothstep(.48,.97,sin(dy-3.*clockTime))*(1.-smoothstep(.3,3.6,fwidth(dy)));
 float stripe=pow(.5+.5*sin(local.z*1.34-clockTime*2.45+abs(local.x)*1.53),8.);
 vec3 light=mix(pigment*vec3(.096,.38,.617),vec3(.016,.761,1.),.328+.369*f+.233*rib);
 light+=vec3(.047,.497,.411)*(stripe*.927+wire*.482+plates*.263);
 if(row>.5)light=pigment*vec3(.589,.956,1.274);
 light+=vec3(.221,1.09,1.592)*f;
 float fade=1.-smoothstep(176.,360.,length(cameraPosition-world));
 gl_FragColor=vec4(light*(.871+day*.423),(.593+.247*f+.139*wire)*fade);
}`

// An animated light installation over the circular projector. The rays
// are modelled in three dimensions and flex with the propagation phase.
export function driftRays(q:Studio,x:number,z:number){
 const b=new Batch(),r=new RNG(247192)
 for(const k of [-1,1]){
  const wing=(u:number,v:number):V=>{
   const w=Math.pow(u,.876)
   const s=Math.pow(Math.max(0,1-w),.68)
   const x=.936+7.93*w
   const front=-3.397+4.239*w-.48*sin(w*pi)
   return [x*k,-.096-.742*sin(pi*w)+.819*Math.sin(pi*v)*s,front+s*v*7.34]
  }
  sculpt(b,wing,30,17,0x2a9fb4,0,k<0)
  for(const v of [0,1])pipe(b,u=>wing(u,v),32,.052,0xe2faff,1,5)
  for(let j=1;j<12;j++){
   const u=j/12
   pipe(b,v=>wing(u,v),14,.013,0x6bc4fd,1,4)
  }
  for(let j=0;j<55;j++){
   const p=wing(r.range(.196,.741),r.range(.193,.847))
   b.oval(...p,.061,.038,.107,0x9bf9ef,1,5,3)
  }
  // Cephalic lobes, gill slits and eyes.
  pipe(b,t=>[k*(1.051+.627*sin(t*pi)),-.2-.224*sin(t*pi),-2.627-2.454*t],16,t=>.426-.317*t,0xc6e8ff,1,7,true)
  b.oval(k*1.481,.126,-2.817,.215,.21,.387,0x102740,0,9,6)
  b.oval(k*1.529,.165,-3.013,.139,.119,.262,0xe5efff,1,7,5)
  for(let j=0;j<5;j++)b.tube([k*.43,-.65,-2.016+.496*j],[k*1.336,-.44,-1.782+j*.512],.058,0x92f7ec,1,6)
 }
 b.oval(0,.004,.04,1.833,.816,4.19,0x07698f,0,26,17)
 pipe(b,t=>[0,.272*t-.35*sin(t*pi),3.102+t*8.14],38,t=>.152-.137*t,0x88f3ef,1,7,true)
 const m=new T.ShaderMaterial({vertexShader:raySurface,fragmentShader:rayColour,uniforms:q.d.u,transparent:true,depthWrite:false,side:T.DoubleSide,forceSinglePass:true})
 const g=b.geometry(true)
 const rays=[1,.429,.271].map(k=>{
  const obj=new T.Mesh(g,m)
  obj.scale.setScalar(k);obj.renderOrder=40
  q.chunk.add(obj,L.glass)
  return obj
 })
 q.chunk.cleanup(()=>{g.dispose();m.dispose()})
 q.tick.push(t=>{
  for(const [j,obj] of rays.entries()){
   const a=.143*t+1.731*j-.91
   const radius=j===0?5.62:j===1?11.937:8.554
   obj.position.set(x+sin(a)*radius,10.37+1.376*sin(.726*t+j)+j*1.361,z+cos(a)*radius*.566)
   obj.rotation.set(.096*sin(a),a-pi*.5,.077+.188*cos(a*2),'YXZ')
  }
 })
}
