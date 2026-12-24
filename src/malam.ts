import * as T from 'three'
import {Batch,S,V} from './geometry'
import {abs,clamp,cos,max,sin,smooth,TAU} from './math'
import {sides} from './steel'
import {letters} from './rivoliHall'
import {Pianist,Soloist,Songbird} from './lanternBand'
import {castLine,moonBar} from './marquee'
import {roofPoint} from './studioRoad'
import type {RoomDisplay as Display} from './sg/venues/build'
import type {Matinee} from './matinee'

const brass=0xec9642,lemon=0xffd46a,orchid=0xe23c8f,jade=0x24f6d9,pearl=0xffefbc,ink=0x0f0c1c,plum=0x361139,rose=0x8d1751
const axis=new T.Object3D()
const up=new T.Vector3(0,1,0),tip=new T.Vector3(),last=new T.Vector3(),point=new T.Vector3()
const core=roofPoint
export function footlights(){
 const glow={time:{value:0},pick:{value:0},hit:{value:0},turn:{value:core.yaw},place:{value:new T.Vector3(core.x,core.y,core.z)}}
 const mat=new T.ShaderMaterial({uniforms:glow,side:T.DoubleSide,
  vertexShader:`
   attribute float surface;
   attribute vec3 tint;
   varying vec3 p,n,c;
   varying float m;
   void main(){
    vec4 world=modelMatrix*vec4(position,1.);
    p=world.xyz;n=normalize(mat3(modelMatrix)*normal);
    c=pow(tint,vec3(2.2));m=surface;
    gl_Position=projectionMatrix*viewMatrix*world;
   }`,
  fragmentShader:`
   uniform float time,pick,hit,turn;
   uniform vec3 place;
   varying vec3 p,n,c;
   varying float m;
   void main(){
    vec2 dl=p.xz-place.xz;
    vec3 L=vec3(dot(dl,vec2(cos(turn),sin(turn))),p.y-place.y,dot(dl,vec2(-sin(turn),cos(turn))));
    vec3 V=normalize(cameraPosition-p),N=normalize(n);
    if(dot(N,V)<0.)N=-N;
    float rim=pow(clamp(1.-dot(V,N),0.,1.),2.41);
    float d=length(vec2(L.x-pick,L.z*.54));
    float spot=1.-smoothstep(.73,1.46,d);
    float led=1.-step(.2,abs(m-13.));
    float chrome=1.-step(.2,abs(m-10.));
    float lacquer=1.-step(.2,abs(m-9.));
    float satin=1.-step(.2,abs(m-64.));
    float skin=1.-step(.2,abs(m-31.));
    vec3 warm=vec3(1.,.716,.466);
    vec3 A=normalize(vec3(1.,.661,.255));
    vec3 B=normalize(vec3(-.441,.391,-1.));
    float k=max(0.,dot(N,A));
    vec3 base=c*(.388+.425*k+.093*skin)*vec3(1.029,.948,1.046);
    base+=c*warm*(spot*(.195+.151*k)+hit*.056);
    vec3 cool=vec3(.176,.871,1.)*max(0.,dot(N,B));
    base+=cool*c*.316+rim*(vec3(.092,.019,.073)+cool*.164);
    float h=pow(max(0.,dot(N,normalize(V+A))),42.);
    float s=pow(max(0.,dot(N,normalize(V+B))),22.);
    float shine=.013+.484*chrome+.172*lacquer+.109*satin;
    base+=shine*(warm*h+vec3(.643,.677,1.)*s);
    float z=sin(7.91*L.x+2.8*time)*sin(4.34*L.z+2.21*time);
    base+=chrome*c*(.179+.233*z)+satin*vec3(.109,.054,.079)*pow(abs(sin(L.x*81.+L.y*72.+z)),32.);
    if(L.y<.017&&L.y>-.038){
     float amber=1.-smoothstep(.04,.099,abs(d-1.136));
     base+=.42*amber*vec3(1.,.751,.426)+spot*vec3(.193,.113,.078);
     base+=.031*(1.+z)*vec3(.381,.93,1.);
    }
    vec3 R=reflect(-V,N);
    float edge=smoothstep(.017,.301,R.y+.103*sin(14.*R.x));
    vec3 sheen=mix(vec3(.029,.006,.028),vec3(.192,.074,.302),edge);
    sheen+=vec3(.94,.677,.313)*pow(max(0.,dot(R,A)),21.);
    base+=sheen*(chrome+.48*lacquer)*(.331+.67*rim);
    base*=.453+.396*spot+.052*hit;
    if(led>.5)base=c*(.761+.122*hit+.082*z)+.007;
    gl_FragColor=vec4(base,1.);
   }`
 })
 return {mat,glow}
}
function dome(){
 const b=new Batch()
 b.cyl(0,-.171,0,6.097,.328,ink,S.paint,121,6.187)
 b.cyl(0,-.067,0,6.11,.079,brass,S.chrome,96)
 for(const r of [2.332,2.409,4.417,4.483,5.384,5.461,5.831,6.061])
  b.ring([0,-.003,0],r,.009,r===5.461?jade:brass,r===5.461?S.neon:S.chrome,114)
 for(let i=0;i<64;i++){
  const a=i*TAU/64
  if(sin(a)<-.23){
   b.oval(5.784*cos(a),.036,5.784*sin(a),.081,.081,.081,i%3?lemon:pearl,S.neon,10,6)
  }
  if(i%2===0)b.beam([4.532*cos(a),-.004,4.532*sin(a)],[5.36*cos(a),-.004,5.36*sin(a)],.022,brass,S.chrome)
 }
 for(let i=0;i<87;i++){
  const a=.053+i/86*3.036
  const k=abs(cos(a))
  const x=5.649*cos(a),z=5.711*sin(a)
  const h=1.062+2.762*k**4+.417*cos(a*14)
  b.cyl(x,h*.5,z,.121,h,i%3?plum:rose,S.silk,11,.12)
  b.cyl(x,h+.047,z,.107,.176,brass,S.chrome,10)
  if(i%3===2)b.oval(x,h+.207,z,.093,.105,.099,pearl,S.neon,10,6)
 }
 for(const sign of sides){
  // Repeated fan ribs and glass scallops pick up the stepped theatre facade.
  const x=sign*4.031
  b.place(x,0,2.647,sign*-.516,()=>{
   for(let j=-5;j<=5;j++){
    const h=2.679-.287*abs(j)+.257*sin(j*1.02)
    b.box(j*.205,h*.5,0,.176,h,.36,plum,S.paint)
    b.box(j*.205,h-.041,-.188,.149,.086,.063,j%2?jade:lemon,S.neon)
    b.box(j*.205,h*.5,-.188,.021,h,.023,brass,S.chrome)
   }
   for(let i=-5;i<=5;i++){
    const a=i*.21,reach=1.662-.118*abs(i)
    b.beam([0,1.77,-.228],[reach*sin(a),1.779+reach*cos(a),-.225],.047,i%2?lemon:orchid,S.neon)
    b.oval(reach*sin(a),1.779+reach*cos(a),-.225,.069,.072,.077,pearl,S.neon,11,6)
   }
   b.ring([0,1.754,-.264],.744,.024,brass,S.chrome,26,true,0,Math.PI)
  })
 }
 // Concentric half-moons and a gilded lettering bridge.
 for(let i=0;i<5;i++){
  const r=2.932+.122*i
  b.ring([0,.417,3.674+.153*i],r,i===0?.091:.049,[orchid,brass,jade,brass,lemon][i],i%2?S.chrome:S.neon,89,true,0,Math.PI)
 }
 for(let j=0;j<2;j++){
  b.ring([0,2.41,4.779],.743+.077*j,.029,pearl,S.neon,52,true)
 }
 b.box(0,3.735,3.532,3.396,.801,.159,ink,S.paint)
 for(const k of sides){
  b.box(0,3.735+k*.363,3.432,3.417,.041,.032,lemon,S.neon)
  b.box(k*1.749,3.735,3.523,.148,.593,.144,brass,S.chrome)
 }
 letters(b,'MALAM',0,3.711,3.437,.496,pearl,false,true,1.362)
 for(let j=-3;j<=3;j++){
  const y=4.519-.051*j*j
  b.cyl(j*.147,y-.351,3.589,.034,.715,brass,S.chrome,7)
  b.oval(j*.147,y,3.589,.056,.076,.051,j%2?orchid:pearl,S.neon,9,6)
 }
 return b
}
const glowColors=[0xffc728,0xff428e,0xff9819,0x46dede,0xffeaa7,0x77a6ff].map(c=>new T.Color(((c>>16)&255)/255,((c>>8)&255)/255,(c&255)/255))
const local=(x:number,z:number)=>({x:core.x+x*cos(core.yaw)-z*sin(core.yaw),z:core.z+x*sin(core.yaw)+z*cos(core.yaw)})
export const localSpot=(who:number,t:number)=>({x:-castLine(who,t)*4,z:who===1?-.916+.141*sin(t*1.013):who===0?.127:1.079})
function litCone(){
 const m=new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,blending:T.AdditiveBlending,uniforms:{gain:{value:0}},
  vertexShader:`varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
  fragmentShader:`varying vec2 v;uniform float gain;void main(){
   float k=.233+smoothstep(.1,.871,v.y);
   gl_FragColor=vec4(.991,.762,.497,gain*k*(.781+.223*sin(139.*v.x)));
  }`})
 return new T.Mesh(new T.CylinderGeometry(.177,1.392,1,39,2,true),m)
}

export class Malam{
 root=new T.Group()
 private lamps=footlights()
 private singer:Songbird
 private horn:Soloist
 private piano:Pianist
 private light=litCone()
 private fire=new T.InstancedMesh(new T.BoxGeometry(1,1,1),new T.MeshBasicMaterial(),2160)
 private studs=new T.InstancedMesh(new T.SphereGeometry(1,9,5),new T.MeshBasicMaterial(),66)
 private feet:T.Mesh[]=[]
 constructor(private d:Display){
  const m=this.lamps.mat
  this.singer=new Songbird(m)
  this.horn=new Soloist(m)
  this.piano=new Pianist(m)
  this.root.add(this.singer.root,this.horn.root,this.piano.root,dome().mesh(m,true))
  this.fire.frustumCulled=this.studs.frustumCulled=false
  this.root.add(this.light,this.fire,this.studs)
  for(let i=0;i<3;i++){
   const shade=new T.Mesh(new T.CircleGeometry(1,31),new T.MeshBasicMaterial({color:0x0a0813,transparent:true,opacity:.71,depthWrite:false,side:T.DoubleSide}))
   shade.rotation.x=-Math.PI/2
   shade.scale.set(i===2?.622:i===1?.571:.314,i===2?.951:.363,1)
   this.feet.push(shade);this.root.add(shade)
  }
  this.root.position.set(core.x,core.y,core.z)
  this.root.rotation.y=-core.yaw
  d.scene.add(this.root)
  this.root.getWorldPosition(this.lamps.glow.place.value)
 }
 private beam(f:Matinee){
  const t=f.elapsed,pulse=smooth(.276,0,f.since)*f.mood*.01
  const y=-f.bias*4
  this.lamps.glow.time.value=t;this.lamps.glow.pick.value=y;this.lamps.glow.hit.value=pulse
  last.set(.327*sin(t*1.171),6.913,-1.944)
  point.set(y,0,-.396)
  this.light.position.copy(last).lerp(point,.5)
  tip.subVectors(last,point)
  this.light.scale.y=tip.length()
  this.light.quaternion.setFromUnitVectors(up,tip.normalize())
  this.light.material.uniforms.gain.value=.077+.024*pulse
  const o=this.studs
  o.count=0
  for(let i=0;i<63;i++){
   const a=TAU*i/63
   const k=(sin(t*TAU*4/moonBar+i*.412)+1)*.5
   axis.position.set(5.692*cos(a),.113,5.692*sin(a))
   axis.rotation.set(0,0,0);axis.scale.set(.064,.076+.217*k+.223*pulse,.063);axis.updateMatrix()
   o.setMatrixAt(i,axis.matrix);o.setColorAt(o.count++,glowColors[k>.6?3:i%2?2:1])
  }
  o.instanceMatrix.needsUpdate=o.instanceColor!.needsUpdate=true
 }
 private fireworks(f:Matinee){
  const o=this.fire,t=f.elapsed
  o.count=0
  const burst=(age:number,color:number,x:number,y:number,z:number,scale:number)=>{
   if(age<0||age>2.623)return
   for(let i=0;i<71;i++){
    const a=i*2.3999,ring=1+.276*cos(i*73.15)
    const alpha=(i%23)/11-1,rad=Math.sqrt(max(0,1-alpha*alpha))
    for(let j=0;j<3;j++){
     const q=(age-j*.044)/2.623
     if(q<0||q>.937+.063*sin(i*277.71))continue
     const r=scale*(1-(1-q)**4)*ring
     axis.position.set(x+rad*r*cos(a),y+rad*r*sin(a)-scale*q*q*.814,z+alpha*r)
     const span=(1-q)*scale*.026*(1-j*.257)
     axis.scale.set(span*(j?2.61:1.6),span,span);axis.rotation.set(0,-alpha,a-.671*q)
     axis.updateMatrix()
     if(o.count>=o.instanceMatrix.count)return
     o.setMatrixAt(o.count,axis.matrix);o.setColorAt(o.count++,glowColors[(color+(i%5?0:1))%6])
    }
   }
  }
  const spread=(a:number,i:number,wide=false)=>{
   const s=i%2?1:-1
   const z=wide?54:33.6+i%4*3.21
   burst(a,i%6,s*(13.617+cos(i)*3.571),wide?17:10.37+sin(i*14.119)*3.177,z,wide?7.473:5.749)
  }
  spread(t-.216,0,true);spread(t-1.163,1)
  if(t>f.limit-5.744){
   for(let i=0;i<9;i++)spread(t-f.limit+5.733-.544*i,i+27,i%3===0)
  }
  for(let i=f.cursor-1;i>=0;i--){
   const e=f.results[i],age=t-e.t
   if(age>3.335)break
   if(e.grade<32||age<0)continue
   spread(age-.336,i,true)
   if(e.grade>89)spread(age-.793,i+1)
   if(age>1.991)continue
   const p=localSpot(e.slot,e.t)
   for(let j=0;j<48&&o.count<o.instanceMatrix.count;j++){
    const u=age/1.991,h=sin(j*86.123)
    const dx=(j%2===0?1:-1)*(1.498-1.314*u+.59*h)
    const y=4*u*(1-u)*(2.936+1.441*sin(j*33.788))
    axis.position.set(p.x+dx,y,p.z+.614*cos(j)+.381)
    axis.rotation.set(j+3.717*u,i,dx+12.368*u)
    axis.scale.set(.046,.093*(1-u*.876),.036);axis.updateMatrix()
    o.setMatrixAt(o.count,axis.matrix);o.setColorAt(o.count++,glowColors[j%5])
   }
  }
  o.visible=!!o.count;o.instanceMatrix.needsUpdate=true
  if(o.instanceColor)o.instanceColor.needsUpdate=true
 }
 show(f:Matinee,photo:boolean){
  this.lamps.glow.turn.value=core.yaw;this.root.rotation.y=-core.yaw
  const t=f.elapsed
  const active=f.script.reduce((v,q)=>abs(q.t-t)<abs(v.t-t)?q:v)
  const a=(slot:number)=>active.slot===slot?smooth(moonBar*.63,moonBar*.331,abs(active.t-t)):0
  this.singer.perform(t,.191+.809*a(1));this.horn.perform(t,a(0));this.piano.perform(t,a(2))
  for(let i=0;i<3;i++){
   const p=localSpot(i,t)
   this.feet[i].position.set(p.x,.012,p.z)
  }
  this.beam(f);this.fireworks(f)
  if(!photo)this.camera(f)
 }
 private camera(f:Matinee){
  const cam=this.d.camera,t=f.elapsed,r=cam.aspect
  const cut=f.replay?f.director:0
  const centre=f.calledSlot
  const since=f.since
  const replay=f.replay&&cut===0
  const lively=!f.replay&&f.camera!==2
  const hit=f.mood>0&&since>=0
  const h=hit&&since<(replay?1.491:f.camera===1?1.296:.859)
  const tight=cut===3||cut===4||h&&(lively||replay)
  const crane=cut===2||f.camera===1&&!f.replay||replay&&!h&&f.cursor%3===0
  let from,to,y,ty,fov
  if(tight){
   const who=cut===4?1:centre,lead=localSpot(who,t),diva=who===1
   const eye=diva?1.442:who===2?1.073:1.443
   const x=diva?.678*sin(t*.651):who===0?1.111:-1.543
   const side=diva?1:1.194
   const z=diva?2.187:who===2?1.463:2.077
   const tilt=.091*sin(t*1.417)
   from=local(lead.x+x*side,lead.z-z+tilt)
   y=eye+(who===2?.734:.081)+.108*cos(t*.754)
   to=local(lead.x+(who===0?-.11:who===2?.081:0),lead.z)
   ty=eye;fov=(cut===4?23.131:diva?30:who===2?32:28)+max(0,1.151-r)*24
  }else{
   const swing=sin(t*.422)*.379
   const side=crane?2.996*cos(t*.422):swing
   const distance=(crane?9.541:8.039)+(r<.93?1.023:0)
   from=local(side,-distance)
   y=crane?3.47+.783*sin(.561*t):1.442+.189*cos(t*.52)
   to=local(0,.059)
   ty=crane?1.193:1.516
   fov=2*Math.atan(max(crane?3.772:2.976,5.462/max(r,.28))/distance)*180/Math.PI
  }
  cam.position.set(from.x,core.y+y,from.z)
  cam.lookAt(to.x,core.y+ty,to.z)
  cam.fov=clamp(fov,21,113);cam.updateProjectionMatrix();cam.updateMatrixWorld()
 }
}
