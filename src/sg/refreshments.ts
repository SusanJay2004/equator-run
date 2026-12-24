import {abs,cos,sin,offset,dist2,wrap,type P} from '../math'
import type {Profile} from '../save'
import {booths,stamps} from '../quay'
import type {Waypoint} from './places'

// Five movable stalls along the existing Fullerton Promenade. Keep
// Merlion Park's stair and elevated lookout free of fixtures.
const plan=[[236.53,-83.18,120],[239.62,-68.26,79],[262.21,-31.48,112.07],[248.87,1.63,112.07],[235.89,33.59,112.07]]
export const coolers=booths.map((menu,j)=>{
 const [x,z,angle]=plan[j],yaw=angle*Math.PI/180
 const q={x,z,yaw,y:j<2?.119:.109}
 const door=offset(q,yaw,2.662)
 const spot:Waypoint={...door,y:q.y,yaw:wrap(yaw+Math.PI),id:'drink='+(j+1),group:'海湾',title:menu.title,en:menu.english+' · Fullerton',mode:'foot',tilt:.06}
 return {...q,spot,...menu,j,c:cos(yaw),s:sin(yaw)}
})
const along=(x:number,z:number)=>x>228&&x<270&&z> -89&&z<44
export function counterHit(x:number,y:number,z:number){
 if(y>3.34||!along(x,z))return false
 return coolers.some(q=>{
  const u=x-q.x,v=z-q.z
  return abs(u*q.c+v*q.s)<1.91&&abs(v*q.c-u*q.s+.015)<1.19
 })
}
export function refreshment(p:P&{y:number}){
 if(p.y< -1||p.y>1.83||!along(p.x,p.z))return
 return coolers.find(q=>dist2(p,q.spot)<2.86**2&&(p.x-q.x)*q.s-(p.z-q.z)*q.c>.94)
}
export function lime(v:Pick<Profile,'money'|'quay'>,q:typeof coolers[number]){
 if(q.price>v.money)return
 const first=!(v.quay&(1<<q.j))
 v.quay|=1<<q.j
 const pay=first&&v.quay===31?600:0
 v.money+=pay-q.price
 return {pay,items:stamps(v.quay)}
}
