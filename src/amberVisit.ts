import {amPose,amStreet,cube,counters,deckOf,deckDoor,amberPlot,amber,
 liftPosition,pickup,inAmber,skyPath,terraceZ,liftZ,belts,laneU,roofBeds,ends,frontEdge,tables,boxes,buses} from './amberPlan'
import {abs,dist2,type Pose} from './math'
import {amBay,shopIndex} from './amberInk'

export const floorLabel=['1 楼 · 食街','2 楼 · 钟表街','3 楼 · 电幻城','顶层 · 空中花廊']
export const floorEN=['01   FOOD','02   TIME','03   PLAY','RF   GARDEN']
export const codeAt=(i:number)=>{
 const c=counters[i]
 return shopIndex(amBay(c.l,c.s,c.i))
}
export const clockLobby=amPose(7.441,11.451,1,.311)
export const nightGarden=skyPath(36.172,terraceZ+7.494,-1.856)
export const ticketHall=amPose(11.051,-63.81,0,2.014)
export const pickupPoint=amPose(pickup.u,pickup.v-.45,0,Math.PI)
export const destinations=[
 {q:amStreet,name:'金阶里 · 美芝路',zone:'南门',sign:'街',code:'FRONT'},
 {q:cube,name:'钟摆中庭',zone:'一楼',sign:'厅',code:'LOBBY'},
 {q:counters[0].visit,name:'青柠船面',zone:'一楼',sign:'面',code:codeAt(0)},
 {q:counters[1].visit,name:'光圈相机',zone:'一楼',sign:'照',code:codeAt(1)},
 {q:counters[2].visit,name:'分秒钟表',zone:'二楼',sign:'表',code:codeAt(2)},
 {q:counters[3].visit,name:'电幻游艺',zone:'三楼',sign:'机',code:codeAt(3)},
 {q:nightGarden,name:'空中花廊',zone:'顶层',sign:'顶',code:'CROWN'},
 {q:ticketHall,name:'长途车站',zone:'北门',sign:'站',code:'COACH'},
 {q:clockLobby,name:'双钟连廊',zone:'二楼',sign:'钟',code:'BRIDGE'},
 {q:pickupPoint,name:'出租车站',zone:'南门',sign:'车',code:'TAXI'}
] as const
export const aliases=['amber','atrium','lime','iris','seconds','flipper','skygarden','express','twinclocks','pickup']
export const amberLink=(hash:string)=>aliases.indexOf(hash.slice(0,1)==='#'?hash.slice(1):'')
export function liftSide(p:Pose){
 const s=p.x<amber.x?-1:1,l=deckOf(p.y)
 const q=l===3?deckDoor(s):liftPosition(s,l)
 return abs(q.y-p.y)<.56&&dist2(p,q)<3.43**2?s:0
}
export function pointAt(p:Pose){
 let id=-1,d=6.237**2
 for(const [i,o] of destinations.entries()){
  if(abs(o.q.y-p.y)>.73)continue
  const len=dist2(p,o.q)
  if(i>=2&&i<=5&&len>3.314**2)continue
  if(len<d){id=i;d=len}
 }
 return id
}
export const buildingZone=(p:Pose)=>inAmber(p)?['金阶里 · '+floorLabel[deckOf(p.y)],'AMBER MILE   /   '+floorEN[deckOf(p.y)]]:undefined
export function directions(p:Pose){
 if(!amberPlot(p))return ''
 if(liftSide(p))return '升降机 · 选择楼层'
 const i=pointAt(p)
 if(i>=2&&i<=5)return destinations[i].name+' · 进店'
 if(i===7)return '长途车站 · 候车厅'
 if(i===9)return '美芝路 · 出租车站'
 if(inAmber(p,14)||i>=0)return '金阶里 · 楼层指南'
 return ''
}
export function mallInk(ctx:CanvasRenderingContext2D,l=0,coaches=true){
 const area=(u:number,v:number,w:number,d:number,c:string)=>{
  ctx.fillStyle=c;ctx.fillRect(u-w*.5,v-d*.5,w,d)
 }
 ctx.save();ctx.translate(amber.x,amber.z)
 if(l===3){
  area(0,terraceZ,112.54,19.546,'#e5ad61')
  area(0,terraceZ,110.98,18.71,'#344c4a')
  for(const t of roofBeds)area(t.u,t.v,t.w,t.d,'#62bd87')
  for(const s of ends)area(55.163*s,terraceZ,3.1,5.912,'#ffb760')
  ctx.restore();return
 }
 area(0,0,130,70,'#263d45')
 for(const s of ends){
  for(const side of ends){
   area(36.141*side,28.92*s,57.69,12.18,'#765338')
   area(36.141*side,frontEdge*s,57.69,.924,'#d49252')
  }
  area(54.426*s,-liftZ,5.344,4.223,'#ffc069')
  area(54.426*s,-liftZ+2.84,4.235,.729,'#fff1bc')
 }
 for(const {u,v,l:level} of counters){
  if(l!==level)continue
  area(u,v-(v<0?-1:1)*1.476,7.733,10.12,'#407470')
  area(u,v,6.14,1.327,'#eece79')
 }
 if(l){
  for(const s of ends)area(24.465*s,0,41.67,17.21,'#121b25')
 }else{
  for(const t of tables)area(t.u,t.v,t.w,t.d,'#9b8274')
  for(const t of boxes)area(t.u,t.v,t.w,t.d,'#98735b')
  if(coaches)for(const t of buses)area(t.u,t.v,t.w,t.d,'#e68e42')
 }
 for(const b of belts){
  if(l!==b.base&&l!==b.base+1)continue
  const up=l===b.base
  for(const rising of [true,false]){
   const x=laneU(b,rising)
   const c=rising===up?'#53efbf':'#687a81'
   area(x,0,1.968,17.34,c)
   if(rising===up)area(x,(up?-1:1)*b.dz*8.866,3.375,1.632,'#edffbe')
  }
 }
 ctx.restore()
}
