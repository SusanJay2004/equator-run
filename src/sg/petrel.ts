import * as T from 'three'
import {Batch,type V,between} from '../geometry'
import {clamp,cos,lerp,sin,smooth,TAU} from '../math'
import type {CarPosture} from './superSport'
import type {Lettering} from './wordmarks'
import type {Optics} from './optics'
import {Carrier} from './carrier'
import {K} from './lacquer'
import {pipe,sculpt,smoothChain,pi} from './loft'

const enamel=0xe5eae6,blue=0x123d50,rust=0xf25626,night=0x111d24,slate=0x334855
const silver=0xb2bebd,white=0xf6f6ed,cold=0x5acdea,lemon=0xfbc05b
const skin=K.ceramic
const needle=(b:Batch,x:number,y:number,z:number,c:number,s:number)=>b.oval(x,y,z,.046,.039,.084,c,s,14,8)

// Radial sections are specified as station, half-breadth and keel depth.
// A flat sill continues under the lifted canopy; the inside of that arc
// remains open, so the pilot and the projecting HUD have room to move.
function fuselage(b:Batch,g:Batch){
 const keel=smoothChain([[-5.16,.018,.024],[-4.73,.186,.191],[-3.92,.39,.348],
  [-3.26,.51,.434],[-2.78,.593,.491],[-2.22,.653,.57],[-1.37,.699,.58],
  [-.78,.708,.61],[.15,.665,.577],[1.21,.575,.51],[2.69,.408,.389],
  [3.73,.273,.242],[4.42,.163,.126],[4.69,.018,.02]])
 const sill=(t:number)=>lerp(1.261,1.69,smooth(.28,.993,t))+.175*smooth(0,.417,t)
 const cover=(t:number)=>smooth(.252,.391,t)*(1-smooth(.59,.727,t))
 const shell=(u:number,t:number,extra=0):V=>{
  const [z,w,h]=keel(t),a=pi*(1+u)
  return [(w+extra)*cos(a),sill(t)+(h+extra)*sin(a),z]
 }
 sculpt(b,(u,t)=>shell(u,t),32,87,(u,t)=>t<.124?slate:u>.17&&u<.83?enamel:blue,skin)
 // Top half, clipped at the canopy rails.
 const top=(u:number,t:number,extra=0):V=>{
  const [z,w,h]=keel(t),a=u*pi
  return [(w+extra)*cos(a),sill(t)+sin(a)*(h*(1-cover(t))+.064*cover(t)+extra),z]
 }
 for(const [a,d] of [[0,4/13],[8/13,1]]){
  sculpt(b,(u,t)=>top(u,lerp(a,d,t)),30,28,(u,v)=>v<.39&&a===0?slate:enamel,skin)
 }
 for(const s of [-1,1]){
  const edge=s>0?0:1
  sculpt(b,(u,t)=>shell(s>0?.952+u*.017:.031+u*.017,.068+.806*t,.007),2,58,rust,skin)
  sculpt(b,(u,t)=>shell(s>0?.926+u*.006:.068+u*.006,.127+.761*t,.007),1,58,white,skin)
  pipe(b,t=>top(edge,.266+.367*t,.006),36,.025,slate,K.silver,8)
  for(let i=0;i<16;i++){
   const t=.356+i*.014
   b.oval(...shell(s>0?.97:.03,t,.01),.007,.009,.009,silver,K.silver,6,4)
  }
  for(let i=0;i<4;i++){
   const t=.216+i*.018
   b.tube(shell(s>0?.786:.214,t),shell(s>0?.859:.141,t-.008),.012,night,K.liner,6)
  }
 }
 // Raised, teardrop-shaped transparency with a narrow forward bow,
 // two seals, a removable hood and a painted dorsal fillet.
 const canopy=(u:number,v:number,h=0):V=>{
  const a=u*pi,t=(4+4*v)/13,[z,w]=keel(t)
  const lift=.071+.786*Math.pow(Math.max(0,sin(v*pi)),.76)*(1.066-.27*v)
  return [cos(a)*(w+h),sill(t)+sin(a)*(lift+h),z]
 }
 sculpt(g,canopy,36,54,0x7bb0cc,K.glass)
 for(const t of [0,.195,.967,1]){
  pipe(b,u=>canopy(u,t,.008),36,t===0||t===1?.04:.018,night,K.rubber,8)
  pipe(b,u=>canopy(u,t,.024),36,.009,slate,K.silver,6)
 }
 for(const s of [0,1]){
  pipe(b,t=>canopy(s,t),34,.046,blue,skin,10)
  pipe(b,t=>canopy(s,t,.037),34,.012,silver,K.silver,8)
 }
 for(const t of [.121,.211,.284,.685,.839,.917]){
  pipe(b,u=>shell(u,t,.002),37,.0045,slate,K.silver,5)
  pipe(b,u=>top(u,t,.002),36,.0045,slate,K.silver,5)
 }
 b.tube([0,1.261,-5.136],[0,1.261,-5.636],.018,silver,K.silver,9,.006)
 b.tube([0,1.261,-5.264],[0,1.261,-5.39],.016,rust,skin,8,.011)
 b.oval(0,1.99,1.688,.147,.202,.544,blue,skin,20,10)
 needle(b,0,2.179,1.718,0xff4731,K.driving)
}

