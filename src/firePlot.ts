import {abs} from './math'
import type {P} from './math'

export const station={x:-612.5,z:626}
export const garageFloor=.224
export const swift={x:station.x-8.18,z:station.z+5.61,y:garageFloor,yaw:Math.PI}
// Positions match the hand-built appliances. Bay two starts occupied
// except when its own cab is passing through on a dispatch.
export const fleetBays=[
 {u:-17.022,z:5.218,w:2.53,d:8.4,h:3.54},
 {u:8.18,z:6.212,w:2.155,d:6.604,h:2.85},
 {u:17.022,z:5.828,w:2.144,d:5.987,h:2.773}
]
export const watchDesk={x:station.x-.82,z:station.z+15.872,y:garageFloor,yaw:-.875}
export const watchBlock=(p:P)=>p.x===station.x&&p.z===567.5
export const atBay=(p:P)=>abs(p.x-station.x)<42&&p.z>609.5&&p.z<=660
export const turningApron=(p:P)=>abs(p.x-station.x)<28&&p.z>636&&p.z<671
export const byStation=(p:P)=>abs(p.x-station.x)<48&&abs(p.z-station.z)<38

type Solid=(x:number,z:number,w:number,d:number,h:number,clearance?:number)=>void
// The central arch carries the old north-south garden path straight through.
export function fireVolumes(add:Solid){
 const {x,z}=station
 for(const b of fleetBays)add(x+b.u,z+b.z,b.w,b.d,garageFloor+b.h)
 add(x,z,44.25,24.56,16.24,5.22)
 for(const s of [-1,1]){
  add(x+s*29.76,z,15.42,25,15.24)
  add(x+s*3.79,z,1.36,24.5,7.53)
  add(x+s*21.48,z,1.51,24.5,7.53)
  add(x+s*12.62,z+11.667,1.46,1.19,7.53)
  add(x+s*12.62,z-11.75,17.82,1.23,7.53)
 }
 for(const u of [-17.022,-8.18,8.18,17.022]){
  for(const s of [-1,1])add(x+u+2.959*s,z+12.62,.187,.187,1.728)
  add(x+u,z-10.716,7.866,1.562,3.432)
 }
 for(const s of [-1,1]){
  add(x+s*29.76,z+13.427,.964,.56,1.483)
  add(x+s*2.883,z+.92,.642,3.177,2.463)
 }
 add(x-29.76,z+5.24,10.24,10.24,33.75,14.25)
 add(x-29.76,z+5.24,.435,.435,36.861,33.5)
}
