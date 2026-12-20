import {abs,at,clamp,lerp,sin,smooth} from './math'
import type {P} from './math'
import type {Edge} from './world'

// Roads and beaches are in metres. The entire precinct, its two
// approaches and the old city share one collision grid and clock.
export const avenues=[1554,1740,1934,2122,2320],crossings=[-318,-110,78,275,461,642]
export const eastX=1502,limitX=2390
export const eastSea=2696
export const highFeet=[1111,1453]
export const lowFeet=[1096,1244,1411]
export function eastPier(p:P,r=1.83){
 if(p.x<1078||p.x>1480)return false
 const high=abs(p.z+110)<14+r
 if(!high&&abs(p.z-275)>=14+r)return false
 return (high?highFeet:lowFeet).some(x=>abs(p.x-x)<(high?9.26:6.6)+r)
}
export const koonZ=176.5
export const eastLanding={x:1554,z:275}
export const koonSeng={x:1759.3,z:koonZ+2.981,yaw:1.254}
export const eastSpan=(u:number,north:boolean)=>smooth(.032,.46,Math.min(u,1-u))*(north?14.72:8.15)
export const eastRoads=[
 ['Sims Ave','沈氏道'],['Still Rd','史蒂尔路'],['East Coast Rd','东海岸路'],
 ['Marine Parade Rd','马林百列路'],['Seaview Walk','海景径'],['Tanjong Katong Rd','丹戎加东路'],
 ['Joo Chiat Rd','如切路'],['Ceylon Rd','锡兰路'],['Haig Rd','海格路'],['Telok Kurau Rd','直落古楼路'],
 ['Geylang Bridge','芽笼桥'],['Katong Viaduct','加东高架桥'],['Koon Seng Rd','坤成路'],['East Coast Pkwy','东海岸公园大道']
]
export function easternName(p:P,horizontal:boolean){
 if(p.x<1495)return -1
 if(horizontal){
  if(abs(p.z-koonZ)<6)return 12
  return p.z===-318?0:p.z===-110?1:p.z===78?2:p.z===275?3:p.z===461?4:13
 }
 return 5+avenues.indexOf(p.x)
}
export function eastStreet(e:Edge){
 if(e.kind===6||e.kind===7)return eastRoads[e.kind===6?10:11]
 if(e.a.x<eastX||e.b.x<eastX)return
 return eastRoads[easternName(e.a,e.a.z===e.b.z)]
}
export function eastStreets(link:(a:P,b:P,k:0|6|7)=>void){
 for(const [z,kind] of [[-110,6],[275,7]] as const)link(at(1020,z),at(1554,z),kind)
 for(let i=0;i<avenues.length;i++)for(let j=0;j<crossings.length;j++){
  const x=avenues[i],z=crossings[j]
  if(i)link(at(avenues[i-1],z),at(x,z),0)
  if(j)link(at(x,crossings[j-1]),at(x,z),0)
 }
}
export type Precinct=P&{i:number;j:number;n:number;w:number;d:number;l:number;r:number;t:number;b:number}
export const precincts:Precinct[]=[]
for(let j=0;j<5;j++)for(let i=0;i<4;i++){
 const l=avenues[i]+10,r=avenues[i+1]-10,t=crossings[j]+10,b=crossings[j+1]-10
 precincts.push({l,r,t,b,i,j,n:j*4+i,w:r-l,d:b-t,x:(l+r)*.5,z:(b+t)*.5})
}
// The northern edge is a concrete seawall. In the south, a second
// contour gives the waterline at the foot of the sand slope.
export const sunrise:number[][]=[]
export const edgeSteps=(limitX-eastX)/3
for(let i=0;i<=edgeSteps;i++){
 const x=eastX+i*3,u=x-eastX,v=limitX-x
 const k=smooth(0,33,u)*smooth(0,51,v)
 const north=lerp(-147,-376+11*sin(u*.018)-14*sin(u*.007),k)
 const beach=lerp(343,725+14*sin(u*.016)+7*sin(u*.028),k)
 const shore=beach+(40.4+6*sin(x*.03)+8*sin(u*.011))*k
 sunrise.push([x,north,beach,shore])
}
export const packetCount=(w:{blocks:readonly unknown[]})=>w.blocks.length+precincts.length
function shoreAt(x:number,i:number){
 const t=clamp((x-eastX)/3,0,edgeSteps)
 const j=Math.min(edgeSteps-1,Math.floor(t))
 return lerp(sunrise[j][i],sunrise[j+1][i],t-j)
}
export const seawall=(x:number)=>shoreAt(x,1)
export const lawn=(x:number)=>shoreAt(x,2)
export const surf=(x:number)=>shoreAt(x,3)
export const inEast=(x:number,z:number)=>x>=eastX&&x<=limitX&&z>=seawall(x)&&z<=surf(x)
export function eastSurface(p:P){
 if(p.z<657)return .14
 const z=lawn(p.x),end=surf(p.x)
 return .14-1.867*clamp((p.z-z)/Math.max(.1,end-z))
}
