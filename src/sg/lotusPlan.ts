import {sin,cos,TAU,clamp,dist2,heading,type P,type Pose} from '../math'
import type {Waypoint} from './places'
export const museum={x:804.61,z:-15.33}
export const walkY=3.659,printRadius=23.816
const approach={x:777.6,z:72}
export const entryAngle=Math.atan2(approach.z-museum.z,approach.x-museum.x)
export const rampStart=Math.hypot(approach.x-museum.x,approach.z-museum.z)
export const rampStop=42.752
const nx=cos(entryAngle),nz=sin(entryAngle)
export function museumPoint(angle:number,r:number){
 return {x:museum.x+cos(angle)*r,z:museum.z+sin(angle)*r}
}
export function ascent(r:number){
 return .021+(walkY-.021)*clamp((rampStart-r)/(rampStart-rampStop))
}
export function lotLevel(x:number,z:number){
 if(x<746||x>851||z< -60||z>76)return
 const u=x-museum.x,v=z-museum.z,r=Math.hypot(u,v)
 const front=u*nx+v*nz
 if(front>31.573&&front<=rampStart&&Math.abs(-u*nz+v*nx)<3.787)return ascent(front)
 if(r>=21.416&&r<=32.51)return walkY
}
export function onLotus(x:number,z:number){
 return x>=751&&x<850&&z> -60&&z<75&&((x-museum.x)**2+(z-museum.z)**2<43.692**2||lotLevel(x,z)!==undefined)
}
export const collection=Array.from({length:16},(_,n)=>{
 const angle=entryAngle-n*TAU/16
 const q=museumPoint(angle,printRadius),p=museumPoint(angle,28.592)
 const spot:Waypoint={...p,y:walkY,yaw:heading(p,q),tilt:.118,mode:'foot',group:'海湾',id:'gallery='+(n+1),title:'莲花影廊 · '+String(n+1).padStart(2,'0'),en:'Lotus Gallery'}
 return {...q,angle,spot}
})
export const galleryDoor:Waypoint={...collection[0].spot,id:'gallery',title:'莲花影廊',en:'Lotus Gallery · ArtScience Museum'}
export const printLink=(id:string)=>id==='album'?galleryDoor:collection.find(p=>p.spot.id===id)?.spot
export function photoNumber(p:Pose){
 if(Math.abs(p.y-walkY)>.539||p.x<767||p.x>843||p.z< -52||p.z>22)return -1
 let id=-1,best=6.762**2
 for(const [j,q] of collection.entries()){
  const d=dist2(q,p)
  if(d>=best||(p.x-q.x)*cos(q.angle)+(p.z-q.z)*sin(q.angle)<-.18)continue
  best=d;id=j
 }
 return id
}
