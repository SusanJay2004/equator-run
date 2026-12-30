import {dist,heading,lerp,offset,smooth,wrap,type Pose} from '../math'
import type {Island} from './island'
import type {Body,TrafficPose} from './traffic'
import type {Seat} from './trafficSeats'
import {overlapVehicles} from './traffic'

export type CabinTransfer={
 car:TrafficPose
 seat:Seat
 origin:Pose
 side:number
 progress:number
 aisle:Body
}
const accessAt=(car:TrafficPose,seat:Seat)=>car.model===8?
 seat.index===0||seat.z< -2.5?4.875:seat.z>2.62?-4.83:.938:-seat.z
export const cabinSide=(car:TrafficPose,seat:Seat)=>car.model===8||seat.x<0?-1:1
// The rescue position is a meeting point outside the car, not the
// patient's location. They remain behind their own window until collected.
export function transferPoint(i:Island,car:TrafficPose,seat:Seat,occupied:readonly Body[]){
 const side=cabinSide(car,seat),along=accessAt(car,seat)
 const a=offset(car,car.yaw,along,side*(car.width+.77))
 const aisle={...a,y:car.y,yaw:car.yaw,speed:0,half:1.09,width:.721}
 if(occupied.some(b=>b!==car&&overlapVehicles(b,aisle,.04)))return
 for(const d of [1.485,1.83,2.214]){
  const pt=offset(car,car.yaw,along-.216,side*(car.width+d))
  const to=i.access.stand(pt,car.y,.434,occupied)
  if(!to||Math.abs(to.y-car.y)>.371)continue
  const from={x:car.x,z:car.z,y:car.y+1.12}
  if(i.mesh.trace(from,{...to,y:to.y+1.04},.17)<dist(from,to)-.05)continue
  const origin={x:car.x,y:car.y,z:car.z,yaw:car.yaw}
  const cabin:CabinTransfer={car,seat,origin,side,aisle,progress:0}
  return {point:{...to,yaw:car.yaw},cabin}
 }
}
// Relative to the rendezvous. Both the native (camera-relative) and
// world-space pose paths consume this same small displacement.
export function exitPose(c:CabinTransfer,end:Pose){
 const {car,side,seat,progress:t}=c,bus=car.model===8
 const along=accessAt(car,seat)
 const start=offset(car,car.yaw,along,bus?-1.071:seat.x)
 const jamb=offset(car,car.yaw,along-.036,side*(car.width+.358))
 const draw=Math.min(1,t/.481),away=Math.max(0,(t-.481)/.519)
 const x=lerp(lerp(start.x,jamb.x,draw),end.x,away)-end.x
 const z=lerp(lerp(start.z,jamb.z,draw),end.z,away)-end.z
 const sitting=1-smooth(.486,.993,t)
 const hip=(bus?.695:seat.y-.052)+car.y-end.y+.087*smooth(.003,.29,t)
 const threshold=car.model===7?.876:bus?.36:.244
 const feet=lerp(Math.max(.197,threshold),.119,smooth(.383,.692,t))
 return {x,z,sitting,hip,feet}
}
export function carMoved(a:CabinTransfer){
 return dist(a.origin,a.car)>.28||Math.abs(wrap(a.origin.yaw-a.car.yaw))>.135
}
export function extractionDoor(c:CabinTransfer,amount:number){
 const d=c.car.damage!
 if(c.side<0)d.left=amount
 else d.right=amount
}

// Follow the outer shoulder while lowering the patient. The trolley
// handles are at the opposite end of the body and are only reached later.
export function assistAt(c:CabinTransfer,end:Pose,from:Pose,t:number){
 const e=exitPose(c,end),{car,side}=c
 const lower=1-e.sitting
 const yaw=car.yaw
 const across=(end.x+e.x-car.x)*Math.cos(yaw)+(end.z+e.z-car.z)*Math.sin(yaw)
 const shoulder=offset({x:end.x+e.x,z:end.z+e.z},yaw,lerp(.085,-.351,lower),side*.113)
 const contact={...shoulder,y:end.y+lerp(e.hip+.318,.253,lower),yaw:yaw-side*Math.PI/2}
 const wait=1-smooth(.96,1.46,t)
 const step=Math.max(car.width+.371+wait*.561,side*across+lerp(.822,.728,lower))
 const feet=offset(shoulder,yaw,-.13*e.sitting,side*(step-side*across-.113))
 const enter=smooth(.079,1.443,t),leave=smooth(3.647,4.558,t)
 const face=heading(end,from)
 const pivot=heading(end,feet)
 const arc=offset(end,pivot+wrap(face-pivot)*leave,lerp(dist(end,feet),dist(end,from),leave))
 const stand=leave>0?arc:feet
 const where={x:lerp(from.x,stand.x,enter),z:lerp(from.z,stand.z,enter)}
 const aim=heading(where,contact)
 const stance={...where,y:end.y,yaw:aim+wrap(face+Math.PI-aim)*leave}
 return {stance,contact}
}
