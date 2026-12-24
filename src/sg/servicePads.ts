import type {Waypoint} from './places'
import type {P} from '../math'
import {offset} from '../math'

type Site=[string,string,number,number,number,number,number]
const forecourts:Site[]=[
 ['滨海湾','Bayfront Avenue',422.545,983.376,123.27,.12,0x1bdecf],
 ['牛车水','South Bridge Road',-851.234,619.312,-61.89,.119,0xff6229],
 ['樟宜','Changi North Way',13663.059,-7471.002,-75.59,2.853,0x96db3b],
 ['南岸','Kampong Bahru Road',-2743.324,1545.875,140.54,4.196,0xff437c]
]
export interface Pit extends Waypoint{yaw:number;y:number;lamp:number;color:string}
export const pits:Pit[]=forecourts.map(([name,en,x,z,degrees,y,lamp],k)=>({
 id:'pit-'+k,title:name+' · 检修站',en,x,z,y,yaw:degrees*Math.PI/180,lamp,
 color:'#77ecaf',group:'检修',mode:'car',icon:'tune'
}))
/** Longitudinal distance from the bay, positive in the direction of the street. */
export function projection(s:Pit,p:P){
 const x=p.x-s.x,z=p.z-s.z,c=Math.cos(s.yaw),t=Math.sin(s.yaw)
 return {lateral:x*c+z*t,approach:x*t-z*c}
}
export function underRoof(x:number,z:number,margin=0){
 for(const s of pits){
  if(Math.abs(x-s.x)>22||Math.abs(z-s.z)>22)continue
  const {lateral,approach}=projection(s,{x,z})
  if(Math.abs(lateral)<6.45+margin&&approach> -6.32-margin&&approach<11+margin)return true
 }
 return false
}
export const driveIn=(s:Pit)=>({...s,...offset(s,s.yaw,8.64),yaw:s.yaw+Math.PI,y:undefined})
export function bay(p:P&{y:number}){
 return pits.find(s=>{
  if(Math.abs(p.x-s.x)>5||Math.abs(p.z-s.z)>5||Math.abs(p.y-s.y)>1.29)return false
  const {lateral,approach}=projection(s,p)
  return Math.abs(lateral)<2.746&&Math.abs(approach)<2.815
 })
}
