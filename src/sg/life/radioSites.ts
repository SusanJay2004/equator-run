import {tapes} from '../../content'
import {offset} from '../../math'
import type {Waypoint} from '../places'
type Anchor=[number,number,number,number,string]
export type Pickup=Waypoint&{key:number;y:number;yaw:number;color:string}
// Each old fragment keeps its index (and story line). All its coordinates
// are now in the same frame as the new island. The last one is afloat.
const cassettePins:Anchor[]=[
 [-779,-307,11,0,'Read Bridge'],
 [696,205,-54,.06,'Marina Bay Sands'],
 [1445,-427,-158,0,'Singapore Flyer'],
 [-211,627,31,0,'Lau Pa Sat'],
 [-799,320,-58,0,'Pagoda Street'],
 [-1523,1407,-120,.53,'Tanjong Pagar'],
 [56,281,0,.26,'Raffles Place'],
 [-3331,4130,179,0,'Palawan Beach'],
 [15336,-8178,48,.19,'Jewel Changi Airport'],
 [-3553,2198,-90,4.26,'HarbourFront'],
 [6788,-1646,183,.06,'East Coast Park · Marine Cove'],
 [-212,-5241,111,3.3,'Toa Payoh Central'],
 [-2196,-2098,117,9.41,'Orchard Road'],
 [-113.33,-2307.68,-31,0,'Little India'],
 [-3808,3782,193,1.6,'Sentosa'],
 [-18709,-6968,-30,16.16,'NTU · Art, Design & Media'],
 [-8788,-2091,142,7.45,'NUS · University Town'],
 [508,253,33,-1.349,'Marina Reservoir']
]
export const reels:Pickup[]=cassettePins.map(([x,z,h,y,en],key)=>({
 id:'tape-'+key,key,x,z,y,yaw:h*Math.PI/180,en,group:'磁带',title:tapes[key].name,
 mode:tapes[key].sea?'boat':'foot',icon:'tape',color:'#ff90d9'
}))
// Game challenges, not locations of real enforcement devices. Spans
// are measured from the left shoulder of each mapped carriageway.
const cameraPins:[...Anchor,number,string][]=[
 [-2536.45,-2262.46,118,11.83,'Orchard Road',17.3,'乌节路'],
 [2450.25,-2310.95,88,.14,'Nicoll Highway',11.3,'尼诰大道'],
 [11588.49,-3113.64,68,.14,'East Coast Parkway',11.3,'东海岸公园大道'],
 [-7945.48,-15510.74,-97,40.89,'Seletar Expressway',11.3,'实里达快速公路'],
 [-6331.73,1204.72,-71,14.55,'West Coast Highway',11.3,'西海岸高架'],
 [-3118.28,3023.36,-179,6.4,'Sentosa Gateway',13.9,'圣淘沙跨海大道']
]
export const cameras:(Pickup&{span:number})[]=cameraPins.map(([x,z,h,y,en,span,cn],key)=>({
 id:'trap-'+key,key,x,z,y,yaw:h*Math.PI/180,en,span,group:'测速',title:cn+' · 测速',
 mode:'car',icon:'camera',color:'#ffad62'
}))
export function runUp(t:Waypoint){
 const lens=t.id.startsWith('trap-')
 const sea=t.mode==='boat'
 const pt=offset(t,t.yaw!,lens?-46:sea?-78:-16,lens?-2.54:0)
 return {...t,...pt,y:lens?undefined:t.y,onLane:lens,title:t.en}
}
