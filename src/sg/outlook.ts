import {dist,dist2,heading,offset,type P} from '../math'
import {launchPads} from './airspace'
import {levelAt} from './highTide'
import type {Waypoint} from './places'

type Sight=[deck:number,u:number,v:number,name:string,en:string,x:number,y:number,z:number,fov:number]
const subjects:Sight[]=[
 [0,3.991,11.84,'花柏山缆车','HarbourFront',-3706.87,64.42,2378.98,13.2],
 [0,-6.25,9.62,'环球影城 · 过山车','Universal Studios Singapore',-3300.08,32,3538.69,14.29],
 [0,4.128,3.29,'西乐索角','Siloso Point',-4515.23,19,3183.59,13.2],
 [2,-4.032,3.285,'双桅帆船','Singapore Strait',-3338,8.31,4607,13.25],
 [2,4.523,10.617,'空中花园','Village Sky Court',-3583,61.69,3775,19.72]
]
export const views=subjects.map(([deck,u,v,name,en,x,y,z,fov],index)=>{
 const p=launchPads[deck],loc=offset(p,p.yaw,-v,u),dest={x,z}
 const yaw=heading(loc,dest),pitch=Math.atan2(y-p.y-1.606,dist(loc,dest))
 const spot:Waypoint={...offset(loc,yaw,-1.432),y:p.y,yaw,tilt:.062,id:'scope='+(index+1),title:'望远镜 · '+name,en,group:'海岛',mode:'foot'}
 const glass={...offset(loc,yaw,.424),yaw,pitch,fov,y:p.y+1.685,roll:0}
 return {index,deck,loc,glass,spot,distance:dist(loc,dest),name}
})
const pad=launchPads[0]
export const chime={...offset(pad,pad.yaw,-10.809),y:pad.y,yaw:pad.yaw}
export const bell:Waypoint={...offset(pad,pad.yaw,-7.883,1.023),yaw:pad.yaw+Math.PI+.012,y:pad.y,tilt:.122,
 id:'chime',title:'英比奥 · 雨铃',en:'The Rain Bell',group:'海岛',mode:'foot'}
export function sightLink(id:string){
 return id===bell.id?bell:views.find(v=>v.spot.id===id)?.spot
}
export function atSight(p:P&{y:number}){
 const j=levelAt(p)
 if(j<0||j===1)return
 const item=views.find(v=>v.deck===j&&dist2(p,v.loc)<2.411**2)
 if(item)return item.spot
 if(j===0&&dist2(p,chime)<3.44**2)return bell
}
