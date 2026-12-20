import * as T from 'three'
import {Batch,S,V} from './geometry'
import {abs,cos,max,sin,smooth,TAU} from './math'
import {grid,line3,panel,sample,sides} from './steel'
import {tailor} from './seams'
import {skin,likeness} from './featureCast'
import {castLine,moonBar} from './marquee'

const silk=0x721866,merlot=0x390f43,black=0x1c1129,claret=0xaa183f,pink=0xff7ea5,pearl=0xffefcc
const moon=0xd8eef7,gold=0xffb849,brass=0xc07a1e,ebony=0x110d1b,teal=0x076060,cream=0xe7cc9b
const axis=new T.Vector3(),up=new T.Vector3(0,1,0)
function placeLimb(limb:T.Mesh,a:V,b:V){
 limb.position.set(...a);axis.set(...b).sub(limb.position)
 limb.scale.y=axis.length()
 limb.quaternion.setFromUnitVectors(up,axis.normalize())
}
function arm(material:T.Material,start:number,lower:number,hand:number){
 const d=new Batch()
 d.tube([0,0,0],[0,1,0],start,hand,S.cloth,15,lower)
 return d.mesh(material,true)
}
class Arm{
 top:T.Mesh
 end:T.Mesh
 hand:T.Mesh
 root=new T.Group()
 elbow:T.Mesh
 constructor(mat:T.Material,color:number,glove:number,skinTone:number,w=.051){
  const b=new Batch(),joint=new Batch()
  joint.oval(0,0,0,w*.879,w*.924,w*.866,glove,S.cloth,11,8)
  this.elbow=joint.mesh(mat,true)
  this.top=arm(mat,w,w*.792,color)
  this.end=arm(mat,w*.85,w*.553,glove)
  const mode=skinTone===glove?S.skin:S.cloth
  b.oval(0,.037,0,w*.612,.064,w*.448,skinTone,mode,13,6)
  for(let j=0;j<4;j++){
   const x=(j-1.5)*w*.249
   const y=.128-.012*abs(j-1.464)
   b.tube([x,.059,0],[x*1.174,y,-.014],.00856,skinTone,mode,8,.0053)
   b.oval(x*1.174,y,-.015,.00567,.008,.0067,skinTone,mode,7,4)
  }
  b.tube([-.018,.021,0],[-.042,.077,-.008],.012,skinTone,mode,9,.008)
  for(let j=0;j<9;j++){
   const a=j*TAU/9
   b.oval(w*.614*cos(a),.004,w*.569*sin(a),.0089,.011,.012,pearl,S.chrome,8,4)
  }
  this.hand=b.mesh(mat,true)
  this.root.add(this.top,this.end,this.elbow,this.hand)
 }
 set(a:V,b:V,c:V){
  placeLimb(this.top,a,b);placeLimb(this.end,b,c);this.elbow.position.set(...b)
  this.hand.position.set(...c);this.hand.quaternion.copy(this.end.quaternion)
 }
}
function gown(){
 const b=new Batch()
 // A pleated overskirt, fitted bodice and two nested strands of seed pearls.
 const hem=(u:number,v:number):V=>{
  const a=u*TAU,flare=(1-v)**4
  const train=max(0,-cos(a))
  const fold=(.011+.032*flare)*cos(17*a+v*3.825)*(1-v)
  return [sin(a)*(.194+.214*flare+fold+.031*v*v),
   .039+.876*v+.023*cos(9*a)*(1-v),
   -cos(a)*(.152+(.184+.283*train)*flare+fold)]
 }
 grid(b,sample(31,v=>sample(137,u=>hem(u,v))),silk,S.silk)
 for(const v of [.022,.061,.814])line3(b,sample(129,u=>hem(u,v)),.007,gold,S.chrome,5)
 for(let i=0;i<17;i++){
  const u=(i+.5)/17
  for(let k=0;k<7;k++){
   const p=hem(u,.153+.067*k)
   b.oval(...p,.009,.015,.01,k%2?pearl:gold,S.chrome,6,4)
  }
 }
 tailor(b,[[.727,.183,.144],[.823,.216,.149],[.929,.226,.154],[1.021,.187,.136],[1.131,.15,.108],[1.177,.145,.11],[1.259,.174,.119,-.008],[1.329,.19,.129,-.013],[1.404,.194,.118,-.01],[1.442,.199,.102],[1.48,.176,.086],[1.547,.063,.059],[1.592,.052,.055]],silk,S.silk,32,true)
 tailor(b,[[1.141,.153,.115],[1.172,.151,.116],[1.216,.169,.122]],gold,S.chrome,29)
 tailor(b,[[1.482,.172,.095],[1.519,.092,.071],[1.539,.059,.058],[1.61,.051,.051]],skin.lan,S.skin,24)
 for(const s of sides){
  b.oval(s*.187,1.432,0,.071,.087,.09,silk,S.silk,15,9)
  for(let j=0;j<11;j++){
   const u=j/10
   const x=.169*u
   b.oval(s*x,1.31+.161*u*u,-.145+.063*u*u,.0073,.0073,.009,pearl,S.chrome,9,5)
   b.oval(s*x*.857,1.404+.087*u*u,-.131+.063*u*u,.0067,.0067,.008,pearl,S.chrome,8,5)
  }
 }
 for(let i=0;i<7;i++){
  const a=i*TAU/7
  b.oval(-.142+.034*cos(a),1.18+.036*sin(a),-.078,.027,.026,.019,i%2?pink:claret,S.silk)
 }
 b.oval(-.142,1.182,-.09,.024,.023,.019,gold,S.chrome,10,6)
 b.oval(0,1.297,-.146,.013,.028,.016,gold,S.chrome,10,6)
 return b
}
function microphone(){
 const b=new Batch()
 b.cyl(0,-.167,0,.016,.191,moon,S.chrome,13,.021)
 b.cyl(0,-.12,0,.027,.069,ebony,S.rubber,12)
 panel(b,[0,0,0],.089,.123,.074,.027,moon,S.chrome)
 for(let i=-4;i<=4;i++){
  const w=smooth(6.717,2,abs(i))
  b.box(0,i*.012,-.037,.06*w,.006,.004,black,S.rubber)
  b.box(0,i*.012,.037,.06*w,.006,.004,black,S.rubber)
 }
 b.box(0,0,-.041,.007,.105,.006,brass,S.chrome)
 b.ring([0,0,0],.061,.007,moon,S.chrome,27,true,Math.PI,TAU,1.336)
 b.cyl(0,-.083,0,.026,.023,brass,S.chrome,12)
 return b
}

