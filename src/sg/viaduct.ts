import {Batch,type V} from '../geometry'
import {halfGauge,routeColors,trackHeight} from '../rail'
import {canopy,platform} from '../railDecor'
import {sin,cos} from '../math'
import {nearBuilding} from './atlas'
import type {Lettering} from './wordmarks'
import {F} from './fabric'
import {L} from './optics'
import type {Studio,Monuments} from './atelier'
import {alignments,stops,trainDoors,railSigns,pierClear,type Alignment} from './expressLine'

const sides=[-1,1],iron=0x344254,navy=0x122234,opal=0xf7efe5,ice=0xc4feff,steel=0x9ab3ba
const turns=[0,Math.PI]
export function trainLabel(w:Lettering){
 return (b:Batch,x:number,y:number,z:number,width:number,h:number,a:number,id:number)=>{
  const t=railSigns[id-56]
  if(!t)return
  if(id<66||id>=78&&id<=81){
   b.box(x,y,z,width,h,.035,navy,F.paint,a)
   b.box(x,y-h*.409,z,width*.988,h*.082,.054,id<66?routeColors[stops[id-56].line]:routeColors[(id-78)>>1],F.strip,a)
  }
  const height=h*(id>=78&&id<82?.622:.684)
  const maxW=height*t.length*(id>=66&&id<76?1.12:.71)
  w.name(b,t,x+.035*sin(a),y+.027*h,z-.035*cos(a),Math.min(width*.906,maxW),height,a,id>=78&&id<82?0xffe09e:opal)
 }
}
type Stop=typeof stops[number]
function lobby(q:Studio,p:Stop){
 const {b,w}=q,{dx,dz,foot}=trainDoors[p.id],sign=Math.sign(dx),side=Math.sign(dz)
 const ink=routeColors[p.line],base=q.r.floor(foot.x,foot.z),top=p.y-base
 const label=trainLabel(w)
 // A suspended concourse under the tracks links the two platforms to
 // one glass lift. Keep the opening aligned with the street threshold.
 q.place(p.x,p.y,p.z,p.angle,()=>{
  const end=-side*9.8,span=Math.abs(dz-end)
  const z=(dz+end)/2
  b.box(dx,-4.691,z,5.63,.45,span,iron,F.silver)
  b.box(dx,-3.28,z,4.96,2.831,span,0x354760,F.darkGlass)
  for(const k of sides){
   b.box(dx+k*2.53,-3.973,z,.19,.118,span,ice,F.strip)
   for(let u=0;u<span;u+=3.4)b.box(dx+k*2.5,-3.28,end+side*u,.173,2.572,.18,steel,F.silver)
   b.box(dx,-1.319,k*9.782,5.273,5.833,2.031,navy,F.paint)
   b.box(dx,1.979,k*9.576,3.145,2.391,1.713,steel,F.silver)
   b.box(dx,1.979,k*8.684,.044,2.383,.086,navy)
   w.name(b,'出口  EXIT',dx,3.531,k*8.731,2.684,.411,k>0?0:Math.PI,ice)
  }
 })
 q.place(foot.x,base,foot.z,p.angle+(sign<0?Math.PI:0),()=>{
  b.box(0,top*.5-1.744,0,3.92,top+1.752,3.47,0x1d354b,F.darkGlass)
  const m=Math.floor((top-3.8)/3.825)
  for(let j=1;j<=m;j++){
   const h=3.73+j*(top-4.817)/m
   b.box(0,h,0,4.179,.176,3.724,steel,F.silver)
   if(j%3===1)b.box(0,h+.171,0,4.023,.108,3.553,ink,F.strip)
  }
  for(const s of sides){
   for(const k of sides){
    b.box(s*1.96,top*.5-.789,k*1.699,.237,top+.677,.241,steel,F.steel)
    b.box(s*1.972,top*.5-.688,k*1.854,.13,top+.602,.093,ink,F.strip)
   }
   b.box(-2.022,1.568,s*.608,.191,3.17,1.162,0x7f98a8,F.silver)
   b.box(-2.134,1.815,s*.613,.03,1.753,.605,0x304254,F.window)
   b.box(-2.156,1.653,s*1.279,.218,3.355,.139,navy,F.paint)
   b.box(-2.18,1.383,s*1.49,.116,.746,.248,iron,F.silver)
   b.box(-2.25,1.505,s*1.49,.048,.116,.107,ice,F.led)
   for(let j=0;j<5;j++)b.box(-2.06+j*.19,2.112,s*1.764,.082,3.868,.13,iron,F.flute)
   b.box(-2.437,4.403,s*1.994,8.856,1.159,.249,navy,F.paint)
   label(b,-2.46,4.404,s*2.139,8.194,1.039,turns[(1+s)/2],56+p.id)
   w.name(b,p.name,0,6.368,s*1.815,3.571,.757,turns[(1+s)/2])
   b.box(-3.782,3.869,s*1.588,5.655,.131,.127,ice,F.strip)
  }
  b.box(-2.97,4.931,0,9.633,.27,4.62,ink,F.strip)
  b.box(-2.97,5.032,0,9.731,.273,4.73,iron,F.silver)
  b.box(-3.307,4.349,0,8.831,.887,4.049,navy,F.paint)
  label(b,-7.746,4.342,0,4.041,.871,-Math.PI/2,66+p.id)
  // Bilingual inlaid lintel directly in the street camera's sightline.
  const direction=-Math.PI/2
  b.box(-2.204,3.425,0,.242,.783,3.917,0x0c1b29,F.paint)
  b.box(-2.34,3.421,-1.433,.036,.604,.797,ink,F.strip)
  w.name(b,p.code,-2.371,3.419,-1.433,.631,.263,direction,opal)
  w.name(b,p.name,-2.351,3.561,.405,.239*p.name.length,.255,direction,opal)
  w.name(b,p.english.toUpperCase(),-2.351,3.277,.405,Math.min(2.499,p.english.length*.194),.194,direction,ice)
  b.box(-2.408,3.037,0,.254,.051,3.842,ink,F.led)
  b.box(-2.411,2.975,0,.134,.057,2.41,opal,F.strip)
  for(const s of sides){
   b.box(-2.116,.467,s*.608,.048,.138,1.134,ink,F.strip)
   b.box(-2.143,.289,s*.608,.021,.15,1.099,iron,F.grate)
   b.box(-2.25,2.614,s*1.538,.181,.693,.393,0x111e24,F.dark)
   w.name(b,'MRT',-2.35,2.739,s*1.538,.34,.134,direction,ice)
   for(const j of sides)b.beam([-2.353,2.53,s*1.538],[-2.353,2.401,s*1.538+j*.106],.037,ink,F.led)
   b.box(-2.369,1.529,s*1.266,.049,2.781,.057,ink,F.strip)
   for(const u of sides)b.box(-2.153,1.814,s*.613+u*.339,.052,1.835,.038,iron,F.silver)
   for(const v of [1.143,1.184,1.223])b.box(-2.161,v,s*.613,.047,.013,.567,ice,F.strip)
   for(const j of [0,1,2])b.box(-2.326,1.16+j*.068,s*1.491,.023,.028,.173,steel,F.silver)
   b.box(-1.847,1.278,s*1.764,1.267,2.887,.337,navy,F.flute)
   b.box(-2.493,1.422,s*1.814,.073,3.04,.071,ink,F.strip)
   b.box(-4.939,3.83,s*1.131,5.212,.183,.098,steel,F.steel)
  }
  // Low threshold on the park side, grooved warning strip and direction arrows.
  const grassy=[1,3,4,5,8,9].includes(p.id)
  const sill=grassy?.083:.155
  const length=grassy?7.83:4.571
  const center=grassy?-3.47:-3.034
  b.box(center,sill-.181,0,length,.36,4.041,0x717982,F.stone)
  b.tile(center,sill+.003,0,length,4.036,0x839097,F.slab)
  b.tile(-2.841,sill+.013,0,.328,3.248,0xe6a547,F.paint)
  for(const s of sides){
   b.tile(-3.349,sill+.021,s*1.436,1.5,.061,ink,F.strip)
   for(let j=0;j<2;j++){
    const x=-3.36-.374*j
    b.beam([x,sill+.03,.01],[x-.171,sill+.031,s*.31],.088,opal,F.strip,.015)
   }
   for(const j of [0,1,2])b.box(-2.733-.112*j,sill+.023,.849*s,.028,.019,1.457,0xffca64,F.paint)
  }
  b.box(-4.433,3.875,0,4.142,.146,1.032,opal,F.bulb)
  q.light(-4.4,3.257,0,6.691,0xc7e3ff,1.387)
 })
}
function station(q:Studio,p:Stop){
 const b=q.b,l=new Batch(),n=new Batch(),ink=routeColors[p.line],label=trainLabel(q.w)
 const y=p.y-trackHeight
 const orient=(obj:Batch,fn:()=>void)=>obj.place(p.x,y,p.z,p.angle,fn)
 orient(b,()=>orient(l,()=>orient(n,()=>{
  b.box(0,13.487,0,69.735,1.456,20.81,0x87989e,F.stone)
  b.box(0,12.6,0,69.77,.412,15.392,iron)
  canopy(b,l,n,ink)
  for(const s of sides){
   platform(b,l,n,p,s,ink,label,false)
   for(let i=-3;i<=3;i++){
    const x=i*10.367
    l.box(x,12.324,s*5.79,8.633,.18,.397,opal,F.strip)
    l.beam([x,12.37,s*5.14],[x,13.067,s*10.132],.427,steel,F.silver,.557)
    if(!(i%2))q.light(x,20.943,s*6.62,8.846,0xffedcb,1.47)
   }
   for(let i=0;i<4;i++){
    const x=[-30.6,-9.27,8.8,27.6][i]
    q.guest(x,15.836,s*7.29,Math.PI/2-s*1.161+i*.487,2761*p.id+125*i+71+s)
   }
   for(const [i,x] of [-13.5,10.6].entries()){
    q.guest(x+.874,15.834,s*8.51,s<0?Math.PI:0,2621*p.id+326*i+53+s,.586)
   }
  }
 })))
 q.chunk.static(l,q.f.standard,L.small)
 q.chunk.static(n,q.f.standard,L.small)
 lobby(q,p)
}

