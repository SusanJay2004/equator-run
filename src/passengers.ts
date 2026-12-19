import {at,cos,dist,heading,mod,offset,P,sin,smooth,TAU} from './math'
import {hall} from './airfield'

export type Visitor=P&{yaw:number;speed:number;step:number;skin:number;size:number;caseColor:number}
const bags=[0xe56c21,0x116661,0x4b3c92,0x871f36,0x65919f,0xd5ad49,0x264267,0x444550]
export const passengerCount=68
export function visitor(i:number,t:number):Visitor{
 const speed=1.04+.061*(i%7)
 const sign=i%2?-1:1
 const base={skin:i*7%12,size:.938+.022*(i%6),caseColor:i%3?bags[i%8]:0,step:i*17+t*speed*3.53}
 if(i<26){
  // Two one-way walking circuits, clear of the planters and open galleries.
  const r=i<12?12.4+(i%4)*1.09:41+(i%5)*.847
  const a=i*2.4+t*speed*sign/r,q=offset(hall,a,r)
  return {...base,...q,yaw:a+sign*TAU/4,speed}
 }
 if(i<36){
  const a=TAU*(i-26)/10
  return {...base,...offset(hall,a,9.19+i%3*.265),yaw:a+Math.PI,speed:0,caseColor:0}
 }
 if(i<58){
  const foyer=i<46
  const start=foyer?at(730,hall.z+(i%5-2)*.86):at(809.9+(i%4-1.5)*.731,-610)
  const a=foyer?Math.PI/2:Math.PI,length=foyer?78:121
  const d=mod(t*speed+18.51*i,2*(length+3.6)),back=d>=length+3.6
  const section=back?d-length-3.6:d
  const progress=Math.min(section,length)
  const pos=offset(start,a,back?length-progress:progress)
  const yaw=a+Math.PI*((back?1:0)+smooth(length+.7,length+2.65,section))
  return {...base,...pos,yaw,speed:section>=length?0:speed}
 }
 // Small parties waiting by the curb. Faces turn toward the roadway.
 const party=i<63?-1:1
 return {...base,x:811.51+Math.cos(i*77)*.46,z:-550+party*(18.38+(i-58)%5*1.275),
  yaw:Math.PI/2+.65*sin(t*.45+i),speed:0}
}

export function luggage(p:Visitor){
 return offset(p,p.yaw,-.392,.414)
}
