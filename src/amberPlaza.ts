import {amber,amAt,apron,bollards,postsAtKerb,palmPlanters,terminalSeats,gardenSeats,
 buses,ends,highStools,monoliths,pickup,type Span} from './amberPlan'
import {Batch,S,signUV,type V} from './geometry'
import {TAU,RNG,abs,cos,sin} from './math'
import {board} from './amberInk'
import {SMALL,FINE,DETAIL,GROUND} from './render'
import {plantStreet,shrub} from './greenery'
import {motorPool} from './coaches'
import type {StreetBuilder} from './roads'

const white=0xfff6df,stone=0xc0b19e,ivory=0xf8dfb4,deep=0x633829,teal=0x185755,red=0xb7281c
const yellow=0xffcb56,steel=0x91a6a9,black=0x182326,ruby=0xb31b21,orange=0xe55a25,sand=0xdfbe96
const alloy=0x686456,green=0x54842e,gold=0xe6ac49,orangeLit=0xff9d48,ink=0x27191a
const half=Math.PI*.5
type Palm=(b:Batch,x:number,z:number,h:number,r:RNG,y?:number)=>void
function apronFloor(b:Batch){
 const y=apron
 b.tile(0,y-.018,0,162.976,142.941,0x63676a,S.road)
 // Turning bays meet the side roads. Keep the marked centre open for the player.
 for(const s of ends){
  b.tile(s*73.241,y-.003,0,16.479,141.454,stone,S.cobbles)
  for(const t of ends)b.tile(s*73.242,y+.009,t*55.133,16.486,13.649,0x677273,S.road)
  b.tile(0,y+.003,s*39.795,130,9.601,sand,S.terrazzo)
  b.tile(0,y-.003,s*68.132,130,6.743,stone,S.cobbles)
  b.tile(0,y+.007,s*64.827,129.755,.155,yellow,S.paint)
  b.tile(0,y+.007,s*65.17,129.755,.15,yellow,S.paint)
  for(let j=-4;j<=4;j++)b.tile(1.472*j,y+.021,s*54.67,.607,19.228,0xeeddbd,S.paint)
  for(const i of [12,24,36,48,60]){
   const x=s*i
   b.tile(x,y-.013,57.814,4.784,.169,white,S.paint)
   b.tile(x,y+.008,49.494,7.461,.203,yellow,S.paint)
   b.tile(x,y+.021,43.547,5.841,.164,teal,S.enamel)
  }
  b.box(38.18*s,y-.116,47.194,53.85,.328,5.393,0xc6b29c,S.cobbles)
  b.tile(s*38.184,y+.077,46.98,53.842,.067,0xfff4dd,S.strip)
  b.tile(0,y+.019,s*36.102,129.111,.117,0x8d6843,S.bronze)
  for(let i=-2;i<=2;i++)b.tile(73.28*s,y+.013,i*1.522,16.12,.422,0xe6bb8a,S.paint)
  b.tile(0,y+.017,s*42.02,12.532,.099,0x975c35,S.bronze)
 }
 for(const {u,v} of buses){
  for(const s of ends)b.tile(u+2.507*s,y+.006,v,.12,14.772,white,S.paint)
  b.tile(u,y+.018,v+7.32,5.063,.134,yellow,S.paint)
  b.tile(u,y+.018,v-7.673,4.982,.151,white,S.paint)
  b.tile(u,y+.004,v,2.659,11.426,0x272c2c,S.road)
 }
 for(const s of ends)b.tile(s*37.29,y+.006,-45.782,53.411,2.689,0xd0bdae,S.cobbles)
 b.tile(0,y+.019,-42.816,13.99,7.732,stone,S.terrazzo)
 // Brass sunburst under the south portal, tied to the clock above.
 for(const r of [2.836,3.546,4.287])b.ring([0,y+.038,40.12],r,.052,gold,S.bronze,44)
 for(let j=0;j<24;j++){
  const a=j*TAU/24
  const p=(r:number):V=>[sin(a)*r,y+.037,40.12+cos(a)*r]
  b.beam(p(j%2===0?.583:1.341),p(2.363),.084,teal,S.enamel,.012)
 }
}
function sidewalk(b:Batch,m:Batch,f:Batch,plants:Batch,shrubs:Batch,palm:Palm){
 const r=new RNG(87462)
 for(const {u,v,w,d} of palmPlanters){
  const y=apron
  b.box(u,y+.31,v,w,.641,d,stone,S.pebble)
  b.box(u,y+.621,v,w+.161,.17,d+.089,ivory,S.pebble)
  m.box(u,y+.439,v,w+.08,.182,d+.025,deep,S.teak)
  b.tile(u,y+.713,v,w-.283,d-.254,green,S.grass)
  palm(plants,u,v,r.range(7.919,13.828),r,y+.674)
  for(let i=0;i<9;i++){
   const x=u+r.range(-.372,.372)*w,z=v+r.range(-.362,.362)*d
   shrub(shrubs,x,z,r,4+r.int(4),r.range(1.112,1.652),y+.627)
  }
 }
 for(const {u,v} of bollards){
  b.cyl(u,apron+.566,v,.15,1.112,steel,S.railSteel,8)
  m.cyl(u,apron+1.03,v,.161,.118,yellow,S.lamp,8)
  m.cyl(u,apron+.213,v,.158,.177,black,S.rubber,8)
 }
 for(const {u,v} of highStools){
  b.cyl(u,apron+.69,v,.632,.134,ivory,S.enamel,12)
  b.cyl(u,apron+.339,v,.096,.68,steel,S.railSteel,7)
  for(const s of ends){
   b.cyl(u+s*.927,apron+.433,v,.299,.094,u<0?orange:teal,S.enamel,10)
   b.cyl(u+s*.927,apron+.212,v,.072,.42,black,S.railSteel,6)
   m.cyl(u+s*.361,apron+.871,v,.099,.225,0xff7842,S.enamel,7)
   f.cyl(u+s*.361,apron+.994,v,.101,.03,white,S.enamel,7)
   f.cyl(u+s*.361,apron+1.042,v,.013,.183,ruby,S.enamel,5)
  }
 }
 for(const {u,v} of gardenSeats){
  for(const j of ends)b.box(u+j*1.328,apron+.21,v,.311,.431,.834,stone,S.pebble)
  b.box(u,apron+.481,v,3.586,.151,.791,deep,S.teak)
  b.box(u,apron+.826,v-.382,3.586,.501,.121,deep,S.teak)
  f.box(u,apron+.862,v-.314,3.441,.086,.035,orange,S.teak)
 }
 for(const {u,v} of terminalSeats){
  b.box(u,apron+.375,v,4.041,.144,.336,black)
  for(const j of ends)b.box(u+j*1.719,apron+.217,v,.166,.39,.637,steel,S.railSteel)
  for(let j=-2;j<=2;j++){
   const c=j%2?orange:gold,x=u+j*.79
   b.box(x,apron+.495,v,.7,.118,.625,c,S.enamel)
   b.box(x,apron+.76,v+.293,.692,.582,.137,c,S.enamel)
   f.box(x,apron+.825,v+.222,.423,.066,.016,ink,S.enamel)
  }
 }
}

