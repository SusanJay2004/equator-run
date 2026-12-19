import * as T from 'three'
import {Batch,S,V,Ink} from './geometry'
import {abs,clamp,clock,cos,floor,max,min,mod,offset,round,sin,TAU} from './math'
import {Driver,cars,paint} from './vehicles'
import type {Display,Lighting} from './render'
import {stationsFM} from './audio'
import {district,districtNames} from './world'

const leather=0x333543,black=0x151a21,dark=0x212633,metal=0x8493a2,stitch=0xda6238
const cabinVertex=`
 attribute float surface;
 attribute vec3 tint;
 varying vec3 c,n,pt;
 varying float id;
 void main(){
  vec4 p=modelViewMatrix*vec4(position,1.);
  pt=position;n=normalMatrix*normal;c=tint;id=surface;
  gl_Position=projectionMatrix*p;
 }`
const cabinFragment=`
 uniform vec3 uPaint,uLight,uSun;
 uniform float uDay,uDusk,uFlash,uAlert,uBoost,uTime;
 varying vec3 c,n,pt;
 varying float id;
 void main(){
  vec3 N=normalize(n);
  vec3 sun=normalize(uSun+vec3(0.,.31,0.));
  float lam=max(0.,dot(N,sun));
  float rough=fract(sin(dot(floor(pt.xy*720.)+pt.z,vec2(41.7,92.1)))*16352.);
  vec3 amb=vec3(.33,.43,.61)+.32*uDay+uLight*(.27*lam+.21*uDusk)+.52*uFlash;
  vec3 col=c*amb*(.47+.52*max(0.,N.y)+.29*max(0.,N.z))*(.916+.119*rough);
  int s=int(id+.5);
  if(s==9)col=mix(uPaint*(.34+.45*amb),uLight,.13)+.31*lam;
  if(s==10)col=c*(.29+.42*max(0.,N.y)+.66*pow(abs(N.z),8.))*(amb+.12);
  if(s==33)col=(.22+1.20*uPaint)*(.58+.41*(1.-uDay));
  if(s==13)col=c*1.14;
  if(s==32)col+=.054*pow(1.-abs(N.z),3.);
  col+=vec3(.05,.24,.36)*uBoost*max(N.y,0.);
  col+=vec3(.12,.014,.24)*uAlert*(.5+.5*sin(17.*uTime));
  gl_FragColor=vec4(col,1.);
 }`
