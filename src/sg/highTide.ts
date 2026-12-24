import {cos,sin,offset,type P,type Pose} from '../math'
import type {Waypoint} from './places'

export const highPads=[
 {x:-3916.7,y:79.63,z:3461.2},
 {x:-3582.83,y:72.84,z:3775.4},
 {x:-3406.68,y:52.174,z:4212.45}
]
// Shared by the facade, the simulation and the reflected scene. The
// parcel is rotated some 25 degrees relative to the local map grid.
export const hotel={x:highPads[1].x+4.161,y:highPads[1].y,z:highPads[1].z-14.469,yaw:-.444}
export const skyPool={
 ...offset(hotel,hotel.yaw,4.31,-5.833),
 width:11.091,length:7.918,y:hotel.y-.092,yaw:hotel.yaw
}
const c=cos(hotel.yaw),s=sin(hotel.yaw)
export function gardenLevel(x:number,y:number|undefined,z:number){
 return x< -3550&&x> -3607&&z>3732&&z<3789&&y!==undefined&&y>hotel.y-1.71&&y<hotel.y+5
}
export function inSkyPool(x:number,z:number,y?:number){
 if(!gardenLevel(x,y,z))return false
 const u=x-skyPool.x,v=z-skyPool.z
 return Math.abs(c*u+s*v)<skyPool.width*.5&&Math.abs(-s*u+c*v)<skyPool.length*.5
}
export const levelAt=(p:P&{y:number})=>p.y<49?-1:highPads.findIndex((t,j)=>
 Math.abs(t.y-p.y)<1.8&&(p.x-t.x)**2+(p.z-t.z)**2<(j===1?41:17)**2)
export function skyTerraces(launch:Pose[]):Waypoint[]{
 return launch.map((v,i)=>({
  ...i===1?offset(hotel,hotel.yaw,-2.83,-5.294):offset(v,v.yaw,-1.82),
  y:v.y,yaw:i===1?hotel.yaw-.045:v.yaw,tilt:i===1?-.074:-.138,group:'海岛',mode:'foot',
  id:['rainbell','oria','twintowers'][i],
  title:['英比奥 · 雨铃露台','空中花园 · 屋顶泳池','巴拉湾 · 望海南塔'][i],
  en:['Imbiah Sky Deck','Village Sky Pool','Southern Lookout Deck'][i]
 }))
}
