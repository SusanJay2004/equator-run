import {abs,at,offset,type P} from './math'
import type {Pose} from './math'
import {acrossWall,offWall,swivel,type Aim} from './swiftRig'
import {swift} from './firePlot'

type Light=[number,number,number]
type Landing=[number,number,string,number]
type Corner=[number,number]|[number,number,number]
type Order={
 title:string;district:string;building:string;person:string;message:string;reply:string
 time:Light;wind:number;par:number;wall:[number,number,number];road:[number,number]
 via:Corner[];seats:Landing[];heat:Light[];width:number;top:number
}
const half=Math.PI/2,pi=Math.PI
// Heading on each facade points out to the street. The last leg ends
// with the spindle opposite the middle of the facade, not the bumper.
// First column of the heat and balcony coordinates is screen-right.
const orders:Order[]=[
 {
  title:'雨停之前',district:'莱佛士坊',building:'霞光旅店',person:'陈叔',par:83,
  message:'顶楼收床单的陈叔回不去楼梯间。压住三个窗口的火，把吊篮送到白围巾旁。',
  reply:'三十年没看过这栋楼的正脸了。原来我们旅店这么漂亮。',
  time:[18.573,.784,.136],wind:1.25,
  wall:[-495.823,522.52,-half],road:[24.177,0],width:19.22,top:17.8,
  via:[[-520,670,17]],
  heat:[[-5.35,10.36,.91],[0,10.36,1.06],[5.35,10.36,.95]],
  seats:[[1.667,13.456,'陈叔',0]]
 },
 {
  title:'最后一笼',district:'牛车水',building:'旧点心行',person:'小麦',par:110,
  message:'小麦已经从后巷带客人撤走。她听见二楼的猫铃，虎斑还在晾衣架那儿。',
  reply:'它冲你眨眼了。来，明天的第一笼虾饺，给你们留着。',
  time:[10.523,.218,0],wind:-2.03,
  wall:[-665.955,108.021,0],road:[18.021,-half],width:12.1,top:13.21,
  via:[[-520,669.91,18],[-520,90.04,17]],
  heat:[[-3.941,9.888,.964],[0,9.888,1.241],[3.941,9.888,1.211],[-3.941,6.716,.913],[0,6.716,1.12]],
  seats:[[3.221,5.287,'虎斑',1]]
 },
 {
  title:'灯光师的暗号',district:'珊顿道',building:'光路放映厅',person:'宁和阿成',par:138,
  message:'放映厅外的双层灯箱失火。先压住风里的火舌，认准两条围巾，分两趟把搭档接下来。',
  reply:'你看，对面整条街都在给你闪灯。是我们的谢幕礼。',
  time:[20.316,.935,.16],wind:3.43,
  wall:[-325.184,612.48,-half],road:[24.816,pi],width:23.137,top:28.14,
  via:[[-175,670.02,17],[-175,465,18],[-350,465,17]],
  heat:[[-4.08,12.32,1.11],[.56,12.32,.85],[5.05,12.32,1.17],[9.529,12.32,.921],
   [-8.225,19.12,1.293],[-3.715,19.12,1.167],[.91,19.12,1.287]],
  seats:[[-7.877,14.46,'阿成',2],[6.104,23.667,'宁',3]]
 },
 {
  title:'北窗来信',district:'大巴窑',building:'第七组屋',person:'阿婵、点点',par:156,
  message:'雨棚的烟挡住了楼梯。阿婵婆婆在北窗等你，邻居的猫点点躲在下面两层。',
  reply:'点点先跳到桌上，终于把我那封给孙子的信踩出了一个梅花印。',
  time:[6.738,.832,.083],wind:-3.17,
  wall:[-655.34,-667.112,pi],road:[32.112,half],width:22.62,top:19.24,
  via:[[-704.95,670.29,17],[-704.95,-635.06,19]],
  heat:[[-8.63,10.491,.947],[-4.537,10.491,.861],[.1,10.491,1.109],[4.618,10.491,.89],
   [-8.63,14.027,1.268],[-4.537,14.027,1.174],[7.65,14.027,1.268]],
  seats:[[1.942,16.79,'阿婵',4],[7.26,7.627,'点点',1]]
 },
 {
  title:'风眼中的航班',district:'樟宜',building:'海风机库',person:'柔、柯伯',par:182,
  message:'跨过海湾，到机库南面。两名舞台机械师困在风暴布景的猫道上，西风正把火吹向右侧。',
  reply:'谢谢你们。等风停，我们会把这面红旗带上天。',
  time:[17.928,.994,.62],wind:4.899,
  wall:[727,-663.187,pi],road:[28.187,half],width:28.73,top:19.37,
  via:[[-175,669.96,18],[-175,275,20],[200,-110,19],[400,-110,20],[400,-635,18]],
  heat:[[-10.897,8.123,1.089],[-6.478,8.123,.836],[-1.82,8.123,1.093],[2.653,8.123,.94],[7.056,8.123,1.176],
   [-7.111,11.55,.937],[-2.516,11.55,1.152],[1.872,11.55,1.113],[6.254,11.55,1.251],[10.996,11.55,1.29]],
  seats:[[10.121,14.35,'柔',5],[-10.389,13.971,'柯伯',2]]
 }
]
export type Call=Omit<Order,'wall'|'road'|'seats'|'heat'>&{
 id:number;wall:Pose;truck:Pose;stops:Corner[];seats:(Aim&{name:string;skin:number})[]
 heat:(Aim&{size:number})[]
}
export const calls:Call[]=orders.map((o,id)=>{
 const [x,z,yaw]=o.wall
 const wall={x,z,yaw,y:0}
 const pivot=offset(wall,yaw,o.road[0])
 const truck={...offset(pivot,o.road[1],swivel),yaw:o.road[1],y:0}
 const from=at(swift.x,670)
 const stops:Corner[]=[[swift.x,swift.z],[from.x,from.z,15.782],...o.via,[truck.x,truck.z]]
 return {...o,id,wall,truck,stops,
  heat:o.heat.map(([u,y,size])=>({u,y,size})),seats:o.seats.map(([u,y,name,skin])=>({u,y,name,skin}))}
})
// Maintain an apron for the ladder on the building side of the road.
// Move poles and planters along their existing curb instead of hiding
// street geometry when an incident begins.
export function ladderApron(p:P,margin=0){
 for(const c of calls){
  if(abs(p.x-c.wall.x)>39||abs(p.z-c.wall.z)>39)continue
  const d=offWall(c.wall,p)
  if(d<0||d>offWall(c.wall,c.truck)-2)continue
  const u=acrossWall(c.wall,p),r=9.83+margin
  if(abs(u)<r){
   const place=offset(p,c.wall.yaw,0,u-(u<0?-r:r))
   p.x=place.x;p.z=place.z
   return true
  }
 }
 return false
}
export const validCall=(i:number)=>Number.isInteger(i)&&i>=0&&i<calls.length
export const closePivot=1.852
export const dockPoint=(q:Aim):Aim=>({u:q.u,y:q.y+.057})
export const rankFor=(score:number)=>score>=93?3:score>=74?2:score>0?1:0
export const callLight=(id:number)=>calls[id]?.time??calls[0].time
