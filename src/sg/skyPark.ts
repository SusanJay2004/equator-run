import {type V,Batch} from '../geometry'
import {RNG,cos,sin,TAU} from '../math'
import {roofH,roofPose,roofVertex,poolStart,poolEnd,spans,lobbyStops,springboard,serviceKiosks} from './skyPath'
import type {Studio} from './atelier'
import {arc,pi} from './loft'
import {F} from './fabric'
import {bench,planter} from './fixtures'
import {garden,coconut} from './trees'
import {reflectingBasin} from './venues/aquatic'

const ink=0x18202a,gilt=0xc88844,amber=0xffc265,fibre=0xe6d8b9,tan=0xb87b42,metal=0xc2b9af,ice=0x76faff
const sides=[-1,1]
function shades(b:Batch){
 b.cyl(0,1.392,0,.031,2.744,gilt,F.brass,8)
 b.cyl(0,.104,0,.239,.208,ink,F.stone,9)
 for(let j=0;j<12;j++){
  const edge=(u:number,y=0)=>arc([0,y+2.183+.031*Math.cos(u*2*pi),0],1.482,u*TAU/12)
  const pt:V=[0,2.671,0]
  b.tri(pt,edge(j+1),edge(j),j%4?fibre:0xffedc9,F.woven)
  b.beam(edge(j),pt,.016,tan,F.brass)
  b.quad(edge(j),edge(j+1),edge(j+1,-.108),edge(j,-.108),fibre,F.cloth)
  b.beam(edge(j,-.091),edge(j+1,-.091),.019,0x698d81,F.cloth)
 }
 b.cyl(0,2.686,0,.071,.078,gilt,F.brass)
}
function recline(b:Batch,n:number){
 for(const s of sides){
  for(const t of sides)b.box(.449*s,.134,.819*t,.056,.269,.08,gilt,F.brass)
  b.box(.448*s,.224,-.083,.069,.158,2.146,tan,F.wood)
 }
 b.box(0,.236,-.089,.945,.108,2.141,0x855637,F.wood)
 b.box(0,.354,-.314,.959,.148,1.739,fibre,F.woven)
 for(let i=0;i<4;i++){
  const a=-1.082+i*.432
  b.box(0,.427,a,.899,.004,.015,0xb2aba0,F.cloth)
 }
 b.beam([0,.376,.414],[0,.654,.967],.941,fibre,F.woven,.146)
 b.oval(0,.689,.813,.411,.12,.163,0xf3e7d5,F.cloth,10,5)
 if(n%3!==0){
  const c=n%5===2?0xc4734c:0x386e76
  b.box(0,.443,-.779,.843,.029,.459,c,F.cloth)
  for(const s of sides)b.box(0,.462,-.779+s*.171,.829,.012,.033,0xb9d8bd,F.cloth)
 }
}
export function lift(q:Studio,id:number){
 const {x,yaw,z}=lobbyStops[id],{b,w}=q
 const at=yaw??0
 q.place(x+2.624*sin(at),q.a.height.y(x,z),z-2.624*cos(at),at,()=>{
  const label=id?'SKYWAY':'T3   /   SKY PARK'
  b.box(0,1.746,-1.29,3.884,3.821,2.471,ink,F.darkGlass)
  b.box(0,3.67,-.288,4.609,.154,5.664,fibre,F.silver)
  b.box(0,3.579,-.281,4.565,.048,5.612,gilt,F.brass)
  for(const side of sides)b.box(side*2.104,3.514,-.281,.143,.067,5.511,amber,F.strip)
  b.box(0,3.513,2.407,4.169,.074,.108,amber,F.strip)
  b.box(0,3.56,-.429,3.763,.118,4.719,ink,F.steel)
  for(const s of sides){
   b.box(s*.545,1.386,.037,1.061,2.768,.182,0x526271,F.silver)
   b.box(s*.545,1.377,.135,.993,2.693,.017,0x333f4e,F.darkGlass)
   for(const k of [1.19,1.803])b.box(s*k,1.775,.11,.083,3.521,.107,gilt,F.brass)
   b.box(s*1.267,1.452,.092,.026,2.822,.057,ice,F.strip)
   b.box(s*1.522,1.306,.093,.29,.722,.096,ink,F.steel)
   w.name(q.sign,id?'22 M':'56',s*1.522,1.479,.15,.244,.126,pi,amber)
   b.panel(s*1.522,1.207,.151,.099,.099,pi,ice,F.bulb)
   b.box(s*2.189,.024,1.382,.088,.047,2.439,amber,F.strip)
  }
  w.name(q.sign,label,0,3.087,.144,2.129,.284,pi,amber)
  b.box(0,.019,1.327,4.377,.059,2.51,0x737571,F.slab)
  q.light(0,3.144,1.394,7.044,amber,1.39)
 })
}
function pavilion(q:Studio,n:number){
 const {b,w}=q
 for(const k of sides){
  const c=k<0?amber:ice
  for(let i=-5;i<=5;i++){
   const z=i*1.68
   b.box(4.47*k,2.547,z,.195,4.961,.092,gilt,F.brass)
   if(Math.abs(i)>1)b.box(4.576*k,.617,z,.03,1.211,.028,c,F.strip)
   b.box(4.54*k,5.368,z,1.204,.089,.069,tan,F.wood)
  }
  b.box(k*4.559,2.322,0,.192,4.655,5.645,ink,F.steel)
  const label=['T3   /   SKY PARK','INFINITY  POOL','MARINA  BAY  SANDS'][n]
  w.name(q.sign,label,k*4.682,3.916,0,4.167,.469,k*pi/2,amber)
  for(const s of sides){
   b.box(k*4.696,1.645,s*1.431,.194,3.401,2.687,0x344754,F.darkGlass)
   w.name(q.sign,'56',k*4.805,1.714,s*1.431,.481,.408,k*pi/2,fibre)
   for(const v of [0,1])b.box(k*4.798,1.645,s*(.277+v*2.329),.082,3.336,.047,v?amber:gilt,v?F.strip:F.brass)
   b.box(k*4.744,1.39,s*2.889,.137,.594,.169,gilt,F.brass)
  }
  b.panel(k*4.716,3.446,0,5.671,.032,k*pi/2,c,F.strip)
  q.light(k*5.478,3.617,0,9.117,c,1.317)
 }
}
export function belvedere(q:Studio){
 const {b}=q,r=new RNG(351991)
 reflectingBasin(q)
 // Staggered palm screens. Leave an unobstructed path between the
 // chaise longues, hotel cores and the outer deck.
 for(let j=0;j<36;j++){
  const u=.168+j*.02291
  const p=roofPose(u,13.06+.629*sin(j*1.729))
  q.place(p.x,roofH,p.z,p.yaw,()=>{
   b.cyl(0,.347,0,1.394,.754,0x585956,F.stone,10,1.626)
   b.cyl(0,.677,0,1.619,.036,amber,F.strip,10)
   coconut(q.leaves,b,[0,.507,0],r.range(4.627,8.76),r,j%2===0)
   for(let k=0;k<6;k++)garden(q.leaves,...arc([0,.641,0],1.0,k*TAU/6),r.range(1.271,2.732),r,r.pick([4,11,12,13]))
  })
  if(j%4===0)q.light(p.x,roofH+.823,p.z,9.13,amber,.93)
 }
 const pad=springboard
 q.place(pad.x,roofH,pad.z,pad.yaw,()=>{
  b.box(0,.016,.042,4.474,.115,6.086,ink,F.perforated)
  b.box(0,-.119,-1.528,4.621,.174,3.502,gilt,F.brass)
  for(const s of sides){
   b.box(s*2.197,.127,.044,.069,.06,6.12,amber,F.bulb)
   for(let i=0;i<6;i++){
    const z=2.371-i*.786
    b.beam([0,.092,z-.326],[s*.738,.092,z],.134,i<3?amber:ice,F.strip,.021)
   }
   b.cyl(s*2.133,1.059,.667,.069,2.122,ink,F.steel,10)
   b.cyl(s*2.133,2.04,.667,.071,.613,amber,F.bulb,10)
  }
  b.box(2.816,.732,.866,.141,1.481,.144,gilt,F.brass)
  b.box(2.816,1.416,.866,1.694,1.142,.169,ink,F.steel)
  for(const k of sides)b.box(2.816,1.416+k*.554,.949,1.694,.026,.022,amber,F.strip)
  q.w.name(q.sign,'WINGSUIT',2.816,1.549,.962,1.483,.216,pi,amber)
  q.w.name(q.sign,'BAY   /   2070',2.816,1.192,.962,1.283,.128,pi,0xffffff)
 })
}
export function skyDetail(q:Studio){
 const {b}=q,r=new RNG(39111)
 lift(q,0)
 for(const [n,p] of serviceKiosks.entries())q.place(p.x,p.y,p.z,p.yaw,()=>pavilion(q,n))
 // Light strips and guide tracks follow the curve of the hull.
 for(let j=2;j<spans;j++){
  const isPool=j>=poolStart&&j<poolEnd
  const pt=(i:number,d:number,y:number)=>roofVertex(i/spans,d,roofH+y,true)
  if(j>=6)for(const x of [-4.71,-4.524,10.823,11.041]){
   const on=x<0&&isPool||x>0&&j>13
   b.beam(pt(j,x,.009),pt(j+1,x,.009),on?.035:.041,on?amber:0x654532,on?F.strip:F.wood,.01)
  }
  if(isPool&&j%2===1){
   b.beam(pt(j,-5.067,-.171),pt(j+1,-5.067,-.171),.092,ice,F.bulb,.038)
   if(j%4===1)q.light(...pt(j,-5.42,.541),5.18,ice,1.431)
  }
  if(j>=8&&j%3===0){
   const p=roofPose((j+.182)/spans,15.379)
   bench(b,p.x,p.y,p.z,2.828,p.yaw+pi/2)
   if(j%2===0)q.guest(p.x,p.y,p.z,p.yaw+pi/2,2354+j*53,.51)
  }
 }
 for(let i=0;i<60;i++){
  const t=(poolStart+.791+(poolEnd-poolStart-1.582)*(i+.023)/60)/spans
  if(Math.abs(t-.427)<.013||i%10===4||Math.abs(t-.52)<.011)continue
  const p=roofPose(t,-1.418,-pi/2)
  q.place(p.x,p.y,p.z,p.yaw,()=>{
   recline(b,i)
   if(i%2===0){
    b.cyl(.777,.224,.032,.274,.363,tan,F.wood,10,.173)
    b.cyl(.777,.414,.032,.332,.024,fibre,F.stone,10)
    if(i%4){
     b.cyl(.776,.528,-.103,.064,.198,0xeb9755,F.darkGlass,9)
     b.tube([.761,.54,-.103],[.818,.71,-.176],.011,ice,F.silver)
    }
   }
   if(i%3===1)q.place(-.193,0,.934,0,()=>shades(b))
  })
 }
 for(let j=0;j<=7;j++){
  const i=(poolStart+.861+(poolEnd-poolStart-1.612)*j/7)/spans,p=roofPose(i,-5.039,-pi/2)
  q.place(p.x,p.y,p.z,p.yaw,()=>{
   for(const s of sides){
    b.cyl(s*.313,.297,.34,.032,.61,metal,F.brass)
    b.cyl(s*.313,-.236,-.297,.032,1.662,metal,F.brass)
    b.beam([s*.313,.594,-.297],[s*.313,.594,.34],.053,metal,F.brass)
    b.cyl(s*.313,.012,.34,.074,.027,metal,F.brass,9)
   }
   for(let k=0;k<4;k++)b.box(0,-.165-k*.261,-.297,.631,.049,.107,metal,F.silver)
  })
 }
 for(let j=0;j<18;j++){
  const t=.136+j*.046
  const pos=roofPose(t,-10.504+(j%3-1)*1.14)
  if(t>=.312&&t<=.813||j===0)continue
  q.place(pos.x,pos.y,pos.z,pos.yaw,()=>{
   planter(b,q.leaves,0,0,0,pi/2,5.191,r)
   if(j%3)coconut(q.leaves,b,[0,.355,0],r.range(4.32,6.11),r,true)
   bench(b,-1.406,0,.181,2.184,-pi/2)
   if(j%4!==2)q.guest(-1.406,0,.181,-pi/2,7937+j*162,.509)
  })
 }
 // Loose groups facing the skyline, clear of the takeoff run.
 for(let i=0;i<18;i++){
  if(i>=7&&i<14||i===2||i===5||i===15)continue
  const t=[.067,.071,.082,.106,.111,.117,.128,.129,.146,.154,.166,.175,.176,.182,.207,.21,.239,.243][i]
  const p=roofPose(t,-(i<3?10.177:i<6?12.173:13.419)-r.range(-.062,1.852),-pi/2)
  q.guest(p.x,p.y,p.z,p.yaw+r.range(-1.127,1.527),i*76+21191)
 }
}
