import {abs,dist2,P,Pose} from './math'
import {cabins,cableDoor} from './cable'
import {onStar,south,starLand,starStart} from './star'

export type Excursion=Pose & {name:string;en:string;tip:string;tag:string}
function place(x:number,z:number,yaw:number,name:string,en:string,tip:string,tag:string):Excursion {
 return {x,z,y:starLand(x,z),yaw,name,en,tip,tag}
}
export const visits:Excursion[]=[
 ...cabins.map((s,i)=>({...cableDoor(i),name:s.name,en:s.en,tag:'云带缆车 0'+(i+1),tip:s.tip})),
 {...starStart,name:'星沙大桥',en:'Star Sand Bridge',tag:'驾车 · 585 m',tip:'跟着白色车道线穿过高架桥底。第二道拱门后，减速左转去灯塔，右转去码头。'},
 place(123,south(123)-21,2.66,'月贝海水浴场','Moon Shell Beach','穿过浅滩就能游泳，白色浮标是深水线。逆着海浪往回游，能走回沙滩。','游泳 · 观潮'),
 place(143,1466,2.84,'海星街市','Starfish Market','沿着彩色店屋往里走。中庭边可以坐一会儿，街的另一头是白沙滩。','骑楼 · 喷泉'),
 place(453,1667,-.143,'星潮酒店','Oria Hotel','向北穿过花园大道，大堂东侧有电梯，直达屋顶的珊瑚天池。','空中花园'),
 place(871,1529,1.017,'东岬灯塔','East Point','往东走到塔下的电梯。黎明前登上环廊，等海上第一束晨光。','日出 · 远眺'),
 place(65,1394,-.836,'棕榈湾','Palm Quay','顺着甲板往西，码头有一艘快艇。海峡对面，夜航的灯刚亮起来。','码头 · 快艇'),
 place(-119,1794,2.543,'望海俱乐部','The Lido','棕榈树下的彩色遮阳伞。太阳落山时，沿着沙滩往西走。','午后 · 海风')
]
export const islandEntry=(hash:string)=>hash==='#monsoon=2'?12:hash==='#monsoon=1'?11:hash==='#monsoon'?10:hash==='#island'?3:hash==='#cable'?0:hash==='#beach'?4:-1
export const onHoliday=(p:P&{y:number})=>onStar(p.x,p.z)||abs(p.x-610)<16&&p.z>866&&p.z<1323
export function byPlace(p:P&{y:number}){
 let d=34**2,id=-1
 for(const [i,q] of visits.entries()){
  const k=dist2(p,q)
  if(abs(q.y-p.y)<5&&k<d){id=i;d=k}
 }
 return id
}
export const postcardStops=[0,1,2,4,5,6,7,8,9]
export const fullBook=(1<<postcardStops.length)-1
export const bookSize=(n:number)=>postcardStops.filter((_,i)=>n&(1<<i)).length
export const stampBit=(id:number)=>postcardStops.includes(id)?(1<<postcardStops.indexOf(id)):0

const locations=[[0,-370,874],[1,-370,1331],[2,-370,1766],[4,130,south(123)-12],[5,148,1481],[6,460,1654],[7,885,1520],[8,52,1387],[9,-109,1807]]
export const mailboxes=locations.map(([id,x,z])=>{
 const a=visits[id],y=id===0?.14:starLand(x,z)
 return {x,z,y,id,yaw:Math.atan2(a.x-x,z-a.z),name:a.name}
})
export function nearbyBox(p:P&{y:number},r=4.26){
 return mailboxes.find(q=>dist2(p,q)<r*r&&abs(q.y-p.y)<2.3)
}
