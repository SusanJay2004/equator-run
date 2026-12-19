import * as T from 'three'
import {Batch,S,V,between} from './geometry'
import {Display,DETAIL,FINE,FX,GROUND,SMALL} from './render'
import {Greenery,plant,rainTree,shrub} from './greenery'
import {Scenery} from './roads'
import {at,clamp,cos,lerp,max,min,offset,RNG,sin,TAU} from './math'
import {hall,hallShops,hallPiers,flowerBeds,entrances} from './airfield'
import {markUV} from './marks'

const dark=0x1b353e,white=0xedece3,pearl=0xb4c0c3,bronze=0xaa8154,night=0x12304b,ice=0x92f2ff,cyan=0x45ffce,amber=0xffcf7a
const pi=Math.PI
const print=(b:Batch,id:number,x:number,y:number,z:number,w:number,h:number,a=0)=>b.panel(x,y,z,w,h,a,0xffffff,S.print,markUV(id))

const paneVertex=`varying vec3 n,v;
void main(){n=normal;v=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(v,1.);}`
const paneFragment=`uniform vec3 uHorizon,uZenith,uSun,uLight;uniform float uDay,uTime;
 varying vec3 n,v;
 void main(){
  vec3 eye=normalize(v-cameraPosition);
  float fres=pow(1.-abs(dot(eye,n)),2.);
  vec3 r=reflect(eye,n);
  float sun=pow(clamp(dot(r,uSun),0.,1.),90.);
  vec3 sky=mix(uHorizon,uZenith,smoothstep(.0,.87,r.y));
  float facet=fract(n.x*133.35+n.y*43.);
  vec3 light=sky*.62+vec3(.065,.267,.32)+uLight*sun;
  gl_FragColor=vec4(light,.198+.39*fres+.086*facet+.17*sun);
 }`

function crown(sc:Scenery,steel:Batch,fine:Batch){
 const panels=new Batch(),seg=56
 const rings=[[7,26.8],[8.7,29.9],[13.4,32.76],[20.6,34.08],[29,34.19],[37.9,32.9],[45.2,30.6],[52,26.6],[57.1,21.95],[60.2,16.1],[61,10.73]]
 const p=(j:number,i:number):V=>{
  const [r,y]=rings[j],a=(i+(j%2?.5:0))*TAU/seg
  return [hall.x+cos(a)*r,y,hall.z+sin(a)*r]
 }
 for(let j=0;j<rings.length-1;j++)for(let i=0;i<seg;i++){
  const shift=j%2===1?1:-1
  const a=p(j,i),b=p(j,i+1),c=p(j+1,i),d=p(j+1,i+1),e=p(j+1,i+shift)
  panels.tri(a,c,e,white);panels.tri(a,b,shift===1?d:c,white)
  const color=j<4?white:pearl
  steel.beam(a,c,.143,color)
  steel.beam(a,e,.14,color)
  if(j%2===0||j===9)steel.beam(a,b,j%4===0?.235:.148,white)
  else fine.beam(a,b,.117,pearl)
  if(i%7===0)fine.beam(a,c,.186,j<6?ice:amber,S.strip)
 }
 for(const p of hallPiers){
  const inward=offset(p,p.yaw,-2.6)
  for(const s of [-1,1]){
   const tip=offset(p,p.yaw,.47,5.9*s)
   steel.beam([inward.x,1,inward.z],[tip.x,10.92,tip.z],.38,pearl)
   fine.beam([inward.x,1,inward.z],[tip.x,10.94,tip.z],.15,amber,S.strip,.51)
  }
  steel.cyl(p.x,5.49,p.z,.405,10.89,white,0,10,.275)
  steel.cyl(p.x,.814,p.z,.522,1.334,bronze,S.chrome)
 }
 for(const [r,y,size,c] of [[60.7,10.7,.55,white],[60.8,10.43,.119,amber],[7.13,26.93,.331,ice],[7.34,27.25,.094,cyan],[8.74,29.76,.175,white]]){
  steel.ring([hall.x,y,hall.z],r,size,c,c===white?0:S.neon,72)
 }
 const glasspanes=panels.mesh(new T.ShaderMaterial({
  uniforms:sc.display.uniforms,side:T.DoubleSide,transparent:true,depthWrite:false,forceSinglePass:true,
  vertexShader:paneVertex,fragmentShader:paneFragment
 }))
 glasspanes.renderOrder=1;sc.display.scene.add(glasspanes)
}

