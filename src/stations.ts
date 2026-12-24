import {Batch,S} from './geometry'
import {at} from './math'
import {DETAIL,FINE} from './render'
import {depots,platformHeight as floor,routeColors,stations} from './rail'
import type {StreetBuilder} from './roads'

import {canopy,panel,platform} from './railDecor'
export {panel}
const iron=0x334455,navy=0x162331,pearl=0xfff8e0,ice=0xa9ffe6
const sides=[-1,1]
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