export class Songbird{
 root=new T.Group()
 private head:T.Mesh
 private lips:T.Mesh
 private silk:T.Mesh
 private mike:T.Mesh
 private hold:Arm
 private right:Arm
 constructor(m:T.Material){
  this.silk=gown().mesh(m,true)
  this.head=new T.Mesh(likeness('lan'),m)
  const mouth=new Batch()
  mouth.oval(0,0,0,.022,.012,.003,0x991530,S.cloth,15,7)
  mouth.oval(0,0,-.002,.016,.008,.003,ebony,S.cloth,14,7)
  mouth.oval(0,.0027,-.004,.011,.0023,.002,pearl,S.cloth,12,4)
  this.lips=mouth.mesh(m,true);this.head.add(this.lips)
  this.lips.position.set(0,.041,-.0997)
  this.hold=new Arm(m,silk,merlot,cream,.057)
  this.right=new Arm(m,silk,merlot,cream,.056)
  this.mike=microphone().mesh(m,true)
  this.root.add(this.silk,this.head,this.mike,this.hold.root,this.right.root)
 }
 perform(t:number,phrase:number){
  const u=t*TAU*4/moonBar,b=sin(u),x=sin(u*.23),z=cos(u*.5)
  this.root.position.set(-castLine(1,t)*4,0,-.907+.143*sin(t*1.013))
  this.root.rotation.y=.294*sin(t*1.53)
  const breathe=.997+.009*sin(u*.5)
  this.silk.scale.y=breathe
  const face=1.557*breathe
  this.head.position.set(.011*x,face,-.017)
  this.head.rotation.set(.072+.066*z,-.081+.168*sin(.44*u),.08*x+.029*b)
  const syllable=.273+.447*abs(sin(u*1.128))+.427*abs(sin(u*1.86))
  this.lips.scale.y=(.421+.835*phrase)*syllable
  const dz=-.207-.038*sin(.76*u),dy=face+.007+.013*b-.164*(1-phrase)
  this.mike.position.set(-.068,dy,dz)
  this.mike.rotation.set(-.319,.053+.217*z,-.267)
  this.hold.set([-.209,1.426*breathe,0],[-.242,1.214,-.194],[-.121,dy-.179,dz+.027])
  this.hold.hand.rotation.set(-.618,-.09,-.476)
  const wave=.5+.5*sin(.233*u)
  this.right.set([.209,1.43*breathe,0],[.411,1.238+.217*wave,-.096],[.539+.092*z,1.107+wave*.564,-.153-.15*wave])
  this.right.hand.rotateZ(.947-.571*wave);this.right.hand.rotateY(.384*x)
 }
}
function horn(){
 const b=new Batch()
 const rim=(r:number,z:number):V[]=>sample(32,u=>[r*cos(u*TAU),.037+r*sin(u*TAU),z])
 grid(b,[[.014,-.064],[.023,-.196],[.027,-.31],[.036,-.427],[.06,-.497],[.093,-.539],[.116,-.551]].map(([r,z])=>rim(r,z)),gold,S.chrome)
 grid(b,[rim(.113,-.55),rim(.054,-.513),rim(.031,-.459),rim(.017,-.427)],brass,S.chrome)
 line3(b,rim(.113,-.554),.008,pearl,S.chrome)
 b.tube([0,0,.023],[0,0,-.455],.012,gold,S.chrome,12,.019)
 b.tube([0,0,.016],[0,0,.003],.023,moon,S.chrome,16)
 for(let j=0;j<3;j++){
  const z=-.17-.044*j
  b.cyl(.009,-.03,z,.017,.191,gold,S.chrome,13)
  b.cyl(.009,.077,z,.006,.038,moon,S.chrome,10)
  b.cyl(.009,.092,z,.016,.007,pearl,S.matte,11)
 }
 for(const [r,z,w] of [[.0465,-.099,.285],[.031,-.097,.179]]){
  const loop=sample(17,u=>[.026,r*(cos(Math.PI*u)-1),z+r*sin(Math.PI*u)] as V)
  loop.unshift([.026,0,z-w]);loop.push([.026,-2*r,z-w])
  line3(b,loop,.013,gold,S.chrome,10)
 }
 return b
}
function dinnerCoat(sitting=false){
 const b=new Batch(),coat=sitting?teal:pearl,pants=sitting?0x103758:inkSuit
 tailor(b,[[.817,.227,.161],[1.041,.193,.126],[1.218,.169,.131],[1.324,.221,.143],[1.487,.237,.124],[1.534,.164,.107],[1.558,.055,.052]],coat,S.cloth,25,true)
 b.cyl(0,1.55,0,.057,.142,sitting?skin.piano:skin.trumpet,S.skin,15)
 b.tri([0,1.203,-.143],[.121,1.544,-.117],[-.121,1.544,-.117],sitting?pearl:ebony,S.cloth)
 for(const k of sides){
  b.oval(.196*k,1.459,0,.086,.086,.121,coat,S.cloth,11,7)
  b.tri([0,1.18,-.146],[k*.172,1.462,-.153],[k*.101,1.503,-.123],sitting?teal:inkSuit,S.cloth)
  b.beam([0,1.196,-.15],[k*.119,1.503,-.139],.008,gold,S.chrome)
  b.oval(k*.032,1.503,-.141,.035,.03,.013,claret,S.silk,12,6)
 }
 const offset=sitting?.373:0
 for(const k of sides){
  const hip:V=[.102*k,.848,.011]
  const knee:V=[.158*k,sitting?.909:.469,sitting?-.328:.079*k]
  const foot:V=[.166*k,.134+offset,sitting?-.408:.082*k]
  b.tube(hip,knee,.108,pants,S.cloth,12,.093)
  b.tube(knee,foot,.094,pants,S.cloth,12,.084)
  b.oval(...knee,.097,.098,.096,pants,S.cloth,12,8)
  b.oval(foot[0],.093+offset,foot[2]-.065,.096,.088,.187,black,S.paint,15,8)
  b.box(foot[0],.029+offset,foot[2]-.052,.179,.051,.302,ebony,S.rubber)
 }
 for(let i=0;i<4;i++)b.oval(0,1.146-.065*i,-.143,.015,.014,.012,gold,S.chrome,9,6)
 return b
}
const inkSuit=0x251b3a
export class Soloist{
 root=new T.Group()
 private upper=new T.Group()
 private cornet:T.Mesh
 private player:T.Mesh
 private arms:Arm[]=[]
 constructor(m:T.Material){
  const suit=dinnerCoat().mesh(m,true)
  this.player=new T.Mesh(likeness('trumpet'),m)
  this.cornet=horn().mesh(m,true)
  this.upper.add(this.player,this.cornet)
  this.root.add(suit,this.upper)
  for(const s of sides){
   const arm=new Arm(m,pearl,pearl,skin.trumpet,.074)
   this.root.add(arm.root);this.arms.push(arm)
  }
  this.root.position.set(2.748,.021,.127)
 }
 perform(t:number,solo:number){
  const u=t*TAU*4/moonBar
  this.root.rotation.y=.471+.18*cos(u*.259)
  const flex=sin(.5*u),shake=sin(2*u)
  this.upper.position.set(0,1.574+.014*flex,0)
  this.upper.rotation.x=-.17+.034*shake+solo*(.177+.133*flex)
  this.cornet.position.set(0,.035,-.112)
  this.upper.updateMatrix()
  let i=0
  for(const s of sides){
   axis.set(s*.078,s>0?.119:-.013,-.323).applyMatrix4(this.upper.matrix)
   const elbow:V=[.258*s,1.281+.166*solo,-.19]
   const arm=this.arms[i++]
   arm.set([.213*s,1.456,0],elbow,[axis.x+s*.025,axis.y-.054,axis.z+.033])
   arm.hand.rotation.set(s>0?-.526:-.711,.171*shake,(s>0?.958:-1.162)+.045*shake)
  }
 }
}

