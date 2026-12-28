import {Batch,type V,tone} from '../../src/geometry'
import {cos,sin,lerp,TAU,smooth} from '../../src/math'
import {C,type Cut} from '../../src/sg/cut'
import {cord,piece,seam,pocket,type Sample} from '../../src/sg/garment'
import {sculpt,pipe,pi} from '../../src/sg/loft'

/** Every decoration follows the same warped textile as its underlying
 * panel. Work in wrap angle and millimetres, before welding weights. */
export function detailing(kit:number,c:Cut,b:Batch,s:Sample,hem:number){
 const {cfg:{lit,base,band,accent,coat}}=c
 const piping=0xb79b72
 const back=(x:number,y:number,d=6)=>s(pi+x/168,y,d)
 const bead=(v:V,r:number,col:number,m=C.chrome)=>b.oval(...v,r,r,r,col,m,9,6)
 const loop=(cx:number,y:number,rx:number,ry:number,col:number,m:number,r:number,d=7,t0=0,t1=TAU)=>{
  pipe(b,t=>{const a=lerp(t0,t1,t);return back(cx+rx*cos(a),y+ry*sin(a),d)},Math.max(12,Math.ceil(12*(t1-t0))),r*.001,col,m,6)
 }
 const petals=(cx:number,y:number,angle:number,count:number,radius:number,col:number,d:number)=>{
  for(let k=0;k<count;k++){
   const a=angle+TAU*k/count
   const sample=(u:number,v:number)=>{
    const l=radius*(.08+.89*v),w=radius*(.46-.76*(v-.68)**2)*Math.pow(Math.max(.0001,sin(v*pi)),.578)*(2*u-1)
    return back(cx+cos(a)*l+sin(a)*w,y+sin(a)*l-cos(a)*w,d+1.4*sin(v*pi)+.019*w)
   }
   sculpt(b,sample,7,10,tone(col,.84+.16*cos(k*3.42)),C.crest)
   pipe(b,t=>sample(.54,t*.81),7,.00086,lit,C.foil,5)
  }
  bead(back(cx,y,d+1.3),.0075,piping)
 }
 if(kit===1){
  // An articulated radio pack with a glass signal strip and webbing.
  for(const k of [-1,1]){
   const f=(y:number)=>pi+k*(.402+.155*(y-1180)/309)
   piece(b,s,y=>f(y)-.092,y=>f(y)+.092,1172,1513,coat,C.web,6.4,7,35)
   seam(b,s,f,1180,1509,1.91,lit,C.glow,8.5,25)
   const trunk=(h:number)=>k*(.849+.217*smooth(1241,1340,h)-.115*smooth(1444,1513,h))
   piece(b,s,h=>trunk(h)-.117,h=>trunk(h)+.117,1160,1515,coat,C.web,6.6,7,47)
   for(let j=0;j<3;j++)piece(b,s,h=>trunk(h)-.096,h=>trunk(h)+.096,1295+j*11,1299+j*11,lit,C.crest,9.34,6,2)
  }
  pocket(b,s,1214,1451,pi,.39,0x1b2333,C.leather,26)
  pocket(b,s,1229,1294,pi,.299,accent,C.knit,31)
  for(let j=0;j<7;j++)piece(b,s,pi-.21+j*.066,pi-.169+j*.066,1356,1393+8*sin(j*2.07),lit,j%3?C.glow:C.foil,29,4,4)
 }else if(kit===2){
  // Katong tile bands, completed with folded placket and porcelain snaps.
  for(let i=-2;i<=2;i++)for(let j=0;j<3;j++){
   const x=i*57,y=1228+j*84
   const col=(i+j)&1?accent:band
   petals(x,y,.785,4,33,col,5.9)
   loop(x,y,26,28,accent,C.crest,.849,5.11)
  }
  for(const k of [-1,1]){
   const curve=(h:number)=>k*(.327+.385*(h-1461)/64)
   piece(b,s,h=>curve(h)-.157,h=>curve(h)+.158,1461,1525,accent,C.knit,9.7,7,13)
   for(let j=0;j<5;j++)bead(s(k*.489,1207+j*31,8.1),.0043,accent,C.ceramic)
  }
 }else if(kit===3){
  // Screen-right is positive x on the rear panel. Advancing the
  // garment's wrap angle past pi moves towards negative x.
  const lines:[[number,number],[number,number]][]=[
   [[-84,1426],[-18,1426]],[[-18,1426],[-18,1240]],[[-18,1240],[-84,1240]],[[-84,1240],[-84,1426]],
   [[16,1426],[86,1426]],[[86,1426],[37,1240]]]
  for(const [[u,v],[x,y]] of lines){
   const a=Math.atan2(y-v,x-u)
   for(const w of [13.,9.]){
    const span=Math.hypot(x-u,y-v)
    const pad=(w===13?8.4:5.3)/span
    const number=(j:number,k:number)=>{
     const t=k*(1.+pad*2)-pad
     return back(-lerp(u,x,t)-w*(j*2-1)*sin(a),lerp(v,y,t)-w*(j*2-1)*cos(a),w===13?5.7:7.95)
    }
    sculpt(b,number,6,Math.max(12,Math.ceil(span/6.)),w===13?coat:lit,w===13?C.web:C.crest,true)
    if(w===13)for(const j of [.035,.965])pipe(b,t=>number(j,t),26,.00083,accent,C.web,4)
   }
  }
  for(const k of [-1,1]){
   piece(b,s,pi+k*.96-.19,pi+k*.96+.19,hem+20,1461,accent,C.mesh,6.,7,38)
   for(let j=0;j<4;j++){
    const track=(h:number)=>k*(.696+j*.052+.342*smooth(1266,1342,h))
    seam(b,s,track,1177,1438-18*j,1.787,j%2?lit:band,C.crest,6.94,41)
    bead(s(track(1438-18*j),1438-18*j,7.),.0024,lit,C.glow)
   }
  }
 }else if(kit===4){
  // Jacket yoke shielding the zip. Bolted toggles pair with the shoulder tapes.
  piece(b,s,1.626,TAU-1.626,1374,1525,band,C.nylon,5.,41,23)
  piece(b,s,1.66,TAU-1.66,1373,1391,coat,C.leather,8.,43,4)
  piece(b,s,1.67,TAU-1.67,1382,1387,lit,C.glow,9.,43,3)
  for(let j=0;j<11;j++){
   const x=pi+.112*(j-5)
   seam(b,s,y=>x+(y-1200)*.002,1205+(j%3)*17,1283+(j%2)*31,2.07,j%3===1?lit:coat,j%3===1?C.glow:C.crest,7.1,9)
  }
  for(const k of [-1,1]){
   pocket(b,s,1184,1307,k*.718,.185,tone(base,.694),C.nylon,12)
   for(let j=0;j<3;j++)bead(s(k*.631,1194+j*46,13),.006,coat,C.trim)
  }
 }else if(kit===5){
  for(const k of [-1,1]){
   const line=(y:number)=>k*(.258+.437*(y-1256)/249)
   const spread=(y:number)=>.027+.152*(y-1256)/249
   piece(b,s,y=>line(y)-spread(y),y=>line(y)+spread(y),1256,1500,accent,C.knit,10.,12,29)
   seam(b,s,y=>line(y)+k*spread(y),1256,1500,1.43,lit,C.foil,11.74,29)
   for(let j=0;j<3;j++)bead(s(k*.303,1182+43*j,9.71),.0068,piping)
   seam(b,s,y=>pi+k*(.492+.25*sin(y*.018)),hem+17,1516,2.39,band,C.web,4.1,51)
  }
  loop(0,1373,58,58,piping,C.foil,2.)
  loop(0,1373,49,49,piping,C.foil,.957)
  petals(0,1373,.5236,6,42,piping,6.1)
 }else if(kit===6){
  // Magnolia bough with overlapping petals and pairs of frog closures.
  cord(b,s,[[2.436,1182],[2.63,1275],[3.231,1327],[3.327,1403],[3.816,1488]],piping,C.foil,2.9,5.3,69)
  for(const [x,y,h,r] of [[9,1351,.556,78],[-89,1262,-.74,39],[77,1448,1.19,36]])
   petals(x,y,h,5,r,band,7.6)
  for(const k of [-1,1])for(let i=0;i<4;i++){
   const h=1204+i*42
   cord(b,s,[[k*.28,h],[k*.488,h+9.8],[k*.564,h],[k*.463,h-9],[k*.3,h]],lit,C.web,1.916,9,16)
   bead(s(k*.296,h,9.5),.0051,piping)
  }
 }else if(kit===7){
  for(const k of [-1,1]){
   for(let j=0;j<4;j++){
    const a=lerp(.07,1.31,j/3)
    cord(b,s,[[pi+k*.013,1211],[pi+k*(.134+.28*a),1300],[pi+k*(.127+.536*a),1381],[pi+k*a,1481-j*17]],j%2?lit:accent,C.foil,2.31,7.14,24)
   }
   for(let j=0;j<3;j++)piece(b,s,k*.76-.13,k*.76+.13,1277+j*19,1287+j*19,j===1?lit:coat,C.crest,7.47,6,2)
  }
  for(let j=1;j<=4;j++)loop(0,1376,12*j,12*j,lit,j===2?C.glow:C.foil,2.51,9.4)
  cord(b,s,[[pi-.445,1375],[pi+.445,1375]],lit,C.chrome,2.9,12.,18)
 }
}
