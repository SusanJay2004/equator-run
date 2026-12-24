import {dist2,type P} from '../../math'
import {onShift} from '../../nightOut'

// The long axis is parallel to Old Airport Road. Distances start at
// the NW corner. The shop wing narrows by 8.8 m beside Cassia Link.
export const hawkerDoor={x:3692.6,z:-2449,angle:Math.atan2(-60.8,131.6),y:.194}
const c=Math.cos(hawkerDoor.angle),s=Math.sin(hawkerDoor.angle)
export function hallPoint(u:number,v:number){
 return {x:hawkerDoor.x+c*u-s*v,z:hawkerDoor.z+s*u+c*v}
}
export const hallStalls=Array.from({length:16},(_,i)=>{
 const j=i>>1
 const u=9.1+8.14*j+(j>=4?5.21:0),v=i%2?31.62:11.71
 const dir=i%2?0:Math.PI
 const receipt=hallPoint(u,v+(i%2?-4.63:4.63))
 return {i,dish:(i*5+3)%6,u,v,dir,receipt,yaw:hawkerDoor.angle+dir+Math.PI}
})
export function findStall(p:P,hour:number,dish:number){
 let best=Infinity
 let item=hallStalls.find(t=>t.dish===dish)!
 for(const t of hallStalls){
  if(t.dish!==dish||!onShift(t.i,hour))continue
  const d=dist2(t.receipt,p)
  if(d<best){best=d;item=t}
 }
 return item
}
export const atCounter=(p:P)=>hallStalls.find(t=>dist2(t.receipt,p)<3.27**2)
export const standNumber=(id:number)=>'#01-'+String(id+1).padStart(2,'0')
