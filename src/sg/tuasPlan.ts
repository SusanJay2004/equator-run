import type {Batch} from '../geometry'
import type {P,Pose} from '../math'
import {entry,exhibits,getaway} from '../harbor'

// The rows from the west-port assignment are a small, fictional inspection
// court on the south side of Tuas F2 Avenue. No real security layout is used.
const shift={x:-24700,z:3742}
export const berthPoint=(p:P)=>({x:p.x+shift.x,z:p.z+shift.z})
export const yardPoint=(p:P)=>({x:p.x-shift.x,z:p.z-shift.z})
export const eastGate={...berthPoint(getaway),yaw:0,y:.061}
export const yardDoor={...berthPoint({x:entry.x-3.45,z:entry.z}),yaw:entry.yaw,y:.061}
export const exhibitsAt=exhibits.map(berthPoint)
export const containerHeight=2.61
export const paving=.059
export const stackRows=[
 [4,2,0,5,2],[2,4,0,0,0],[5,5,0,3,5],[4,2,3,5,0],[5,5,3,3,2]
]
export const containers=stackRows.flatMap((row,i)=>row.flatMap((levels,j)=>levels?[{
 x:-850.5+i*24,z:517.5+j*25,w:15,d:13,levels,style:'container'
}]:[]))
export function stackMesh(pile:Batch,t:typeof containers[number]){
 const {x,z}=berthPoint(t),h=t.levels*containerHeight
 pile.box(x,paving+h*.5,z,t.w,h,t.d,0xfff4df,19+((Math.round(x*2+z)*19)%91+91)%91)
}
export const f2Exit={x:eastGate.x,z:4061.56}
// Offline yard service link. The public router has no edges behind the
// turnstiles. End the drive before the final pedestrian stop at the quay.
export function serviceRoad(p:P):P|undefined{
 if(p.z<4069||p.z>4468||Math.abs(p.x-eastGate.x)>10)return
 return {x:eastGate.x,z:Math.min(4444,p.z)}
}
// Poles and crane tracks stay outside the full width of this private lane.
export function gateLane(p:P):Pose|undefined{
 if(p.z<4061||p.z>4449||Math.abs(p.x-eastGate.x)>7.91)return
 return {...eastGate,z:p.z}
}
