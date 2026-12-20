import {Batch,S} from './geometry'
import {at} from './math'
import {DETAIL,FINE} from './render'
import {carriageDoors,coachGap,depots,platformHeight as floor,routeColors,stations} from './rail'
import type {StreetBuilder} from './roads'
import {wordmarkUV} from './wayfinding'

const enamel=0xd2dedc,iron=0x334455,navy=0x162331,bronze=0x99654c,pearl=0xfff8e0,ice=0xa9ffe6
const sides=[-1,1]
export function panel(b:Batch,x:number,y:number,z:number,w:number,h:number,yaw:number,id:number){
 b.panel(x,y,z,w,h,yaw,0xffffff,S.lit,wordmarkUV(id))
}
function pavilion(b:Batch,l:Batch,p:typeof stations[number],side:number,accent:number){
 const top=floor+4.61,x=24.13,z=13.137*side
 // Metal ribs, tinted central glazing, stairs indicator and a street-level
 // rain canopy wide enough to see from the other side of the avenue.
 b.box(x,top*.5,z,4.32,top,3.216,0x526e79,S.glass)
 for(const v of sides)for(const u of sides){
  b.box(x+v*2.12,top*.5,z+u*1.611,.241,top,.163,iron,S.railSteel)
  b.box(x+v*2.128,top*.5,z+u*1.706,.081,top,.05,accent,S.strip)
 }
 for(let i=1;i<=4;i++)b.box(x,4.13*i,z,4.504,.175,3.46,0x87929c,S.railSteel)
 b.box(x-2.165,2.287,z,.205,4.571,3.381,navy)
 for(const u of sides){
  l.box(x-2.309,1.465,z+.538*u,.06,2.82,1.04,0xa4acae,S.railSteel)
  l.box(x-2.343,1.689,z+.47*u,.057,1.351,.537,0x31404d,S.window)
  l.box(x-2.319,1.656,z+1.174*u,.093,3.19,.176,0xe6dfcb,S.enamel)
  l.box(x-2.309,1.37,z+1.439*u,.126,.593,.204,0x3f5863,S.railSteel)
  l.box(x-2.39,1.39,z+1.439*u,.058,.122,.092,ice,S.strip)
 }
 l.box(x-2.34,3.064,z,.117,.073,2.23,pearl,S.lamp)
 panel(l,x-2.291,3.458,z,2.88,.662,-Math.PI/2,83)
 b.box(x-2.791,4.294,z,9.98,.364,4.632,iron,S.railSteel)
 b.box(x-2.864,4.307,z,10.06,.147,4.713,accent,S.strip)
 l.box(x-5,4.099,z,4.747,.066,1.233,pearl,S.lamp)
 for(const k of sides){
  const yaw=k===1?Math.PI:0
  b.box(x-2.72,4.872,z+2.281*k,7.91,1.261,.19,iron)
  panel(b,x-2.72,4.898,z+2.397*k,7.8,1.198,yaw,56+p.id)
  l.box(x-7.245,2.08,z+k*1.72,.191,4.137,.207,0xadb4bd,S.railSteel)
  l.box(x-7.254,2.48,z+k*1.731,.203,.582,.229,accent,S.enamel)
  for(let j=0;j<5;j++)l.box(x+1.617-j*.731,8.49,z+k*1.629,.173,11.503,.135,0x667987,S.railSteel)
  panel(l,x,7.565,z+k*1.777,3.824,1.003,yaw,66+p.id)
 }
 l.box(x-7.821,3.56,z,.211,.678,4.35,navy)
 panel(l,x-7.949,3.56,z,4.256,.675,-Math.PI/2,56+p.id)
 l.tile(x-4.526,.189,z,4.667,.445,0xfca82f,S.tactile)
 l.tile(x-6.813,.187,z,.486,4.344,0xfca82f,S.tactile)
 b.box(x,floor-.636,side*11.763,6.77,1.167,4.292,0x82919a,S.concrete)
 b.box(x,top+.15,side*12.342,6.94,.472,5.802,iron,S.railSteel)
 const z1=side*10.361
 b.box(x,18.056,z1,5.833,4.47,.53,iron,S.enamel)
 b.box(x,floor+1.392,z1-side*.326,2.06,2.772,.297,0xb0b8b2,S.railSteel)
 l.box(x,floor+1.36,z1-side*.485,.041,2.777,.021,iron)
 panel(l,x,floor+3.267,z1-side*.388,3.473,.788,side>0?0:Math.PI,82)
}
function shade(z:number){
 const r=z/11.61
 return 24.1-3.217*r*r+.633*r*r*r*r
}
function canopy(b:Batch,l:Batch,n:Batch,ink:number){
 const w=37.258
 for(let j=-7;j<7;j++){
  const a=j*1.681,z=a+1.681,y=shade(a),f=shade(z)
  b.quad([-w,y,a],[w,y,a],[w,f,z],[-w,f,z],j===-1||j===0?0x38649a:enamel,j===-1||j===0?S.window:S.paint)
  b.quad([-w,y-.212,a],[w,y-.212,a],[w,f-.212,z],[-w,f-.212,z],j===-1||j===0?0xc5eeff:0x738186,j===-1||j===0?S.strip:S.enamel)
  for(const side of sides)b.beam([side*w,y-.184,a],[side*w,f-.184,z],.403,0x8e9c9d,S.railSteel,.33)
  for(let k=-3;k<=3;k++){
   const x=k*10.367
   l.beam([x,y-.341,a],[x,f-.341,z],.342,0x7e959c,S.railSteel,.165)
  }
 }
 for(const s of sides){
  b.box(0,21.326,11.58*s,74.63,.742,.61,iron)
  b.box(0,21.436,11.912*s,74.72,.32,.073,ink,S.strip)
  b.box(0,21.043,11.92*s,74.698,.076,.063,pearl,S.strip)
  for(let j=2;j<=13;j++){
   const z=j*.846
   l.box(0,shade(z)-.349,z*s,74,.16,.056,j%3?0xb1bfc2:bronze,S.enamel)
  }
  for(let k=-3;k<=3;k++){
   const x=k*10.367
   b.box(x,18.826,8.959*s,.38,6.3,.363,0x657980,S.railSteel)
   b.beam([x,19.592,8.959*s],[x,22.76,5.273*s],.184,0xa1b6bd,S.railSteel,.312)
   l.beam([x,19.832,8.96*s],[x,21.63,10.884*s],.172,0xa0b5bf,S.enamel,.249)
   l.box(x,floor+.739,8.96*s,.519,1.524,.571,0xa2b6bf,S.railSteel)
   n.box(x,17.168,8.96*s,.523,.217,.574,ink,S.strip)
   l.box(x,21.791,6.65*s,9.63,.19,.48,navy,S.enamel)
   l.box(x,21.647,6.65*s,9.39,.067,.344,pearl,S.lamp)
  }
 }
}
function platform(b:Batch,l:Batch,n:Batch,p:typeof stations[number],s:number,ink:number){
 const inward=s===1?0:Math.PI,outward=Math.PI-inward
 const y=floor
 b.box(0,y-.762,s*7.238,68.99,1.504,6.486,0xb4bfbd,S.concrete)
 b.tile(0,y,s*7.238,68.93,6.478,0xc0c7c4,S.terrazzo)
 b.box(0,14.128,s*10.272,69.49,2.729,.69,0x455763,S.railSteel)
 b.box(0,14.102,s*10.681,69.59,1.47,.238,iron)
 b.box(0,12.961,s*10.731,69.78,.172,.092,ink,S.strip)
 b.box(0,15.327,s*10.731,69.79,.233,.084,0x899ca2,S.railSteel)
 b.box(0,16.102,s*10.201,68.93,.693,.381,iron,S.railSteel)
 b.box(0,17.327,s*10.201,68.76,.119,.119,0xc3c6b8,S.railSteel)
 b.box(0,15.816,s*4.024,68.96,.116,.066,0xe2c593,S.enamel)
 for(const x of [-20.69,0,18.03]){
  b.box(x,14.169,s*10.885,11.7,2.248,.298,navy)
  panel(b,x,14.166,s*11.053,11.517,2.184,outward,56+p.id)
 }
 l.tile(0,y+.012,s*5.376,68.74,.368,0xf4b127,S.tactile)
 l.tile(0,y+.016,s*4.69,68.73,.113,0xfbb737,S.strip)
 l.tile(0,y+.019,s*7.826,68.72,.074,ink,S.enamel)
 for(const side of sides){
  l.box(side*33.946,16.421,s*7.181,.211,1.45,6.489,iron,S.railSteel)
  l.box(side*33.946,17.261,s*7.181,.214,.064,6.491,0xdfe1ce,S.railSteel)
 }
 for(let j=-13;j<=13;j++){
  const x=j*2.6
  l.box(x,16.779,s*10.201,.103,1.126,.138,0x718891,S.railSteel)
  n.box(x,16.844,s*10.201,.06,.873,.066,0xafd5ed,S.railSteel)
  if(j<13)for(const y of [16.575,16.879,17.099])n.box(x+1.3,y,s*10.201,2.604,.028,.038,0x8aa3a8,S.railSteel)
 }
 for(const x of [-13.5,10.6]){
  const z=8.613*s
  l.box(x,y+.461,z,7.45,.152,.676,0x598b9d,S.enamel)
  l.box(x,y+.891,z+.31*s,7.42,.846,.222,0x53849b,S.enamel)
  for(const side of sides)l.box(x+2.71*side,y+.219,z,.21,.44,.547,iron,S.railSteel)
  for(let j=-4;j<=4;j++){
   const cx=x+j*.837
   n.box(cx,y+.562,z,.79,.072,.564,j===-4?0xff6745:0x84c3cd,S.enamel)
   n.box(cx,y+.894,z+.19*s,.795,.513,.115,j===-4?0xff6745:0x78b8c3,S.enamel)
  }
  l.box(x,18.476,z+s*.864,6.76,1.735,.233,navy,S.enamel)
  panel(l,x,18.496,z+s*.727,6.59,1.589,inward,76+p.line)
 }
 // Help buttons and a reload machine at the west end.
 l.box(-26.5,17.162,8.864*s,4.022,2.712,1.091,navy,S.enamel)
 panel(l,-26.5,18.189,8.283*s,3.896,.671,inward,87)
 for(let k=-1;k<=1;k++){
  const x=-26.5+k*1.287
  n.box(x,16.913,s*8.247,1.211,1.906,.328,0xbbc8c3,S.railSteel)
  n.box(x,17.405,s*8.064,1.013,.643,.119,0x467fd1,S.strip)
  n.box(x,17.406,s*7.987,.376,.048,.068,pearl,S.strip)
  n.box(x,16.913,s*8.064,.694,.094,.102,navy)
  n.box(x,16.501,s*8.064,.914,.164,.164,navy)
 }
 for(let j=-1;j<=1;j++){
  const x=coachGap*j
  const dest=p.line*2+(s<0?0:1)
  const yy=19.388
  l.box(x,yy,6.513*s,4.6,1.174,.363,iron,S.enamel)
  for(const k of sides){
   panel(l,x,yy,(6.513+.198*k)*s,4.543,1.093,k===1?outward:inward,78+dest)
   l.box(x+k*1.83,20.747,6.513*s,.05,1.711,.08,0x8299ac,S.railSteel)
  }
  const c=x+(j===-1?-2.7:j===1?-.616:1.31)
  l.box(c,18.075,s*10.184,4.74,1.162,.149,navy)
  panel(l,c,18.075,s*10.096,4.639,1.129,inward,66+p.id)
  for(const d of carriageDoors){
   const px=x+d
   const a=d<0?2.91:2.87
   for(const u of sides){
    const h=d===0||d*u<0?a-.906:3.232
    l.box(px+u*(h*.5+.906),16.391,s*4.228,h,1.074,.108,0x3f505a,S.railSteel)
    n.box(px+u*(h*.5+.906),16.53,s*4.228,h,.646,.13,0x8eafb4,S.enamel)
    l.box(px+u*(h*.5+.906),16.981,s*4.228,h,.123,.153,0x344b57,S.enamel)
    l.box(px+.894*u,16.408,s*4.228,.156,1.242,.254,navy,S.enamel)
    l.box(px+.894*u,17.051,s*4.228,.143,.099,.227,ice,S.strip)
    n.tile(px+1.184*u,y+.022,s*5.99,.127,2.43,ink,S.enamel)
    n.tile(px+1.534*u,y+.022,s*6.281,.126,1.758,ink,S.enamel)
    n.tile(px+.329*u,y+.018,s*5.664,.142,.876,0xf5f8ec,S.enamel)
   }
   n.tile(px,y+.034,s*4.946,1.9,.338,0xffffff,S.way,inward,wordmarkUV(84))
  }
 }
}
export function stationHalls(sc:StreetBuilder){
 const b=new Batch()
 for(const p of stations){
  const l=new Batch(),n=new Batch(),ink=routeColors[p.line]
  b.place(p.cx,0,p.cz,0,()=>l.place(p.cx,0,p.cz,0,()=>n.place(p.cx,0,p.cz,0,()=>{
   b.box(0,13.487,0,69.735,1.456,20.81,0x969fa1,S.concrete)
   b.box(0,12.6,0,69.77,.412,15.392,iron)
   canopy(b,l,n,ink)
   for(const side of sides){
    platform(b,l,n,p,side,ink);pavilion(b,l,p,side,ink)
    for(let i=-3;i<=3;i++){
     const x=10.3*i
     l.box(x,12.323,5.692*side,8.371,.18,.36,pearl,S.lamp)
     l.box(x,12.485,8.741*side,.581,.84,3.237,iron)
    }
   }
  })))
  sc.attach(l,DETAIL,220,p.cx,p.cz)
  sc.attach(n,FINE,96,p.cx,p.cz)
  sc.shade(at(p.cx,p.cz),84,40,.594)
  for(const s of sides){
   sc.glow(at(p.cx+18.6,p.cz+s*13.112),12.8,0xffdea6,.823)
   for(let x=-24;x<=24;x+=12)sc.glow(at(p.cx+x,p.cz+s*5.826),14,0x97c7ef,.284)
  }
 }
 for(const z of [-290,670])for(const x of depots){
  b.box(x,13.77,z,76,1.45,12.85,0x79868f,S.concrete)
  b.box(x,20.985,z,76,.771,12.85,0x667e8f,S.railSteel)
  for(const s of sides){
   b.box(x,17.491,z+5.394*s,76,6.69,1.13,0x859fa8,S.wall)
   b.box(x,19.892,z+6*s,76,.198,.129,ice,S.strip)
   b.box(x,15.018,z+6*s,76,.377,.137,0x3b484d)
   for(let j=-3;j<=3;j++)b.box(x+j*11,6.359,z+2.458*s,.591,13.4,.514,0x879399,S.concrete)
  }
  b.box(x,17.526,z,1.4,6.75,11.1,navy)
 }
 sc.attach(b)
}
