import {abs,offset,P} from './math'
import {atPlatform} from './line'
import {stallNear} from './food'
import type {Building} from './world'

export type Arch=P & {yaw:number,style:number,label:number}
export const arches:Arch[]=[
 {x:400,z:-608,yaw:0,style:1,label:82},
 {x:400,z:-491,yaw:0,style:0,label:80},
 {x:400,z:-426,yaw:0,style:1,label:81},
 {x:400,z:-318,yaw:0,style:0,label:83},
 {x:27,z:-465,yaw:Math.PI/2,style:0,label:80},
 {x:575,z:-465,yaw:Math.PI/2,style:1,label:82}
]
export const standDepth=12.13
export function bazaar(p:P){
 return abs(p.x-400)<36&&p.z> -607&&p.z< -316||abs(p.z+465)<36&&p.x>19&&p.x<585
}
export function displayStand(b:Building){
 if(!bazaar(b)||b.style!=='shophouse')return null
 const yaw=b.side*Math.PI/2,side=b.side%2===1
 const face=offset(b,yaw,standDepth,-3.81)
 if(stallNear(face,9)>=0||atPlatform(face,5))return null
 return {...face,w:side?1.15:3.75,d:side?3.75:1.15}
}
type Put=(x:number,z:number,w:number,d:number,h:number,clearance?:number)=>void
export function festiveVolumes(buildings:Building[],put:Put){
 for(const a of arches){
  const cross=a.yaw!==0
  for(const s of [-1,1]){
   const f=offset(a,a.yaw,0,s*12.67)
   put(f.x,f.z,1.45,1.45,11.2)
  }
  put(a.x,a.z,cross?1.03:25.4,cross?25.4:1.03,11.1,6.38)
  put(a.x,a.z,cross?1:6.7,cross?6.7:1,15.73,10.26)
 }
 for(const b of buildings){
  const q=displayStand(b)
  if(q)put(q.x,q.z,q.w,q.d,1.69)
 }
}
