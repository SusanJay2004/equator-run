import * as T from 'three'
import {Batch,S,type V} from './geometry'
import {TAU,cos,sin,dist2} from './math'
import {amPose,shopU} from './amberPlan'
import {pinPrint} from './pinPrint'
import {bumpers,rollover,sides,radius,hinge,hingeY,centre,blade,atRest,scoop,shooter,tuners,rails,type PinTable} from './pins'
type Display={
 scene:T.Object3D
 camera:T.PerspectiveCamera
 model(b:Batch,compact:boolean):T.Mesh
}
import {board} from './amberInk'

const steel=0xbac7d0,ink=0x171828,red=0xd53723,orange=0xff7b28
const paint=0x601f28,white=0xffe8ab,gold=0xffb14e,wood=0x754035
const tones=[0xff4e81,0x23ebd2,0xffab32,0x23ebd2,0xff4e81]
export const machineSpot=amPose(shopU(1)-1.942,24.826,2,Math.PI)
const unit=.001524
export function housing(){
 const b=new Batch()
 b.box(0,-76,0,639,146,1056,paint,S.enamel)
 for(const s of sides){
  b.box(313*s,-27,0,25,171,1056,wood,S.teak)
  b.box(315*s,59,0,26,14,1055,steel,S.railSteel)
  b.box(327*s,-37,0,6,17,1043,gold,S.strip)
  b.box(327*s,-18,0,7,7,1043,orange,S.neon)
  b.box(0,-13,s*514,630,113,28,ink,S.railSteel)
  b.box(0,48,s*515,630,18,31,steel,S.railSteel)
  b.box(0,47,s*519,632,5,27,gold,S.neon)
  b.tube([325*s,-44,362],[343*s,-44,362],32,red,S.neon,12)
  for(const dir of sides){
   const r=dir*471
   b.beam([s*272,-108,r],[s*291,-767+r*.101,r*1.124],41,steel,S.railSteel)
   b.cyl(s*290,-753+r*.101,r*1.122,38,24,ink,S.rubber,8)
  }
 }
 b.box(0,-83,521,256,142,44,ink,S.railSteel)
 for(const s of sides){
  b.box(34*s,-67,549,29,35,11,red,S.neon)
  b.box(34*s,-57,558,4,23,8,ink,S.rubber)
 }
 // A two-tone backbox with a chrome edge remains visible while exploring.
 b.box(0,143,-531,651,372,89,paint,S.enamel)
 b.box(0,197,-481,626,252,18,ink,S.railSteel)
 b.box(0,338,-531,655,22,95,gold,S.railSteel)
 b.label(0,211,-467,594,153,Math.PI,board+31)
 b.label(0,211,-579,521,136,0,board)
 for(let j=0;j<14;j++)b.box(-262+40*j,109,-465,27,9,11,j%3===1?red:white,S.neon)
 return b
}
export function mechanism(){
 const b=new Batch()
 for(const w of rails){
  const {x,y,x2,y2,r,kind}=w
  const height=kind==='rim'?26:kind==='wire'?19:kind==='gate'?12:22
  const top=kind==='sling'?orange:kind==='target'?0x38f5c8:kind==='rim'?gold:steel
  const a=(h:number):V=>[x-300,h,y-500],c=(h:number):V=>[x2-300,h,y2-500]
  b.beam(a(height*.5),c(height*.5),r*2,ink,S.enamel,height)
  b.tube(a(height),c(height),r,top,kind==='sling'?S.neon:S.railSteel,7)
  if(kind!=='rim'){
   b.cyl(x-300,height*.581,y-500,r*1.821,height*1.174,steel,S.railSteel,8)
   b.cyl(x-300,height*1.264,y-500,r*.914,4,top,S.strip,7)
  }
 }
 for(const [i,p] of bumpers.entries()){
  const x=p.x-300,y=p.y-500
  b.cyl(x,12,y,p.r,24,ink,S.railSteel,18)
  b.cyl(x,22,y,p.r+2,6,tones[i],S.neon,18)
  b.cyl(x,32,y,p.r+1,15,steel,S.railSteel,18,p.r-3)
  b.cyl(x,41,y,p.r-3,3,ink,S.enamel,18)
  b.cyl(x,44,y,p.r-9,5,tones[i],S.neon,18)
  b.cyl(x,48,y,p.r-15,6,steel,S.railSteel,16,p.r-17)
  b.cyl(x,51,y,3.73,3,white,S.strip,7)
 }
 for(const s of sides){
  const x=(u:number)=>centre+u*s-300
  const a:V=[x(168),24,160],b1:V=[x(105),24,251],c:V=[x(167),24,212]
  b.tri(a,b1,c,paint,S.enamel,[0,1,0])
  for(let j=0;j<3;j++)b.beam([x(157-j*12),27,189+j*17],[x(157-j*12),27,218+j*7],6,red,S.neon)
 }
 const px=scoop.x-300,py=scoop.y-500
 b.ring([px,2,py],scoop.r+6,4,gold,S.neon,36)
 b.cyl(px,.9,py,scoop.r+2,1,ink,S.shade,30)
 for(let n=0;n<12;n++){
  const a=TAU*n/12
  b.cyl(px+cos(a)*37,1,py+sin(a)*37,3.2,2,steel,S.railSteel,6)
 }
 for(const {x,y} of tuners)for(const s of sides)b.cyl(x-300+s*23,15,y-500,3,31,steel,S.railSteel,6)
 // Rail marker lamps share the same coordinates as their collisions.
 for(let j=0;j<9;j++)b.cyl(272,7,301-j*51,4.8,15,gold,S.neon,8)
 return b
}
export function flipper(dir:number){
 const b=new Batch(),x=dir*blade
 b.beam([0,14,0],[x,14,0],22,red,S.enamel,24)
 b.beam([0,26,0],[x,26,0],21,white,S.enamel,6)
 b.beam([0,30,0],[x*.813,30,0],4,orange,S.neon,3)
 for(const j of [0,1])b.cyl(j*x,14,0,11.31,25,red,S.enamel,10)
 b.cyl(x,23,0,11.24,12,white,S.enamel,10)
 b.cyl(0,24,0,15.47,18,steel,S.railSteel,14)
 b.cyl(0,34,0,11.477,4,ink,S.railSteel,14)
 b.cyl(0,37,0,7,3,white,S.strip,12)
 return b
}
function chromeBall(map:T.Texture){
 const m=new T.ShaderMaterial({
  uniforms:{felt:{value:map},at:{value:new T.Vector2()},t:{value:0}},
  vertexShader:`
  varying vec3 normalEye,pos;
  void main(){
   vec4 p=modelViewMatrix*vec4(position,1.);
   normalEye=normalMatrix*normal;
   pos=p.xyz;gl_Position=projectionMatrix*p;
  }`,
  fragmentShader:`
  varying vec3 normalEye,pos;
  uniform sampler2D felt;
  uniform vec2 at;uniform float t;
  void main(){
   vec3 n=normalize(normalEye),v=normalize(pos),r=reflect(v,n);
   vec3 sky=mix(vec3(.031,.047,.14),vec3(.831,.94,1.),smoothstep(-.24,.92,r.y));
   vec3 table=texture2D(felt,clamp(at+r.xy*.17,vec2(.001),vec2(.999))).rgb;
   vec3 result=mix(table*.66+.127,sky,smoothstep(-.17,.31,r.y+.261*r.z));
   float hot=pow(max(dot(r,normalize(vec3(-.63,.56,.39))),0.),38.);
   float stripe=smoothstep(.94,.996,cos(r.y*12.1+r.x*.719))*smoothstep(.18,1.,r.y);
   float rim=pow(1.-max(0.,dot(-v,n)),2.);
   result+=2.31*hot+.493*stripe+vec3(.61,.9,1.)*(rim+.113)+.018*cos(t+n.x*11.);
   gl_FragColor=vec4(result,1.);
  }`
 })
 return new T.Mesh(new T.SphereGeometry(radius,24,16),m)
}
function soft(){
 const c=document.createElement('canvas');c.width=c.height=96
 const g=c.getContext('2d')!,gr=g.createRadialGradient(48,48,0,48,48,48)
 gr.addColorStop(0,'rgba(255,255,255,1)');gr.addColorStop(.39,'rgba(255,255,255,.55)')
 gr.addColorStop(.817,'rgba(255,255,255,.096)');gr.addColorStop(1,'rgba(255,255,255,0)')
 g.fillStyle=gr;g.fillRect(0,0,96,96);return new T.CanvasTexture(c)
}
type Bulb=T.Mesh<T.PlaneGeometry,T.MeshBasicMaterial>
export class PinMachine{
 private node=new T.Group()
 private maps:T.Texture[]=[]
 dispose(){for(const t of this.maps)t.dispose();this.maps.length=0}
 private bats:T.Mesh[]=[]
 private spinners:T.Mesh[]=[]
 private orbs:ReturnType<typeof chromeBall>[]=[]
 private shadows:Bulb[]=[]
 private bulbs:Bulb[]=[]
 private lights:Bulb[]=[]
 private lastShot:Bulb
 private trim:Bulb[]=[]
 private stars:Bulb[]=[]
 private lever:T.Mesh
 private target=new T.Vector3()
 private eye=new T.Vector3()
 constructor(d:Display,spot=machineSpot){
  const art=pinPrint(),glare=soft()
  this.maps.push(art,glare)
  const root=this.node
  root.position.set(spot.x,spot.y+1.176,spot.z)
  root.rotation.set(.101,Math.PI,0,'YXZ');root.scale.setScalar(unit*(spot===machineSpot?1:.906))
  const felt=new T.Mesh(new T.PlaneGeometry(600,1000),new T.MeshBasicMaterial({map:art,side:T.DoubleSide}))
  felt.rotation.x=-Math.PI/2
  root.add(felt,d.model(housing(),true),d.model(mechanism(),true))
  const shine=(x:number,y:number,size:number,c:number,h=3,shadow=false)=>{
   const mat=new T.MeshBasicMaterial({color:c,map:glare,transparent:true,opacity:.65,depthWrite:false,
    blending:shadow?T.NormalBlending:T.AdditiveBlending})
   const b=new T.Mesh(new T.PlaneGeometry(size,size),mat)
   b.position.set(x-300,h,y-500);b.rotation.x=-Math.PI/2
   root.add(b);return b
  }
  for(const s of sides){
   const b=d.model(flipper(-s),true)
   b.position.set(centre+s*hinge-300,0,hingeY-500)
   root.add(b);this.bats.push(b)
  }
  for(const p of tuners){
   const a=new Batch()
   a.box(0,0,0,43,14,3,0xff692c,S.neon)
   a.box(0,0,0,42,5,5,gold,S.railSteel)
   const spinner=d.model(a,true)
   spinner.position.set(p.x-300,24,p.y-500)
   root.add(spinner);this.spinners.push(spinner)
  }
  for(let i=0;i<3;i++){
   const ball=chromeBall(art)
   root.add(ball);this.orbs.push(ball)
   this.shadows.push(shine(0,0,61,0x000000,4,true))
  }
  for(const [i,p] of bumpers.entries())this.bulbs.push(shine(p.x,p.y,153,tones[i],56))
  for(const p of rollover)this.lights.push(shine(p.x,p.y,89,0xffc442))
  for(const p of rails.filter(r=>r.kind==='target'))this.trim.push(shine(p.x,(p.y+p.y2)/2,84,0x3cefd0,33))
  for(let i=0;i<5;i++)this.stars.push(shine(centre+32*(i-2),756,49,0xff8230,2))
  this.lastShot=shine(scoop.x,scoop.y,113,0x38fbcc,5)
  const lever=new Batch()
  lever.tube([0,0,0],[0,0,162],6,steel,S.railSteel,11)
  lever.tube([0,0,-8],[0,0,14],14.74,red,S.enamel,14)
  lever.oval(0,0,169,23,23,21,gold,S.railSteel,12,7)
  this.lever=d.model(lever,true);root.add(this.lever)
  root.updateMatrixWorld(true)
  d.scene.add(root)
 }
 step(d:Display,game:PinTable|undefined,clock:number){
  const {node}=this
  node.visible=!!game||dist2(d.camera.position,machineSpot)<67**2
  if(!node.visible)return
  for(const [j,o] of this.orbs.entries()){
   const a=game?.orbs[j]??(!game&&j===0?{x:shooter,y:atRest,roll:0}:undefined)
   const shadow=this.shadows[j]
   o.visible=shadow.visible=!!a
   if(a){
    o.position.set(a.x-300,radius+1.4,a.y-500)
    shadow.position.set(a.x-298,4,a.y-496)
    o.material.uniforms.at.value.set(a.x/600,1-a.y/1000)
    o.material.uniforms.t.value=a.roll
   }
  }
  this.lever.position.set(shooter-300,14,atRest+radius+9-500+(game?.charge??0)*54.81)
  for(let j=0;j<2;j++){
   this.bats[j].rotation.y=sides[j]*(game?.bats[j]??.482)
   this.spinners[j].rotation.x=game?.spins[j]??1.144
  }
  for(const [i,m] of this.bulbs.entries())m.material.opacity=game?.flares[i]?game.flares[i]*5.941:.086+.077*cos(clock*6+i)
  for(const [i,m] of this.lights.entries())m.material.opacity=game?(game.lights>>i&1?.731:0):.386+.386*sin(clock*5.458+i)
  for(const [i,m] of this.trim.entries())m.material.opacity=game?(game.targets>>i&1?.851:0):.281
  for(const [i,m] of this.stars.entries())m.material.opacity=game?(game.level-1===i?.897:.032):.386+.386*sin(clock*7.244+i)
  this.lastShot.material.opacity=game?.lock||game?.multiball?(.793+.278*sin(clock*16.51)):.074
 }

 frame(d:Display,t:PinTable,shake:boolean){
  const cam=d.camera,aspect=cam.aspect,wide=t.view===1
  const phone=aspect<.85
  const q=shake?t.shake:0
  const h=wide?1367:1696,z=wide?923:446
  const center=wide?-44:41
  this.node.localToWorld(this.eye.set(-31+7*q*sin(t.clock*67),h+5*q,z))
  this.node.localToWorld(this.target.set(-28+(phone?16:0),0,center))
  d.scene.worldToLocal(this.eye);d.scene.worldToLocal(this.target)
  cam.position.copy(this.eye)
  cam.fov=2*Math.atan(Math.max(wide?.382:phone?.451:.301,(wide?.283:.236)/aspect))*180/Math.PI
  cam.lookAt(this.target);cam.updateProjectionMatrix();cam.updateMatrixWorld()
 }
}
