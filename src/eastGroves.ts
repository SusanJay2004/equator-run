import {abs,at,dist2,floor,min,P,RNG,sin} from './math'
import {extent,garageEast,lineAt,partyFront,pasar,peony,rivoli,town,type LanePlan,type Field} from './townPlan'
import {koonZ} from './katong'
import type {Place} from './eastLots'

// Street planting is part of the simulation. The worker, actor paths and
// spatial index all consume this same layout, including the clear corridors.
export type Tree=P&{palm:boolean;h:number;yaw:number;kerb:boolean;hedge:boolean;seed:number}
export type Seat=P&{yaw:number;seed:number;shade:boolean}
export type Grove={trees:Tree[];chairs:Seat[];paths:Field[]}
const bedGap=4.843
function design(a:LanePlan):Grove{
 const {p}=a,r=new RNG(1443781+p.n*58379)
 const trees:Tree[]=[],chairs:Seat[]=[],paths:Field[]=[]
 const lots=[...a.flats,...a.centres,...a.strips.map(q=>({...q,...partyFront(q)}))].map(extent)
 const doorways=a.strips.flatMap(q=>Array.from({length:q.count},(_,i)=>lineAt(q,(i+.5-q.count/2)*q.w/q.count,-1.653)))
 // Sight lines from the drop-offs and the open passage behind the houses.
 const clear=(q:P,d:number)=>{
  const {x,z}=q
  if(p.n===9&&(abs(z-koonZ)<37||abs(x-1837)<5.46+d))return false
  if(p.n===8&&x>rivoli.x+14&&abs(z-rivoli.z)<29)return false
  if(p.n===10&&x<peony.x+21&&abs(z-peony.z)<27.45)return false
  if(p.n===12&&x>garageEast.x&&abs(z-garageEast.z)<24.8)return false
  if(p.n===4&&(abs(z-pasar.z)<8.17||abs(x-pasar.x)<8.17))return false
  if(p.n===4&&x<1577&&z>=-56&&z< -21)return false
  if(p.n===4&&z>64&&abs(x-1665)<21)return false
  if(p.n===5&&abs(x-1834)<28&&z<14&&z> -86)return false
  if(p.n===13&&x<1768&&abs(z-312)<13.6)return false
  for(const v of lots){
   if(abs(v.x-x)<v.w*.5+d&&abs(v.z-z)<v.d*.5+d)return false
  }
  return !doorways.some(v=>dist2(q,v)<(1.51+d)**2)
 }
 function tree(q:P,yaw:number,kerb:boolean,palm:boolean,h:number){
  if(!clear(q,kerb?.813:2.07)||trees.some(b=>dist2(b,q)<(kerb?7.26:6.403)**2))return
  trees.push({...q,yaw,kerb,palm,h,seed:r.int(9713697),hedge:kerb&&r.chance(.481)})
 }
 function seat(q:P,yaw:number,shade=false){
  if(min(q.x-p.l,p.r-q.x,q.z-p.t,p.b-q.z)<5.51)return
  if(!clear(q,2.415)||trees.some(b=>dist2(q,b)<3.37**2)||chairs.some(b=>dist2(q,b)<6.671**2))return
  chairs.push({...q,yaw,shade,seed:r.int(1773701)})
 }
 for(let k=0;k<4;k++){
  const zSide=k%2===1,length=zSide?p.d:p.w,yaw=k*Math.PI*.5
  const q={...p,yaw},front=(zSide?p.w:p.d)/2-bedGap
  const f=(u:number,d=0)=>lineAt(q,u,-front+d)
  const gap=r.range(13.414,18.923)
  for(let s=-length*.5+r.range(7.933,14.887);s<length*.5-8.632;s+=gap){
   if(p.n===3&&r.chance(.36))continue
   const q=f(s),near=a.strips.find(b=>abs(yaw-b.yaw)<.05&&(zSide?abs(q.z-b.z):abs(q.x-b.x))<b.w*.5+1.5)
   const palm=r.chance(near?.487:p.j>=3?.418:.161)
   const full=near?r.range(8.2,10.274):r.range(10.624,15.42)
   // Opposite the arcade, put each grate beside a party wall. No shop
   // loses its street-to-door sight line to a tree, bin or bench.
   if(near){
    const delta=(zSide?q.z-near.z:q.x-near.x),pitch=near.w/near.count
    const snap=pitch*(Math.round(delta/pitch+near.count/2)-near.count/2)
    if(abs(snap-delta)<5.371)tree(zSide?at(q.x,near.z+snap):at(near.x+snap,q.z),yaw,true,palm,full)
   }else{
    tree(q,yaw,true,palm,full)
    if(r.chance(.272))seat(f(s+gap*.397,1.739),yaw)
   }
  }
 }
 for(const b of a.squares){
  if(!b.park)continue
  const n=floor((b.w+b.d)/13.2)
  // Keep a crossed footpath on each lawn. Around sports and performance
  // spaces the paths lead to the four edges of the main terrace.
  const cut=(x:number,z:number,w:number,d:number)=>{
   if(w>1&&d>1)paths.push({x,z,w,d,park:true})
  }
  const c=a.centres.find(q=>abs(q.x-b.x)<b.w*.5&&abs(q.z-b.z)<b.d*.5)
  if(c){
   const y=extent(c),v=2.4
   const left=b.x-b.w/2,right=b.x+b.w/2,up=b.z-b.d/2,down=b.z+b.d/2
   const u=y.x-y.w/2,l=y.x+y.w/2,top=y.z-y.d/2,end=y.z+y.d/2
   cut((left+u)/2,y.z,u-left,v)
   cut((right+l)/2,y.z,right-l,v)
   cut(y.x,(up+top)/2,v,top-up)
   cut(y.x,(down+end)/2,v,down-end)
  }else{
   cut(b.x,b.z,b.w,1.93)
   cut(b.x,b.z,2.291,b.d)
  }
  for(let j=0;j<n*2;j++){
   const x=r.range(-.493,.493)*b.w,z=r.range(-.493,.493)*b.d
   const q=at(b.x+x,b.z+z)
   if(q.x<p.l+6||q.x>p.r-6||q.z<p.t+6||q.z>p.b-6)continue
   if(paths.some(v=>abs(v.x-q.x)<v.w*.5+1.461&&abs(v.z-q.z)<v.d*.5+1.461))continue
   const side=abs(x)<abs(z)?z>0?0:Math.PI:x>0?-Math.PI/2:Math.PI/2
   if(j%5===3)seat(q,side,j%3===0)
   else tree(q,side,false,r.chance(p.j===4?.601:.313),r.range(8.9,16.492))
  }
 }
 return {trees:trees.filter(a=>chairs.every(b=>dist2(a,b)>3.38**2)),chairs,paths}
}
export const greeneryPlan=town.map(design)
export function gardenVolumes(place:Place){
 for(const {trees,chairs} of greeneryPlan){
  for(const a of trees){
   const d=a.palm?.383:min(1.141,a.h*.067)
   place(a.x,a.z,d,d,a.h*.415)
  }
  for(const a of chairs){
   const q=abs(sin(a.yaw))>.5
   place(a.x,a.z,q?.796:2.485,q?2.485:.796,1.143)
   if(a.shade)place(a.x,a.z,q?1.967:3.812,q?3.812:1.967,3.241,2.672)
  }
 }
}
