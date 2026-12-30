import * as T from 'three'
import {Batch,V,add,between} from '../geometry'
import {sin,cos,abs,clamp,smooth,lerp,TAU} from '../math'
import {Lettering} from './wordmarks'
import {Optics,vec} from './optics'
import {K} from './lacquer'
import {MultiDisplay} from './multiDisplay'
import {Carrier} from './carrier'
import {CarPosture} from './superSport'
import {pipe,sculpt,pi,bezier,smoothChain,changeY} from './loft'
import {GroundContacts} from './contacts'
import {StreetLights} from './lights'
const dark=0x081422,smoke=0x172942,steel=0xb7c8cf,snow=0xf4f3eb,water=0x0ef7ef,
 gold=0xd7893f,teak=0xa96a3e,copper=0x7e3422,leather=0x904225,velvet=0x491e15,ash=0x232328

// 11.5 m sport launch. Forefoot, two chines and spray rails share the
// hull stations, so the bow can pitch out of the water without pinholes.
const bow=-5.953,stern=4.966
function radius(z:number){
 const tip=clamp((z-bow)/4.264)
 return .019+1.736*(1.-(1.-tip)**2.857)**.678-.167*smooth(1.274,5,z)
}
function height(z:number){return 1.256+.11*smooth(-1.628,bow,z)-.112*smooth(-.476,-3.253,z)+.152*smooth(4.32,1.669,z)-.326*smooth(3.62,5.127,z)}
function rim(side:number,z:number,t:number):V{
 const w=radius(z),front=smooth(.161,bow,z)
 const rise=height(z)
 const edge=.933+.051*sin(pi*t)
 return [side*w*edge,lerp(.171+front*.41,rise,t),z]
}
function hull(b:Batch,g:Batch){
 const z=(u:number)=>lerp(bow,stern,u)
 const stations=81
 for(const s of [-1,1]){
  const panel=(u:number,v:number)=>rim(s,z(u),v)
  sculpt(b,panel,stations,8,snow,K.coat,s<0)
  const chine=(u:number,v:number):V=>{
   const x=z(u),a=panel(u,0)
   const y=lerp(-.637,.502,smooth(-3.041,bow,x))
   return [a[0]*v,lerp(y,a[1],v**1.781),x+.166*(1-v)*smooth(-3.187,bow,x)]
  }
  sculpt(b,chine,stations,9,0x092232,K.gloss,s>0)
  for(const v of [.412,.712,.94])pipe(b,t=>chine(t,v),stations,.027,steel,K.silver)
  for(const [t,r,c,m] of [[.062,.051,dark,K.black],[.118,.022,steel,K.silver],[.265,.012,water,K.driving],
   [.892,.022,steel,K.silver],[.927,.032,dark,K.rubber],[.962,.017,water,K.driving],[1,.077,snow,K.ceramic]]){
   pipe(b,u=>panel(u,t),stations,r,c,m,9)
  }
  // Wrap-around port lights with a polished rim and graphite sockets.
  const stripe=(u:number,v:number):V=>{
   const zz=lerp(-3.416,3.701,u)
   const center=.51+.092*sin(u*pi)+.072*smooth(.72,1,u)
   const w=.119*Math.pow(Math.max(0,sin(pi*u)),.206)
   const p=rim(s,zz,center+w*(2*v-1))
   p[0]+=.029*s
   return p
  }
  sculpt(b,stripe,44,6,0x263c54,K.gloss,s<0)
  for(const v of [0,1])pipe(b,t=>stripe(t,v),46,.013,steel,K.silver)
  for(const u of [.12,.343,.69,.837])pipe(b,t=>stripe(u,t),9,.018,dark,K.black)
  // Broadwalk, timber footboard and gunwale.
  const inner=(zz:number,v:number):V=>[s*radius(zz)*(.813+.134*v),height(zz)-.143+.141*v,zz]
  sculpt(b,(u,v)=>inner(z(u),v),stations,4,teak,K.leather,s>0)
  for(let j=0;j<4;j++)pipe(b,u=>inner(z(u),j/4),stations,.0075,dark,K.black,4)
  sculpt(b,(u,v):V=>between(inner(z(u),0),[s*radius(z(u))*.746,.577,z(u)],v),stations,3,snow,K.ceramic,s>0)
  for(const v of [.279,.707]){
   const rail=(t:number)=>changeY(inner(lerp(-5.474,-1.336,t),.76),v*.359+.103)
   pipe(b,rail,43,.024,steel,K.silver,10)
   if(v>.6)for(let j=0;j<6;j++){
    const p=rail(j*.2)
    b.tube(changeY(p,-.36),p,.021,steel,K.silver,9)
    b.cyl(p[0],p[1]-.336,p[2],.042,.128,dark,K.rubber,10)
   }
  }
  for(const zz of [-3.467,.468,3.521]){
   const p=changeY(inner(zz,.65),.115)
   b.oval(...p,.08,.052,.166,steel,K.silver,12,8)
   b.tube(changeY(p,.034),changeY(p,.082),.025,steel,K.silver,8)
   b.beam(add(p,[0,.088,-.151]),add(p,[0,.088,.151]),.033,steel,K.silver)
  }
  b.box(s*1.591,1.041,2.354,.083,.072,.262,s<0?0xff3417:0x35ff82,K.driving)
 }
 for(const zz of [bow,stern]){
  const edge=rim(1,zz,0),cap=rim(1,zz,1)
  b.quad([-edge[0],edge[1],zz],edge,cap,[-cap[0],cap[1],zz],snow,K.coat)
  b.tri([-edge[0],edge[1],zz],[0,-.62,zz],edge,dark,K.gloss)
 }
 const fore=(u:number,t:number):V=>{
  const zz=lerp(bow,-1.495,t),k=2*u-1
  return [k*radius(zz)*.842,height(zz)-.154+.224*(1-k*k),zz]
 }
 sculpt(b,fore,27,33,snow,K.ceramic,true)
 for(const u of [.12,.152,.848,.88])pipe(b,v=>fore(u,v),43,.011,steel,K.silver)
 for(const s of [-1,1]){
  const pad=(u:number,t:number):V=>{
   const z=lerp(-4.369,-2.316,t),a=(u*.69+.014)*s
   return [a*.824*radius(z),height(z)+.115-.194*a*a+.063*sin(u*pi),z]
  }
  sculpt(b,pad,14,17,leather,K.leather,s>0)
  for(let j=1;j<8;j++)pipe(b,t=>pad(j/8,t),17,.0049,velvet,K.leather)
  for(const u of [0,1])pipe(b,t=>pad(u,t),17,.018,0xe6b485,K.leather)
  for(const t of [0,1])pipe(b,u=>pad(u,t),14,.013,0xe6b485,K.leather)
 }
 b.box(0,.526,1.643,2.464,.122,6.423,smoke,K.black)
 for(let j=-11;j<=11;j++)b.box(j*.102,.596,1.649,.097,.019,6.41,j%3?teak:0x995336,K.leather)
}
function bucket(b:Batch,x:number,y:number,z:number,w=.622){
 b.cyl(x,y-.272,z,.143,1.076,steel,K.alloy,14)
 b.cyl(x,y-.711,z,.212,.048,dark,K.gloss,14)
 b.box(x,y,z,w,.146,.623,velvet,K.leather)
 b.oval(x,y+.068,z,w*.51,.046,.337,leather,K.leather,24,9)
 const shell=(u:number,v:number):V=>{
  const a=(u-.5)*2.643
  const k=sin(a)
  return [x+w*.55*k,y+v*(.768-.367*k*k),z+.27*cos(a)+.096*v-.036]
 }
 sculpt(b,shell,22,7,leather,K.leather)
 pipe(b,t=>shell(t,1),23,.031,0xe6ba96,K.leather)
 for(let i=1;i<13;i++)pipe(b,v=>shell(i/13,v),8,.007,copper,K.leather)
 for(const u of [0,1])pipe(b,t=>shell(u,t),7,.027,velvet,K.leather)
 b.oval(x,y+.737,z+.328,.221,.139,.102,velvet,K.leather,20,10)
}
function instruments(b:Batch,g:Batch,w:Lettering){
 const window=(u:number,t:number):V=>{
  const k=2*u-1
  return [k*lerp(1.32,1.147,t),1.237+t*1.43-.047*k*k,-2.042+.834*t+.347*k*k]
 }
 sculpt(g,window,38,12,0x172c39,K.glass)
 for(const t of [0,1])pipe(b,u=>window(u,t),43,.04,steel,K.silver)
 for(const u of [0,.5,1])pipe(b,t=>window(u,t),14,.036,dark,K.black)
 for(const s of [-1,1]){
  const a=window(s>0?1:0,0),e=window(s>0?1:0,1)
  const base=add(a,[0,-.049,2.426])
  g.tri(a,e,base,0x488093,K.glass)
  b.beam(e,base,.065,snow,K.silver)
  b.beam(a,base,.048,steel,K.silver)
  const hand=smoothChain([add(base,[0,.118,.014]),[1.361*s,1.482,.851],[1.359*s,1.372,2.742],[1.293*s,1.166,3.738]])
  pipe(b,hand,26,.038,steel,K.silver)
  for(let j=0;j<4;j++)b.tube(hand(j/3),changeY(hand(j/3),-.38),.022,steel,K.silver,8)
  bucket(b,.527*s,1.324,-.423)
 }
 b.box(0,1.063,-1.728,2.516,1.03,.471,dark,K.gloss)
 b.place(0,.237,0,0,()=>{
 b.box(0,1.289,-1.452,2.429,.421,.431,leather,K.leather)
 b.box(0,1.414,-1.197,2.324,.197,.146,dark,K.black)
 b.box(0,1.486,-1.127,2.252,.017,.018,water,K.driving)
 for(const side of [-1,1])for(let i=0;i<12;i++){
  if(side===1&&i<=3||side===-1&&i===0)continue
  b.box((.128+i*.084)*side,1.388,-1.121,.073,.038,.022,i%4===1?0xff8533:0xb0f4ff,K.display)
 }
 b.panel(-.451,1.322,-1.116,.587,.098,pi,0xd0faff,K.label,w.map.get('MAKO  38'))
 for(const s of [-1,1]){
  b.cyl(.837+s*.04,1.23,-.817,.024,.239,steel,K.silver)
  b.oval(.837+s*.04,1.364,-.817,.035,.062,.043,dark,K.rubber)
 }
 b.box(.837,1.104,-.817,.263,.13,.426,smoke,K.gloss)
 b.tube([.527,1.325,-1.192],[.527,1.511,-.931],.077,dark,K.black,20)
 })
}
function aft(b:Batch,g:Batch,w:Lettering){
 // Swept arch supporting a radar, anchor lamp and edge illumination.
 for(const s of [-1,1]){
  const curve=(u:number,v=0):V=>{
   const r=smooth(.344,.99,u)
   return [s*(1.403-.189*u-1.214*(1-Math.cos(pi*.5*r))),1.073+1.812*(1.-(1-u)**2),2.557-1.144*u+.384*v]
  }
  sculpt(b,curve,29,4,dark,K.carbon,s>0)
  for(const u of [.014,1])pipe(b,t=>curve(t,u),44,u===1?.038:.041,snow,K.ceramic,9)
  pipe(b,t=>add(curve(t,.836),[s*.012,.016,.018]),34,.016,water,K.driving)
  pipe(b,bezier([s*1.133,2.532,2.198],[s*1.381,2.371,2.513],[s*1.401,1.318,3.473],[s*1.359,1.004,3.733]),24,.039,steel,K.silver,9)
  b.oval(1.447*s,.957,4.021,.054,.034,.18,steel,K.silver,10,8)
 }
 b.cyl(0,2.899,1.602,.132,.195,steel,K.silver)
 b.oval(0,3.064,1.601,.247,.104,.238,snow,K.ceramic,21,9)
 b.cyl(0,3.214,1.601,.016,.225,steel,K.silver)
 b.cyl(0,3.339,1.601,.036,.041,snow,K.driving)
 aftLounge(b)
 for(let i=-11;i<=11;i++)b.box(i*.118,.933,4.777,.114,.042,.414,teak,K.leather)
 b.box(0,.703,4.982,2.928,.42,.126,dark,K.carbon)
 b.box(0,.938,4.997,2.94,.068,.131,steel,K.silver)
 b.box(0,.89,5.05,2.886,.027,.025,water,K.driving)
 b.panel(0,.731,5.052,.88,.194,pi,snow,K.label,w.map.get('MAKO  38'))
 for(const s of [-1,1])b.box(1.349*s,.715,5.061,.179,.076,.031,0xff2812,K.tail)
}
// Marine vinyl wraps over a broad cushion. The outer roll, narrow welt
// and stitched panel meet at concentric seams, not a row of separate ribs.
function cushion(b:Batch,x:number,y:number,z:number,width:number,depth:number,back:boolean,colour:number){
 const place=(u:number,v:number,lift:number):V=>back
  ?[x+u,y+v,z-lift+v*.117]
  :[x+u,y+lift,z+v]
 const arc=(a:number,v:number,trim:number,lift:number):V=>{
  const radius=.073-trim,angle=(a+v)*pi/2
  const u=(a<2?1:-1)*(width*.5-.073),d=(a===0||a===3?1:-1)*(depth*.5-.073)
  return place(u+sin(angle)*radius,d+cos(angle)*radius,lift)
 }
 // Short edges of a rounded rectangle use five segments each. Connect
 // the tangency points with one straight seam along each long edge.
 const n=24,loop=(i:number,r:number,h:number)=>{
  const k=(i+n)%n
  const quadrant=Math.floor(k/6),f=(k%6)/5
  return arc(quadrant,f,r,h)
 }
 const band=(r:number,h:number,R:number,H:number,c:number)=>{
  for(let i=0;i<n;i++)
   b.quad(loop(i,r,h),loop(i+1,r,h),loop(i+1,R,H),loop(i,R,H),c,K.leather)
 }
 band(.026,-.009,.006,.007,velvet)
 band(.006,.007,0,.029,copper)
 band(0,.029,.001,.073,copper)
 band(.001,.073,.005,.092,0x995332)
 band(.005,.092,.013,.106,colour)
 band(.013,.106,.026,.114,colour)
 band(.026,.114,.045,.119,colour)
 band(.045,.119,.049,.117,0x743f27)
 band(.049,.117,.055,.12,colour)
 for(let i=0;i<n;i++){
  b.tri(loop(i,.055,.12),loop(i+1,.055,.12),place(0,0,.129),colour,K.leather)
  b.tri(loop(i+1,.026,-.009),loop(i,.026,-.009),place(0,0,-.009),velvet,K.leather)
  b.tube(loop(i,.009,.102),loop(i+1,.009,.102),.0048,0xf0cca4,K.leather,5,.0048,false)
 }
}
export function aftLounge(b:Batch){
 const ochre=0xad6944
 b.box(0,.897,2.053,2.191,.523,.813,velvet,K.leather)
 b.box(0,1.113,2.053,2.212,.059,.824,0x592e22,K.leather)
 b.box(0,1.481,2.502,2.143,.552,.097,smoke,K.black)
 for(let i=-1;i<=1;i++){
  cushion(b,i*.721,1.153,1.975,.705,.681,false,ochre)
  cushion(b,i*.721,1.525,2.47,.705,.627,true,i?ochre:0xb2734c)
 }
 // Two leaves either side of the centre hatch leave a shallow drain
 // channel between the pads, and keep the outer gunwale free.
 b.box(0,.949,3.623,2.728,.547,1.994,snow,K.ceramic)
 b.box(0,1.213,3.623,2.602,.044,1.966,smoke,K.rubber)
 for(const s of [-1,1]){
  for(const aft of [-1,1])cushion(b,s*.642,1.232,3.622+aft*.483,1.262,.944,false,0xbb7952)
  b.cyl(1.317*s,1.227,2.698,.043,.029,steel,K.silver,16)
  b.cyl(1.317*s,1.244,2.698,.034,.01,dark,K.rubber,16)
 }
}