function nacelles(b:Batch){
 for(const s of [-1,1]){
  const body=smoothChain([[-.749,.268,.267],[-.715,.296,.305],[-.516,.32,.339],[.31,.361,.419],
   [1.68,.337,.385],[2.339,.285,.326],[2.67,.245,.241]])
  const nozzle=(u:number,t:number,k=0):V=>{
   const [z,w,h]=body(t),a=u*TAU
   return [s*(.669+.148*sin(t*pi)+w*cos(a)),1.425+.141*t+(h+k)*sin(a),z]
  }
  sculpt(b,nozzle,32,38,(u,t)=>t<.08?slate:t>.914?blue:enamel,skin,s<0)
  for(const t of [.077,.196,.54,.817,.914])pipe(b,u=>nozzle(u,t),32,.006,slate,K.alloy,6)
  const cx=s*.669
  for(const front of [true,false]){
   const face=front?-.752:2.672,cy=front?1.425:1.566,r=front?.256:.225
   const p=(a:number,k:number,d:number):V=>[cx+cos(a)*k,cy+sin(a)*k,face+d]
   pipe(b,t=>p(t*TAU,r,0),34,.023,front?silver:0x504f50,K.alloy,8)
   b.tube([cx,cy,face-.006],[cx,cy,face+.006],r-.019,0x0c1216,K.liner,32)
   for(let j=0;j<24;j++){
    const a=j*TAU/24,w=TAU/24,d=front?-.012:.012
    b.quad(p(a,.056,d),p(a+w*.26,.056,d),p(a+w*1.58,r-.031,d),p(a+w*1.06,r-.031,d),
     front?slate:0x675e58,K.alloy,undefined,[0,0,front?-1:1])
   }
   if(front)b.oval(cx,cy,face-.036,.076,.076,.106,slate,K.silver,18,10)
   else{
    b.tube(p(0,0,.008),p(0,0,.089),.157,0x151619,K.carbon,27,.094)
    pipe(b,t=>p(t*TAU,.18,.032),29,.007,0xe98a49,K.display,5)
   }
  }
  for(let j=0;j<13;j++)b.beam([s*1.156,1.494,1.01+j*.044],[s*1.14,1.642,.943+j*.044],.026,night,K.black,.016)
  b.oval(s*.436,1.53,2.522,.17,.156,.58,enamel,skin,28,12)
 }
}

