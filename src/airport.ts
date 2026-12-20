import {Batch,Ink,S,V} from './geometry'
import {jetStand,runwayX} from './airfield'
import {StreetBuilder} from './roads'
import {DETAIL,FINE,GROUND,SMALL} from './render'
import {markUV} from './marks'
import {at,cos,offset,RNG,sin,TAU} from './math'

const ink=0x152332,rail=0xb6c4c6,steel=0x626c77,black=0x1e222d,white=0xe9e9df,orange=0xeb612c,blue=0x194980,teal=0x138f98,ice=0x77deff,gold=0xfcc047
const pi=Math.PI
function print(b:Batch,id:number,x:number,y:number,z:number,w:number,h:number,a=0){
 b.panel(x,y,z,w,h,a,0xffffff,S.print,markUV(id))
}
function wheels(b:Batch,w:number,d:number,r:number){
 for(const s of [-1,1])for(const j of [-1,1]){
  b.tube([s*(w-.16),r+.17,j*d],[s*(w+.109),r+.17,j*d],r,black,S.rubber,12)
  b.tube([s*(w+.109),r+.17,j*d],[s*(w+.122),r+.17,j*d],r*.63,rail,S.chrome,10)
 }
}
function tractor(b:Batch){
 wheels(b,.847,1.374,.331)
 b.box(0,.79,0,1.75,.66,3.54,white)
 b.box(0,.598,-1.79,1.88,.214,.161,ink)
 b.box(0,1.64,-.698,1.66,1.06,1.81,0x243c41,S.window)
 b.box(0,2.164,-.698,1.806,.194,1.906,white)
 b.cyl(0,2.34,.062,.107,.23,orange,S.lamp)
 b.box(0,1.22,1.064,1.66,.233,1.221,teal)
 b.box(0,.811,1.78,1.51,.216,.09,ink)
 for(const s of [-1,1]){
  b.box(s*.65,.879,-1.805,.36,.234,.091,white,S.front)
  b.box(s*.658,.85,1.817,.287,.142,.082,redLight,S.rear)
  b.box(s*.85,1.488,-.694,.107,1.166,.09,white)
  b.box(s*.852,1.124,-.718,.131,.221,1.821,teal)
  b.box(s*.813,1.676,-1.525,.08,.97,.112,white)
 }
}
const redLight=0xff270a
function cart(b:Batch,r:RNG){
 wheels(b,.797,1.149,.246)
 b.box(0,.693,0,1.81,.289,3.31,rail)
 b.box(0,1.009,0,1.792,.353,3.25,blue)
 b.box(0,2.04,0,1.927,.152,3.357,white)
 b.box(0,.553,-1.98,.233,.166,.72,ink)
 for(const s of [-1,1]){
  b.box(0,1.484,s*1.574,1.78,1.014,.087,teal)
  for(const j of [-1,0,1])b.box(s*.86,1.49,j*1.526,.065,1.091,.083,rail)
  for(let k=-2;k<=2;k++){
   const y=1.378+r.range(-.062,.105),z=k*.57
   b.box(s*.434,y,z,.713,.677,.544,r.pick([gold,ink,blue,orange,teal,steel]))
   b.box(s*.791,y,z,.068,.064,.291,black)
   b.box(s*.824,y-.13,z+.073,.016,.13,.081,white)
  }
 }
}
function tug(b:Batch,x:number,z:number,yaw:number,r:RNG){
 b.place(x,0,z,yaw,()=>{
  tractor(b)
  for(let j=0;j<3;j++)b.place(0,0,3.89+j*3.812,0,()=>cart(b,r))
 })
}
function stairs(b:Batch,x:number,z:number,a:number){
 b.place(x,0,z,a,()=>{
  wheels(b,1.162,1.74,.3)
  b.box(0,.773,0,2.273,.482,4.6,white)
  for(let j=0;j<11;j++){
   const y=.365+j*.209,z=2.795-j*.426
   b.box(0,y,z,1.755,.169,.479,rail)
   b.box(0,y+.028,z+.221,1.784,.044,.062,orange)
  }
  b.box(0,2.519,-2.149,1.87,.244,1.43,steel)
  for(const s of [-1,1]){
   b.beam([s*.913,.749,2.891],[s*.913,2.989,-1.68],.105,white,0,.816)
   b.beam([s*.913,.63,2.891],[s*.913,2.882,-1.68],.109,teal,0,.326)
   b.beam([s*.913,1.423,2.868],[s*.913,3.723,-1.699],.068,steel)
   b.beam([s*.913,3.723,-1.699],[s*.913,3.729,-2.818],.066,steel)
   for(let j=0;j<5;j++)b.box(s*.913,.977+j*.569,2.831-j*1.128,.061,.906,.069,steel)
   b.box(s*.913,3.101,-2.673,.06,1.19,.073,steel)
  }
 })
}