function galleries(sc:Scenery,b:Batch,m:Batch,f:Batch,beds:Batch,r:RNG){
 for(const [i,p] of hallShops.entries()){
  const a=p.yaw+pi
  b.place(p.x,0,p.z,a,()=>{
   b.box(0,5.21,0,11.96,10.4,6.6,0x4b6371,S.window)
   b.box(0,5,0,12.46,.46,7.87,bronze)
   b.box(0,10.34,0,13,.56,8.24,pearl)
   b.box(0,10.02,-3.987,12.5,.1,.14,i%2?ice:amber,S.lamp)
  })
  m.place(p.x,0,p.z,a,()=>{
   m.window(0,2.26,-3.321,11.57,4.05,2*pi,(i+2)%8)
   m.window(0,2.26,3.337,10.98,4.16,pi,(i+4)%8)
   m.label(0,4.5,-3.434,5.26,.861,0,64+i%32)
   m.box(0,6.09,-4.17,12.02,1.06,.079,0x466d74,S.window)
   m.box(0,6.66,-4.17,12.11,.086,.12,pearl)
   for(let i=-3;i<=3;i++){
    m.box(i*1.92,2.275,-3.382,.109,4.21,.12,dark)
    m.box(i*1.92,7.545,-3.386,.11,4.6,.12,bronze)
    m.box(i*1.92,6.02,-4.19,.115,1.19,.117,white)
   }
  })
  f.place(p.x,0,p.z,a,()=>{
   for(let i=-3;i<=3;i++)f.box(i*1.831,4.75,-3.85,.7,.084,.29,0xffe7be,S.lamp)
  })
  for(let i=-4;i<=4;i++){
   const q=offset(p,a,3.63,i*1.3)
   shrub(beds,q.x,q.z,r,4+r.int(4),1.56,9.93)
   if(i%2)plant(beds,q.x,8.29,q.z,1.96,2.12,a,6,.12)
  }
  sc.glow(offset(p,a,5),15,i%2?0x3bfdf1:0xffb672,.76)
 }
 for(const p of entrances){
  const {x,z}=p
  b.box(x,6.19,z,28,12.38,44,0x35667a,S.glass)
  b.box(x,12.58,z,31.4,.77,46.1,white)
  b.box(x+2,6.66,z,33,.54,45,white)
  for(let s=-21;s<=21;s+=3){
   m.box(x+14.11,6.19,z+s,.311,12,.124,pearl)
   m.box(x+18.363,6.667,z+s,.43,.108,2.89,amber,S.strip)
   m.box(x+15.41,12.81,z+s,.813,.274,2.89,ice,S.lamp)
  }
  const id=z<hall.z?44:45
  for(const k of [-1,1]){
   m.box(x+14.19,2.458,z+11*k,.26,4.64,13.24,dark)
   m.window(x+14.338,2.389,z+11*k,12.63,4.01,pi/2,id===44?15:14)
   print(m,k>0?60:id,x+14.316,5.393,z+11*k,8.75,1.78,pi/2)
   m.box(x+14.08,2.44,z+k*2.19,.24,4.53,4.19,0x3f6e79,S.window)
   m.box(x+14.25,2.18,z+k*2.19,.21,.126,4.19,0xb8e6e8,S.strip)
   m.box(x+14.25,2.12,z+k*.21,.177,4.02,.12,white)
   print(f,61,x+14.19,3.293,z+k*2.19,2.05,.56,pi/2)
  }
  for(const j of [-14,0,14]){
   m.cyl(x+17.8,3.35,z+j,.255,6.68,dark,0,12)
   m.cyl(x+17.8,5.94,z+j,.27,.48,amber,S.lamp,12)
   sc.glow(at(x+17,z+j),16,0xffc179,.78)
  }
  b.box(x+14.2,9.526,z,.19,5.3,25.4,night)
  print(b,id===44?56:62,x+14.37,9.54,z,21.17,4.25,pi/2)
  for(let j=0;j<9;j++)b.box(x+10.53-j*2.89,6.18,z+(z<hall.z?-22.09:22.09),.174,12.56,.27,white)
  for(const dir of [-1,1]){
   print(m,56,x,8.35,z+22.27*dir,18,4.43,dir<0?0:pi)
   print(m,47,x,3.89,z+22.27*dir,8.68,1.96,dir<0?0:pi)
  }
 }
 // The open centreline leads from the drop-off curb to the waterfall.
 b.box(788,11.17,-550,26,.39,32,pearl)
 b.box(801.15,10.3,-550,.31,2.26,29.78,dark)
 b.box(801.32,9.21,-550,.13,.12,29.67,amber,S.neon)
 print(b,58,801.33,10.36,-550,13.45,2.05,pi/2)
 for(let j=0;j<11;j++){
  m.box(798.61-j*2.28,10.844,-550,.094,.125,31.72,0xffcd78,S.lamp)
  m.box(798.98-j*2.28,10.844,-550,.327,.239,31.72,bronze)
 }
}
function gardens(sc:Scenery,b:Batch,m:Batch,f:Batch,veg:Greenery,r:RNG){
 const stems=new Batch(),leaves=new Batch(),beds=new Batch(),ground=new Batch()
 galleries(sc,b,m,f,beds,r)
 for(const [i,p] of flowerBeds.entries()){
  const size=i%2?3.34:4.46
  m.cyl(p.x,.593,p.z,size,1.014,0x464444,S.concrete,14,size-.14)
  m.cyl(p.x,1.11,p.z,size-.23,.16,0x364227,S.grass,14)
  m.ring([p.x,.63,p.z],size+.02,.12,amber,S.lamp,14)
  rainTree(stems,leaves,p.x,p.z,r.range(8.89,13.54),r)
  for(let n=0;n<22;n++){
   const q=offset(p,TAU*n/22,r.range(size*.43,size*.96))
   shrub(beds,q.x,q.z,r,n%3?4+r.int(4):7,r.range(.89,2.4),1.11)
  }
  sc.shade(p,14,14,.82)
  sc.glow(p,14,i%3?0xfca13d:0x3cffe4,.7)
 }
 const {x,z}=hall
 ground.cyl(x,.081,z,60,.161,0x837d70,S.concrete,80)
 for(let j=0;j<=8;j++){
  const r=9.87+j*4.52
  m.ring([x,.175,z],r,.049,j%2?0xe8d2a3:dark,0,84)
  if(j%3===0)m.ring([x,.199,z],r+.178,.075,amber,S.strip,88)
 }
 for(let k=0;k<4;k++){
  const a=k*pi/2,q=offset(hall,a,42)
  ground.tile(q.x,.185,q.z,6.57,62,0xaf997d,S.concrete,a)
  for(const s of [-1,1]){
   const r=offset(q,a,0,s*3.12)
   ground.tile(r.x,.202,r.z,.13,61.92,0x574633,0,a)
  }
 }
 for(let n=0;n<36;n++){
  const a=TAU*n/36+pi/36,q=offset(hall,a,39.23)
  if(min(Math.abs(q.x-x),Math.abs(q.z-z))<6.7)continue
  f.place(q.x,0,q.z,a,()=>{
   for(let k=-1;k<=1;k++)f.box(0,.63,k*.19,3.1,.102,.153,bronze)
   for(const s of [-1,1])f.box(s*1.272,.412,0,.128,.47,.58,dark)
  })
  const r=offset(q,a,-1.31)
  shrub(beds,r.x,r.z,new RNG(550+n),6,2.24)
  m.cyl(r.x,.486,r.z,.89,.71,0x525963,0,10,.727)
 }
 veg.plantBlock(stems,leaves,beds,x,z)
 sc.attach(ground,GROUND,532,x,z)
}