// Paired asymmetric aerofoils. Chordwise cosine spacing keeps the leading
// edge rounded at the tips, with an independent hinged trailing surface.
const chord=(u:number)=>(1-cos(pi*u))*.5
function foil(b:Batch,flap:Batch,s:number,tail:boolean){
 const y0=tail?1.954:1.242,span=tail?2.091:4.874
 const skinPoint=(q:number,v:number,h:number,dy=0):V=>{
  const chord=tail?1.291-.762*v:2.943-2.016*v
  const bow=tail?3.174+.913*v:-1.318+2.097*v
  const t=.297*Math.sqrt(q)-.126*q-.352*q*q+.284*q**3-.102*q**4
  const y=y0+(tail?.131:.327)*v+.018*chord*sin(pi*q)+h*(.633*t*chord+.007)
  return [s*((tail?.091:.386)+span*v),y+dy,bow+q*chord]
 }
 const paint=(q:number,v:number)=>v>.918||v>.823&&v<.859?rust:v>.712||q<.025?blue:enamel
 const part=(dest:Batch,u0:number,u1:number,v0:number,v1:number)=>{
  const u=(a:number)=>lerp(u0,u1,chord(a)),v=(a:number)=>lerp(v0,v1,a)
  for(const h of [1,-1]){
   sculpt(dest,(x,y)=>skinPoint(u(x),v(y),h),tail?16:24,Math.max(3,Math.ceil((v1-v0)*42)),
    (x,y)=>paint(u(x),v(y)),skin,h*s<0)
  }
  for(const x of [u0,u1])sculpt(dest,(k,y)=>skinPoint(x,v(y),k*2-1),1,14,slate,K.liner,(x===u0)!==(s<0))
  for(const y of [v0,v1])sculpt(dest,(x,k)=>skinPoint(u(x),y,k*2-1),16,1,blue,skin,(y===v1)!==(s<0))
 }
 if(tail)part(b,0,1,0,1)
 else{
  part(b,0,1,0,.459)
  part(b,0,.727,.459,.943)
  part(b,0,1,.943,1)
  part(flap,.737,1,.461,.941)
 }
 for(const v of tail?[.44,.937]:[.198,.283,.454,.723,.947]){
  pipe(b,t=>skinPoint(chord(t)*(tail||v<=.454||v>=.946?1:.72),v,1,.004),21,.0046,slate,K.black,5)
 }
 pipe(b,t=>skinPoint(.724,t,1,.004),32,.0057,slate,K.black,5)
 if(tail)return
 for(const q of [.133,.178])pipe(b,t=>skinPoint(q,t*.823,1,.007),22,.008,slate,K.black,5)
 const tip=skinPoint(.411,.993,1)
 b.oval(...tip,.116,.112,.657,rust,skin,22,12)
 b.oval(tip[0],tip[1]-.003,tip[2]+.248,.111,.091,.601,blue,skin,18,9)
 needle(b,tip[0]+s*.081,tip[1]+.012,tip[2]-.433,s<0?0xff4532:0x18fcb8,K.driving)
 // The roundel lies on the moving cross section, avoiding a flat sticker.
 const emblem=(angle:number,r:number,h=.006)=>skinPoint(.454+cos(angle)*r/1.82,.566+sin(angle)*r/span,1,h)
 for(const [a,d,c] of [[.273,.339,blue],[.232,.273,white],[.203,.232,rust],[.001,.203,blue]])
  sculpt(b,(u,v)=>emblem(u*TAU,lerp(a,d,v)),38,2,c,skin,s>0)
 b.tri(emblem(0,.149,.01),emblem(2.69,.166,.01),emblem(-2.69,.166,.01),white,skin,[0,1,0])
 for(let j=0;j<7;j++){
  const v=.222+.026*j
  pipe(b,t=>skinPoint(.342+t*.197,v,1,.004),5,.0057,blue,K.liner,5)
 }
}

export function fin(b:Batch,rudder:Batch){
 const side=(u:number,v:number,s:number):V=>{
  const z=2.117+v*1.972+u*(2.48-1.732*v)
  const width=.013+.145*(1-v*.765)*Math.pow(Math.max(0,sin(pi*u)),.51)
  return [width*s,1.739+v*1.919,z]
 }
 for(const s of [-1,1]){
  for(const [u0,u1,m] of [[0,.729,b],[.738,1,rudder]] as const)
   sculpt(m,(u,t)=>side(lerp(u0,u1,u),t,s),21,29,(u,t)=>t>.894?rust:t>.838?white:t>.81?rust:blue,skin,s>0)
  const glyph=(z:number,h:number)=>{
   const p=side(z,h,s);p[0]+=.012*s;return p
  }
  for(const [i,edges] of [[0,[1,2,3,4]],[1,[0,1,2,3,4,5,6]]] as const){
   const strokes=[[0,0,1,0],[0,0,0,1],[1,0,1,1],[0,1,1,1],[1,1,1,2],[0,1,0,2],[0,2,1,2]]
   for(const k of edges){
    const [u,v,x,y]=strokes[k]
    // Looking inboard at the right side of the aircraft, screen right
    // points towards the nose. Reverse both the digit order and strokes.
    const at=(a:number,d:number)=>glyph(.182+(s<0?i:1-i)*.203+(s<0?a:1-a)*.146,.748-.108*d)
    b.tube(at(u,v),at(x,y),.015,white,skin,6)
   }
  }
  const seam=(p:number,q:number):V=>{const v=side(p,q,s);v[0]+=.007*s;return v}
  sculpt(b,(u,v)=>seam(.164+u*.56,.176+.018*v+.298*u),24,1,rust,skin,s>0)
  sculpt(rudder,(u,v)=>seam(.74+u*.25,.481+.02*v+.17*u),12,1,rust,skin,s>0)
 }
 for(const u of [0,.73,.738,1])sculpt(u>.73?rudder:b,(k,v)=>side(u,v,k*2-1),1,26,slate,K.black,u===0||u===.738)
 sculpt(b,(k,v)=>side(k,1,v*2-1),24,1,rust,skin)
 b.oval(0,3.648,4.458,.067,.071,.429,rust,skin,14,8)
 needle(b,0,3.69,4.834,0xe0ffff,K.driving)
}

