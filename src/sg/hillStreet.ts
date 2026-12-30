import {cos,sin,offset,type Pose} from '../math'
import type {Waypoint} from './places'

export const hillBase={x:-305.8,y:.203,z:-678.6,yaw:2.039}
export function atHill(u:number,v:number,h=0,angle=0):Pose{
 const {x,y,z,yaw}=hillBase
 return {x:x+cos(yaw)*u-sin(yaw)*v,y:y+h,z:z+sin(yaw)*u+cos(yaw)*v,yaw:yaw+angle}
}
export const appliance=atHill(-7.38,5.981,.068)
export const watch:Waypoint={...atHill(-7.38,-2.938,0,Math.PI),id:'ember',mode:'foot',group:'生活',tilt:.094,title:'火线来电 · 中央消防局',en:'Central Fire Station · 62 Hill Street'}
export const emberLink=(id:string)=>/^ember=(?:10|[1-9])$/.test(id)?{...watch,id}:undefined

// Survey's six-storey Old Hill Street block, split at the arcade soffit.
// Positive forward goes out towards Hill Street, positive right runs along
// the shutters. Leave room on the same pavement for the following camera.
export const hillFront={x:-389.6,z:-520,yaw:2.063}
export const stationDoor={...offset(hillFront,hillFront.yaw,1.59,3.5),yaw:hillFront.yaw-Math.PI/2-.124}
export const hillBlock=6955290
export function stationElevation(id:number,x:number,z:number){
 return id===hillBlock&&(x-hillFront.x)*.881+(z-hillFront.z)*.473> -1.33
}
