import {clamp,floor,sin,smooth} from './math'
import {films} from './townPlan'
import {studioTrack} from './studioRoad'

export const marquee=[
 {title:films[0],name:'翡翠潮',ink:'#56f5d8',hour:15.63,wet:.228,bpm:128,
  role:'白浪号舵手',star:'林翡',trip:'东海岸 · 外海',
  story:'红帆船翻了箱子。首映前一小时，林翡驾艇追着漂走的拷贝，一头扎进海峡。',
  tip:'左右瞄准，按空格抛钩捞片、腾空越浪。掠过帆桁时按住空格俯身。'},
 {title:films[1],name:'红线',ink:'#ffad51',hour:18.262,wet:.535,bpm:144,
  role:'星辰 68 车手',star:'阿迪',trip:'如切 → 丽华戏院',
  story:'浪里抢回的胶片交到了阿迪手上。裤袋里只有一张戏票，放映机可不等人。',
  tip:'左右贴近金线。弯道按住空格甩尾，直道点按接片、飞跃纸幕。'},
 {title:films[2],name:'夜兰',ink:'#f5b0fa',hour:19.878,wet:.262,bpm:108,
  role:'屋顶现场导播',star:'兰姐',trip:'丽华天台 → 全城银幕',
  story:'最后一卷被海水泡坏了。兰姐推开天台的门，决定和乐队现场补拍结局。',
  tip:'左右移动追光灯。对准演奏者，合拍按空格切镜。也能按 J、K、L 指定机位。'}
] as const
export const credits=[
 ['胶片归舱！阿迪的车就停在桥头。','潮水吞没了一部分拷贝。再赶一次潮。'],
 ['胶片送到，片尾却只剩下一片空白。','一箱胶片滑落。把弯道的甩尾接起来。'],
 ['幕布亮了。海风把掌声从天台吹进街口。','乐队愿意再来一支曲子。跟着光圈切镜。']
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