function coaches(b:Batch,m:Batch,f:Batch){
 motorPool(m,f)
 for(const s of ends){
  const x=s*34.448
  b.box(x,6.012,-44.024,50.218,.421,7.237,ivory,S.pebble)
  b.box(x,6.076,-47.537,50.514,.716,.374,orange,S.enamel)
  b.box(x,6.083,-47.776,50.428,.084,.134,yellow,S.lamp)
  for(let j=-7;j<=7;j++){
   b.box(x+j*3.413,6.282,-44.029,.124,.23,7.023,steel,S.railSteel)
   m.box(x+j*3.413,5.782,-44.029,.186,.153,4.36,white,S.neon)
  }
 }
 for(const {u,v} of postsAtKerb){
  b.box(u,3.004,v,.602,5.996,.611,orange,S.pebble)
  b.box(u,1.137,v,.693,1.894,.702,stone,S.pebble)
  for(const s of ends)m.beam([u,3.584,v],[u+s*1.993,5.998,v],.243,sand,S.pebble)
 }
 for(const {u,v,n} of buses){
  b.box(u,4.894,-46.778,5.217,1.428,.173,ink,S.enamel)
  for(const s of ends){
   b.label(u,4.888,-46.778+.096*s,5.177,1.371,s===1?Math.PI:0,board+17+n%3)
   m.box(u+2.071*s,5.691,-46.782,.114,1.052,.115,steel,S.railSteel)
  }
  m.box(u,4.179,-46.774,4.932,.054,.28,yellow,S.lamp)
  // Stacking cases with brass straps distinguish each bay.
  for(let i=0;i<3;i++){
   const x=u+(i*.642-3.121),z=-45.476,h=[.719,.536,.621][(i+n)%3]
   m.box(x,apron+h*.5,z,.551,h,.475,[red,teal,deep][(n+i)%3],S.enamel)
   f.box(x,apron+h+.074,z,.236,.089,.041,steel,S.railSteel)
   for(const side of ends)f.box(x+side*.149,apron+h*.5,z,.026,h+.016,.487,gold,S.bronze)
  }
 }
}
function perpendicular(b:Batch,m:Batch,p:Span,k:number){
 const {u,v}=p
 b.box(u,.688,v,3.362,1.196,3.124,stone,S.pebble)
 b.box(u,6.014,v,1.494,11.552,1.134,sand,S.pebble)
 for(const s of ends){
  b.box(u+.842*s,6.717,v,.171,10.939,1.331,deep,S.teak)
  m.box(u+.877*s,6.517,v,.206,10.17,.138,orangeLit,S.lamp)
 }
 b.box(u,10.495,v,5.873,7.027,1.407,ink,S.pebble)
 for(const s of ends){
  const a=s===1?Math.PI:0,z=v+s*.721
  b.label(u,8.336,z,5.521,1.273,a,board+(k?2:1))
  b.label(u,7.479,z,5.482,.454,a,board+(k?20:39))
  b.tube([u,11.483,z],[u,11.483,z+.157*s],2.204,red,S.enamel,32)
  for(let i=0;i<4;i++)b.box(u-s*.286*i,10.482+.651*i,z+.228*s,2.844-.574*i,.426,.157,orangeLit,S.neon)
  for(let j=0;j<7;j++)m.box(u+2.901*s,7.734+j*.912,v,.146,.438,1.17,orangeLit,S.lamp)
 }
}
function taxis(b:Batch,m:Batch){
 const {u,v}=pickup
 for(const s of ends){
  b.box(u+s*6.617,2.026,v,.382,4.027,.382,steel,S.railSteel)
  m.box(u+s*6.617,1.783,v,.401,.376,.401,teal,S.enamel)
 }
 b.box(u,4.117,v,15.922,.328,3.515,sand,S.pebble)
 b.box(u,4.452,v+1.631,15.939,.724,.227,teal,S.enamel)
 b.box(u,4.473,v+1.766,3.832,1.157,.192,black)
 b.label(u,4.462,v+1.884,3.721,1.054,Math.PI,board+15)
 m.box(u,3.913,v,14.703,.117,.22,white,S.neon)
 m.tile(u,apron+.008,v+1.884,8.218,1.69,white,S.plate,Math.PI,signUV(board+15))
}
export function buildPlaza(sc:StreetBuilder,palm:Palm){
 const b=new Batch(),m=new Batch(),f=new Batch(),plants=new Batch(),shrubs=new Batch(),ground=new Batch()
 const loc=(a:Batch,fn:()=>void)=>a.place(amber.x,0,amber.z,0,fn)
 loc(ground,()=>apronFloor(ground))
 loc(b,()=>loc(m,()=>loc(f,()=>loc(plants,()=>loc(shrubs,()=>{
  sidewalk(b,m,f,plants,shrubs,palm)
  coaches(b,m,f)
  monoliths.forEach((p,k)=>perpendicular(b,m,p,k))
  taxis(b,m)
 })))))
 sc.shade(amber,145,88,.933)
 for(const {u,v} of buses){
  sc.shade(amAt(u,v),5.68,15.74,.871)
  sc.glow(amAt(u,-45.138),12,0xffb77b,.592)
 }
 for(const {u,v} of palmPlanters)sc.shade(amAt(u,v),10.421,9.126,.847)
 for(const {u,v} of gardenSeats)sc.placeBench?.({...amAt(u,v),yaw:Math.PI,seed:Math.floor(abs(u)*7141+(u<0?41:0)),cover:false})
 for(const {u,v} of terminalSeats)sc.placeBench?.({...amAt(u,v),yaw:0,seed:Math.floor(abs(u)*6461+(u<0?89:0)),cover:true})
 for(const s of ends){
  sc.glow(amAt(0,s*39.728),27.163,0xffb963,.838)
  for(const i of [9,23,37,51])sc.glow(amAt(i*s,38.006),12.012,0xffbd7c,.593)
  sc.glow(amAt(66*s,0),14.258,0xcfefd9,.779)
 }
 sc.glow(amAt(pickup.u,pickup.v),13.473,0x64f0cd,.694)
 sc.attach(ground,GROUND,652,amber.x,amber.z)
 sc.attach(b,SMALL,556,amber.x,amber.z);sc.attach(m,DETAIL,338,amber.x,amber.z);sc.attach(f,FINE,154,amber.x,amber.z)
 plantStreet(sc,plants,new Batch(),shrubs,amber.x,amber.z)
}
