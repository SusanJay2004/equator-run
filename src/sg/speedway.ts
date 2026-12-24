import {clamp,cos,heading,lerp,Pose,sin,wrap} from '../math'
import {lane} from '../quarter'
import type {Roadbed} from './roadbed'
export const quarters=[
 {id:'marina',en:'Marina Boulevard',cn:'滨海林荫道',light:0x27f2d3,from:61,width:7.344,
  streets:[186006,186007,188291,188285,188307,188299,188287,188333,188336,188329,190483,190484,190507,190494,190506,190485,190488]},
 {id:'eu',en:'Eu Tong Sen Street',cn:'余东旋街',light:0xff533b,from:38,width:6.34,
  streets:[187898,187882,188019,185701,185686,185700,185697,185714,185675,185713,185688,185689,185716,184007,183991,184020,183999,183969,184010,183987,183988,184015,182358,182368,182392,182324]},
 {id:'east',en:'East Coast Parkway',cn:'东海岸公园大道',light:0xffb238,from:275,width:5.194,streets:[151113]}
]
type Sample=Pose&{grade:number}
// Map arc-length from the 180 Hz quarter-mile solver to real carriageway
// centrelines. Never approximate a street by its first and last node alone.
export class Speedway{
 private road:Sample[]=[]
 readonly spec
 readonly pitch:number
 private readonly base=-30
 constructor(r:Roadbed,track:number){
  const q=this.spec=quarters[track]
  this.pitch=Math.min(lane,q.width*.561)
  const links=q.streets.map(k=>r.a.streets[k])
  if(links.some(s=>s?.name!==q.en))throw Error('Map version mismatch for '+q.en)
  let index=0,at=-q.from
  const line:Pose[]=[]
  for(let k=this.base-8;k<=781;k++){
   while(at+r.length(links[index])<k)at+=r.length(links[index++])
   line.push(r.at(links[index],k-at))
  }
  const smooth=(key:'x'|'z'|'y',j:number)=>{
   let sum=0
   for(let k=-5;k<=5;k++)sum+=line[j+k][key]*(6-Math.abs(k))
   return sum/36
  }
  for(let k=8;k<line.length-8;k++){
   this.road.push({x:smooth('x',k),z:smooth('z',k),y:smooth('y',k),
    yaw:heading(line[k-7],line[k+7]),grade:Math.atan2(line[k+4].y-line[k-4].y,8)})
  }
 }
 sample(station:number,lateral=0):Sample{
  const i=clamp(station-this.base,0,this.road.length-1.001),k=Math.floor(i),a=this.road[k],b=this.road[k+1]
  const f=i-k,yaw=a.yaw+wrap(b.yaw-a.yaw)*f
  return {x:lerp(a.x,b.x,f)+cos(yaw)*lateral,z:lerp(a.z,b.z,f)+sin(yaw)*lateral,
   y:lerp(a.y,b.y,f),yaw,grade:lerp(a.grade,b.grade,f)}
 }
 blocks(x:number,y:number,z:number,half:number){
  const p=this.road[0],dx=x-p.x,dz=z-p.z
  const at=dx*sin(p.yaw)-dz*cos(p.yaw)
  if(at< -15||at>798)return false
  const q=this.road[Math.min(this.road.length-1,Math.max(0,Math.round(at)))]
  const cross=(x-q.x)*cos(q.yaw)+(z-q.z)*sin(q.yaw)
  return Math.abs(y-q.y)<3.09&&Math.abs(cross)<half+this.spec.width+.6
 }
}
