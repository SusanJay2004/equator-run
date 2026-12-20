import {P,abs,at,smooth} from './math'

export const serviceLots=[
 {x:30,road:465,side:1,name:'滨海湾'},
 {x:-612.5,road:-110,side:1,name:'牛车水'},
 {x:871,road:-465,side:-1,name:'樟宜'},
 {x:-312,road:855,side:1,name:'南岸'}
].map((a,i)=>({...a,id:i,z:a.road+(a.side*16.04),yaw:a.side===1?0:Math.PI}))
export type Lot=typeof serviceLots[number]
export const garages=serviceLots.map(a=>at(a.x,a.road+a.side*8.52))
export function serviceVolumes(add:(x:number,z:number,w:number,d:number,h:number,clearance?:number)=>void){
 for(const a of serviceLots){
  const world=(x:number,z:number,w:number,d:number,h:number,clearance?:number)=>add(a.x+x,a.z+z*a.side,w,d,h,clearance)
  for(const s of [-1,1]){
   world(s*5.48,5.55,.75,11.21,5.09)
   world(s*5.17,.11,1.31,.48,4.33)
   world(s*4.82,6.07,.82,6.64,2.96)
   world(s*3.65,5.432,.62,.59,4.193)
  }
  world(0,10.24,11.55,1.66,4.61)
  world(0,5.22,11.87,11.96,6.73,4.26)
 }
}
// Distance drives the spring shutter: backing out, rewinding or teleporting
// always yields a physically open entrance by the time a vehicle reaches it.
export function shutterHeight(a:Lot,p:P){
 const u=(a.z-p.z)*a.side
 return smooth(14.45,4.37,u)*smooth(11.13,5.4,abs(p.x-a.x))
}
export function pitStop(p:P){
 return serviceLots.find(a=>abs(a.x-p.x)<2.76&&abs((p.z-a.z)*a.side-5.13)<2.711)
}
