import {offset} from '../math'
import {cellId} from './atlas'
// The original positions are derived from OSM. The kerb and platform are
// offset to the left, measured from the bus's centreline in metres.
export const line36:[number,number,number,number][]=[[-2456.91,-2229.32,118,12.45],[-2122.96,-2043.34,119,7.42],[-1682.61,-1808.73,119,1.26],[-1129.32,-1596.4,107,0.13],[-753.24,-1473.71,108,0.13],[-294.91,-1345.08,128,0.12],[-60.01,-1155.45,129,0.13],[221.21,-944.03,128,0.13],[656.16,-790.04,30,0.11]]
export const stationTitles=['乌节站 · 董厦','经禧路前','协和酒店','多美歌站','明古连站 B 出口','百胜站 A 出口后','莱佛士酒店','新达城会展中心']
export const stationIds=['09047','09037','08138','08057','08069','04179','02049','02151']
export const platforms=line36.slice(1).map(([x,z,heading,y],n)=>{
 const yaw=heading*Math.PI/180
 // At Tang Plaza the separate access road leads to Scotts Road. Keep
 // drivers on Orchard Road and bridge the access with a pedestrian table.
 const setback=n===0?5.61:0
 const middle=offset({x,z},yaw,.03,-3.445-setback)
 return {x,z,y,yaw,number:n,setback,code:stationIds[n],centre:middle,tile:cellId(middle.x,middle.z)}
})
export function atPlatform(x:number,z:number,r=0){
 if(x< -2142-r||x>676+r||z< -2070-r||z> -759+r)return false
 return platforms.some(p=>{
  const dx=x-p.centre.x,dz=z-p.centre.z
  if(Math.abs(dx)>16+r||Math.abs(dz)>16+r)return false
  const c=Math.cos(p.yaw),s=Math.sin(p.yaw)
  return c*dx+s*dz<1.776+r+p.setback&&c*dx+s*dz> -1.776-r&&Math.abs(s*dx-c*dz)<6.712+r
 })
}
const busName=['Orchard Stn / Tang Plaza','Bef Cairnhill Rd','Concorde Hotel','Dhoby Ghaut Stn','Bencoolen Stn Exit B','Aft Bras Basah Stn Exit A','Raffles Hotel','Suntec Convention Ctr']
export const orchardStops=platforms.map(p=>({
 ...offset(p.centre,p.yaw,-6.921,.017),yaw:p.yaw+.043,
 id:'bus36='+(p.number+1),title:stationTitles[p.number],en:p.code+' · '+busName[p.number],
 mode:'foot' as const,icon:'bus',group:'巴士'
}))

export function nearestBay({x,y,z}:{x:number;y:number;z:number}){
 if(x< -2144||x>678||z< -2072||z> -758)return
 for(const p of platforms){
  const dx=x-p.centre.x,dz=z-p.centre.z,c=Math.cos(p.yaw),s=Math.sin(p.yaw)
  const across=c*dx+s*dz
  if(Math.abs(dx*s-dz*c)<8.387&&across>=-2.2&&across<2.108+p.setback&&Math.abs(y-p.y)<1.2)return orchardStops[p.number]
 }
}
