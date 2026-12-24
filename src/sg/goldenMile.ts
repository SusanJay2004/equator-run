import type {Pose} from '../math'
import {amber,amPose,onBelt,stairY,glide,inAmber} from '../amberPlan'
import {aliases,destinations} from '../amberVisit'
import type {Waypoint} from './places'

// 800 Beach Road. Ground and stepped volume fit w1077996305 and the
// twelve tiers of the conserved block. X east, Z south, Y up, in metres.
export const golden={x:1455.7,z:-1849.3,angle:Math.atan2(-71.2,94.2),scale:.908,height:.847}
const c=Math.cos(golden.angle),s=Math.sin(golden.angle)
export function toBeach(p:Pose):Pose{
 const u=(p.x-amber.x)*golden.scale,v=(p.z-amber.z)*golden.scale
 return {x:golden.x+u*c-v*s,z:golden.z+u*s+v*c,y:p.y*golden.height,yaw:p.yaw+golden.angle}
}
export function toMile(x:number,z:number,y=0,yaw=0):Pose{
 const u=(x-golden.x)/golden.scale,v=(z-golden.z)/golden.scale
 return {x:amber.x+u*c+v*s,z:amber.z+v*c-u*s,y:y/golden.height,yaw:yaw-golden.angle}
}
export const nearMile=(x:number,z:number)=>Math.abs(x-golden.x)<85&&Math.abs(z-golden.z)<81
export function underPorch(x:number,z:number){
 if(!nearMile(x,z))return false
 const p=toMile(x,z)
 return Math.abs(p.x-amber.x)<69.5&&Math.abs(p.z-amber.z)<46.8
}
export function escalator(x:number,z:number,y:number,step:number,drop:number){
 if(!nearMile(x,z))return
 const p=toMile(x,z,y),belt=onBelt(p,p.y)
 if(!belt)return
 const h=(stairY(belt,p.z-amber.z)+.016)*golden.height
 if(h<=y+step&&h>=y-drop)return h
}
export function ride(p:Pose&{air:boolean},dt:number){
 if(!nearMile(p.x,p.z)||p.air)return
 const q={...toMile(p.x,p.z,p.y),air:p.air}
 const v=q.z
 glide(q,dt)
 const dz=(q.z-v)*golden.scale
 if(dz){p.x-=dz*s;p.z+=dz*c}
}
const doorstep=[amPose(0,-48,0,Math.PI),amPose(24,-39.1,0,-Math.PI*.5),amPose(-31,-41,0,.62)]
export const mileDoors=destinations.map((d,i)=>{
 const q=i===0?doorstep[0]:i===7?doorstep[1]:i===9?doorstep[2]:d.q
 const zone=i===0||i===9?'北门':d.zone
 return {...d,zone,q,point:toBeach(q)}
})
export function mileAt(p:Pose){
 if(!nearMile(p.x,p.z))return -1
 const q=toMile(p.x,p.z,p.y)
 let near=inAmber(q,2)?1:-1,d=6.71**2
 for(const [i,a] of mileDoors.entries()){
  if(Math.abs(a.point.y-p.y)>.74)continue
  const r=(p.x-a.point.x)**2+(p.z-a.point.z)**2
  if(r<d&&(i<2||i>5||r<3.62**2)){near=i;d=r}
 }
 return near
}
export const mileGate:Waypoint={...mileDoors[0].point,title:'黄金坊 · 金阶里',en:'Golden Mile · 800 Beach Road',tilt:.184,id:'amber',mode:'foot',group:'生活'}
export const mileLink=(id:string):Waypoint|undefined=>{
 const i=aliases.indexOf(id.toLowerCase())
 if(i>=0)return {...mileGate,id:aliases[i],...mileDoors[i].point,title:i?mileDoors[i].name:mileGate.title,tilt:i?.014:.184}
}
