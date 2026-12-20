import {abs,at,dist2,fmtTime,max,min,P,Pose,round,sin,cos} from './math'
import {roadPose,spawn,World} from './world'
import {bikeModel,CarPose,Driver} from './vehicles'
import type {Line} from './content'

export const nightFiles=[
 {title:'蓝灯逃脱',subtitle:'CUT THE SIGNAL',tag:'自由追逐',brief:'自选座驾，在当前位置开始。躲进小巷，或把巡逻车甩在高架后面。',heat:3,hour:-1,limit:0,pay:1600,voice:[1,'别让他们看见你转弯。长按油门，甩开搜索灯！']},
 {title:'一串备用钥匙',subtitle:'SPARE KEYS',tag:'大巴窑 · 徒步换乘',brief:'穿过组屋，在电箱边取钥匙。选摩托抄近路，或直奔南面的跑车，再甩掉追兵。',heat:2,hour:18.71,limit:145,pay:2200,voice:[2,'岚，钥匙绑在楼下那只蓝箱子上。穿过底层就能看到，别在路口停！']},
 {title:'雨带西移',subtitle:'WESTBOUND',tag:'西部高架 · 雨夜',brief:'沿高架开过四座信标。时速 85 以上穿过蓝色一侧，能给残影充能并降低警戒。',heat:4,hour:21.83,limit:156,pay:2850,voice:[1,'听得到吗？红色那边在录车牌。走蓝色那边，车速别低于八十五。']},
 {title:'替身计划',subtitle:'TURN THE TIDE',tag:'跨湾大桥 · 引开追兵',brief:'以 40 km/h 以上的车速吸引巡逻队，累计 18 秒。等伙伴安全过桥，再想办法脱身。',heat:5,hour:5.99,limit:125,pay:3250,voice:[3,'我们的车还没过桥。岚，能不能让他们只看见你？再争取十八秒。']}
] satisfies {title:string,subtitle:string,tag:string,brief:string,heat:number,hour:number,limit:number,pay:number,voice:Line}[]
export const chaseID=(raw:string)=>{
 const q=/^#chase(?:=([0-3]))?$/.exec(raw)
 return q?Number(q[1]??0):-1
}
import {serviceBox} from './residents'
export {serviceBox}
export const keyRange=4.23
export const loaners:CarPose[]=[
 {x:-660.1,z:-643.76,y:0,yaw:Math.PI*.5,model:3,color:5,finish:0},
 {x:-696.04,z:-725,y:0,yaw:Math.PI,model:bikeModel,color:2,finish:0}
]
export const attention=18
export const hdbEntry={x:-660.1,z:-806,yaw:Math.PI,y:.14}
export const prizeNames=['蓝灯逃脱','备用钥匙 · 跑车','备用钥匙 · 摩托','雨带西移','替身计划']
export type Gate=Pose&{side:number}
export function westRoad(w:World){
 return [7,23,39,56].map((i,n)=>{
  const e=w.road.curves[1][i]
  return {...roadPose(e,.5,true,0),side:n%2===0?-1:1}
 })
}
export const loanRadius=6.21
export class Chase{
 file:typeof nightFiles[number]
 start:Pose
 gates:Gate[]=[]
 pass=0
 collected=false
 selected=0
 car=-1
 borrowed=false
 engaged=0
 clean=0
 signal=0
 used=0
 highest=0
 constructor(w:World,public track:number,p:Driver){
  this.file=nightFiles[track]
  this.start=track===0?p.pose():track===1?hdbEntry:track===2?{x:-818,z:467.74,y:0,yaw:-Math.PI*.5}:spawn(w)
  if(track===2)this.gates=westRoad(w)
  this.highest=this.file.heat
 }
 get away(){
  return this.track===1?this.car>=0:this.track===2?this.pass===this.gates.length:this.track===3?this.engaged>=attention:true
 }
 get onFoot(){return this.track===1&&this.car<0}
 get record(){return this.track===0?0:this.track===1?1+max(0,this.car):this.track+1}
 get cue(){
  if(this.away)return ''
  if(this.track===1)return !this.collected?'去蓝箱旁取钥匙':this.selected?'前往西侧 · 纸鸢摩托':'穿过组屋 · 兰影跑车'
  if(this.track===2)return '信标 '+(this.pass+1)+' / 4　·　蓝区靠'+(this.gates[this.pass].side<0?'左':'右')+'　85 km/h'
  return '引开巡逻队　'+this.engaged.toFixed(1)+' / 18 s'
 }
 get target(){
  if(this.away)return null
  if(this.track===1)return this.collected?loaners[this.selected]:{...serviceBox,x:hdbEntry.x}
  if(this.track===2)return this.gates[this.pass]
  return null
 }
 nearCar(p:P){return loaners.findIndex(q=>dist2(q,p)<loanRadius**2)}
 interact(p:Driver){
  if(this.track===3&&!this.away)return this.signal?'引诱冷却 '+Math.ceil(this.signal)+'s':'广播位置引开追兵'
  if(!this.onFoot)return ''
  if(!this.collected)return dist2(p,serviceBox)<keyRange**2?'拿备用钥匙':''
  const i=this.nearCar(p)
  return i<0?'改去'+(this.selected?'南面跑车':'西侧摩托'):'驾驶'+(i?'纸鸢摩托':'兰影跑车')
 }
 takeKey(p:Driver){
  if(!this.onFoot||!this.interact(p))return false
  if(!this.collected)this.collected=true
  else this.selected=1-this.selected
  return true
 }
 // Crossing the half of the gate with the beacon only counts at speed.
 // The centre is deliberately accepted in the base route, so neither a
 // missed lane nor a sideswipe creates a soft lock on the expressway.
 cross(p:Driver){
  const q=this.gates[this.pass]
  if(!q||p.mode!=='car'||abs(p.y-q.y)>5||dist2(p,q)>14**2)return
  const along=(p.x-q.x)*sin(q.yaw)-(p.z-q.z)*cos(q.yaw)
  const across=(p.x-q.x)*cos(q.yaw)+(p.z-q.z)*sin(q.yaw)
  if(abs(along)>4.38||abs(across)>10.27)return
  const yes=q.side*across>=.122&&p.kmh>=85
  if(yes)this.clean++
  this.pass++
  return yes?'clean':p.kmh<85?'slow':'lane'
 }
 distract(p:Driver,seen:boolean,dt:number){
  const old=this.engaged
  this.signal=max(0,this.signal-dt)
  if(this.track!==3||this.away)return false
  if(seen&&p.mode==='car'&&p.kmh>=40)this.engaged=min(attention,this.engaged+dt)
  if(old<attention&&this.away)return true
  return false
 }
 receipt(seconds:number,best:number[],level:number){
  const time=round(seconds*100)/100,k=this.record
  const fresh=!best[k],pb=fresh||time<best[k]
  if(pb)best[k]=time
  const bonus=this.track===0?0:350*Number(!this.used)+this.clean*140+(fresh?420:0)
  const detail=this.track===1?(this.car?'摩托':'跑车')+'撤离':this.track===2?'蓝区 '+this.clean+' / 4':this.track===3?'护送成功':'成功脱身'
  return {pay:this.file.pay+bonus,copy:detail+'　·　最高 '+max(this.highest,level)+' 级　·　'+fmtTime(time)+(pb?'　新纪录':'')+
    (bonus?'\n额外 S$ '+bonus+'　'+[fresh?'首次完成':'',!this.used?'未用残影':'',this.clean?'精准过门':''].filter(Boolean).join(' / '):'')}
 }
}
