import {P,Pose,abs,dist,dist2,offset,at} from './math'
import {berth,position,decks,aftBoat,flightDoor,skyPool,landing,aboard} from './liner'
import type {Motor as Driver} from './motion'
const half=Math.PI/2
export const sleeves=[
 {u:-25.172,v:-8.235,k:0,a:-half,name:'潮池序曲',en:'High Water',hint:'隔着红毯，歌手在南侧乐室等你。',notes:[69,76,74,72,71,67,64,69],patch:0},
 {u:-25.172,v:8.235,k:0,a:-half,name:'狮城夜莺',en:'Songbird',hint:'沿长廊朝船尾走，去珊瑚酒吧找唱针。',notes:[72,74,76,79,81,83,81,76],patch:1},
 {u:-42.862,v:8.235,k:0,a:-half,name:'日落慢转',en:'Slow Departure',hint:'抬头看船头的航海图室，有一群蝠鲼。',notes:[64,67,69,72,76,74,72,67],patch:2},
 {u:42.862,v:8.235,k:0,a:half,name:'蓝色潜流',en:'Blue Current',hint:'上一层，在游泳池西边找一幅城市夜景。',notes:[55,62,65,62,60,55,57,53],patch:3},
 {u:57.354,v:-4.662,k:1,a:half,name:'晚灯初上',en:'Skyline',hint:'沿楼梯去驾驶台，听太阳鸟唱最后一段。',notes:[76,72,69,67,69,72,76,79],patch:1},
 {u:45.59,v:5.837,k:2,a:half,name:'金羽归航',en:'Homecoming',hint:'回到一层，在北侧乐室找启航的客轮。',notes:[83,81,76,74,72,67,69,72],patch:0}
].map((q,id)=>{
 const loc=position(q.u,q.v,q.k,q.a)
 const p={...loc,...offset(loc,q.a,2.49),yaw:q.a+Math.PI}
 return {...q,id,loc,p}
})
export const onVoyage=(p:Driver)=>p.mode==='foot'&&(aboard(p)||dist2(p,landing)<7.18**2)
export function sleeveNear(p:Driver){
 if(!aboard(p)||p.air||p.swim>.01)return -1
 return sleeves.findIndex(q=>abs(q.p.y-p.y)<1.26&&dist2(q.p,p)<3.1**2&&(p.x-q.loc.x)*q.a>0)
}
export type Stop={name:string;p:Pose;badge:string;key:string;slot:number}
export const destinations:Stop[]=[
 ...sleeves.map(q=>({name:q.name,p:q.p,badge:String(q.id+1),key:String(q.id+1),slot:q.id})),
 ...([
  ['玻璃舞厅',position(0,0,2),'舞','7'],['天际泳池',skyPool,'泳','8'],
  ['飞行甲板',flightDoor,'H','9'],['接驳快艇',aftBoat,'艇','0'],
  ['星潮大堂',position(0,0),'厅',''],['船头观景',position(93,0),'景',''],
  ['驾驶台',position(55.45,0,2),'舵',''],['南岸出口',landing,'岸','']
 ] as [string,Pose,string,string][]).map(([name,p,badge,key])=>({name,p,badge,key,slot:-1}))
]