// Canopy interior. The flight display is an independent, live UE panel.
function cockpit(b:Batch,hub:Batch){
 b.box(0,1.004,-1.19,1.055,.112,2.948,night,K.black)
 b.box(0,1.068,-1.212,.52,.117,.489,slate,K.leather)
 b.box(0,1.383,-1.029,.54,.787,.162,night,K.leather)
 b.box(0,1.77,-1.022,.419,.274,.157,slate,K.leather)
 b.box(0,1.309,-2.39,1.031,.483,.211,night,K.carbon)
 b.box(0,1.33,-2.311,.751,.362,.062,slate,K.alloy)
 b.box(0,1.344,-2.285,.671,.261,.011,night,K.black)
 b.box(0,1.567,-2.331,1.121,.057,.29,night,K.carbon)
 for(const s of [-1,1]){
  b.box(s*.449,1.121,-1.472,.196,.226,1.36,night,K.carbon)
  b.box(s*.491,1.344,-1.445,.102,.432,1.653,slate,K.black)
  b.box(s*.341,1.08,-1.38,.113,.211,.589,slate,K.leather)
  b.oval(s*.195,1.785,-1.021,.031,.078,.068,rust,K.leather,10,6)
  for(let i=0;i<14;i++){
   const z=-1.998+i*.062
   b.cyl(s*.413,1.248,z,.022,.04,i%5===0?rust:slate,K.alloy,10)
   b.box(s*.456,1.249,z,.023,.034,.026,i%7===1?lemon:cold,i%3===1?K.display:skin)
  }
  for(let i=0;i<9;i++){
   b.box(s*.364,1.227+i*.029,-2.267,.035,.017,.027,slate,K.alloy)
   b.box(s*.363,1.227+i*.029,-2.251,.023,.008,.006,i===4?lemon:0x94d2e9,K.display)
  }
  b.tube([s*.088,1.602,-2.257],[s*.106,1.709,-2.33],.009,slate,K.alloy,8)
  hub.tube([0,0,0],[s*.157,.014,0],.025,slate,K.silver,12)
  hub.tube([s*.157,-.049,0],[s*.157,.119,0],.025,night,K.leather,12,.031)
  hub.oval(s*.157,.114,.009,.029,.024,.026,s>0?rust:slate,K.display,9,6)
 }
 // Dog-leg the yoke column into the footwell. A horizontal shaft
 // crosses the speed tape when viewed through the pilot's eyepoint.
 hub.tube([0,-.013,-.01],[0,-.146,-.138],.029,night,K.liner,14,.035)
 hub.tube([0,-.146,-.138],[0,-.221,-.311],.035,night,K.carbon,14,.039)
 hub.oval(0,0,.029,.061,.056,.031,slate,K.silver,13,8)
 hub.oval(0,0,.043,.021,.021,.025,rust,K.display,10,6)
}

