import {abs,at,dist2,heading,offset,P,Pose,TAU} from './math'
export const lotus=at(43,-48),pier:Pose={x:43,z:-81,y:.14,yaw:Math.PI}
export const collectionWall=Array.from({length:16},(_,i)=>{
 const angle=((i+1)/17)*TAU
 return {...offset(lotus,angle,14.438),yaw:angle}
})
export function galleryLand(x:number,z:number){
 return (x-lotus.x)**2+(z-lotus.z)**2<26.42**2||abs(x-lotus.x)<6.76&&z>=-83&&z< -65
}
export function exhibit(p:P){
 const r=dist2(p,lotus)
 if(r>23**2||r<13**2)return -1
 let best=-1,d=Infinity
 for(const [i,q] of collectionWall.entries()){
  const f=dist2(p,q)
  if(f<d){d=f;best=i}
 }
 return best
}
export function galleryVolumes(add:(x:number,z:number,w:number,d:number,h:number,clearance?:number)=>void){
 for(let i=-14;i<=14;i++)add(43+i,-48,1.12,Math.sqrt(14.822**2-i*i)*2,19)
 for(let i=-8;i<=8;i++)add(43+i*3.3,-48,3.39,2*Math.sqrt(27.42**2-(i*3.3)**2),29,10.7)
}
export const craneRows=[352,544,737]
export const berth={x:-987,z:craneRows[1]+13.175*3}
export function dockVolumes(add:(x:number,z:number,w:number,d:number,h:number,clearance?:number)=>void){
 add(berth.x,berth.z-4,31.529,188,18.742)
 add(berth.x,berth.z-80,30.952,21.084,23.351)
 for(const z of craneRows){
  for(const sign of [-1,1])for(const s of [-1,1])add(-931+sign*15,z+s*12,3.56,4.4,41.5)
  add(-956,z,119,12,54,41)
  add(-922,z,6.8,9,79,52)
 }
}
