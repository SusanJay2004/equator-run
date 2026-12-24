import * as T from 'three'
import {Batch,V,add,between} from '../geometry'
import {sin,cos,lerp,abs,TAU,smooth} from '../math'
import {Carrier} from './carrier'
import {Lettering} from './wordmarks'
import {K} from './lacquer'
import {Optics} from './optics'
import {sculpt,pipe,bezier,smoothChain,pi} from './loft'
import type {CarPosture} from './superSport'
import type {GroundContacts} from './contacts'
import type {StreetLights} from './lights'
import {MultiDisplay} from './multiDisplay'

const dark=0x0e1622,jet=0x101722,leather=0x262a33,titanium=0x7b8a99,alloy=0xc4c5c9,
 ivory=0xf6ede5,mark=0xef4814,hot=0xff4117,aqua=0x41ebf7,amber=0xffad42
const power=(x:number,n:number)=>Math.sign(x)*abs(x)**n

// Lofted egg canopy perforated for the four doors. Its upper shoulder
// sweeps over the turboshaft nacelles into the tail fairing.
function bubble(a:number,t:number,d=0):V{
 const h=pi*(t-.5)
 const r=power(cos(h),.769),height=power(sin(h),.846)
 const forward=smooth(-.179,.786,cos(a))
 const taper=1.-.134*smooth(.13,1,height)
 const k=power(cos(a),.747)
 const x=power(sin(a),.753)*r*(1.084*taper+d)
 const y=1.516+height*(1.067+d)+.184*smooth(1.17,2.68,abs(a))
 const z=-.714-k*r*(lerp(2.719,2.453,forward)+d)+.189*height+.265*height*height*forward
 return [x,y,z]
}
const rear=2.238
function fairing(b:Batch,g:Batch,w:Lettering){
 for(const s of [-1,1]){
  const skin=(a:number,d:number,t0:number,t1:number,coat:number|undefined,c:number,ink:Batch=b)=>{
   const sample=(u:number,v:number)=>bubble(lerp(a,d,u)*s,lerp(t0,t1,v))
   sculpt(ink,sample,Math.ceil((d-a)*29),Math.ceil(3+(t1-t0)*25),c,coat??K.gloss,s>0)
  }
  skin(0,pi,.001,.229,K.carbon,jet)
  skin(0,pi,.229,.363,K.coat,ivory)
  skin(0,rear,.363,.757,K.glass,0x303f5c,g)
  skin(rear,pi,.363,.757,K.coat,ivory)
  skin(0,pi,.757,.879,K.gloss,dark)
  skin(0,pi,.879,.999,K.carbon,dark)
  for(const [t,r,c,m] of [[.21,.016,titanium,K.alloy],[.239,.018,mark,K.gloss],[.277,.013,jet,K.gloss],
   [.343,.028,dark,K.black],[.356,.014,aqua,K.driving],[.367,.035,jet,K.gloss],[.749,.044,dark,K.black],[.767,.018,ivory,K.coat]]){
   pipe(b,u=>bubble(s*pi*u,t,.005),87,r,c,m)
  }
  const rib=(a:number,t:number)=>bubble(s*(a+(a>.6?.049:0)*(t-.553)),t,.009)
  for(const [a,r] of [[0,.032],[.931,.046],[1.451,.049],[1.51,.037],[2.208,.053],[2.246,.032]]){
   if(s===-1&&!a)continue
   pipe(b,u=>rib(a,lerp(.349,.763,u)),26,r,dark,K.black,9)
   if(a>.1){
    pipe(b,u=>rib(a,lerp(.236,.345,u)),13,.007,dark,K.black)
    pipe(b,u=>rib(a,lerp(.387,.736,u)),24,r*.877,titanium,K.alloy)
   }
  }
  for(const a of [1.346,1.661,2.014]){
   pipe(b,u=>bubble((a+u*.065)*s,.324,.026),6,.017,alloy,K.silver,8)
   b.oval(...bubble(s*a,.325,.033),.021,.022,.026,dark,K.gloss)
  }
  const chevron=(u:number,v:number)=>bubble(s*(2.288+.81*u),.373+.329*u+(.123-.082*u)*v,.024)
  sculpt(b,chevron,28,4,mark,K.gloss,s>0)
  for(const v of [0,1])pipe(b,u=>chevron(u,v),33,.009,ivory,K.silver)
  const lamp=add(bubble(s*.495,.302),[.023*s,0,-.017])
  b.oval(...lamp,.193,.081,.081,dark,K.gloss,21,11)
  b.oval(...add(lamp,[.01*s,.003,-.053]),.152,.041,.052,ivory,K.head,18,9)
  const fin=bubble(s*1.666,.318,.084)
  b.oval(...fin,.163,.059,.372,dark,K.carbon,23,9)
  b.oval(...add(fin,[s*.129,.013,-.126]),.047,.026,.172,s===1?0x1eff71:0xff2826,K.driving)
  b.panel(s*1.052,1.003,-.343,1.216,.177,s*pi*.5,jet,K.label,w.map.get('SWIFT  H6'))
 }
 b.oval(0,.582,-2.397,.221,.236,.232,dark,K.black,24,15)
 b.tube([0,.549,-2.47],[0,.516,-2.676],.117,titanium,K.alloy,22)
 b.oval(0,.516,-2.672,.085,.089,.066,0x254d67,K.gloss,24,9)
 for(const s of [-1,1]){
  const p:V=[.112*s,.683,-2.925]
  b.tube(p,add(p,[.17*s,.164,-.672]),.022,titanium,K.silver,9,.009)
 }
}

