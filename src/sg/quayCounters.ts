import {dist2, type P} from '../math'
import {bazaarMenus} from './islandGuide'
import {quaySites} from './southernPlan'
import type {Waypoint} from './places'

// Use the same clear space and the same counter numbers on both sides of
// the canopy. Leave the central through bay open all the way to the park.
export const quayCounters=quaySites.filter(p=>p.use==='canopy').flatMap(p=>{
 const span=p.w-5,depth=p.d-6,n=Math.round(span/16)
 const c=Math.cos(p.yaw),s=Math.sin(p.yaw)
 const arcades=[]
 for(let j=0;j<n;j++)for(const side of [-1,1]){
  if(j===Math.floor(n/2))continue
  const x=span*((j+.5)/n-.5),z=side*depth*.349*.621
  const floor=z-side*5.968,angle=side<0?Math.PI:0
  const id='quay-'+p.index+'-'+j+(side<0?'a':'b')
  const index=(j*3+p.index+(side<0?2:0))%bazaarMenus.length
  const dish=bazaarMenus[index]
  const spot:Waypoint={id,title:dish.name,en:dish.english,mode:'foot',group:'生活',
   x:p.x+c*x-s*floor,z:p.z+s*x+c*floor,yaw:p.yaw+angle+Math.PI}
  arcades.push({site:p.index,x,z,side,angle,width:span/n*.48,spot,dish,j})
 }
 return arcades
})
export function quayTableAt(p:P&{y:number}){
 if(p.z<1600||p.z>3300||p.x< -2200||p.x> -390||Math.abs(p.y)>1.37)return
 return quayCounters.find(t=>dist2(t.spot,p)<1.783**2)?.spot
}