function wheels(b:Batch,x:number,z:number,h:number){
 const nose=x===0,k=nose?1:Math.sign(x),r=nose?.212:.279
 const mid=x+(nose?0:k*.161)
 const start:V=[x,h,z],axis:V=[mid,r,z+.174]
 const joint=between(start,axis,.574)
 b.tube(start,joint,.059,slate,K.alloy,13,.046)
 b.tube(joint,axis,.037,silver,K.silver,14)
 b.tube([x,h-.14,z-.134],joint,.022,blue,skin,8)
 b.tube([mid-.169,r,z+.174],[mid+.169,r,z+.174],.041,silver,K.alloy,12)
 b.tube([mid-.087,r,z+.174],[mid+.087,r,z+.174],r*.972,night,K.rubber,26)
 for(const s of [-1,1]){
  b.tube([mid+s*.08,r,z+.174],[mid+s*.096,r,z+.174],r*.686,slate,K.alloy,22,r*.602)
  b.tube([mid+s*.094,r,z+.174],[mid+s*.118,r,z+.174],r*.213,silver,K.silver,12)
  for(let j=0;j<8;j++){
   const a=j*TAU/8
   b.oval(mid+s*.098,r+sin(a)*r*.433,z+.174+cos(a)*r*.433,.008,.021,.021,night,K.black,7,4)
  }
 }
 b.box(x-.082*k,h-.216,z+.01,.032,.45,.259,white,skin)
 if(nose)b.oval(0,.726,z-.068,.083,.071,.033,0xd6f9ff,K.head,14,8)
}

// Geometry and pivots are shared by the editor, the stand and the flyable jet.
// The simulator instantiates only this graph and runs pose() on it.
export class Petrel extends Carrier{
 private aileronL=new T.Group()
 private aileronR=new T.Group()
 private rudder=new T.Group()
 private tailplane=new T.Group()
 private gearL=new T.Group()
 private gearR=new T.Group()
 private gearN=new T.Group()
 constructor(d:Optics,_w:Lettering,id:number,c:number,finish=0){
  super(d,id,c,finish)
  const b=new Batch(),g=new Batch(),hub=new Batch(),rear=new Batch(),finTab=new Batch()
  const joint=(node:T.Group,p:V,src:Batch)=>{
   const mesh=src.mesh(this.paintwork.enamel,true)
   mesh.position.set(-p[0],-p[1],-p[2])
   node.position.set(...p);node.add(mesh)
   this.chassis.add(node)
  }
  fuselage(b,g);nacelles(b);fin(b,finTab)
  for(const s of [-1,1]){
   const flap=new Batch(),main=new Batch()
   foil(b,flap,s,false);foil(rear,rear,s,true)
   joint(s===-1?this.aileronL:this.aileronR,[s*3.53,1.496,1.253],flap)
   wheels(main,s*.829,.382,1.15)
   joint(s===-1?this.gearL:this.gearR,[s*.829,1.15,.382],main)
  }
  const front=new Batch()
  wheels(front,0,-2.99,1.274)
  joint(this.gearN,[0,1.274,-2.99],front)
  joint(this.rudder,[0,2.731,4.289],finTab)
  joint(this.tailplane,[0,1.954,3.96],rear)
  cockpit(b,hub)
  this.seatPose.set(0,.824,-1.377)
  this.eye.set(0,1.858,-1.449)
  this.bars=.155
  this.control.position.set(0,1.334,-1.854)
  this.control.add(hub.mesh(this.paintwork.enamel,true))
  this.attach(b,g)
 }
 override pose(p:CarPosture){
  super.pose(p)
  const bank=clamp(p.steering,-1,1),alt=clamp((p.pitch??0)*2.2,-1,1)
  this.aileronL.rotation.x=bank*.24
  this.aileronR.rotation.x=-bank*.24
  this.rudder.rotation.y=.33*bank
  this.tailplane.rotation.x=alt*.25
  this.control.rotation.z=-bank*.417
  this.control.rotation.x=alt*.19
  const retract=smooth(2.44,48.6,p.gearHeight??0)*smooth(29,51,p.speed)
  // Sweep the main struts aft as they fold inboard. Forward-folding nose
  // gear stays on the other side of the firewall, even at mid travel.
  this.gearL.rotation.set(-.649*retract,0,2.385*retract,'ZXY')
  this.gearR.rotation.set(-.649*retract,0,-2.385*retract,'ZXY')
  this.gearN.rotation.x=retract*1.742
 }
 override cockpit(cam:T.PerspectiveCamera,pan=0,elevation=-.066){
  super.cockpit(cam,pan,elevation-.104)
 }
}
