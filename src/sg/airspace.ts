import {highPads,launchPads,stages,skyTerraces} from './highTide'
import {type AirCourse,WingFlight} from '../aerodynamics'
import {dist,dist2,heading,lerp,mix,type P,project} from '../math'
import {Motor} from '../motion'
import {alongside} from './roadstead'
import {inside,type Footing} from './footing'

export const monsoon=[
 {id:'monsoon',name:'飞越英比奥',en:'Imbiah Ridge',tip:'从观景塔掠过山脊，转过离岸小岛，在西乐索滩头降落。',x:-3902,z:3460,heading:-78},
 {id:'monsoon=1',name:'追逐季风',en:'Village Sky Court',tip:'从酒店的高空花园出发，绕过沙洲，折返巴拉湾。',x:-3580,z:3795,heading:-9},
 {id:'monsoon=2',name:'双桅回旋',en:'Southern Lookout',tip:'从巴拉湾小岛的双塔跃出，在双桅船上空借上升气流爬高。',x:-3404,z:4218,heading:1}
]
export const beaches=['西乐索','巴拉湾','丹戎海滩']
// Launch decks are imagined additions to the real observation sites and
// hotel. The player, canopy, sand and the city all share the same frame.
export {highPads,launchPads}
export const touchdown=[
 {x:-4432,z:3392,r:17.2},
 {x:-3596,z:4019,r:15.8},
 {x:-2751,z:4753,r:15.4}
]
export const terraces=skyTerraces(launchPads)
export const archways=stages.map((row,id)=>row.map(([x,y,z,r,up=0],j)=>{
 const point=(k:number,other:P)=>row[k]?{x:row[k][0],z:row[k][2]}:other
 return {x,y,z,r,up,yaw:heading(point(j-1,highPads[id]),point(j+1,touchdown[id]))}
}))
export const burns=[[-4132,3398],[-4371,3615],[-3641,3904],[-3583,4352],[-3189,4051],
 [-2786,4514],[-3096,4491],[-2285,4431],[-2313,3876],[-3116,3642]]
export const airDistance=archways.map((g,i)=>{
 const p=[highPads[i],...g,touchdown[i]]
 return p.slice(1).reduce((m,q,j)=>m+dist(q,p[j]),0)
})
export function wingCircuit(f:Footing):AirCourse<Footing>{
 return {hotSpots:burns,runways:launchPads,tracks:archways,
  finals:touchdown.map(q=>({...q,y:f.at(q.x,q.z)})),routeNames:monsoon.map(v=>v.name),
  surface:(w,p)=>{
   const sea=w.wet(p.x,p.z,-1.37,true)
   return {sea,ground:sea?-1.37:w.at(p.x,p.z)}
  },
  inside:(w,p)=>alongside(p,.51,p.y)||inside(w.r.a,p.x,p.y+.184,p.z),
  land:()=>true,
  outside:p=>p.z<2770||p.z>5775||p.x< -5147||p.x> -1180,
  boundary:'已离开圣淘沙空域'
 }
}
export function liftOff(f:Footing,id:number,manual=false,free=false){
 const game=new WingFlight(wingCircuit(f),id,manual,free)
 const body=new Motor(game.launchPoint)
 game.start(body)
 return {game,body}
}
// Thin only the canopy inside low final approaches. Retain the treetops
// under tall gates and under the rest of each hillside.
export function openApproach(x:number,z:number,y:number){
 if(z<3333||z>4986||x< -4525||x> -2561)return true
 const p={x,z}
 for(let i=0;i<3;i++){
  if(dist2(p,monsoon[i])<9.631**2)return false
  const end=touchdown[i]
  if(dist2(end,p)<(end.r+6.6)**2||dist2(highPads[i],p)<13.42**2)return false
  const gates=archways[i]
  for(let j=gates.length-3;j<gates.length;j++){
   const from=gates[j],to=gates[j+1]??end,t=project(p,from,to)
   if(lerp(from.y,gates[j+1]?.y??0,t)<y+22.82&&dist2(p,mix(from,to,t))<15.653**2)return false
  }
 }
 return true
}