function interior(b:Batch,w:Lettering){
 b.oval(0,.716,-.693,.886,.163,1.967,dark,K.rubber,38,15)
 b.box(0,.826,-.387,1.613,.11,2.477,jet,K.rubber)
 b.oval(0,1.691,1.134,.824,.821,.176,dark,K.leather,29,14)
 const seat=(x:number,z:number,width:number)=>{
  b.box(x,.906,z,width*.838,.211,.431,titanium,K.alloy)
  b.box(x,1.027,z,width,.125,.466,dark,K.leather)
  b.oval(x,1.064,z,width*.513,.083,.274,leather,K.leather,21,8)
  b.oval(x,1.441,z+.203,width*.53,.45,.132,jet,K.carbon,19,16)
  b.oval(x,1.449,z+.144,width*.451,.383,.102,leather,K.leather,19,12)
  for(const s of [-1,1]){
   b.oval(x+s*width*.413,1.384,z+.118,.056,.324,.096,leather,K.leather,12,11)
   b.oval(x+s*width*.399,1.123,z,.057,.059,.242,jet,K.carbon,12,7)
   b.cyl(x+.097*s,1.874,z+.23,.018,.238,alloy,K.alloy)
  }
  b.oval(x,1.945,z+.205,.171,.139,.095,leather,K.leather,19,12)
  b.box(x,1.821,z+.309,.201,.024,.021,mark,K.gloss)
 }
 for(const s of [-1,1])seat(s*.443,-1.472,.574)
 for(let i=-1;i<=1;i++)seat(.569*i,.129,.509)
 // Shallow dashboard. Lower panes remain open for vertical approaches.
 b.box(0,.991,-2.032,.234,.51,.68,jet,K.carbon)
 b.place(0,.036,-.314,0,()=>{
 b.oval(0,1.261,-2.337,.741,.242,.214,jet,K.carbon,27,10)
 b.box(0,1.253,-2.159,1.227,.317,.176,leather,K.carbon)
 b.box(0,1.262,-2.067,1.189,.276,.04,dark,K.gloss)
 b.box(0,1.415,-2.171,1.242,.036,.322,dark,K.leather)
 b.box(0,1.421,-2.007,1.184,.008,.017,aqua,K.display)
 for(let j=0;j<6;j++){
  for(let i=0;i<3;i++){
   const x=-.537+.07*j,y=1.18+.059*i
   b.box(x,y,-2.034,.054,.043,.046,jet,K.black)
   b.box(x,y,-2.009,.037,.014,.012,(i+j)%5===0?amber:i===1?aqua:ivory,K.display)
  }
 }
 b.panel(-.366,1.368,-2.043,.396,.048,pi,ivory,K.label,w.map.get('SWIFT  H6'))
 for(const s of [-1,1]){
  b.oval(.673*s,1.248,-2.158,.104,.159,.127,jet,K.gloss)
  b.tube([.643*s,1.255,-2.15],[.643*s,1.25,-1.997],.072,alloy,K.alloy,18)
  b.tube([.643*s,1.25,-1.997],[.643*s,1.25,-1.989],.063,dark,K.mesh,18)
  b.beam([.139*s,1.276,-2.1],[.139*s,.93,-1.624],.045,leather,K.leather)
  b.oval(s*.08,1.021,-1.585,.043,.302,.047,jet,K.carbon,16,11)
 }
 })
 b.oval(0,2.421,-.675,.715,.119,1.204,leather,K.rubber,20,8)
 b.box(0,2.308,-1.412,.286,.094,.627,dark,K.gloss)
 for(let i=0;i<8;i++)for(const s of [-1,1])b.box(.073*s,2.252,-1.181-i*.061,.083,.023,.036,i===5?hot:i%3?ivory:aqua,K.display)
}
function skid(b:Batch){
 for(const s of [-1,1]){
  const guide=smoothChain([[.996*s,.262,-2.561],[1.021*s,.087,-2.19],[1.023*s,.068,-1.395],[1.023*s,.066,.959],[1.023*s,.073,1.503]])
  pipe(b,guide,38,.064,dark,K.carbon,12,true)
  for(const j of [0,.048,.92])pipe(b,t=>guide(j+.03*t),4,.0654,mark,K.gloss,13)
  for(const u of [.446,.768]){
   const o=guide(u)
   const a=add(o,[-.755*s,.534,-.132]),c=add(o,[.007*s,.488,-.126])
   pipe(b,bezier(o,c,a,a),18,.058,jet,K.gloss,10)
   const step=add(o,[.117*s,.188,-.044])
   b.tube(o,step,.032,titanium,K.alloy)
   b.box(o[0],.088,o[2],.167,.09,.263,titanium,K.alloy)
  }
  b.box(1.146*s,.262,-.485,.166,.047,2.272,dark,K.black)
  b.box(1.227*s,.26,-.485,.011,.019,2.164,aqua,K.display)
  for(let j=-16;j<=16;j++)b.box(1.153*s,.291,-.482+.067*j,.133,.014,.036,titanium,K.alloy)
 }
}
function intakes(b:Batch){
 b.oval(0,2.437,.024,.926,.443,1.814,ivory,K.coat,48,21)
 b.oval(0,2.723,-.084,.466,.332,.991,jet,K.carbon,32,17)
 for(const s of [-1,1]){
  const x=.621*s
  b.oval(x,2.473,.142,.411,.384,1.161,jet,K.gloss,32,18)
  const start:V=[x,2.479,-.745],end:V=[x,2.53,.862]
  b.tube(start,end,.312,ivory,K.coat,32,.263)
  const face=(t:number,r:number,z=0):V=>add(start,[r*cos(t*TAU),r*sin(t*TAU),z+.067*sin(t*TAU)])
  pipe(b,t=>face(t,.289,-.109),44,.039,titanium,K.alloy,10)
  pipe(b,t=>face(t,.292,-.151),41,.012,aqua,K.driving,8)
  sculpt(b,(u,v)=>face(u,.287*v,-.102),39,6,dark,K.mesh)
  for(let i=0;i<8;i++)b.tube(face(i/8,.035,-.124),face((i+.518)/8,.271,-.124),.009,leather,K.alloy,6)
  b.oval(x,2.477,-.859,.083,.079,.118,alloy,K.silver)
  const axis:V=[x*1.157,2.582,1.386]
  b.tube(end,axis,.238,titanium,K.alloy,34,.207)
  b.tube(axis,add(axis,[0,0,.012]),.191,0x040508,K.liner,36,.189)
  for(let j=0;j<4;j++){
   const p=between(end,axis,.755+.052*j)
   b.tube(p,add(p,[0,0,.014]),.224,j%2?jet:titanium,K.silver,25,.224)
  }
  for(let j=0;j<7;j++){
   const z=.276+j*.078
   b.tube([s*.992,2.327,z],[s*1.011,2.581,z+.12],.017,jet,K.black)
  }
 }
}
const pivot:V=[0,2.268,6.024]
function fanPoint(x:number,y:number,z:number):V{
 return add(pivot,[.978*x+.207*y,.978*y-.207*x,z])
}
function duct(b:Batch,f:Batch){
 // Hollow circular duct tilted inward; the fan rotates in its own local frame.
 const shell=(u:number,r:number,x:number)=>fanPoint(x,r*cos(u*TAU),r*sin(u*TAU))
 for(const s of [-1,1]){
  for(const [a,d,mat,c] of [[.52,.572,K.black,dark],[.572,.65,K.coat,ivory],[.65,.68,K.gloss,mark],[.68,.765,K.coat,ivory]]){
   sculpt(b,(u,v)=>shell(u,lerp(a,d,v),s*(.188-.111*smooth(.597,.8,lerp(a,d,v)))),64,5,c,mat,s<0)
  }
  pipe(b,u=>shell(u,.554,.193*s),71,.012,aqua,K.driving)
  for(const t of [.592,.692])pipe(b,u=>shell(u,t,s*(.189-.111*smooth(.597,.8,t))),71,.007,jet,K.black)
 }
 for(const r of [.518,.765])sculpt(b,(u,v)=>shell(u,r,(2*v-1)*(r>.6?.093:.191)),61,4,dark,K.carbon,r<.6)
 for(const u of [.043,.406,.718])b.beam(shell(u,.532,-.183),fanPoint(-.207,0,0),.036,jet,K.gloss)
 b.tube(fanPoint(-.214,0,0),fanPoint(.089,0,0),.112,alloy,K.alloy,25,.089)
 for(let j=0;j<11;j++){
  const blade=(u:number,v:number):V=>{
   const r=lerp(.082,.504,u)
   const a=(j+.397*v+.176*sin(pi*u))*TAU/11
   return [v*.062,r*cos(a),r*sin(a)]
  }
  sculpt(f,blade,11,3,titanium,K.alloy)
  pipe(f,u=>blade(u,.046),13,.008,dark,K.carbon)
 }
 f.oval(.041,0,0,.117,.113,.114,jet,K.gloss,20,13)
 f.oval(.154,0,0,.021,.046,.046,aqua,K.driving,17,11)
 // Hover fin and lower tail bumper.
 for(const s of [-1,1]){
  const foil=(u:number,v:number)=>{
   const y=s*(.614+.736*u)
   return fanPoint((.074-.031*u)*sin(v*pi),y,.164+u*.427+(.872-.538*u)*(v-.5))
  }
  for(const k of [-1,1]){
   const airfoil=(u:number,v:number):V=>{
    const p=foil(u,v)
    return add(p,[k*(.045+.023*sin(pi*v)),0,0])
   }
   sculpt(b,airfoil,14,11,(u,v)=>u>.851?hot:u>.692?dark:ivory,K.gloss,s*k>0)
   pipe(b,t=>airfoil(t,.019),19,.027,jet,K.gloss)
   pipe(b,t=>airfoil(.942,t),13,.028,hot,K.driving)
  }
  pipe(b,u=>foil(u,.99),14,.042,ivory,K.coat)
 }
 const p=fanPoint(0,-1.29,.675)
 b.tube(p,add(p,[0,-.399,.404]),.037,jet,K.black,8,.016)
 b.oval(...fanPoint(0,1.361,.671),.077,.048,.082,hot,K.tail)
}
function boom(b:Batch,w:Lettering){
 const side=(u:number,v:number):V=>{
  const a=TAU*v,t=smooth(.05,.934,u),h=.198+.511*(1-u)**2.251
  return [(h*.805+.031)*power(cos(a),.79),1.786+.46*t+h*power(sin(a),.771),1.11+4.273*u]
 }
 sculpt(b,side,52,26,ivory,K.coat,true)
 for(const s of [-1,1]){
  const line=(u:number)=>add(side(u,s===1?0:.5),[s*.014,.063*(u-.546),0])
  pipe(b,line,54,.035,jet,K.gloss)
  pipe(b,line,54,.018,aqua,K.driving)
  const code=w.map.get('SG   2070')
  if(code)sculpt(b,(u,v)=>{
   const t=.633+s*(.5-u)*.278
   return add(side(t,(s>0?0:.5)-s*(.030+.116*(1-v))),[s*.013,0,0])
  },24,6,dark,K.label,s<0,code)
  const wing=(u:number,v:number):V=>[s*(.146+1.244*u),1.976+.087*u+.184*u**8+.081*sin(pi*v),4.173+.411*u+(.812-.447*u)*v]
  sculpt(b,wing,27,10,titanium,K.alloy,s>0)
  pipe(b,u=>wing(u,0),24,.031,jet,K.gloss)
  pipe(b,v=>wing(1,v),14,.031,s>0?0x33ff88:hot,K.driving)
 }
 for(const u of [.234,.674,.817,.928,.944,.979])pipe(b,v=>side(u,v),32,.016,u>.911?mark:jet,K.black,6)
}

