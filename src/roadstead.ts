import {abs,cos,offset,P,sin} from './math'
import type {Obstacle} from './cable'

// Three traditional timber sailing boats at anchor in the eastern roadstead.
export const fleet=[
 {x:1210,z:1709,yaw:.681,k:1.414,hull:0x195854,trim:0xd6ad73,sail:0xffecd4,band:0xb23121},
 {x:1169,z:1766,yaw:.427,k:.876,hull:0x292431,trim:0xd4bfa1,sail:0xffac52,band:0xb94231},
 {x:1292,z:1661,yaw:.863,k:1.133,hull:0x713b26,trim:0xebad61,sail:0xe59554,band:0x914431}
]
export function touchesSailboat(p:P,r=2.05){
 if(p.x<1090||p.x>1343||p.z<1597||p.z>1820)return false
 for(const a of fleet){
  const dx=p.x-a.x,dz=p.z-a.z
  const u=abs((dx*cos(a.yaw)+dz*sin(a.yaw))/a.k),v=(dx*sin(a.yaw)-dz*cos(a.yaw))/a.k
  if(v> -20-r/a.k&&v<22+r/a.k&&u<4.64+r/a.k-Math.max(0,abs(v)-12)*.31)return true
 }
 return false
}
export function anchored(add:Obstacle){
 for(const a of fleet){
  for(let i=-4;i<=4;i++){
   const p=offset(a,a.yaw,i*4.154*a.k)
   const w=a.k*(abs(i)>3?5.531:7.47)
   add(p.x,p.z,w,w,a.k*6.844)
  }
  for(const z of [7.11,-7.167]){
   const p=offset(a,a.yaw,z*a.k)
   add(p.x,p.z,a.k*4.147,a.k*5.834,a.k*35.771,3.466)
   const s=offset(a,a.yaw,(z-4.47)*a.k,-1.524*a.k)
   add(s.x,s.z,a.k*8.543,a.k*9.136,a.k*27.624,6.217)
  }
 }
}
