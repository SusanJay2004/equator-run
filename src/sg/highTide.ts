import {cos,sin,offset,heading,type P,type Pose} from '../math'
import type {Waypoint} from './places'

export const highPads=[
 {x:-3916.7,y:79.63,z:3461.2},
 {x:-3582.83,y:72.84,z:3775.4},
 {x:-3406.68,y:52.174,z:4212.45}
]
type Marker=[x:number,y:number,z:number,r:number,up?:number]
export const stages:Marker[][]=[
 [[-3963,74,3521,14],[-4024,65,3590,15],[-4094,54,3654,14,5],
  [-4197,56,3696,13],[-4301,46,3695,14],[-4397,34,3628,13],
  [-4434,25,3534,12],[-4436,11,3441,10]],
 [[-3621,67,3832,14],[-3667,60,3894,13],[-3713,52,3961,13],
  [-3744,42,4045,12],[-3739,32,4127,13,6],[-3682,40,4199,12],
  [-3591,32,4223,12],[-3505,25,4192,12,5],[-3489,30,4126,11],[-3549,12,4061,10]],
 [[-3454,48,4266,13],[-3487,42,4332,12],[-3489,34,4408,14,10],
  [-3435,48,4519,14,9],[-3338,59,4607,14],[-3212,48,4673,13],
  [-3084,36,4747,12],[-2959,28,4844,13,7],[-2841,39,4931,13],
  [-2722,27,4990,14,8],[-2627,41,4967,14],[-2614,32,4879,12],
  [-2659,23,4811,12],[-2717,11.6,4778,10]]
]
export const launchPads:Pose[]=highPads.map((p,i)=>{
 const [x,,z]=stages[i][0]
 return {...p,yaw:heading(p,{x,z})}
})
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
// Analytical fallback during fast travel, before the terrace meshes stream
// in. Match the cantilever, lookout and garden footprints, keeping the
// pool cut-out and the free space below each deck open.
export const rearOf=(id:number)=>id===1?6.153:5.933
export const rearRadius=(id:number)=>id===0?8.55:id===1?7.455:7.82
export function terraceSurface(x:number,y:number,z:number){
 if(y<49||x> -3375||x< -3944||z<3430||z>4240)return
 if(gardenLevel(x,y,z)){
  const u=x-hotel.x,v=z-hotel.z
  if(Math.abs(c*u+s*v)<18.751&&Math.abs(-s*u+c*v)<11.867&&!inSkyPool(x,z,y))return hotel.y-.0245
 }
 for(let i=0;i<launchPads.length;i++){
  const a=launchPads[i]
  if(Math.abs(a.y-y)>3.5)continue
  const dx=x-a.x,dz=z-a.z
  const u=cos(a.yaw)*dx+sin(a.yaw)*dz,v=-sin(a.yaw)*dx+cos(a.yaw)*dz
  if(Math.abs(u)<6.48&&Math.abs(v-1.806)<4.807)return a.y+(u*u+v*v<1.929**2?.059:-.0005)
  if(u*u+(v-rearOf(i))**2<(rearRadius(i)-.03)**2)return a.y-.012
 }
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