function grandPiano(){
 const b=new Batch(),lacquer=0x230e23
 panel(b,[0,.451,0],.647,.097,.42,.043,black,S.cloth)
 for(const s of sides){
  for(const z of [-.151,.151])b.cyl(.25*s,.211,z,.039,.433,ebony,S.paint,8)
 }
 const deck=(h:number):V[]=>sample(41,u=>{
  const a=u*TAU
  return [.752*sin(a),h,-1.421-.849*cos(a)-.147*sin(2*a)]
 })
 grid(b,[deck(.657),deck(.721),deck(.927)],lacquer,S.paint)
 for(const h of [.675,.919])line3(b,deck(h),.011,gold,S.chrome)
 const loop=deck(.908)
 for(let j=1;j<loop.length;j++)b.tri(loop[j-1],loop[j],[0,.908,-1.412],brass,S.chrome)
 panel(b,[0,.717,-.731],1.496,.103,.559,.039,lacquer,S.paint)
 panel(b,[0,.849,-.858],1.468,.228,.325,.041,black,S.paint)
 b.box(0,.883,-.683,1.286,.012,.01,gold,S.chrome)
 for(let j=0;j<45;j++){
  const x=(j-22)*.03
  b.box(x,.789,-.569,.029,.038,.191,pearl,S.matte)
  if([0,1,3,4,5].includes(j%7))b.box(x+.015,.814,-.599,.017,.028,.124,ebony,S.paint)
  b.beam([x,.92,-1.039],[x*.725,.92,-2.12+.313*x*x],.005,pearl,S.chrome)
 }
 const lid=deck(.973).map(([x,y,z])=>[x,y+.715*(.763-x),z] as V)
 const spine=deck(.986).map(([x,y,z])=>[x,y+.715*(.763-x),z] as V)
 for(let i=1;i<lid.length;i++)b.tri(lid[i-1],lid[i],[0,1.519,-1.451],ebony,S.paint)
 grid(b,[lid,spine],gold,S.chrome)
 line3(b,lid,.028,black,S.paint,8)
 b.tube([-.591,.887,-1.308],[-.359,1.779,-1.484],.026,gold,S.chrome,9)
 for(const [x,z] of [[.607,-.791],[-.607,-.791],[0,-2.11]]){
  b.cyl(x,.38,z,.051,.686,black,S.paint,12,.11)
  b.cyl(x,.061,z,.053,.082,gold,S.chrome,12)
 }
 return b
}
export class Pianist{
 root=new T.Group()
 private player:T.Mesh
 private arms:Arm[]=[]
 constructor(m:T.Material){
  const body=dinnerCoat(true).mesh(m,true);body.position.y=-.373
  this.player=new T.Mesh(likeness('piano'),m)
  this.root.add(grandPiano().mesh(m,true),body,this.player)
  for(const s of sides){
   const arm=new Arm(m,teal,teal,skin.piano,.063)
   this.root.add(arm.root);this.arms.push(arm)
  }
  this.root.position.set(-3.084,0,1.078);this.root.rotation.y=-1.076
 }
 perform(t:number,solo:number){
  const u=t*TAU*4/moonBar,flex=sin(2*u)
  this.player.position.set(.011*flex,1.201+.014*sin(u),-.057)
  this.player.rotation.set(-.261+.091*sin(.5*u),.288*cos(u*.232),.032*flex)
  for(const [i,s] of sides.entries()){
   const a=this.arms[i],x=s*(.182+(.077+solo*.158)*sin(u*.53+i))
   a.set([s*.212,1.086,0],[s*.268,.849,-.122],[x,.841+.024*sin(u*3+s),-.43])
   a.hand.rotation.set(-1.793+.087*flex,0,.1*sin(u*.723))
  }
 }
}
