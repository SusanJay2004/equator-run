import {Batch,between,S,V} from './geometry'
import {cos,sin,TAU} from './math'
import {jerseys} from './peloton'
import {wheelR} from './pedals'

export const hubB=.455,hubF=-.601,pivot=-.371
export const bracket=.285,spindle=.049,arm=.169,grip:V=[.201,.952,-.529]
const carbon=0x19232e,metal=0x909da5,tape=0x222831,silver=0xd5d2be,ivory=0xfff3cc
const sides=[-1,1]
const axle=(b:Batch,x:number,y:number,z:number,w:number,r:number,c:number,n=10)=>b.tube([x-w*.5,y,z],[x+w*.5,y,z],r,c,S.chrome,n)
function hoop(b:Batch,x:number,y:number,z:number,r:number,s:number,w:number,h:number,c:number,mat:number,n:number){
 const q=(i:number,r:number,d:number):V=>[x+d,y+r*cos(i*TAU/n),z+r*sin(i*TAU/n)]
 for(let i=0;i<n;i++){
  const a=q(i,r,w),e=q(i+1,r,w),k=q(i,s,h),l=q(i+1,s,h)
  b.quad(a,e,l,k,c,mat)
 }
}
export function tubular(b:Batch,fine:boolean){
 const n=fine?52:22
 // Folded section through the tan wall, deep aero rim and tyre crown.
 hoop(b,0,0,0,wheelR,wheelR,-.009,.009,0x171c24,S.rubber,n)
 for(const j of sides){
  hoop(b,0,0,0,wheelR,.329,.009*j,.015*j,0x1e222a,S.rubber,n)
  hoop(b,0,0,0,.329,.314,.015*j,.013*j,0xc89457,S.matte,n)
  hoop(b,0,0,0,.314,.274,.013*j,.01*j,carbon,S.paint,n)
  if(fine){
   hoop(b,0,0,0,.314,.311,.0133*j,.0133*j,silver,S.chrome,n)
   for(let k=0;k<3;k++){
    const v=k*TAU/3
    for(let m=0;m<5;m++){
     const c=(a:number,r:number):V=>[.015*j,r*cos(a),r*sin(a)]
     const d=v+m*.061
     b.quad(c(d,.307),c(d+.042,.307),c(d+.021,.282),c(d-.013,.282),m===4?0xff5734:ivory,S.paint)
    }
   }
  }
 }
 const m=fine?18:8
 for(let i=0;i<m;i++){
  const a=TAU*i/m,j=i%2?1:-1
  const start:V=[.035*j,.016*cos(a+j),.016*sin(a+j)]
  const end:V=[0,.287*cos(a),.287*sin(a)]
  b.beam(start,end,fine?.0035:.0042,metal,S.chrome)
  if(fine)b.beam(between(start,end,.87),end,.005,silver,S.chrome)
 }
 axle(b,0,0,0,.132,.014,carbon)
 if(fine){
  for(const j of sides)axle(b,j*.036,0,0,.014,.027,silver)
  axle(b,-.045,0,0,.006,.066,metal,16)
  for(let i=0;i<8;i++){
   const a=TAU*i/8
   axle(b,-.045,.044*cos(a),.044*sin(a),.008,.012,carbon,6)
  }
 }
}
export function driveRing(b:Batch,fine:boolean){
 const n=fine?32:12
 for(const j of sides){
  b.beam([j*.072,0,0],[j*.076,j*arm,0],.028,carbon,S.paint,.014)
  axle(b,j*.089,j*arm,0,.051,.009,metal)
  hoop(b,.055,0,0,.099,.081,.005*j,.005*j,metal,S.chrome,n)
 }
 axle(b,0,0,0,.165,.024,carbon)
 if(fine){
  for(let i=0;i<5;i++){
   const y=.084*cos(i*TAU/5),z=.084*sin(i*TAU/5)
   b.beam([.053,0,0],[.053,y,z],.014,carbon,S.chrome,.02)
   axle(b,.056,y,z,.015,.006,silver,7)
  }
  for(let i=0;i<36;i++)b.box(.055,.101*cos(i*TAU/36),.101*sin(i*TAU/36),.007,.008,.008,silver,S.chrome)
 }else axle(b,.049,0,0,.009,.086,carbon)
}
function tubing(b:Batch,a:V,z:V,r:number,frame:number,fine:boolean,end=r){
 if(!fine){b.beam(a,z,r*1.8,frame,S.paint);return}
 b.tube(a,z,r,frame,S.paint,12,end)
}
export function racerFrame(b:Batch,kit:number,fine:boolean){
 const q=jerseys[kit]||jerseys[0],c=q.frame,accent=q.panel
 const BB:V=[0,bracket,spindle],seat:V=[0,.782,.201],crown:V=[0,.813,pivot]
 const down:V=[0,.675,-.415]
 const tube=(a:V,v:V,r:number,ink=c,r2=r)=>tubing(b,a,v,r,ink,fine,r2)
 tube(BB,seat,.026,c,.021)
 tube(seat,[0,.938,.246],.017,carbon)
 tube(seat,crown,.019,c,.024)
 tube(BB,down,.036,c,.027)
 tube(down,crown,.029)
 for(const j of sides){
  const end:V=[j*.054,wheelR,hubB]
  tube([j*.018,.649,.162],end,.013,c,.008)
  tube([j*.026,bracket,spindle],end,.014,accent,.01)
 }
 b.oval(0,.956,.249,.078,.025,.091,carbon,S.rubber,fine?18:8,5)
 b.oval(0,.963,.183,.039,.018,.104,carbon,S.rubber,fine?12:6,4)
 b.box(0,.873,.25,.053,.047,.026,0xf23815,S.rear)
 axle(b,.051,wheelR,hubB,.027,.055,metal,12)
 for(const j of sides)b.beam([.055,bracket+j*.095,spindle],[.055,wheelR+j*.051,hubB],.007,metal,S.chrome)
 if(!fine)return
 for(let m=0;m<5;m++){
  const a=.211+m*.067
  tube(between(BB,down,a),between(BB,down,a+.039),.036-a*.009+.001,m===1?ivory:accent)
 }
 tube(between(seat,crown,.072),between(seat,crown,.285),.021,accent,.022)
 for(const j of sides){
  tube([j*.039,.923,.254],[j*.015,.922,.133],.006,metal)
  tube([j*.017,.925,.143],[j*.017,.944,.143],.005,metal)
 }
 b.box(0,.908,.266,.063,.057,.095,carbon,S.cloth)
 // Cage bottle and valve follow the rake of the seat tube.
 const bottle=(v:number):V=>[0,.38+.238*v,.001+.061*v]
 for(const [a,b,r,r2,ink] of [[0,.47,.039,.039,ivory],[.47,.61,.039,.03,accent],[.61,.68,.03,.039,c],[.68,.82,.039,.039,ivory],[.82,.89,.039,.021,carbon],[.89,.95,.009,.009,ivory]])tube(bottle(a),bottle(b),r,ink,r2)
 b.beam([.058,.334,.464],[.059,.256,.473],.013,carbon,S.chrome)
 axle(b,.055,.247,.47,.019,.022,carbon)
}
export function racerFork(b:Batch,kit:number,fine:boolean){
 const q=jerseys[kit]||jerseys[0]
 const tube=(a:V,v:V,r:number,ink=tape,r2=r)=>tubing(b,a,v,r,ink,fine,r2)
 tube([0,.825,pivot],[0,.933,-.342],.023,carbon)
 tube([0,.909,-.352],[0,.925,-.439],.021,carbon)
 tube([-.186,.925,-.439],[.186,.925,-.439],.018)
 for(const j of sides){
  tube([j*.051,wheelR,hubF],[j*.041,.667,-.428],.012,q.frame,.024)
  tube([j*.041,.667,-.428],[0,.705,-.406],.024,q.frame)
  const path:V[]=[[.173,.925,-.439],[.193,.926,-.46],[.201,.929,-.532],[.206,.906,-.554],[.21,.87,-.551],[.211,.831,-.526],[.212,.81,-.487],[.212,.809,-.404]]
  for(let i=1;i<path.length;i++){
   const [x,y,z]=path[i-1],[u,h,v]=path[i]
   tube([j*x,y,z],[j*u,h,v],.016,i===2||i===3?q.frame:tape)
  }
  tube([j*.201,.921,-.522],[j*.201,.974,-.554],.021,carbon)
  if(fine){
   tube([j*.201,.968,-.569],[j*.201,.866,-.59],.007,metal)
   tube([j*.21,.809,-.411],[j*.21,.809,-.398],.017,q.frame)
   tube([j*.15,.912,-.452],[j*.051,.695,-.489],.004)
   tube([j*.051,.695,-.489],[j*.041,.612,-.463],.004)
  }
 }
 b.box(0,.949,-.443,.094,.033,.109,carbon,S.rubber)
 b.box(0,.966,-.443,.078,.002,.091,0x78c9ad,S.matte)
 b.box(0,.892,-.458,.074,.034,.021,0xfffadb,S.front)
}
export function bicycle(b:Batch,kit:number,stand=false,fine=false){
 racerFrame(b,kit,fine);racerFork(b,kit,fine)
 for(const d of [hubB,hubF])b.place(0,wheelR,d,0,()=>tubular(b,fine))
 b.place(0,bracket,spindle,0,()=>driveRing(b,fine))
 if(stand)b.beam([-.04,.288,.231],[-.217,.012,.339],.012,carbon,S.chrome)
 return b
}
