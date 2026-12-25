import type {P} from '../../math'
import {line36 as service,stationTitles as names,stationIds as ids} from '../busLine'
import type {Island} from '../island'
import {modeLabel,type Waypoint} from '../places'
import type {Mode} from '../../motion'
import {RoadLine} from './roadLine'
import {type Fix,marks} from './story'

export interface Circuit{
 name:string;en:string;route:string;access:Fix[];cuts:number[];pay:number;par:number;km:number
}
export const calendar:Circuit[]=[
 {name:'金沙冲刺',en:'BAY SPRINT',route:'罗敏申路 → 海湾桥 → 珊顿道 → 罗敏申路',km:5.87,pay:900,par:245,
  access:[[-412.46,887.1,32,0.14],[223.31,-218.94,11,6.43],[651.89,-663.53,120,0.13],[995.49,-151.02,-178,12.52],[726.13,563.02,-145,0.12],[332.71,881.26,-57,0.13],[-412.46,887.1,32,0.14]],cuts:[2,1,1,1,1,2]},
 {name:'南港长弯',en:'SOUTHERN SWEEP',route:'吉宝路 → 西海岸高架 → 国大肯特岗',km:9.13,pay:1450,par:313,
  access:[[-1280.19,1505.07,-92,0.17],[-3684.89,2190.51,-57,13.36],[-4982.33,1632.79,-70,16.93],[-6349.22,1202.64,-71,14.5],[-7674.41,603.04,-32,0.78],[-8046.02,104.23,-41,3.52],[-8810.39,-790.29,-61,16.39]],cuts:[3,2,2,2,1,3]},
 {name:'西岸闪电',en:'WESTERN FLASH',route:'南大艺术学院 → 泛岛快速公路 → 乌节路',km:24.63,pay:2200,par:854,
  access:[[-18684.69,-6949.81,50,19.78],[-18210.63,-6509.53,47,14.78],[-17771.17,-6862.44,43,14],[-15938,-8422.16,126,12.04],[-13615.31,-7474.89,122,1.39],[-11468.16,-6154.32,118,0.14],[-9141.14,-5188.71,68,31.04],[-7098.61,-6615.88,30,33.26],[-5109.29,-5949.68,134,16.37],[-2942.6,-4566.8,104,7.4],[-2471.89,-2973.41,-129,5.79],[-2056.21,-2004.73,117,6.58],[-1009.86,-1553.45,108,0.13]],cuts:[1,1,2,2,2,2,2,2,2,4,2,3]}
]
export interface Stop extends Waypoint{radius:number;street?:string;code?:string;direct?:boolean;walk?:()=>P[]}
export const stop=(p:Fix,title:string,code='',mode:Mode='car',radius=16):Stop=>
 ({...marks(p),title,mode,radius,code,group:'活动',id:'task-'+p[0]+'-'+p[1],en:code||modeLabel[mode]})
export const raceStart=(id:number)=>{
 const c=calendar[id]
 return stop(c.access[0],c.name,c.en)
}
export function circuit(i:Island,id:number){
 const a=calendar[id],pins=a.access.map(q=>stop(q,''))
 const line=RoadLine.join(i,pins)
 if(!line)return
 const points:Stop[]=[],stations:number[]=[]
 const n=a.cuts.reduce((s,c)=>s+c,0)
 let before=0
 line.stations.forEach((at,j)=>{
  for(let t=1;t<=a.cuts[j];t++){
   const m=before+(at-before)*t/a.cuts[j],p=line.sample(m)
   const label=points.length===n-1?'终点线':'检查点 '+(points.length+1)+' / '+n
   points.push(stop([+p.x.toFixed(3),+p.z.toFixed(3),Math.round(p.yaw*180/Math.PI),+p.y.toFixed(3)],label,'', 'car',23))
   stations.push(m)
  }
  before=at
 })
 return {line,points,stations}
}

// Street-side lane anchors at stops extracted by tools/geography/stops.py
// from OpenStreetMap. This is just the city segment of the service.
export const depot={...stop(service[0],'36 路当班','ORCHARD EXPRESS'),model:8}
export const busStops=names.map((title,j)=>stop(service[j+1],title,ids[j],'car',12.6))
const shift:Fix[][]=[[[-497.46,-256.85,124,0.1],[-779.23,479.95,-148,0.12],[-209.11,639.55,122,0.1]],[[-2216.34,-2091.73,120,9.58],[-1161.31,-1598.68,107,0.13],[547.3,-725.5,121,0.13]],[[-412.46,887.1,32,0.14],[547.3,-725.5,121,0.13],[996.22,-523.98,178,0.12]]]
const shiftNames=[['嘉宾达街','牛车水','文达街'],['乌节购物区','协和酒店','莱佛士林荫道'],['罗敏申路','莱佛士林荫道','淡马锡道']]
export function serviceRun(j:number,taxi:boolean){
 const k=j%shift.length
 const [start,...points]=shift[k].map((v,index)=>stop(v,shiftNames[k][index],'','car',taxi?15:18))
 if(taxi)start.model=5
 return {start,points}
}
