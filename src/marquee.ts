import {clamp,floor,sin,smooth} from './math'
import {films} from './townPlan'
import {studioTrack} from './studioRoad'

export const marquee=[
 {title:films[0],name:'翡翠潮',ink:'#56f5d8',hour:15.63,wet:.228,bpm:128,
  role:'白浪号舵手',star:'林翡',trip:'东海岸 · 外海',
  story:'离首映还有一小时，红帆船上的片箱翻了，林翡得赶在海流冲散拷贝前把它们捞回来',
  tip:'左右瞄准，点空格抛钩捞片或越浪，遇到帆桁就按住空格俯身'},
 {title:films[1],name:'红线',ink:'#ffad51',hour:18.262,wet:.535,bpm:144,
  role:'星辰 68 车手',star:'阿迪',trip:'如切 → 丽华戏院',
  story:'林翡把湿淋淋的片箱递给阿迪，他摸摸口袋，自己的戏票还在，放映机可等不及了',
  tip:'左右贴近金线，入弯按住空格甩尾，直道点按空格接片或飞跃纸幕'},
 {title:films[2],name:'夜兰',ink:'#f5b0fa',hour:19.878,wet:.262,bpm:108,
  role:'屋顶现场导播',star:'兰姐',trip:'丽华天台 → 全城银幕',
  story:'最后一卷泡坏了，兰姐推开天台的门，招呼乐队上来补拍最后一场',
  tip:'左右移动追光灯，对准乐手后踩拍按空格切镜，也可以按 J、K、L 指定机位'}
] as const
export const credits=[
 ['片箱收齐了！阿迪的车就在桥头','还有胶片随潮水漂走了，再跑一趟吧'],
 ['胶片送到了，可片尾怎么是一片白？','有箱胶片滑下去了，下回试着连着甩过这几个弯'],
 ['银幕亮了，街口都听得见天台上的掌声','乐队还想再来一遍，看准光圈切镜']
]
export const slate=['左位','中位','右位']
export const moonBar=240/marquee[2].bpm
export const moonTime=moonBar*27
export type Cue='reel'|'leap'|'duck'|'drift'|'pass'|'paper'|'horn'|'vocal'|'piano'
export const call:Record<Cue,string>={
 reel:'抛钩收片',leap:'压浪起跳',duck:'俯身过桁',drift:'甩尾入弯',pass:'接片换手',paper:'飞破纸幕',
 horn:'金管独奏',vocal:'主唱特写',piano:'钢琴独奏'
}
export type Beat={n:number;t:number;lane:number;cue:Cue;slot:number;hold:number}
const sea:([number,number,Cue])[]=[
 [5.4,-.54,'reel'],[9.8,.48,'leap'],[14.1,-.62,'duck'],[18.4,.11,'reel'],[22.6,.66,'leap'],
 [26.6,-.51,'duck'],[31.8,.51,'reel'],[35.65,-.571,'leap'],[39.5,.275,'reel'],
 [43.83,-.626,'duck'],[48.54,.571,'leap'],[52.54,-.52,'reel'],[58.65,-.04,'leap'],[62.695,.552,'reel']
]
const red:([number,number,Cue])[]=[
 [4.48,-.515,'pass'],[9.16,.594,'paper'],[17.75,-.53,'pass'],[24.772,.54,'paper'],
 [37.386,-.62,'pass'],[46.5,.634,'paper'],[55.342,-.564,'pass'],[63.475,.576,'paper']
]
const orchestra=[1,0,1,2,1,1,0,0,1,2,2,1,0,1,2,1,0,2,1,1,2,0,1,1]
export const singerLine=(t:number)=>.23*sin(t*1.042)+.047*sin(t*2.388)
export const castLine=(slot:number,t:number)=>slot===1?singerLine(t):(slot-1)*.687
export function cueSheet(id:number,useBends=true):Beat[]{
 const marks:Beat[]=[]
 function add(t:number,lane:number,cue:Cue,slot=-1){
  marks.push({n:0,t,lane,cue,slot,hold:cue==='drift'?.85:cue==='duck'?.57:0})
 }
 if(id===2){
  orchestra.forEach((slot,i)=>{
   const t=moonBar*(i+2)
   add(t,castLine(slot,t),(['horn','vocal','piano'] as Cue[])[slot],slot)
  })
 }else{
  for(const c of id===0?sea:red)add(...c)
  if(id===1&&useBends)for(const b of studioTrack(1).bends)add(b.t,b.sign*.559,'drift')
 }
 return marks.sort((a,b)=>a.t-b.t).map((p,n)=>({...p,n}))
}
export type Card={best:number[];prints:number[]}
export function restoreCard(data?:unknown):Card{
 const src=(data??{}) as Partial<Card>
 const read=(v:unknown,i:number,limit:number)=>Array.isArray(v)&&Number.isFinite(v[i])?clamp(floor(v[i]),0,limit):0
 return {best:marquee.map((_,i)=>read(src.best,i,100)),prints:marquee.map((_,i)=>read(src.prints,i,9999))}
}
export const laurels=(grade:number)=>grade>=90?3:grade>=70?2:grade>=43?1:0
export const completeTrilogy=(c:Card)=>c.best.every(x=>laurels(x)>0)
export const flick=(t:number,start:number,duration:number,fade=.23)=>{
 const k=clamp((t-start)/duration)
 return smooth(0,fade,k)*(1-smooth(1-fade,1,k))
}