function rotor(b:Batch,r:Batch){
 const z=-.208
 b.cyl(0,2.891,z,.336,.237,titanium,K.alloy,33,.301)
 b.cyl(0,3.046,z,.203,.237,dark,K.gloss,31,.143)
 b.cyl(0,3.17,z,.093,.244,alloy,K.silver,31)
 b.cyl(0,3.189,z,.264,.068,jet,K.carbon,27)
 b.cyl(0,3.222,z,.172,.049,alloy,K.silver,31)
 r.cyl(0,.006,0,.321,.154,jet,K.carbon,28)
 r.oval(0,.082,0,.365,.119,.359,ivory,K.coat,25,11)
 r.cyl(0,.204,0,.062,.039,hot,K.tail,18)
 for(let i=0;i<5;i++)r.place(0,0,0,TAU*i/5,()=>{
  r.tube([.127,.003,0],[.719,.022,0],.081,titanium,K.alloy,11,.065)
  r.beam([.212,-.179,-.071],[.477,-.002,.026],.044,alloy,K.silver)
  r.box(.524,.027,0,.23,.134,.174,jet,K.gloss)
  for(const k of [-1,1])r.cyl(.52+.052*k,.109,0,.034,.031,titanium,K.silver)
  const foil=(u:number,v:number):V=>[.599+4.894*u,.027+.043*u+.036*sin(v*pi),.176*v-.083+.464*smooth(.791,1,u)-.078*sin(pi*u)]
  sculpt(r,foil,43,7,(u,v)=>u>.972?hot:u>.91?ivory:jet,K.carbon)
  pipe(r,u=>foil(u,0),45,.019,jet,K.gloss)
  pipe(r,v=>foil(.977,v),8,.008,ivory,K.display)
 })
}
function yoke(hub:Batch,b:Batch){
 b.tube([.446,.896,-1.841],[.446,1.288,-1.946],.037,jet,K.black,15)
 b.oval(.446,.884,-1.841,.079,.073,.09,jet,K.leather,19,10)
 for(const s of [-1,1]){
  hub.beam([0,0,0],[s*.164,0,0],.036,titanium,K.alloy)
  hub.oval(s*.157,.029,0,.027,.085,.037,jet,K.rubber,18,11)
  hub.oval(s*.149,.109,.012,.014,.012,.018,hot,K.gloss)
 }
 hub.box(0,0,0,.117,.082,.086,dark,K.carbon)
 hub.box(0,0,.045,.097,.014,.013,aqua,K.display)
}