function panel(tex:T.Texture,x:number,y:number,z:number,w:number,h:number,flip=false,side=false){
 const m=new T.Mesh(new T.PlaneGeometry(w,h),new T.ShaderMaterial({
  uniforms:{image:{value:tex},mirror:{value:flip?1:0},wing:{value:side?1:0}},
  vertexShader:'varying vec2 p;void main(){p=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:`uniform sampler2D image;uniform float mirror,wing;varying vec2 p;
  void main(){
   vec2 q=abs(p-.5)*vec2(2.,1.);
   if(length(max(q-vec2(.953,.453),0.))>.045)discard;
   vec2 tc=vec2(mix(p.x,1.-p.x,mirror),p.y);
   if(wing>.5)tc.x*=.43;
   vec3 color=texture2D(image,tc).rgb;
   color+=vec3(.036,.081,.098)*smoothstep(.51,.62,p.y-p.x*.13);
   color*=mix(vec3(1.19),vec3(.78,.87,.98),mirror);
   gl_FragColor=vec4(color,1.);
  }`
 }))
 m.position.set(x,y,z)
 return m
}
function wheel(){
 const b=new Batch()
 const pt=(u:number,v:number,r=.186):V=>[(r+.019*cos(v))*cos(u),(r+.019*cos(v))*sin(u),.021*sin(v)]
 const normal=(u:number,v:number):V=>[cos(v)*cos(u),cos(v)*sin(u),sin(v)]
 for(let i=0;i<88;i++){
  const a=i*TAU/88,d=(i+1)*TAU/88,c=i===21||i===22?0xf89f57:abs(cos(a))>.85?0x303641:0x212631
  for(let k=0;k<12;k++){
   const m=k*TAU/12,n=(k+1)*TAU/12
   b.quad(pt(a,m),pt(a,n),pt(d,n),pt(d,m),c,S.cloth,undefined,[normal(a,m),normal(a,n),normal(d,n),normal(d,m)])
  }
  if(i%2)b.beam(pt(a,2.36),pt(d,2.36),.0017,stitch)
 }
 for(const s of [-1,1]){
  b.beam([.025*s,-.027,-.023],[.183*s,.014,-.009],.019,metal,S.chrome,.06)
  b.beam([.025*s,-.027,-.009],[.182*s,.019,.005],.021,dark,0,.052)
  b.beam([s*.042,-.045,-.024],[s*.082,-.159,-.015],.016,metal,S.chrome,.025)
  b.beam([.061*s,-.008,.012],[.141*s,.012,.018],.006,0x10141f,0,.031)
  for(let k=0;k<3;k++)b.box(s*(.092+k*.019),-.002+k*.004,.021,.012,.002,.003,0x93bebf,S.neon)
  b.oval(s*.172,.04,.001,.026,.038,.025,0x222735,S.cloth,10,6)
  // Driving gloves, articulated with the wheel; forearms lead off frame.
  b.place(0,.046,0,0,()=>{
  const x=.179*s
  b.tube([x,-.018,.035],[x*1.1,-.066,.105],.037,0x162131,S.cloth,12,.032)
  b.tube([x*1.1,-.065,.098],[x*1.38,-.166,.241],.043,0x155662,S.cloth,12,.058)
  b.tube([x*1.1,-.061,.093],[x*1.13,-.073,.109],.045,0xf1debb,S.cloth,12)
  b.tube([x*1.15,-.082,.117],[x*1.17,-.087,.127],.046,stitch,S.cloth,12)
  b.oval(x,.016,.021,.041,.063,.034,0x1d2634,S.cloth,12,8)
  b.oval(.162*s,.041,.019,.015,.034,.019,0x28303b,S.cloth,9,5)
  for(let i=0;i<4;i++){
   const y=.056-i*.022
   b.oval(.187*s,y,-.004,.024,.0125,.03,0x313847,S.cloth,10,6)
   b.beam([.191*s,y,.026],[.205*s,y,.014],.002,0xb49469)
  }
  b.beam([.161*s,.013,.05],[.197*s,-.001,.053],.004,0xcc6030)
  b.beam([.157*s,-.003,.05],[.194*s,-.017,.051],.002,0xdacbab)
  })
 }
 b.tube([0,0,-.07],[0,0,.021],.082,black,0,24,.069)
 b.tube([0,0,.021],[0,0,.024],.068,metal,S.chrome,32)
 b.tube([0,0,.024],[0,0,.028],.063,leather,S.cloth,32)
 for(const s of [-1,1])b.beam([s*.027,.012,.03],[0,-.014,.03],.005,0xdffbff,S.chrome)
 return b
}
function vent(b:Batch,x:number,y:number,z:number){
 b.tube([x,y,z-.018],[x,y,z],.053,metal,S.chrome,24)
 b.tube([x,y,z],[x,y,z+.003],.049,black,0,24)
 b.tube([x,y,z+.003],[x,y,z+.005],.045,dark,0,24)
 for(let k=-3;k<=3;k++)b.box(x,y+k*.011,z+.006,.083-abs(k)*.007,.004,.011,black)
 b.box(x,y,z+.013,.021,.009,.008,metal,S.chrome)
}
function shell(){
 const b=new Batch()
 // The driver is 39 cm right of the centreline.
 b.quad([-1.18,-.27,-1.1],[.49,-.27,-1.1],[.38,-.367,-2.22],[-1.105,-.367,-2.22],0xffffff,S.paint)
 for(const s of [-1,1]){
  const x=-.39+s*.59
  b.beam([x,-.255,-1.08],[x+s*.09,-.346,-2.14],.012,0x41323d,S.chrome,.026)
 }
 b.box(-.485,-.48,-.825,2.08,.452,.354,black)
 b.box(-.462,-.536,-.664,2.025,.355,.096,leather,S.cloth)
 b.box(-.49,-.362,-.62,2.076,.021,.028,metal,S.chrome)
 b.box(-.454,-.348,-.611,2.005,.005,.018,stitch,S.strip)
 b.box(-.457,-.399,-.601,1.94,.002,.016,stitch)
 for(let i=0;i<21;i++){
  const x0=-1.49+i*.098,x1=x0+.098
  const cap=(x:number,f:number):V=>[x,-.227-.043*f+.033*Math.exp(-x*x*16.)*sin(f*2),-1.112+.51*f]
  for(let k=0;k<6;k++)b.quad(cap(x0,k/6),cap(x1,k/6),cap(x1,(k+1)/6),cap(x0,(k+1)/6),leather,S.cloth)
 }
 b.box(-.495,-.31,-.609,2.014,.096,.044,leather)
 b.box(-.49,-.279,-.584,2.018,.003,.008,stitch)
 for(const i of [-.64,-.556,-.217,.267,.389])vent(b,i,-.32,-.555)
 b.box(-.386,-.274,-.559,.239,.136,.028,black)
 b.box(-.386,-.34,-.54,.224,.006,.025,metal,S.chrome)
 b.box(-.402,-.464,-.551,.23,.03,.041,black)
 for(let i=-4;i<=4;i++)b.box(-.402+i*.023,-.46,-.529,.014,.004,.003,i===0?0xf46042:0x6b908f,S.neon)
 // Raised instrument binnacle, deep side baffles and shift paddles.
 b.box(0,-.274,-.628,.367,.138,.094,black)
 b.box(0,-.209,-.642,.385,.022,.145,dark)
 b.box(0,-.198,-.631,.335,.009,.115,leather)
 b.box(0,-.201,-.568,.342,.002,.004,metal,S.chrome)
 for(const s of [-1,1]){
  b.box(.158*s,-.329,-.569,.02,.113,.009,metal,S.chrome)
  b.box(.158*s,-.291,-.563,.01,.002,.003,0xffca77,S.neon)
  if(s>0)b.box(.158*s,-.291,-.563,.002,.01,.003,0xffca77,S.neon)
 }
 // Tapered A-pillars, sun strip, side window and passenger mirror mount.
 for(const s of [-1,1]){
  const lo=-.381+s*.949,hi=-.29+s*.773
  b.beam([lo,-.255,-1.1],[hi,.363,-.469],.083,dark,S.cloth,.104)
  b.beam([lo-.031*s,-.255,-1.107],[hi-.033*s,.36,-.48],.035,black)
  b.beam([lo+.057*s,-.255,-1.101],[hi+.056*s,.357,-.478],.02,metal,S.chrome)
 }
 b.box(-.31,.347,-.469,1.66,.2,.166,black)
 b.box(.504,-.28,-.57,.071,.26,1.064,dark)
 b.box(.467,-.209,-.57,.012,.008,.981,metal,S.chrome)
 b.box(.473,-.227,-.57,.019,.006,.984,stitch,S.strip)
 b.box(-.21,.299,-.561,.029,.151,.03,black)
 b.box(-.21,.193,-.56,.298,.092,.02,black)
 b.box(-.21,.196,-.548,.284,.077,.011,dark)
 b.box(-.199,.153,-.547,.009,.0023,.003,0x44c989,S.neon)
 b.beam([.532,-.174,-.855],[.674,-.142,-.878],.049,black)
 b.box(.739,-.117,-.89,.243,.128,.046,black)
 b.box(.739,-.052,-.896,.225,.012,.037,stitch,S.paint)
 return b
}
function screen(w:number,h:number){
 const image=document.createElement('canvas');image.width=w;image.height=h
 const tex=new T.CanvasTexture(image)
 tex.minFilter=T.LinearFilter;tex.generateMipmaps=false
 return {ctx:image.getContext('2d')!,tex}
}
function gauge(ctx:CanvasRenderingContext2D,p:Driver,time:number){
 const c=ctx
 c.fillStyle='#07101b';c.fillRect(0,0,768,288)
 const text=(x:number,y:number,size:number,copy:string,ink='#e2ece9')=>{
  c.fillStyle=ink;c.font='italic 800 '+size+'px "Barlow Condensed",Arial';c.textAlign='center';c.fillText(copy,x,y)
 }
 const rpm=clamp(p.rpm)
 const color=p.boosting?'#79caff':p.durability<20?'#ff533a':'#6be2d4'
 for(let i=0;i<50;i++){
  c.fillStyle=i<=rpm*50?(i>39?'#ff6536':color):'#223445'
  c.fillRect(26+i*14.4,32,11,i%5===0?32:23)
  if(i%5===0)text(31+i*14.4,24,20,String(i/5),i>39?'#ff5e30':'#c2cbd1')
 }
 text(385,190,148,String(p.kmh))
 for(const [x,n,label] of [[133,p.durability,'BODY'],[635,p.boost,'N₂O']] as const){
  c.lineWidth=12;c.lineCap='butt'
  for(const k of [100,n]){
   c.strokeStyle=k===100?'#1b3443':x>200?'#6bcbef':'#ff9854'
   if(n===100&&k===n)c.strokeStyle=x>200?'#6bcbef':'#ff9854'
   c.beginPath();c.arc(x,169,77,.74*Math.PI,.74*Math.PI+1.52*Math.PI*k/100);c.stroke()
  }
  text(x,182,56,round(n).toString())
  text(x,255,24,label)
 }
 text(516,184,70,p.gear<0?'R':p.kmh<2?'N':String(p.gear),'#ff995b')
 text(253,176,28,'KM/H',color)
}
function receiver(c:CanvasRenderingContext2D,p:Driver,s:Lighting,id:number){
 const fm=stationsFM[id]||stationsFM[0]
 c.fillStyle='#0a1b22';c.fillRect(0,0,512,260)
 c.textAlign='left';c.fillStyle='#35dbc3';c.fillRect(21,18,6,82)
 c.fillStyle='#dfe8ed';c.font='bold 28px "Space Grotesk",Arial'
 c.fillText(districtNames[district(p.x,p.z)][1],48,48,370)
 c.font='600 29px "Barlow Condensed",Arial';c.fillStyle='#8fbdc2';c.fillText(cars[p.model].name.toUpperCase(),48,88)
 c.fillText(clock(s.hour),410,47)
 c.font='bold 57px "Barlow Condensed",Arial';c.fillStyle='#f2e7cc'
 c.fillText(fm.name+' '+(id?fm.freq:''),24,161,275)
 c.font='bold 24px "Space Grotesk",Arial';c.fillStyle='#c47d52';c.fillText(fm.track,245,156,249)
 for(let i=0;i<58;i++){
  c.fillStyle=i>50?'#ff6839':'#29c0b0'
  const h=id?8+abs(sin(i*.31+s.time*4.2)*cos(s.time*2+i*.14))*44:5
  c.fillRect(24+i*8,236-h,5,h)
 }
}
function rainPane(){
 const material=new T.ShaderMaterial({
  uniforms:{time:{value:0},amount:{value:0},wipe:{value:0}},
  transparent:true,depthTest:true,depthWrite:false,
  vertexShader:'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,1.,1.);}',
  fragmentShader:`uniform float time,amount,wipe;
   varying vec2 v;
   float hash(vec2 q){return fract(874.97*sin(dot(q,vec2(73.9,41.2))));}
   vec2 drop(vec2 uv,float t){
    vec2 id=floor(uv);
    float seed=hash(id);
    vec2 p=fract(uv)-.5+vec2(fract(seed*13.)-.5,seed-.5)*.56;
    float age=fract(seed+t*.38);
    p.y+=age*age*.34-.15;
    p.y*=.75;
    float r=(.08+.12*seed)*sin(age*3.14);
    float d=length(p);
    return vec2(smoothstep(r+.031,r,d),smoothstep(.038,.001,abs(d-r))*(p.y<0.?1.:.35));
   }
   void main(){
    vec2 a=drop(v*vec2(71.,40.),time)+drop(v*vec2(103.,58.)+vec2(.2,.5),time*1.28);
    float streak=1.-smoothstep(.01,.3,abs(v.y-.285-wipe*max(0.,.37-abs(v.x-.5)*.45)));
    float mask=(.04+.72*smoothstep(.08,.36,abs(v.x-.52))+.47*smoothstep(.51,.9,v.y))*(1.-streak);
    gl_FragColor=vec4(mix(vec3(.018,.04,.08),vec3(.85,.94,1.),a.y),amount*mask*(.44*a.y+.24*a.x));
   }`
 })
 const obj=new T.Mesh(new T.PlaneGeometry(2,2),material)
 obj.frustumCulled=false;obj.renderOrder=-20
 return obj
}
export class Cockpit{
 private cabin=new T.Scene()
 private lens=new T.PerspectiveCamera(64,16/9,.018,8)
 private rear=new T.PerspectiveCamera(23,4.25,.26,830)
 private mirror=new T.WebGLRenderTarget(396,94,{depthBuffer:true})
 private cluster=screen(768,288)
 private device=screen(512,260)
 private pivot=new T.Group()
 private steering:T.Mesh
 private wipers:T.Mesh[]=[]
 private lastRear=-10
 private lastScreen=-10
 private pane=rainPane()
 private frame=new T.Group()
 private mat:T.ShaderMaterial
 constructor(private d:Display){
  const u=d.uniforms
  this.mat=new T.ShaderMaterial({vertexShader:cabinVertex,fragmentShader:cabinFragment,side:T.DoubleSide,
   uniforms:{uPaint:u.uPaint,uSun:{value:new T.Vector3()},uLight:u.uLight,uDay:u.uDay,uDusk:u.uDusk,uFlash:u.uFlash,uAlert:u.uAlert,uTime:u.uTime,uBoost:u.uBoost}})
  this.cabin.add(this.frame,this.pane)
  this.frame.add(shell().mesh(this.mat))
  this.pivot.position.set(0,-.361,-.479);this.pivot.rotation.x=-.23
  this.steering=wheel().mesh(this.mat);this.steering.scale.setScalar(1.124)
  this.pivot.add(this.steering);this.frame.add(this.pivot)
  const display=panel(this.cluster.tex,0,-.273,-.576,.3,.107)
  const centre=panel(this.device.tex,-.386,-.274,-.542,.223,.112)
  this.frame.add(display,centre,panel(this.mirror.texture,-.21,.196,-.541,.274,.067,true),
   panel(this.mirror.texture,.739,-.117,-.865,.223,.106,true,true))
  for(const x of [-.623,.376]){
   const b=new Batch()
   b.beam([0,0,0],[-.35,0,0],.009,dark)
   b.beam([-.35,0,0],[-.615,.005,-.014],.009,black)
   b.beam([-.338,.004,-.015],[-.897,.004,-.016],.013,0x161b23)
   const arm=b.mesh(this.mat)
   arm.position.set(x,-.242,-1.145);this.frame.add(arm);this.wipers.push(arm)
  }
  this.rear.layers.set(0)
  for(const l of [1,4,5])this.rear.layers.enable(l)
 }
 prepare(p:Driver,s:Lighting,radio:number){
  const {renderer,camera,scene,uniforms}=this.d
  const fov=camera.aspect<1?78:64
  if(this.lens.aspect!==camera.aspect||this.lens.fov!==fov){
   this.lens.aspect=camera.aspect;this.lens.fov=fov;this.lens.updateProjectionMatrix()
  }
  this.mat.uniforms.uSun.value.copy(uniforms.uSun.value).transformDirection(camera.matrixWorldInverse)
  this.steering.rotation.z=-p.steering*.722
  this.frame.rotation.set(.032+p.pitch*.19,0,p.roll*.32)
  this.frame.position.set(p.side*.0012,.0018*sin(s.time*13)*clamp(p.kmh/90),0)
  const wipe=(.5-.5*cos(s.time*(2.3+3.3*s.rain)))*clamp((s.rain-.075)*7)
  this.pane.visible=s.rain>.08
  const u=this.pane.material.uniforms;u.amount.value=s.rain;u.time.value=s.time;u.wipe.value=wipe
  this.wipers.forEach((o,i)=>o.rotation.z=-.017-wipe*(i?1.39:1.16))
  if(abs(s.time-this.lastScreen)>.05){
   gauge(this.cluster.ctx,p,s.hour);receiver(this.device.ctx,p,s,radio)
   this.cluster.tex.needsUpdate=this.device.tex.needsUpdate=true
   this.lastScreen=s.time
  }
  // The optical mirror updates independently. It excludes the car, this
  // cabin, reflections and guide markers to avoid a recursive render.
  if(abs(s.time-this.lastRear)>(this.d.quality===0?.145:.077)){
   const a=offset(p,p.yaw,-2.46,.19),b=offset(p,p.yaw,-95,.19)
   if(this.d.quality===2)this.rear.layers.enable(6);else this.rear.layers.disable(6)
   this.rear.position.set(a.x,p.y+1.37,a.z)
   this.rear.lookAt(b.x,p.y-.85,b.z)
   this.rear.updateMatrixWorld()
   const previous=uniforms.uMirrorOn.value
   uniforms.uMirrorOn.value=0
   renderer.setRenderTarget(this.mirror);renderer.render(scene,this.rear)
   uniforms.uMirrorOn.value=previous
   this.lastRear=s.time
  }
 }
 draw(){
  const r=this.d.renderer
  r.autoClear=false;r.clearDepth()
  r.render(this.cabin,this.lens)
  r.autoClear=true
 }
}
