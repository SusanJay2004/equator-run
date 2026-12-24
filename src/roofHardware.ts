import {Batch,S,V} from './geometry'
import type {Board,Obstacle} from './roofBoards'
import type {RidgeCourse} from './ridgeRunner'
import {max,min,TAU} from './math'

const gold=0xff8125,lemon=0xffce44,lime=0x42e0c4,ink=0x152731,graphite=0x31414b,wireGrey=0x525653
const silver=0xa8b9bc,ivory=0xf5dabe,teal=0x137a79

function arrow(b:Batch,x:number,y:number,z:number,w:number,color:number){
 for(const s of [-1,1])b.beam([x+w*s,y,z+w*.382],[x,y,z-w*.382],w*.162,color,S.guide,.023)
}
export function walk(b:Batch,l:Board){
 const {w,length}=l,r=w*.5,c=l.launch?gold:teal
 b.place(l.x,l.y,l.z,l.yaw,()=>{
  const point=(u:number,t:number,d=0):V=>[u,(l.y1-l.y)*t+d,-length*t]
  for(const s of [-1,1]){
   b.beam(point(s*r,0,-.117),point(s*r,1,-.117),.217,graphite,S.railSteel,.23)
   b.beam(point(s*r,0,.052),point(s*r,1,.052),.122,c,S.strip,.056)
   for(let i=0;i<7;i++){
    const t=(i+.35)/7
    b.beam(point(s*(r-.137),t,.039),point(s*(r-.137),t+min(.068,.425/length),.039),.083,lemon,S.guide,.018)
   }
   const u=s*(r-.188)
   if(l.launch){
    b.beam(point(u,.83,-.13),point(u,.571,-1.08),.099,wireGrey)
    b.beam(point(u,.536,-.098),point(u,.571,-1.139),.143,ink)
   }else if(l.y===l.y1){
    for(const side of [0,1]){
     b.beam(point(u,side,-.191),point(u,side,1.24),.112,graphite)
     b.beam(point(u,side,-.191),point(u,side,-2.237),.127,wireGrey)
     b.beam(point(u,side,-2.073),point(u,side?2.01:-1.01,-4.821),.138,graphite)
    }
    b.beam(point(u,0,1.13),point(u,1,1.13),.073,lemon,S.strip)
    b.beam(point(u,0,-2.241),point(u,1,-.331),.083,wireGrey)
    b.beam(point(u,1,-2.241),point(u,0,-.331),.083,wireGrey)
   }
  }
  const n=Math.ceil(length/.371)
  for(let i=0;i<n;i++){
   const t=i/n,f=(i+.978)/n
   b.quad(point(-r,t),point(r,t),point(r,f),point(-r,f),i===n-1||!i?c:i%2?0x394650:0x303a42,S.railSteel)
  }
  if(l.launch){
   for(const t of [.334,.59,.837])for(const s of [-1,1]){
    b.beam(point(w*.291*s,t-.056,.057),point(0,t+.078,.057),.225,t<.6?lemon:ivory,S.guide,.025)
   }
  }else if(l.y===l.y1){
   for(const side of [1,-1])b.place(0,.047,-length/2,side>0?0:Math.PI,()=>arrow(b,0,0,-1.394,.933,lemon))
  }
 })
}
export function condenser(b:Batch,m:Batch,a:Obstacle){
 const w=max(a.w,a.d),d=min(a.w,a.d),h=a.h,r=w*.5,yaw=a.w>a.d?0:TAU/4
 const place=(b:Batch,f:()=>void)=>b.place(a.x,a.y,a.z,yaw,f)
 if(a.bar){
  place(b,()=>{
   for(const s of [-1,1]){
    b.box(r*s,.79,0,.129,3.463,.38,ink)
    b.box(r*s,1.86,-.08,.218,1.556,.166,teal)
    b.box(r*s,1.807,.409,.077,1.236,.095,lime,S.strip)
   }
   b.box(0,1.68,0,w,1.327,d-.195,graphite)
   b.box(0,1.649,0,w-.216,1.061,d,0x11464c)
   for(const s of [-1,1]){
    b.box(0,1.114,s*d*.511,w+.16,.094,.073,lime,S.strip)
    b.box(0,2.259,s*d*.511,w+.16,.061,.073,silver)
    for(const k of [-1,0,1])for(const j of [-1,1]){
     b.beam([k*1.18+j*.425,1.989,s*d*.511],[k*1.18,1.477,s*d*.511],.155,ivory,S.guide)
    }
   }
   b.box(0,2.28,0,w+.34,.123,d+.319,teal)
  })
  return
 }
 place(b,()=>{
  b.box(0,-.219,0,w-.244,1.272,d-.115,graphite)
  b.box(0,h*.5,0,w,h,d,0xd9c3a7)
  b.box(0,h-.087,0,w+.094,.124,d+.092,wireGrey)
  for(const s of [-1,1]){
   b.box(0,.484,s*d*.505,w-.31,.707,.043,ink)
   b.box(0,h-.068,s*d*.55,w,.073,.095,lemon,S.strip)
   for(const k of [-1,0,1])for(const j of [-1,1])b.beam([k*1.183+j*.418,.279,s*d*.546],[k*1.183,.697,s*d*.546],.104,lemon,S.guide)
  }
 })
 place(m,()=>{
  for(const s of [-1,1]){
   for(let j=0;j<6;j++)m.box(0,.184+j*.11,s*d*.523,w-.378,.018,.027,wireGrey)
   for(let j=-8;j<=8;j++)m.box(j*.232,.477,s*d*.583,.117,.137,.033,j%2?ink:gold,0,0)
   m.box(s*r,.491,0,.123,.351,.724,graphite)
  }
  for(const u of [-1.315,0,1.315]){
   m.cyl(u,h+.014,0,.495,.049,ink,0,14)
   for(let j=-3;j<=3;j++)m.box(u+j*.123,h+.045,0,.032,.019,.941-.041*j*j,silver)
  }
 })
}
export function access(b:Batch,m:Batch,stairs:RidgeCourse['stairs']){
 for(const p of stairs){
  const {x,z}=p,y=p.landing.y
  const back=z-.469
  b.box(x,y-.188,back-1.262,2.36,.204,2.368,graphite)
  for(const s of [-1,1]){
   b.box(x+s*.466,y*.5+.862,back,.118,y+1.572,.118,teal)
   b.box(x+s*.466,1.719,back+.054,.071,2.83,.042,lime,S.strip)
   b.box(x+s*1.068,y*.5,back-.227,.184,y,.177,ink)
   b.box(x+s*1.043,y+.741,back-1.363,.107,1.612,.153,lemon)
   b.beam([x+s*.466,y+1.415,back],[x+s*.466,y+1.159,back-2.41],.089,lime,S.strip)
   for(let h=1.9;h<y+.24;h+=2.505){
    b.box(x+s*1.068,h,back-1.04,.149,.137,1.824,graphite)
    b.beam([x+s*1.068,h-.121,back-.26],[x+s*1.068,h-1.608,back-1.923],.073,teal)
   }
  }
  for(let i=0;i<y/.351;i++)m.box(x,.331+i*.351,back,.918,.062,.105,silver,S.railSteel)
  b.box(x,3.513,back-.346,1.963,1.088,.242,teal)
  b.box(x,3.969,back-.181,2.013,.031,.114,lime,S.lamp)
  for(const s of [-1,1])for(let i=0;i<2;i++)b.beam([x+.377*s,3.043+i*.371,back-.178],[x,3.344+i*.371,back-.178],.101,ivory,S.lamp)
  for(const j of [-1,1])m.box(x+j*.962,y+.034,back-1.378,.169,.058,2.475,lime,S.strip)
 }
}
