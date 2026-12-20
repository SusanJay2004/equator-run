import {abs,dist,dist2,heading,lerp,mix,P,project} from './math'
import {starLand,summit} from './star'
import {lantern,reef} from './terraces'
export const hotSpots=[[-333,1424],[-140,1551],[155,1561],[439,1698],[729,1516],[1056,1649],[254,1916],[-77,1861],[76,1393],[-420,1659]]
export const runways=[
 {x:-361.84,y:summit+.14,z:1353.21,yaw:2.94},
 {x:446,y:reef.y,z:1523.41,yaw:Math.PI},
 {x:917.31,y:lantern.y,z:1536.916,yaw:1.892}
]
export const routeNames=['飞越雨铃','追逐季风','双桅回旋']
export const coasts=['雨铃山 → 西海滩','星潮酒店 → 东海岸','东岬灯塔 → 月贝湾']
export const wingColors=[0xff531f,0x16c5b8,0x4263fb]
type Leg=[x:number,y:number,z:number,r:number,up?:number]
const lines:Leg[][]=[
 [[-352,64,1403,14],[-336,58,1463,15],[-326,57,1532,14,5],
  [-313,58,1601,13],[-299,49,1670,14],[-282,38,1737,13],
  [-271,27,1797,12],[-266,10,1845,10]],
 [[446,69,1579,14],[462,62,1646,13],[502,53,1708,13],
  [538,39,1766,12],[590,31,1814,13,6],[652,38,1835,12],
  [707,33,1869,12],[771,26,1879,12,5],[810,28,1837,11],[813,11.9,1789,10]],
 [[973,50,1556,13],[1029,43,1587,12],[1094,36,1627,14,10],
  [1155,51,1662,14,9],[1212,65,1695,14],[1276,56,1734,13],
  [1301,48,1802,12],[1265,40,1861,13,7],[1186,46,1904,13],
  [1095,36,1925,14,8],[995,49,1964,14],[903,36,2004,12],
  [813,25,1981,12],[762,13,1945,10]]
]
const sandbars=[[-266,1882],[804,1748],[735,1890]]
export const finals=sandbars.map(([x,z],i)=>({x,z,y:starLand(x,z),r:[17.2,15.8,15.4][i]}))
export const tracks=lines.map((row,id)=>row.map(([x,y,z,r,up=0],i)=>{
 const before=i===0?runways[id]:{x:row[i-1][0],z:row[i-1][2]}
 const next=i===row.length-1?finals[id]:{x:row[i+1][0],z:row[i+1][2]}
 return {x,y,z,r,up,yaw:heading(before,next)}
}))
export function launchIndex(p:P&{y:number}){
 return runways.findIndex(a=>dist2(a,p)<4.12**2&&abs(a.y-p.y)<1.94)
}
// Keep the launch corridors and touchdown discs clear. Sample height as
// well as horizontal distance so forest can extend beneath a high wing.
export function inAirPath(p:P&{y:number},radius:number,high:number){
 for(const q of finals)if(dist2(p,q)<(radius+q.r+2.56)**2)return true
 for(const [i,list] of tracks.entries()){
  const route=[runways[i],...list,finals[i]]
  for(let j=1;j<route.length;j++){
   const a=route[j-1],b=route[j]
   if(a.y>high+7&&b.y>high+7)continue
   const t=project(p,a,b)
   if(lerp(a.y,b.y,t)>high+6)continue
   if(dist2(p,mix(a,b,t))<(radius+10.4)**2)return true
  }
 }
 return false
}
export const pathLength=(id:number)=>{
 const path=[runways[id],...tracks[id],finals[id]]
 return path.slice(1).reduce((d,b,j)=>d+dist(path[j],b),0)
}
