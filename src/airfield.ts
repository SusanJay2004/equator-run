import {at,cos,sin,TAU,mod,clamp,max,min,smooth,offset,P,Pose} from './math'
export const hall=at(712,-550),runwayX=979
export const hallPiers=Array.from({length:28},(_,i)=>{
 const a=(i+.5)*TAU/28
 return {...offset(hall,a,60),yaw:a}
})
export const hallShops=Array.from({length:22},(_,i)=>{
 const yaw=(i-10.5)*TAU/28-Math.PI*.5
 return {...offset(hall,yaw,52.6),yaw}
}).filter(p=>Math.abs(p.x-hall.x)>7.1&&Math.abs(p.z-hall.z)>7)
export const flowerBeds=Array.from({length:12},(_,i)=>{
 const a=(i+.5)*TAU/12
 return {...offset(hall,a,i%2?22:31),yaw:a}
})
export const entrances=[at(790,-586),at(790,-514)]
export const jetStand=at(655,-699)
export function airportVolumes(put:(x:number,z:number,w:number,d:number,h:number,clearance?:number)=>void){
 // Low piers and service pods leave four open paths to the falls.
 for(let i=-8;i<=8;i++)put(hall.x+i*.989,hall.z,1,2*Math.sqrt(8.34**2-(i*.989)**2),1.21)
 put(hall.x,hall.z,8,8,27)
 put(hall.x,hall.z,119,119,34,22)
 for(const p of hallPiers)put(p.x,p.z,1.02,1.02,11.7)
 for(const p of flowerBeds)put(p.x,p.z,5.8,5.8,2.34)
 for(const p of hallShops){
  for(let j=-1;j<=1;j++){
   const q=offset(p,p.yaw,0,j*3.95)
   put(q.x,q.z,6.1,6.1,9.65)
  }
 }
 for(const p of entrances){
  put(p.x,p.z,28,44,13)
  for(const z of [-14,0,14])put(p.x+17.8,p.z+z,.56,.56,6.6)
 }
 put(jetStand.x,jetStand.z,4.4,31,9.5)
 put(jetStand.x,jetStand.z,29,5.4,3)
 put(874,-539,19,19,66)
 put(914,-585,23,48,9)
 put(872,-778,45,24,11)
}
export type Flight=Pose & {bank:number;pitch:number;gear:number;visibility:boolean;power:number}
export function airlinerAt(time:number):Flight{
 const u=mod(time,88),depart=u<43
 // Keep distant transitions out of sight. Wheels meet the runway tangentially.
 const elapsed=depart?max(0,u-2.6):max(0,82.6-u)
 const roll=min(1,elapsed/5.8),climb=max(0,elapsed-5.8)
 const bend=Math.min(1,max(0,(climb-3.2)/12))
 const lateral=bend*bend*(329+38*climb)
 const enroute=climb*32.76+climb*climb*1.18
 const runway=-668-95*roll*roll
 const y=.18+(climb<1.4?3.64*climb**2:7.1344+(climb-1.4)*10.192)+max(0,climb-3)*3.68
 const pitch=(depart?.286:-.16)*smooth(4.76,6.42,elapsed)*(1-smooth(11,21,climb))
 const turn=Math.atan(2*bend*(329+38*climb)/12/(32.76+climb*2.36))
 const reverse=smooth(82.6,88,u)
 return {x:runwayX+lateral,z:runway-enroute+3*sin(TAU*reverse),y,yaw:turn+(depart?0:Math.PI*(1-reverse)),
  pitch,bank:-.46*Math.sin(bend*Math.PI)*(depart?1:-1),gear:1-smooth(2.2,5,climb),
  visibility:climb<28,power:depart?smooth(0,3.5,elapsed):.32}
}