function vortex(sc:Scenery,b:Batch,m:Batch){
 const {x,z}=hall,u=sc.display.uniforms
 b.cyl(x,.318,z,8.13,.47,0x234456,S.chrome,64)
 b.cyl(x,.605,z,7.84,.125,0x126778,S.window,64)
 b.ring([x,.714,z],7.96,.402,white,0,80)
 b.ring([x,.912,z],8.34,.076,bronze,S.chrome,84)
 b.ring([x,1.208,z],8.35,.12,pearl,S.chrome,84)
 b.ring([x,.464,z],8.123,.113,cyan,S.neon,84)
 for(let i=0;i<36;i++){
  const a=i*TAU/36,l=offset(hall,a,8.34)
  m.cyl(l.x,.719,l.z,.042,1.041,pearl,S.chrome,7)
  sc.glow(l,14,i%3===0?0xff79cb:0x49fff3,.097)
 }
 // Continuous vertex flow above the spray skirt. Tiled noise is sampled
 // on the cylinder so the falling streams stay attached while the camera pans.
 const curtain=new T.Mesh(new T.CylinderGeometry(1,1,26.5,88,32,true),new T.ShaderMaterial({
  uniforms:u,side:T.DoubleSide,transparent:true,depthWrite:false,forceSinglePass:true,
  vertexShader:`uniform float uTime;varying vec2 t;varying vec3 n;
   void main(){
    t=uv;float u=t.x*6.2831853;
    float lip=pow(t.y,7.);
    float radius=3.87+lip*3.16+.71*pow(1.-t.y,11.)+.113*sin(18.*u+uTime*1.85+13.*t.y);
    vec3 p=vec3(position.x*radius,position.y,position.z*radius);
    n=normalize(vec3(position.x,-lip,position.z));
    gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
   }`,
  fragmentShader:`uniform float uTime,uDay;uniform vec4 uShow;uniform sampler2D uNoise;varying vec2 t;varying vec3 n;
   void main(){
    vec2 s=vec2(t.x,t.y*.58+.049*uTime);
    vec3 a=texture2D(uNoise,s*vec2(2.,.35)).rgb;
    vec3 b=texture2D(uNoise,s*vec2(1.,.07)+vec2(.003*sin(uTime*.47+t.y*7.),.057*uTime)).rgb;
    vec3 d=texture2D(uNoise,vec2(t.x*6.,t.y+uTime*.48)).rgb;
    float trail=smoothstep(.4,1.66,a.r*.76+a.g*.55+.49*b.g+.224*d.r);
    float sheen=abs(dot(n,normalize(cameraPosition-vec3(712.,17.,-550.))));
    float mist=pow(1.-t.y,7.);
    vec3 blue=mix(vec3(.065,.37,.98),vec3(.078,.94,.96),t.y+.23*b.b);
    vec3 pink=mix(vec3(.98,.116,.52),vec3(.39,.136,.91),t.y);
    vec3 show=mix(blue,pink,smoothstep(-.09,.86,cos(.52*uTime+t.x*12.566+t.y*2.6)));
    vec3 c=mix(show,vec3(.38,.69,.84),uDay*.79);
    if(uShow.x>.5){
     vec3 cue=uShow.w<.5?vec3(.09,.94,1.):uShow.w<1.5?vec3(.26,1.,.42):uShow.w<2.5?vec3(1.,.64,.11):vec3(1.,.19,.39);
     float crest=1.-smoothstep(.01,.41,abs(t.y-uShow.z));
     c=mix(show,cue,uShow.z*.75+.23*crest)+.17*crest;
    }
    c=mix(c,vec3(.91,.99,1.),trail*.76+mist*.16)*(.83+.239*trail);
    float alpha=.055+trail*.43+b.g*.117+.33*mist+.068*(1.-sheen);
    gl_FragColor=vec4(c,alpha);
   }`
 }))
 curtain.position.set(x,13.932,z);curtain.renderOrder=5;sc.display.scene.add(curtain)
 const spray=new T.Mesh(new T.CircleGeometry(7.63,80),new T.ShaderMaterial({
  uniforms:u,transparent:true,depthWrite:false,
  vertexShader:`varying vec2 p;void main(){p=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
  fragmentShader:`uniform float uTime;uniform sampler2D uNoise;varying vec2 p;
  void main(){
   float radius=length(p);
   float foam=texture2D(uNoise,p*.112+uTime*.083).g;
   float band=abs(radius+foam*.74-4.75);
   float ripple=.7+.3*sin(radius*12.+foam*5.-uTime*11.);
   gl_FragColor=vec4(.59,.96,1.,(1.-smoothstep(.4,3.,band))*(.35+ripple*foam));
  }`
 }))
 spray.rotation.x=-pi/2;spray.position.set(x,.714,z);spray.renderOrder=4;sc.display.scene.add(spray)
 const geo=new T.BufferGeometry(),points:number[]=[],r=new RNG(749)
 for(let j=0;j<1300;j++)points.push(r.range(0,TAU),r.next(),r.next())
 geo.setAttribute('position',new T.Float32BufferAttribute(points,3))
 const mist=new T.Points(geo,new T.ShaderMaterial({
  uniforms:u,transparent:true,depthWrite:false,blending:T.AdditiveBlending,
  vertexShader:`uniform float uTime;varying float opacity;
   void main(){
    float t=fract(uTime*(.79+position.z*.6)+position.y);
    float r=3.87+t*(1.+position.z*2.6);
    vec3 q=vec3(r*cos(position.x),1.1+t*(1.-t)*(1.+position.z*4.57),r*sin(position.x));
    vec4 s=modelViewMatrix*vec4(q,1.);
    gl_Position=projectionMatrix*s;
    gl_PointSize=min(78.,(68.+180.*position.z)/max(1.,-s.z));opacity=(1.-t)*.31;
   }`,
  fragmentShader:`varying float opacity;void main(){
   float f=length(gl_PointCoord-.5);gl_FragColor=vec4(.71,.89,1.,opacity*(1.-smoothstep(.045,.5,f)));
  }`
 }))
 geo.boundingSphere=new T.Sphere(new T.Vector3(0,1,0),8)
 mist.position.set(x,0,z);mist.layers.set(FX);mist.renderOrder=6;sc.display.scene.add(mist)
}
export function atrium(sc:Scenery,veg:Greenery){
 const b=new Batch(),m=new Batch(),f=new Batch()
 crown(sc,b,m)
 gardens(sc,b,m,f,veg,new RNG(356))
 vortex(sc,b,m)
 const {x,z}=hall
 sc.attach(b,0,1480,x,z);sc.attach(m,DETAIL,424,x,z);sc.attach(f,FINE,225,x,z)
}