export class Falcon extends Carrier{
 private main=new T.Group()
 private torque=new T.Group()
 private running=false
 private blur=new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,forceSinglePass:true,
   vertexShader:`varying vec2 xy;
   void main(){
    xy=position.xz;
    gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
   }`,
   fragmentShader:`varying vec2 xy;
   void main(){
    float r=length(xy);
    float k=atan(xy.y,xy.x)+smoothstep(4.37,5.51,r)*.077;
    float arc=fract(k*.7957747+.017);
    float streak=1.-smoothstep(.01,.615,arc);
    float alpha=(.027+.172*streak)*smoothstep(.36,2.381,r)*(1.-smoothstep(5.361,5.522,r));
    vec3 blade=mix(vec3(.054,.058,.062),vec3(.916,.854,.761),smoothstep(5.026,5.051,r));
    blade=mix(blade,vec3(1.36,.182,.046),smoothstep(5.323,5.336,r));
    gl_FragColor=vec4(blade,alpha);
   }`
 })
 private disc=new T.Mesh(new T.PlaneGeometry(11.1,11.1).rotateX(-pi/2),this.blur)
 private awake?:T.ShaderMaterial
 constructor(d:Optics,w:Lettering,id:number,c:number,finish=0){
  super(d,id,c,finish)
  this.seatPose.set(.443,.782,-1.462)
  this.eye.set(.443,1.784,-1.483)
  this.control.position.set(.446,1.309,-1.945)
  this.bars=.156
  const b=new Batch(),g=new Batch(),fans=new Batch(),spokes=new Batch(),hub=new Batch()
  fairing(b,g,w);interior(b,w);skid(b);intakes(b);duct(b,fans);boom(b,w);rotor(b,spokes);yoke(hub,b)
  this.control.add(hub.mesh(this.paintwork.enamel,true))
  const fanAxis=new T.Group()
  fanAxis.position.set(...pivot)
  fanAxis.rotation.z=-.2089
  fanAxis.add(this.torque)
  this.torque.add(fans.mesh(this.paintwork.rolling,true))
  this.chassis.add(fanAxis,this.main)
  this.main.position.set(0,3.363,-.208)
  this.disc.visible=false
  this.disc.renderOrder=7
  this.disc.position.y=.067
  const {uniforms,vertexShader,fragmentShader}=this.paintwork.rolling
  const blades=this.awake=new T.ShaderMaterial({uniforms,vertexShader,fragmentShader,side:T.DoubleSide,defines:{ROTATING:1}})
  blades.transparent=true;blades.depthWrite=false;blades.forceSinglePass=true
  blades.fragmentShader=blades.fragmentShader.replace('w.y),visibility);','w.y),visibility*mix(1.,.262,smoothstep(.714,2.503,length(panel.xz))));')
  this.main.add(spokes.mesh(this.paintwork.rolling,true),this.disc)
  this.gauge=new MultiDisplay(d,this.group,'heli',.683)
  this.gauge.screen.position.set(.214,1.292,-2.345)
  this.chassis.add(this.gauge.screen)
  this.gauge.screen.visible=false
  this.attach(b,g)
 }
 override seat(...args:Parameters<Carrier['seat']>){
  if(!this.running)(this.main.children[0] as T.Mesh).material=this.awake!
  this.running=true
  super.seat(...args)
  this.main.rotation.y=this.d.time*34.157
  this.torque.rotation.x=this.d.time*151.35
  this.disc.visible=true
 }
 override pose(p:CarPosture){
  super.pose(p)
  this.control.rotation.z=-.193*p.steering
  this.control.rotation.x=(p.pitch||0)*.56
  this.chassis.position.y=Math.min(.274,abs(p.pitch||0)*.827+abs(p.roll||0)*.772)
 }
 override cockpit(cam:T.PerspectiveCamera,pan=0,elevation=-.066){
  super.cockpit(cam,pan,elevation-.097-this.chassis.rotation.x*.417)
 }
 override floor(g:GroundContacts,l?:StreetLights){
  const p=this.group.position
  if(!this.running)g.put(p.x,p.y,p.z,-this.group.rotation.y,1.676,2.338,.417)
  if(l){
   for(const s of [-1,1]){
    const a=this.group.rotation.y
    l.moving.push({x:p.x+s*1.16*cos(a),y:p.y+1.146,z:p.z-s*1.16*sin(a),power:.581,r:3.45,c:s>0?0x16ff86:hot})
   }
  }
 }
 override dispose(){this.blur.dispose();this.awake?.dispose();super.dispose()}
}