function power(b:Batch){
 for(const filled of [0,1]){
  const side=filled?1:-1
  b.place(.843*side,0,5.45,0,()=>{
   b.box(0,.281,-.112,.385,.394,.894,steel,K.alloy)
   const shell=(t:number,h:number):V=>{
    const a=TAU*t,r=.324+.041*sin(pi*h)-.054*smooth(.82,1,h)
    const sign=(v:number)=>Math.sign(v)*abs(v)**.528
    return [r*sign(sin(a)),.336+h*1.04,r*sign(cos(a))*1.251-.04*h]
   }
   sculpt(b,shell,38,18,0x20252e,K.gloss)
   b.oval(0,1.364,-.036,.308,.064,.356,dark,K.carbon,26,8)
   pipe(b,u=>shell(u,.707),42,.019,snow,K.silver)
   pipe(b,u=>shell(u,.766),42,.012,water,K.driving)
   for(let j=0;j<6;j++)pipe(b,t=>add(shell(.078*(2*t-1),.307+.048*j),[0,0,.014]),12,.016,0x090b11,K.mesh)
   b.tube([0,.517,0],[0,-.598,.211],.242,dark,K.gloss,18,.111)
   b.beam([-.24,.08,-.131],[.24,.08,-.131],.032,steel,K.silver,.44)
  })
 }
}
export class Mako extends Carrier{
 private engines=new T.Group()
 private waterline=vec()
 constructor(d:Optics,w:Lettering,id:number,c:number,finish=0){
  super(d,id,c,finish)
  const b=new Batch(),g=new Batch()
  this.seatPose.set(.527,1.168,-.437)
  this.eye.set(.527,2.153,-.477)
  this.control.position.set(.527,1.747,-.994)
  this.control.rotation.x=-.27
  this.gauge=new MultiDisplay(d,this.group,'boat',.454)
  this.gauge.screen.position.set(.138,1.687,-1.093)
  this.gauge.screen.rotation.set(-.146,.124,0)
  this.chassis.add(this.gauge.screen)
  this.gauge.screen.visible=false
  const hub=new Batch()
  hub.ring([0,0,0],.175,.021,dark,K.rubber,36,true)
  hub.tube([0,0,-.085],[0,0,.034],.054,steel,K.alloy,16)
  for(let i=0;i<3;i++){
   const a=i*TAU/3+.526
   hub.beam([0,0,0],[.17*cos(a),.17*sin(a),0],.031,steel,K.silver)
  }
  this.control.add(hub.mesh(this.paintwork.enamel,true))
  hull(b,g);instruments(b,g,w);aft(b,g,w)
  const drives=new Batch();power(drives)
  const motors=drives.mesh(this.paintwork.enamel,true)
  this.engines.position.set(0,.36,5.103)
  motors.position.copy(this.engines.position).multiplyScalar(-1)
  this.engines.add(motors);this.chassis.add(this.engines)
  this.attach(b,g)
 }
 override pose(p:CarPosture){
  super.pose(p)
  this.chassis.rotation.x*=.627
  this.engines.rotation.y=-.293*p.steering
 }
 override cockpit(cam:T.PerspectiveCamera,pan=0,elevation=-.066){
  super.cockpit(cam,pan,elevation-.031-this.chassis.rotation.x*.79)
 }
 override floor(_g:GroundContacts,lighting?:StreetLights){
  if(!lighting)return
  this.chassis.updateWorldMatrix(true,false)
  for(const side of [-1,1]){
   const p=this.waterline.set(side*1.476,.372,2.96).applyMatrix4(this.chassis.matrixWorld)
   lighting.moving.push({x:p.x,y:p.y,z:p.z,c:water,power:.864,r:5.41})
  }
 }
}