function tower(b:Batch,m:Batch,s:StreetBuilder){
 const x=875,z=-538
 b.cyl(x,24,z,7.13,48,0xb0b4ad,0,20,4.55)
 b.cyl(x,3.539,z,11.36,7.011,0x415c67,S.glass,24,10.61)
 b.cyl(x,7.144,z,11.66,.48,white,0,24)
 for(let j=0;j<5;j++)b.cyl(x,47+j*1.648,z,5.63+j*1.355,1.679,white,0,24,6.238+j*1.355)
 b.cyl(x,54.87,z,12.476,.56,orange,S.strip,24)
 b.cyl(x,57.883,z,10.93,5.525,0x345467,S.window,24,13.328)
 b.cyl(x,60.779,z,13.992,.836,white,0,24,13.417)
 b.cyl(x,61.637,z,11.166,1.12,steel,0,24,9.117)
 b.cyl(x,62.35,z,11.425,.365,ice,S.lamp,24)
 b.cyl(x,63.43,z,6.405,1.829,ink,0,24)
 b.oval(x,65.025,z,3.969,4.262,3.969,0xf7f4e1,S.paint,16,12,true)
 b.cyl(x,70.602,z,.198,5.94,rail)
 b.cyl(x,73.672,z,.406,.802,redLight,S.red)
 for(let i=0;i<24;i++){
  const a=TAU*i/24,q=offset({x,z},a,11.044),r=offset({x,z},a,13.462)
  m.beam([q.x,54.97,q.z],[r.x,60.47,r.z],.15,ink)
  if(i%3===0){
   const l=offset({x,z},a,6.9),h=offset({x,z},a,4.766)
   m.beam([l.x,7,l.z],[h.x,47,h.z],.324,0x919b9e)
   m.beam([l.x,7.298,l.z],[h.x,47,h.z],.348,i%2?orange:ice,S.strip,.06)
   b.cyl(r.x,61.146,r.z,.191,.44,redLight,S.lamp)
   s.glow(l,13,0x90dfff,.52)
  }
 }
 b.box(914,4.52,-585,23,9,48,steel,S.grate)
 b.box(914,9.072,-585,24,.58,49,white)
 for(let j=-1;j<=1;j++){
  m.box(925.62,3.674,-585+14.4*j,.31,6.73,13.12,ink,S.shutter)
  print(m,49+j,925.94,7.689,-585+14.4*j,6.39,1.321,pi/2)
 }
 b.box(872,5.489,-778,45,11,24,0x5c747c,S.glass)
 b.box(872,11.08,-778,46,.64,25,white)
 b.box(872,8.492,-765.83,39.8,3.382,.36,night)
 print(m,47,872,8.49,-765.63,13.37,2.764,pi)
}
const night=0x1d343b
export function airport(sc:StreetBuilder){
 const b=new Batch(),m=new Batch(),f=new Batch(),g=new Batch(),r=new RNG(81067)
 tower(b,m,sc)
 const x=runwayX
 g.tile(x,.167,-726.1,46,154.36,0x424552,S.road)
 g.tile(910,.167,-732.4,135,17.67,0x686968,S.concrete)
 g.tile(910,.189,-732.4,99,.135,gold,S.mark)
 for(let j=0;j<5;j++){
  g.tile(x,.196,-661-j*24,.278,11.99,white,S.mark)
  g.tile(x,.184,-730.2-j*5.6,42,.051,ink)
 }
 for(const sign of [-1,1]){
  g.tile(x+sign*19.8,.194,-726,.244,154.078,white,S.mark)
  for(let i=0;i<18;i++){
   const z=-652-i*8.77
   m.cyl(x+sign*21.757,.256,z,.222,.217,ink,0,7)
   m.cyl(x+sign*21.757,.463,z,.15,.236,ice,S.lamp,7)
   sc.glow(at(x+sign*21.757,z),6.43,ice,.61)
  }
  for(let k=0;k<5;k++)g.tile(x+sign*(1.85+k*3.722),.21,-791,1.967,14.7,white,S.mark)
  for(let i=0;i<10;i++)m.cyl(x+sign*(i*1.843+.89),.326,-800,.258,.316,orange,S.neon,7)
  // Lateral guidance and tire scuffs at the contact patch.
  for(let j=0;j<17;j++)g.tile(x+sign*(2.636+r.range(-.48,.6)),.217,-748+r.range(-8,16),r.range(.09,.34),r.range(9,31.24),0x30343c,0,r.range(-.013,.013))
  for(let i=0;i<2;i++)g.tile(x+sign*(13.42+i*2.47),.197,-756,1.34,13.77,white,S.mark)
 }
 // Jet stand and engine service bays.
 g.tile(654,.163,-723,51.7,149,0x797e79,S.concrete)
 for(const j of [-1,1]){
  g.tile(655+j*18,.19,-723,.214,144,white,S.mark)
  for(let i=0;i<4;i++)g.tile(655+j*13,.21,-691.4-i*5.15,4.04,.266,gold,S.mark)
 }
 g.tile(655,.19,-740,.157,115,gold,S.mark)
 for(let i=0;i<6;i++){
  const z=-676-22*i
  m.box(780.64,4.043,z,.94,7.94,.51,white)
  m.box(780.64,8.308,z,.69,.811,4.768,ink)
  m.box(780.64,7.912,z,.73,.104,4.69,0xffcf76,S.lamp)
  print(m,48+i%4,781.089,7.21,z,3.31,.91,pi/2)
  sc.glow(at(782,z),16,0xffb251,.77)
 }
 for(let i=0;i<4;i++){
  const x=637.15+i*51.94
  b.cyl(x,11.24,-800,.192,22.41,steel,0,8,.105)
  b.box(x,22.41,-800,5.86,1.39,.394,ink)
  for(let j=-2;j<=2;j++)b.box(x+j*1.056,22.41,-799.766,.85,1.118,.11,white,S.lamp)
  m.cyl(x,23.26,-800,.18,.319,redLight,S.lamp)
  sc.glow(at(x,-791),27,0xffe5b1,.48)
 }
 stairs(m,660.06,-688.436,-pi/2)
 tug(f,668,-711,.261,r)
 tug(f,893,-748,1.606,r)
 tug(f,937,-590,2.943,r)
 tug(f,651,-755,.95,r)
 for(let i=0;i<32;i++){
  const q=offset(jetStand,i*TAU/32,17.67)
  if(i>=14&&i<18)continue
  f.box(q.x,.233,q.z,.431,.086,.431,black)
  f.cyl(q.x,.539,q.z,.169,.544,orange,0,7,.06)
  f.cyl(q.x,.568,q.z,.122,.109,white,S.strip,7,.096)
 }
 for(let i=0;i<3;i++){
  const z=-576+i*12
  f.cyl(809,.966,z,.098,1.54,rail,S.chrome)
  f.cyl(809,2.487,z,.084,1.824,steel)
  print(f,59,809.121,3,z,3.881,.986,pi/2)
 }
 sc.attach(b,0,1724,825,-630);sc.attach(g,GROUND,860,825,-645)
 sc.attach(m,DETAIL,487,824,-645);sc.attach(f,FINE,371,829,-646)
}
