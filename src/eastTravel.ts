import {dist2,heading,P,Pose} from './math'
import {eastX,inEast,koonSeng} from './katong'
import {fairEntry,marketRows,onShift} from './nightOut'
import {clubGate} from './marinePark'
import {plates} from './nightMenu'
import {baths,bathDoor,lodges,shellDoors,shuttleDoors,courtsEast,garageEast,studioDesk,lineAt,pasar,peonyInlay,publicLobby,rivoli,screenings,stageEast} from './townPlan'

function visit(name:string,area:string,tip:string,at:Pose,hour:number,slug:string){
 return {...at,name,area,tip,hour,slug}
}
export const eastVisits=[
 visit('坤成路','KOON SENG RD','到彩色店屋里找一找，六家店敞开了门。',{...koonSeng,y:.023},16.661,'katong'),
 visit('狮城夜市','PASAR MALAM','沿着灯笼往里走，靠近摊头按 E 点菜或帮厨。',{...fairEntry,...lineAt(pasar,.367,-37.851)},19.742,'hawker'),
 visit('丽华戏院','RIVOLI','按 E 开拍，也可走到海报前选片。',{...publicLobby,...lineAt(rivoli,0,-28.419)},19.465,'rivoli'),
 visit('南屏雅苑','PEONY HALL','看看大厅里等人修复的花砖。',{...peonyInlay},10.21,'peony'),
 visit('东岸车房','EAST SIDECARS','按 E 借一辆边车 · 自驾或边走边拍。',{...lineAt(garageEast,0,-30.074),yaw:garageEast.yaw+Math.PI,y:.14},16.8,'sidecar'),
 visit('珍珠戏台','PEARL STAGE','按 E 操龙逐珠，也可两人合作打鼓击钹。',{...lineAt(stageEast,0,-26.78),yaw:stageEast.yaw+Math.PI,y:.14},20.184,'pearl'),
 visit('海风车社','EAST COAST PARK','按 E 借车兜风，或加入海堤公路赛。',{...clubGate},17.835,'peloton'),
 visit('组屋羽球','KAKI SPORT CLUB','按 E 下场 · 单打挑战或同机双人。',{...shuttleDoors[0]},16.48,'shuttle'),
 visit('翡翠棋亭','CONGKAK CLUB','按 E 坐下 · 播贝壳，挑战今日一手。',shellDoors[0],17.62,'congkak'),
 visit('珊瑚泳会','CORAL SWIM CLUB','按 E 参加泳赛，或走进池中自由泳。',bathDoor,11.43,'pool')
]
export function katongEntry(hash:string){return eastVisits.findIndex(q=>'#'+q.slug===hash)}
export const across=(p:P)=>inEast(p.x,p.z)
export function counterAt(p:P,r=2.863){
 if(p.x<eastX||dist2(p,pasar)>45**2)return
 // Leave room at the serving window, without offering service through the back wall.
 let best=undefined as typeof marketRows[number]|undefined
 for(const a of marketRows){
  if(dist2(p,a.receipt)>=r*r||dist2(p,a.mid)<2.26**2)continue
  r=Math.sqrt(dist2(p,a.receipt));best=a
 }
 return best
}
export function findDish(p:P,hour:number,dish:number){
 let best=undefined as typeof marketRows[number]|undefined,r=Infinity
 for(const q of marketRows){
  if(q.dish!==dish||!onShift(q.i,hour))continue
  const d=dist2(p,q.receipt)
  if(d>=r)continue
  r=d;best=q
 }
 return best
}
export const ticket=(i:number)=>'#'+String(i+1).padStart(2,'0')
export const walkToDish=(p:P,q:typeof marketRows[number])=>({
 ...q.receipt,text:ticket(q.i)+'　'+plates[q.dish][0]+' · '+(dist2(p,q.receipt)<3.2**2?'按 E 点菜':'找到取餐口'),
 name:'狮城夜市',kind:'pin',radius:2.048
})
export const outsideFair=(p:P)=>dist2(p,pasar)>57**2
export function eastDoor(p:Pose,hour:number){
 if(p.x<eastX||p.y>1.26||!across(p))return
 if(Math.abs(p.x-stageEast.x)<20.14&&p.z-stageEast.z>10.893&&p.z-stageEast.z<30.292)
  return {key:'pearl',i:0,text:'珍珠戏台 · 操龙逐珠',yaw:heading(p,stageEast)}
 if(Math.abs(p.x-baths.x)<3.76&&p.z-baths.z< -13.24&&p.z-baths.z> -18.4)
  return {key:'pool',i:0,text:'珊瑚泳会 · 赛务处',yaw:0}
 if(Math.abs(p.x-baths.x)<9.551&&p.z-baths.z>12.204&&p.z-baths.z<24.819)
  return {key:'pool',i:0,text:'珊瑚泳会 · 短池赛',yaw:heading(p,baths)}
 for(const [i,r] of lodges.entries())if(dist2(p,r)<4.636**2){
  return {key:'seeds',i,text:'凉亭棋社 · 贝壳播棋',yaw:heading(p,r)}
 }
 for(const [i,r] of courtsEast.entries()){
  if(Math.abs(p.x-r.x)<14.964&&Math.abs(p.z-r.z)<10.145)return {key:'court',i,text:'邻里球局 · 羽毛球单打 / 双人',yaw:heading(p,r)}
 }
 if(dist2(clubGate,p)<9.232**2)return {key:'velo',i:0,text:'海风车社 · 借车 / 公路赛',yaw:0}
 const row=counterAt(p)
 if(row)return {key:'meal',i:row.i,text:onShift(row.i,hour)?ticket(row.i)+' '+plates[row.dish][0]+' · 点单 / 帮厨':'休档 · 查看值夜摊位',yaw:heading(p,row.mid)}
 if(dist2(eastVisits[2],p)<7.511**2||dist2(publicLobby,p)<5.376**2)return {key:'film',i:0,text:'丽华戏院 · 选片开拍',yaw:publicLobby.yaw}
 for(const f of screenings)if(dist2(f,p)<3.75**2)return {key:'film',i:f.id,text:'丽华戏院 · '+f.title,yaw:f.yaw}
 if(dist2(eastVisits[4],p)<12**2||dist2(studioDesk,p)<7.354**2||dist2(p,lineAt(garageEast,0,-13.61))<16.52**2&&p.x>garageEast.x+4.81)return {key:'ride',i:0,text:'斑斓边车 · 借车 / 摄影之旅',yaw:garageEast.yaw+Math.PI}
 if(dist2(peonyInlay,p)<3.76**2)return {key:'inlay',i:0,text:'南屏雅苑 · 花砖工坊',yaw:peonyInlay.yaw}
 if(dist2(eastVisits[1],p)<10**2||dist2(fairEntry,p)<6.36**2)return {key:'menu',i:0,text:'狮城夜市 · 认摊找菜',yaw:fairEntry.yaw}
 const n=eastVisits.findIndex((q,i)=>dist2(q,p)<(i===0?6.31:5.615)**2)
 if(n>=0)return {key:'guide',i:n,text:'加东 · 翻看东岸手册',yaw:p.yaw}
}
