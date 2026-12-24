import {Batch,V} from '../geometry'
import {cos,sin,TAU} from '../math'
import {Studio,Monuments} from './atelier'
import {F} from './fabric'
import {arc,pi,lathe,pipe} from './loft'

const white=0xfff5df,butter=0xeac369,lemon=0xffde82,brown=0x714930
const gold=0xffb933,teal=0x124337,coal=0x262727,cream=0xf4dfa6,amber=0xffc355
// The glass band under each gilded onion dome commemorates the bottles
// collected for the rebuilding of the mosque. Use individually lit courses.
function dome(b:Batch,x:number,y:number,z:number,r:number){
 const main=r>3
 b.place(x,y,z,0,()=>{
  const col=(val:number)=>val*r
  const profile=[
   [0,.829],[.047,.942],[.147,.988],[.291,1],[.477,.957],
   [.693,.852],[.873,.702],[1.112,.465],[1.237,.241],[1.358,.101],[1.481,.037],[1.499,0]
  ]
  lathe(b,[0,0,0],profile.map(([y,r])=>[col(y),col(r)]),main?54:16,gold,F.brass)
  const axis=1.631*r
  b.cyl(0,axis,0,.037*r,.433*r,gold,F.brass,8,.012*r)
  b.oval(0,r*1.43,0,r*.094,r*.067,r*.094,lemon,F.brass,9,4)
  const radius=(main?.16:.211)*r
  b.place(0,axis+.291*r,0,pi/2,()=>{
   pipe(b,t=>{
    const a=.773+(TAU-1.546)*t
    return [radius*cos(a),radius*sin(a),0]
   },main?19:9,t=>radius*(.014+sin(t*pi)*.193),gold,F.brass,4)
   if(main)for(let j=0;j<5;j++){
    const pt=(k:number):V=>[radius*(.916+.379*sin(k*TAU/5)),radius*.379*cos(k*TAU/5),0]
    b.tri(pt(j),pt(j+2),[radius*.916,0,0],gold,F.brass)
   }
  })
  if(!main)return
  b.cyl(0,-.399,0,.838*r,.816,teal,F.darkGlass,48)
  for(let j=0;j<3;j++)for(let k=0;k<104;k++){
   const a=(k+.5*(j%2))*TAU/104
   const y=-.144-j*.248
   b.tube(arc([0,y,0],r*.834,a),arc([0,y,0],r*.847,a),.089,j%2?0x276451:0x204838,F.glass,5)
  }
  b.cyl(0,-.887,0,.879*r,.218,cream,F.paint,42)
  b.cyl(0,-.029,0,.878*r,.138,butter,F.paint,46)
 })
}
function minaret(b:Batch,x:number,z:number){
 b.place(x,0,z,0,()=>{
  lathe(b,[0,0,0],[[0,2.433],[.746,2.423],[1.123,2.019],[13.794,1.852],[14.331,2.027],[15.15,2.085]],8,white,F.paint)
  b.cyl(0,15.446,0,2.343,.395,coal,F.steel,12)
  b.cyl(0,15.737,0,2.389,.197,white,F.paint,12)
  for(let j=0;j<8;j++){
   const theta=j*TAU/8
   b.place(0,0,0,theta,()=>{
    b.box(0,8.217,-1.858,.556,11.388,.241,butter,F.paint)
    b.box(0,8.141,-2.01,.206,10.335,.134,white,F.paint)
    b.box(0,5.88,-2.092,.131,3.843,.061,teal,F.darkGlass)
    b.box(0,17.672,-1.263,.319,3.751,.432,white,F.paint)
   })
  }
  b.cyl(0,17.56,0,1.087,3.808,coal,F.darkGlass,10)
  b.cyl(0,16.328,0,2.246,1.136,cream,F.flute,16)
  b.cyl(0,16.95,0,2.291,.09,white,F.silver,16)
  b.cyl(0,19.52,0,1.869,.363,white,F.stone,10,1.915)
  b.cyl(0,19.858,0,1.667,.351,coal,F.steel,14)
  dome(b,0,20.019,0,1.698)
 })
}
function opening(b:Batch,x:number,y:number,z:number,w:number,h:number,c:number,lit:boolean){
 const spring=y+h-w*.73,half=w*.5
 const p=(u:number,size:number):V=>{
  const d=pi*u
  return [x-half*cos(d)*size,spring+(h+y-spring)*size*(.617*sin(d)+.383*(1-Math.abs(u*2-1))),z]
 }
 b.box(x,(y+spring)/2,z+.113,w,spring-y,.141,c,F.darkGlass)
 for(let j=0;j<12;j++){
  b.tri(p(j/12,1),p((j+1)/12,1),[x,spring-.01,z],c,F.darkGlass,[0,0,-1])
  b.quad(p(j/12,1),p(j/12,1.112),p((j+1)/12,1.112),p((j+1)/12,1),white,F.paint,undefined,[0,0,-1])
 }
 for(const dir of [-1,1]){
  b.box(x+dir*half,(y+spring)/2,z-.047,.135,spring-y,.194,white,F.paint)
  b.cyl(x+dir*half,spring,z,.134,.136,coal,F.steel,7)
 }
 if(lit)pipe(b,u=>p(u,1.036),10,.031,amber,F.strip,4)
 b.box(x,spring-.032,z-.032,w,.087,.061,brown,F.wood)
 b.box(x,y+h*.464,z-.021,.069,h*.974,.057,white,F.paint)
}
function facade(q:Studio,x:number,z:number,yaw:number,w:number,gate=false){
 const {b}=q
 q.place(x,0,z,yaw,()=>{
  const count=Math.max(3,Math.round(w/(gate?3.651:3.94)))
  const span=w/count
  const height=gate?16.36:12.04
  b.box(0,height/2,.34,w+.03,height,.684,cream,F.paint)
  for(let j=0;j<=count;j++){
   const xx=j*span-w*.5
   b.box(xx,height*.5,-.094,.566,height+.114,.337,white,F.paint)
   b.box(xx,height*.5,-.282,.264,height+.437,.224,butter,F.paint)
   b.box(xx,height+.437,0,.556,.833,.687,white,F.paint)
   b.oval(xx,height+.855,0,.252,.281,.251,gold,F.brass,6,4)
   for(const y of [.96,6.08,height-.657]){
    b.box(xx,y,-.182,.754,.293,.543,coal,F.paint)
    b.box(xx,y+.251,-.183,.696,.227,.518,white,F.paint)
   }
   if(j===count)continue
   const u=xx+span*.5
   opening(b,u,.164,-.208,span*.711,5.44,gate?brown:teal,gate)
   if(gate)opening(b,u,6.517,-.27,span*.696,7.71,teal,true)
   else for(const t of [-1,1])opening(b,u+span*.187*t,6.731,-.207,span*.308,3.83,teal,false)
   for(let k=0;k<3;k++){
    const r=u+span*.237*(k-1)
    b.box(r,height+.373,0,.42,.521,.269,white,F.stone)
    b.tri([r-.229,height+.631,-.15],[r,height+.94,-.15],[r+.229,height+.631,-.15],white,F.paint,[0,0,-1])
   }
  }
  for(const [h,c,k] of [[.173,coal,.312],[5.891,white,.251],[6.11,coal,.114],[6.321,white,.271],[height-1,white,.37],[height-.6,butter,.378],[height-.13,coal,.126],[height+.099,white,.252]]){
   b.box(0,h,-.081,w+.518,k,.922,c,F.paint)
  }
  if(gate){
   b.box(0,6.114,-.572,7.719,.854,.211,teal,F.paint)
   q.w.name(q.sign,'MASJID SULTAN',0,6.129,-.711,6.782,.512,0,0xffdd81)
   for(let i=0;i<4;i++)b.box(0,.483-.113*i,-.681-.312*i,w+.75,.263,.411,white,F.stone)
  }
  for(let i=-1;i<2;i++)q.light(w*.332*i,3.491,-1.72,9.63,0xffd48a,.737)
 })
}
function prayerHall(q:Studio){
 const {b}=q
 q.place(777,-.037,-1794.58,.407,()=>{
  b.box(0,5.934,0,38.599,11.972,32.15,white,F.stone)
  b.box(0,12.101,0,38.036,.357,31.553,0x584939,F.slab)
  for(const k of [-1,1]){
   facade(q,0,-16.265*k,k>0?0:pi,39.965)
   facade(q,k*19.761,0,k*pi/2,32.782)
   const center=k*24.227
   b.box(center,8.112,0,10.941,16.421,10.994,butter,F.paint)
   facade(q,k*29.922,0,k*pi/2,11.079,true)
   for(const s of [-1,1]){
    facade(q,center,-5.511*s,s>0?0:pi,11.19)
    minaret(b,center,8.278*s)
    q.light(center+(k*5.976),17.977,4.889*s,14.227,amber,1.376)
   }
   b.cyl(center,16.49,0,5.95,1.363,white,F.stone,32)
   dome(b,center,18.129,0,6.78)
   for(const z of [-14.108,14.108]){
    b.cyl(k*18.476,7.661,z,1.136,15.154,white,F.paint,8)
    b.cyl(k*18.476,14.109,z,1.424,.22,coal,F.wood,8)
    dome(b,k*18.476,15.111,z,1.381)
   }
  }
  b.cyl(0,12.093,0,6.916,1.175,0x635047,F.stone,18,4.753)
 })
}
export function sultan(m:Monuments){
 m.omit([155990076,694102548,1165450369,1165450370,1165450371,1165450375,1165450376,1165450377,1165450379,1165450380])
 m.site(778,-1794,1541,prayerHall)
}