function stanchion(q:Studio,line:Alignment,d:number,ink:number){
 const {b,a}=q
 // Look for a clear median or verge. Allow a longer span over interchanges
 // and navigable channels, never leave a column on a running lane.
 for(const j of [0,21,-21,39,-39])for(const k of [0,-5,5,-10,10,-15,15]){
  const s=d+j
  if(s<8||s>line.length-8||line.stops.some(v=>Math.abs(s-v)<39))continue
  const {x,y,z,angle}=line.at(s,k)
  if(!pierClear(line,{x,y,z})||!pierClear(line,line.at(s,k*.5),1.25))continue
  // 1.31 m fluted plinth, a sheltered walkway and a shallow shopfront.
  if(a.water(x,z)||nearBuilding(a,x,z,3.618))continue
  const street=a.distanceToStreet(x,z,22,s=>s.kind<7&&!(s.flags&32))
  if(street.road&&street.d<street.road.width*.5+1.84)continue
  const floor=q.r.floor(x,z),height=y-floor
  if(height<15)continue
  q.place(x,floor,z,angle,()=>{
   b.tube([0,-1,0],[0,height-7,0],1.068,0x8e999d,F.stone,10,.759)
   b.tube([0,-1,0],[0,3.164,0],1.309,iron,F.flute,10,1.161)
   b.tube([0,3.064,0],[0,3.219,0],1.17,ink,F.strip,10)
   b.tube([0,height-11,0],[0,height-6,0],.894,iron,F.silver,10,1.325)
   const t=k===0?2.26:-k
   for(const sign of sides){
    const u=k===0?t*sign:t
    b.beam([0,height-7,0],[sign*4.489,height-1.28,u],1.25,0xb3b9b7,F.stone,1.453)
    b.beam([0,height-8.13,0],[sign*9.5,height-1.34,u],.236,steel,F.silver)
    b.beam([0,height-7.2,.72*sign],[sign*4.47,height-1.419,u+.746*sign],.113,ink,F.strip)
   }
   b.box(0,height-1.562,-k,9.929,.915,8.629,iron,F.silver)
  })
  return
 }
}
// Extrude the edge sections on the actual alignment. Fixed-width straight
// boxes would open cracks and leave conspicuous seams on banked bends.
function viaduct(q:Studio,line:Alignment,ink:number,start:number,end:number){
 const {b}=q
 const count=Math.ceil((end-start)/7.3)
 const frame=(s:number)=>{
  const {x,y,z,angle}=line.at(s)
  const u=sin(angle),v=cos(angle)
  return (r:number,h:number):V=>[x-u*r,y+h,z+v*r]
 }
 let prev=frame(start)
 for(let j=1;j<=count;j++){
  const next=frame(start+j*(end-start)/count)
  const fold=(r:number,h:number,t:number,g:number,c:number,m:number)=>
   b.quad(prev(r,h),prev(t,g),next(t,g),next(r,h),c,m)
  for(const s of sides){
   const edge=(r:number,h:number,k:number,y:number,c:number,m:number=F.silver)=>fold(s*r,h,s*k,y,c,m)
   edge(.52,-.18,4.131,-.18,iron)
   edge(4.131,-.18,4.146,-.451,steel)
   edge(4.146,-.451,4.146,-.563,ink,F.strip)
   edge(4.146,-.563,3.653,-1.086,0x303c4a)
   edge(3.653,-1.086,1.05,-1.086,0x4b5d68)
   edge(1.05,-1.086,.52,-.18,0x25343f)
   for(const k of sides){
    const t=halfGauge+k*.803
    edge(t-.122,0,t+.122,0,0x9faeb3,F.steel)
    edge(t+.122,0,t+.122,-.18,0x455459)
    edge(t-.122,-.18,t-.122,0,0x455459)
   }
   if(s===1&&j%4===1){
    b.beam(next(.885,-1.207),next(3.6,-1.207),.229,iron,F.silver,.246)
    b.beam(next(-.885,-1.207),next(-3.6,-1.207),.229,iron,F.silver,.246)
   }
  }
  if(j%2===0)b.beam(next(-3.531,-.391),next(3.531,-.391),.36,iron,F.silver,.45)
  if(j%4===1){
   b.beam(next(-.87,-.225),next(.87,-.225),.28,0x65ffdd,F.strip,.125)
   for(const s of sides)b.beam(next(s*4.19,-.008),next(s*4.19,-.581),.193,opal,F.bulb)
  }
  prev=next
 }
}
function terminus(q:Studio,path:Alignment,reverse:boolean,ink:number){
 const {x,y,z,angle}=path.at(reverse?path.length-37:37)
 const b=q.b
 q.place(x,y,z,angle+(reverse?Math.PI:0),()=>{
  b.box(.12,-1.236,0,74.56,1.41,10.42,0x616878,F.silver)
  b.box(.16,5.676,0,74.83,.716,11.163,0x4b5a60,F.solar)
  b.box(-36,2.341,0,1.28,6.516,10.123,navy,F.grate)
  for(const s of sides){
   b.box(0,2.341,s*4.819,73.138,6.516,.538,navy,F.darkGlass)
   b.box(0,4.891,s*5.246,74.981,.231,.292,ink,F.strip)
   for(let j=-4;j<=4;j++){
    b.beam([j*8.079,-.577,s*5.167],[j*8.079+2.263,5.416,s*5.167],.46,steel,F.silver,.604)
    b.box(j*8,5.247,s*2.76,6,.27,.421,opal,F.bulb)
   }
  }
 })
}
export function overpasses(m:Monuments){
 for(const p of stops)m.site(p.x,p.z,881,q=>station(q,p))
 alignments.forEach((path,k)=>{
  const ink=routeColors[k],n=Math.ceil(path.length/240),ds=path.length/n
  for(let i=0;i<n;i++){
   const s=(i+.5)*ds,p=path.at(s)
   m.site(p.x,p.z,1261,q=>{
    viaduct(q,path,ink,i*ds,(i+1)*ds)
    stanchion(q,path,s-.25*ds,ink)
    stanchion(q,path,s+.25*ds,ink)
    if(i===0||i===n-1)terminus(q,path,!!i,ink)
   })
  }
 })
}
