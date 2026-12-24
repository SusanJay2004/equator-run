import {cos,sin,TAU,offset} from '../../math'
import type {Batch,V} from '../../geometry'
import type {Monuments,Studio} from '../atelier'
import {F} from '../fabric'

// Four adjacent Smith Street terraces (OSM 172769429, 172769358,
// 172769340 and 172769323). The rooftop school is fictional.
export const ring={x:-937.01,z:354.87,y:13.478,yaw:.5261}
export const guildDoor={id:'spar',title:'瑞声会馆',en:'Smith Street · South Fist',mode:'foot' as const,
 ...offset(ring,ring.yaw,-13.32),yaw:ring.yaw,tilt:.134,group:'生活'}
export const kungLetters=['瑞 聲 會 館','南 拳','RUI  SHENG','SOUTH   FIST','2 0 7 0','龍','虎','静','勁','行','意','同','心']
const brass=0xe9a657,iron=0x292737,ink=0x101929,pearl=0xfde1a7
const sides=[-1,1],jade=0x56ffe4,rust=0x9c2d1d,warm=0xff9442
const pi=Math.PI
function ringLine(b:Batch,r:number,y:number,w:number,col:number,m=F.brass as number,n=128){
 const pt=(d:number,a:number):V=>[d*sin(a),y,d*cos(a)]
 for(let j=0;j<n;j++){
  const a=TAU*j/n,z=TAU*(j+1)/n
  b.quad(pt(r,a),pt(r+w,a),pt(r+w,z),pt(r,z),col,m)
 }
}
function light(q:Studio,x:number,y:number,z:number,r:number){
 const {b}=q,h=r*1.22
 b.oval(x,y,z,r,h,r,0xe62b12,F.lantern,18,11)
 for(const s of sides){
  b.cyl(x,y+s*h*.938,z,r*.411,r*.174,iron,F.silver,12)
  b.cyl(x,y+s*h*.837,z,r*.58,r*.059,brass,F.brass,12)
 }
 b.cyl(x,y+h*1.611,z,r*.048,h*1.271,ink,F.dark,5)
 b.cyl(x,y-h*1.309,z,r*.089,h*.55,warm,F.silk,7,r*.049)
}
function entrance(q:Studio){
 const {b,w}=q
 const h=ring.y
 q.place(ring.x,0,ring.z,ring.yaw+pi,()=>{
  b.box(0,h*.5,-9.931,3.328,h,.234,0x274043,F.shutter)
  for(const s of sides){
   b.box(1.741*s,2.032,-10.187,.385,4.07,.654,0x70201d,F.wood)
   b.cyl(1.741*s,.435,-10.279,.283,.864,0x3b3941,F.stone,8)
   b.cyl(1.741*s,1.008,-10.279,.206,.06,brass,F.brass,8)
   b.box(s*.74,1.611,-10.136,1.442,2.934,.169,0x5a201b,F.wood)
   for(let j=0;j<6;j++){
    b.box(s*.767,2.015+j*.172,-10.236,1.369,.042,.099,brass,F.brass)
    b.box(s*(.167+j*.238),2.517,-10.231,.041,1.032,.084,brass,F.brass)
   }
   b.box(s*.687,2.481,-10.231,1.178,.941,.018,0xb05826,F.window)
   b.cyl(s*.194,1.546,-10.281,.043,.541,brass,F.brass,11)
   for(let j=1;j<10;j++)b.box(s*1.599,4.056+j*.949,-10.032,.19,.09,.221,brass,F.brass)
   light(q,s*1.64,3.073,-10.804,.314)
  }
  b.box(0,4.361,-10.671,5.069,.348,1.75,ink,F.silver)
  b.box(0,4.19,-11.406,4.93,.065,.148,warm,F.strip)
  b.box(0,3.72,-10.349,4.021,1.041,.521,ink,F.paint)
  w.name(q.sign,kungLetters[0],0,3.833,-10.621,2.697,.482,0,pearl)
  w.name(q.sign,kungLetters[2],0,3.404,-10.621,1.682,.15,0,jade)
  q.light(0,2.954,-11.077,7,0xffb25b,1.45)
 })
}
function mat(q:Studio){
 const b=q.b
 b.box(0,-.561,0,20.526,1.112,19.875,0x56291f,F.wood)
 b.box(0,-.867,0,20.76,.147,19.965,brass,F.brass)
 b.box(0,-1.005,0,20.914,.084,20.055,0xff7239,F.strip)
 for(let i=-28;i<=28;i++){
  b.box(0,.002,i*.344,20.311,.061,.339,[0x5b3526,0x5c3024,0x63342b,0x583225][(i+28)%4],F.wood)
 }
 b.cyl(0,.112,0,7.536,.187,0x462f29,F.wood,96)
 b.cyl(0,.185,0,7.257,.12,0x29373e,F.woven,112)
 ringLine(b,7.106,.246,.059,brass)
 ringLine(b,6.454,.247,.074,brass)
 ringLine(b,6.581,.248,.031,brass)
 ringLine(b,2.598,.246,.014,0xd4b267)
 ringLine(b,2.469,.247,.049,0xb99956)
 ringLine(b,1.639,.246,.021,0xc2a665)
 for(let j=0;j<80;j++){
  const a=j*TAU/80
  b.tile(6.85*sin(a),.248,6.85*cos(a),.039,j%5?.157:.388,j%5?brass:pearl,F.brass,-a)
 }
 for(let j=0;j<8;j++)b.place(0,0,0,j*pi/4,()=>{
  const pattern=[7,3,5,1,2,4,0,6][j]
  for(let i=0;i<3;i++){
   const z=1.892+i*.169
   if(pattern>>i&1)b.tile(0,.248,z,.774,.09,0xc3a766,F.brass)
   else for(const sign of sides)b.tile(sign*.231,.248,z,.308,.09,0xc3a766,F.brass)
  }
 })
 // The two fish are inlaid in the floor, concentric with the fight space.
 b.cyl(0,.244,0,1.41,.009,0x182431,F.paint,84)
 const p=(x:number,z:number):V=>[x,.25,z]
 const a=(t:number):V=>p(sin(t)*1.408,cos(t)*1.408)
 for(let i=0;i<48;i++){
  const t=i*pi/48,e=(i+1)*pi/48
  b.tri(p(0,0),a(t),a(e),0x9f8353,F.brass)
 }
 for(const s of sides){
  b.cyl(0,.25,s*.704,.704,.003,s<0?0x182431:0x9f8353,s<0?F.paint:F.brass,46)
  b.cyl(0,.254,s*.704,.17,.004,s<0?0x9f8353:0x182431,s<0?F.brass:F.paint,28)
 }
}
function school(q:Studio){
 const {b,w,sign}=q
 entrance(q)
 q.place(ring.x,ring.y,ring.z,ring.yaw,()=>{
  mat(q)
  // A light ring above the platform, hung from the roof trusses. The
  // near side lights the fighters, the far side defines the silhouette.
  const head=6.13
  for(let i=0;i<40;i++){
   const a=TAU*i/40,t=TAU*(i+1)/40
   const hook=(s:number,y:number):V=>[4.3*sin(s),y,4.3*cos(s)]
   b.beam(hook(a,head),hook(t,head),.101,iron,F.silver)
   b.beam(hook(a,head-.071),hook(t,head-.071),.041,pearl,F.strip)
   if(i%5!==0)continue
   const x=4.3*sin(a),z=4.3*cos(a)
   b.cyl(x,head-.173,z,.194,.292,iron,F.silver,8,.137)
   b.cyl(x,head-.346,z,.169,.038,pearl,F.bulb,12)
   if(i%10===0)b.beam([x,head,z],[x*1.933,4.894,z*1.933],.047,brass,F.steel)
  }
  q.light(-1.912,4.753,2.749,12.6,0xffca96,2.261)
  q.light(2.556,4.881,2.447,11.1,0xffe9c9,1.786)
  q.light(.257,4.984,-3.511,10.7,0x66cfff,2.146)
  for(let j=0;j<4;j++)q.place(0,0,0,j*pi/2,()=>{
   // Floating eaves shelter spectators. A square oculus over the dais
   // leaves the sunlight and distant shophouse roofs in the composition.
   b.box(0,.389,9.631,19.487,.24,.449,iron,F.silver)
   b.box(0,1.036,9.631,19.487,.107,.109,brass,F.brass)
   b.box(0,.529,9.58,19.487,.047,.084,j%2?jade:warm,F.strip)
   b.box(0,4.824,8.915,19.586,.26,2.143,ink,F.dark)
   b.box(0,4.611,7.87,17.18,.243,.208,rust,F.wood)
   b.box(0,4.458,7.86,17.194,.049,.114,brass,F.brass)
   b.box(0,4.965,10.068,20.284,.113,.24,rust,F.wood)
   b.box(0,4.92,10.179,20.381,.068,.052,warm,F.strip)
   for(let i=-16;i<=16;i++){
    const x=i*.578
    b.box(x,4.618,9.016,.064,.142,2.63,brass,F.wood)
    b.box(x,.703,9.604,.057,.574,.055,iron,F.silver)
    if(i%2===0)b.box(x,1.04,9.628,.16,.194,.16,brass,F.brass)
    if(i%3===0)light(q,x,3.736,8.592,.354)
   }
   for(let k=-1;k<=2;k++){
    const x=k*4.721
    b.cyl(x,2.41,9.378,.177,4.837,rust,F.wood,14,.147)
    b.cyl(x,.437,9.378,.227,.815,iron,F.silver,12)
    b.cyl(x,1.131,9.378,.18,.035,brass,F.brass,12)
    for(let g=0;g<4;g++)b.box(x,4.057+g*.131,9.378,.552+.179*g,.137,.53+g*.135,g%2?rust:brass,F.wood)
    for(const u of sides)b.beam([x,3.566,9.37],[x+u*.916,4.52,9.37],.103,rust,F.wood,.145)
   }
   for(const u of sides){
    const x=7.473*u
    b.box(x,2.79,9.538,.809,3.269,.086,0x891d18,F.silk)
    b.box(x,1.237,9.538,.96,.084,.119,brass,F.brass)
    b.box(x,1.372,9.532,.775,.05,.123,brass,F.brass)
    for(let g=0;g<2;g++)w.name(sign,kungLetters[5+((j*2+g+(u>0?2:0))%8)],x,3.219-.796*g,9.475,.542,.542,0,pearl)
    b.box(u*4.42,.288,8.277,4.069,.182,.489,0x7d4329,F.wood)
    for(const k of sides)b.box(u*4.42+k*1.741,.161,8.267,.112,.309,.414,brass,F.brass)
    for(let r=-1;r<=1;r++){
     if(r===-1&&j===2)continue
     q.guest(u*4.42+r*.821,0,8.261,.17*r,6817+j*31+7*u+r,.37)
    }
   }
   if(j%2===0){
    q.place(0,0,9.306,0,()=>{
     b.box(0,3.507,0,4.879,1.143,.357,brass,F.brass)
     b.box(0,3.507,-.029,4.771,1.034,.364,ink,F.wood)
     w.name(sign,kungLetters[0],0,3.623,-.217,3.043,.528,0,pearl)
     w.name(sign,kungLetters[3],0,3.204,-.218,1.647,.187,0,jade)
     w.name(sign,kungLetters[0],0,3.518,.189,3.533,.682,pi,ink)
    })
   }
   q.light(3.362,2.785,7.696,10.326,j%2?0x6edaff:0xff8a3d,1.412)
   q.light(-3.362,2.785,7.696,8.862,0xffae57,1.01)
  })
 })
}
export function guildRoof(m:Monuments){
 m.site(ring.x,ring.z,557,school)
}
