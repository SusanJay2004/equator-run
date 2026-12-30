import {offset,cos,sin,type P} from '../math'

// A fictional coastal aerodrome built on a raised pad in the 2070 world.
// The centreline points southwest. +x faces the road, +z the eastern end.
export const cape={x:24438,z:-13335,y:9.62,yaw:-Math.PI/2-.452}
export const fieldPoint=(x:number,z:number)=>offset(cape,cape.yaw,-z,x)
export function fieldXY(p:P){
 const x=p.x-cape.x,z=p.z-cape.z,c=cos(cape.yaw),s=sin(cape.yaw)
 return {x:x*c+z*s,z:z*c-x*s}
}
export const threshold=fieldPoint(0,418)
export const baseGate=fieldPoint(127,20)
export const lineStop=fieldPoint(295,20)
export function airfield(x:number,z:number){
 if(Math.abs(x-cape.x)>610||Math.abs(z-cape.z)>510)return false
 const t=fieldXY({x,z})
 return Math.abs(t.x)<=28&&Math.abs(t.z)<=527||t.x>=24&&t.x<=165&&Math.abs(t.z)<=228
}

// The embankment is solid. Pins here can sit several metres above the
// original terrain and hundreds of metres from the nearest mapped road.
export function baseArrival(p:P){
 if(!airfield(p.x,p.z)){
  const t=fieldXY(p)
  if(t.x<165||t.x>293||Math.abs(t.z-20)>6.9)return
 }
 return {y:cape.y+.06,yaw:cape.yaw-Math.PI*.5,mode:'foot' as const,onLane:false}
}

// Keep the runway shoulders, embankment, approach lights and access road
// clear without removing the trees on the far side of Tekong Highway.
export function fieldReserve(x:number,z:number){
 if(Math.abs(x-cape.x)>788||Math.abs(z-cape.z)>590)return false
 const t=fieldXY({x,z})
 return Math.abs(t.x)<59&&Math.abs(t.z)<568||
   Math.abs(t.x)<32&&Math.abs(t.z)<730||
   t.x>0&&t.x<191&&Math.abs(t.z)<254||
   t.x>160&&t.x<294&&Math.abs(t.z-20)<21
}
