import {P,Pose,abs,sin,cos,lerp} from '../math'
import type {Tower} from './atlas'

// A local frame parallel to Haji Lane. Each broken line follows the mapped
// eaves of one terrace, including the necks at Beach Road and the lane behind
// the southern shop fronts. +z here is SE towards the sea.
export const roofAngle=-.666,corner={x:790,z:-1633}
const c=cos(roofAngle),s=sin(roofAngle)
export function fromLane(x:number,z:number){
 return {x:corner.x+c*x-s*z,z:corner.z+s*x+c*z}
}
export function alongLane(x:number,z:number){
 x-=corner.x;z-=corner.z
 return {x:x*c+z*s,z:z*c-x*s}
}
export const onStreet=(p:Pose)=>({...fromLane(p.x,p.z),y:p.y,yaw:p.yaw+roofAngle})
export interface Eave{
 x:number
 y:number
 pitch:number
 walls:[number,number,number][]
}
export const slopes:Eave[]=[
 // West and east sides of Haji Lane
 {x:-5.6,y:11.25,pitch:.256,walls:[[7.91,-12.65,-1.28],[57.84,-12.5,-1.44],[58.43,-7.77,-1.79],[85.49,-7.66,-1.76]]},
 {x:-5.6,y:11.13,pitch:.233,walls:[[-96.32,-14.6,-1.23],[-39,-13.64,-1.35],[3.45,-12.79,-1.23]]},
 {x:7.46,y:11.34,pitch:.257,walls:[[6.33,1.5,15.61],[58.18,1.31,14.86],[58.81,1.36,11.78],[84.12,2.48,12.78]]},
 {x:7.46,y:11.39,pitch:.26,walls:[[-96,1.54,12.52],[-47,1.77,12.67],[1.79,1.54,12.45]]},
 // Arab Street and Muscat Street
 {x:22.86,y:11.84,pitch:.206,walls:[[5.55,15.75,33.7],[54.67,16.68,34.76],[58.7,16.59,34.91],[84.01,17.6,35.21]]},
 {x:22.86,y:11.61,pitch:.197,walls:[[-96.68,12.32,29.43],[-49.1,13.46,31.8],[1.22,14.99,33.24]]},
 {x:56.2,y:12.23,pitch:.183,walls:[[6.28,45.52,66.88],[33.85,45.61,69.41],[59.3,45.65,69.47],[60.4,53.79,71.08],[83.9,53.57,70.97]]},
 {x:56.2,y:12.31,pitch:.18,walls:[[-87.42,42.54,68.67],[-2.15,43.41,69.48]]},
 // The 5 m access at the rear of Baghdad Street separates the small
 // landing (10) from the long terrace (9). No roof across a street.
 {x:87.2,y:12.042,pitch:.18,walls:[[7.27,69.02,92.46],[20.57,69,92.37],[21.14,72.52,92.35],[58.39,71.17,91.42],[59.83,71.14,91.43],[84.37,71,91.5]]},
 {x:87.2,y:12.16,pitch:.194,walls:[[-89.63,76.59,100.18],[-27.5,74.49,98.88]]},
 {x:87.2,y:11.357,pitch:.213,walls:[[-22,75.67,98.88],[-2.171,75.62,98.74]]},
 {x:118.61,y:11.89,pitch:.215,walls:[[-96.244,110,129.56],[-40,109.3,128.61],[1.38,108.16,127.59]]}
]
export const limitsAt=(r:Eave,z:number)=>{
 const run=r.walls
 let i=1
 while(i<run.length-1&&z>run[i][0])i++
 const a=run[i-1],b=run[i],k=(z-a[0])/(b[0]-a[0])
 return {left:lerp(a[1],b[1],k),right:lerp(a[2],b[2],k)}
}
export const inRun=(r:Eave,z:number)=>z>=r.walls[0][0]&&z<=r.walls[r.walls.length-1][0]
export const clayY=(r:Eave,x:number)=>r.y-r.pitch*abs(x-r.x)
export function terraceAt(p:P){
 return slopes.findIndex(r=>{
  if(!inRun(r,p.z)||abs(p.x-r.x)>19.8)return false
  const {left,right}=limitsAt(r,p.z)
  return p.x>=left&&p.x<=right
 })
}
export function tiles(x:number,z:number){
 const i=terraceAt({x,z})
 return i<0?-100:clayY(slopes[i],x)+(abs(x-slopes[i].x)<.185?.067:0)
}
// Match the inferred shop storeys to a common timber wall plate. Arcade
// geometry below the covered way and tall measured buildings stay intact.
export function alignEaves(t:Tower){
 if(t.form!==1||t.arcade===1||t.h>10.2||t.x<683||t.x>941||t.z< -1804||t.z> -1546)return
 const p=alongLane(t.x,t.z),i=terraceAt(p)
 if(i<0)return
 const row=slopes[i]
 let y=row.y-.91
 for(let j=0;j<t.points.length;j+=2){
  const u=alongLane(t.points[j],t.points[j+1])
  y=Math.min(y,clayY(row,u.x)-.27)
 }
 t.h=Math.min(Math.max(7.69,t.h),y)
 t.terrace=i
}
