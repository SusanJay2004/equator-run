import {Strip,type StripPoint} from '../../studioRoad'
import {RoadLine} from '../life/roadLine'
import type {Island} from '../island'
import {dist,heading,sin,smooth} from '../../math'
import type {LocationShoot} from '../../matinee'
import {cueSheet} from '../../marquee'

// The same network as free roam, with the road closed for the take.
// Marshall Road runs north here. The approach through Fowlie avoids
// entering its one-way section from the wrong end.
export const corners=[[5231.94,-2602.18,83],[5613,-2679,54],[5887.25,-2844.25,144],[5750.87,-2397.87,143],[5614.5,-2254.92,-124],[5514.39,-2232.76,-36],[5596,-2012,-123]]
const drift=[723,953,1328,1718,1879,2161,2529]
const limits=[279,...drift,1435]
const focus=[156,484,827,1118,1565,2004,2356,2674]
export function redLocation(i:Island):LocationShoot{
 const points=corners.map(([x,z,heading])=>({x,z,yaw:heading*Math.PI/180,mode:'car' as const}))
 const route=RoadLine.join(i,points,-1)
 if(!route||route.length<2810||route.length>2950)throw Error('Road closure unavailable')
 const shots=cueSheet(1,false)
 const path:StripPoint[]=[]
 const n=Math.ceil(route.length/.918)
 for(let j=0;j<=n;j++){
  const s=j/n*route.length
  const p=route.sample(s)
  // Sample the dolly path over a 16 m wheelbase. This rounds the sharp
  // graph nodes without straightening the street between intersections.
  let dx=p.x*3,dz=p.z*3
  for(const u of [-8,-4,4,8]){
   const q=route.sample(s+u)
   dx+=q.x;dz+=q.z
  }
  const x=dx/7,z=dz/7
  let v=37.213,width=1.67
  if(s<307||s>2542)width=2.17
  for(const turn of limits){
   const gap=Math.abs(s-turn)
   const near=smooth(27,4,gap)
   const speed=turn===279?21.7:9.7
   v=Math.min(v,Math.sqrt(speed**2+Math.max(0,gap-7)*(turn>s?22.4:18.1)))
   width=Math.min(width,2.11-near*1.486)
  }
  v=Math.min(v,Math.sqrt(7.4**2+19.2*(route.length-s)))
  if(s>1415&&s<1504)width=Math.min(width,.886+.91*smooth(19,37,Math.abs(s-1457)))
  const before=path[j-1]
  const t=before?before.t+2*(s-before.s)/(v+before.v):0
  path.push({x,z,y:p.y+.024,t,s,yaw:p.yaw,v,width})
 }
 for(let j=1;j<n;j++)path[j].yaw=heading(path[j-1],path[j+1])
 const at=(s:number)=>path[Math.round(n*s/route.length)]
 const bends=drift.map((s,j)=>({s,sign:j===2?-1:1,t:at(s).t,arc:13.52}))
 for(let j=0;j<focus.length;j++)shots[j].t=at(focus[j]).t
 for(const b of bends)shots.push({n:0,t:b.t,lane:b.sign*.559,cue:'drift',slot:-1,hold:.85})
 shots.sort((a,b)=>a.t-b.t).forEach((q,j)=>q.n=j)
 return {strip:new Strip(false,{points:path,bends}),shots}
}
export function jadeLocation():LocationShoot{
 // East Coast lagoon. Avoid the groynes while leaving a minimum of
 // 40 m for the flotilla on each side of the camera vessel.
 const path:StripPoint[]=[]
 for(let j=0;j<=2400;j++){
  const u=j/2400,x=6334+1687*u
  const z=-1108-517*u-87*sin(2*Math.PI*u)+84*sin(4*Math.PI*u)+53*sin(6*Math.PI*u)
  const p={x,z},last=path[j-1]
  const s=j?last.s+dist(last,p):0
  path.push({...p,s,t:0,y:-1.636,yaw:0,v:29.7,width:11.5})
 }
 const speed=path.at(-1)!.s/66.831
 for(let j=0;j<path.length;j++){
  const p=path[j];p.t=p.s/speed;p.v=speed
  p.yaw=heading(path[Math.max(j-1,0)],path[Math.min(j+1,path.length-1)])
 }
 return {strip:new Strip(true,{points:path,bends:[]}),shots:cueSheet(0)}
}
