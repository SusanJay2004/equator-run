import {clamp} from './math'
import type {Profile} from './save'
export const furnishings=[
 {name:'海峡绿',tag:'STRAITS',cost:0,paint:0x367669,trim:0xf4dfae,fabric:0xca7041,wood:0x8a492d,wash:0x96c9b4,accent:0xdba444,tile:0xf2dbbd},
 {name:'加东珊瑚',tag:'KATONG',cost:620,paint:0xd16a51,trim:0xfff3cd,fabric:0x287e81,wood:0xa05533,wash:0xf2b48c,accent:0xf6c44c,tile:0xffead4},
 {name:'雨夜靛蓝',tag:'INDIGO',cost:1280,paint:0x273f60,trim:0xd7e7eb,fabric:0x5477b1,wood:0x673d32,wash:0x86aec0,accent:0xe48f3d,tile:0xd5ccc3},
 {name:'南洋蜂蜜',tag:'HONEY',cost:1980,paint:0xcd8d31,trim:0xfee9bd,fabric:0x276768,wood:0x73442d,wash:0xddc06d,accent:0xf6c34c,tile:0xf8e5c5}
]
export type Finish=typeof furnishings[number]
export const plantings=[
 {name:'香兰',tag:'PANDAN',seconds:92,pay:150,green:0x4b8f3e},
 {name:'小米椒',tag:'CHILLI',seconds:167,pay:250,green:0x3e8c45},
 {name:'酸柑',tag:'CALAMANSI',seconds:259,pay:380,green:0x3c8556}
]
export const wake=[{h:6.945,name:'日出'},{h:14.37,name:'午后'},{h:18.567,name:'黄昏'},{h:21.564,name:'夜晚'}]
export type Planter={time:number,water:boolean,count:number}
export type Address={visits:number,design:number,keys:number[],garden:Planter[],pet:number,friend:boolean,attention:number,coffee:number,games:number,toyBest:number,frame:number}
export function restoreHome(value?:unknown,time=0):Address{
 const a=value as Partial<Address>|null
 const count=(n:unknown,cap=1000000)=>typeof n==='number'&&Number.isInteger(n)&&n>=0&&n<=cap?n:0
 const date=(n:unknown)=>typeof n==='number'&&Number.isFinite(n)&&n>=0&&n<=time?n:-1
 const keys=furnishings.map((_,i)=>i).filter(i=>i===0||Array.isArray(a?.keys)&&a.keys.includes(i))
 const garden=plantings.map((_,i)=>{
  const q=a?.garden?.[i]
  const started=date(q?.time)
  return {time:started,water:started>=0&&q?.water===true,count:count(q?.count)}
 })
 return {visits:count(a?.visits),design:keys.includes(a?.design??-1)?a!.design!:0,keys,garden,
  pet:count(a?.pet,99),friend:a?.friend===true,attention:date(a?.attention),
  coffee:date(a?.coffee),games:count(a?.games),toyBest:count(a?.toyBest,1900),
  frame:a?.frame===-1||a?.frame===undefined?-1:count(a?.frame,15)}
}
export const growing=(a:Planter,i:number,t:number)=>a.time<0?0:clamp((t-a.time)/plantings[i].seconds+(a.water?.312:0))
export const readyIn=(a:Planter,i:number,t:number)=>a.time<0?-1:Math.ceil((1-growing(a,i,t))*plantings[i].seconds)
export const produce=(p:Profile)=>p.flat.garden.reduce((sum,b)=>sum+b.count,0)
export const favourite=(p:Profile)=>p.pictures[p.flat.frame]?p.flat.frame:p.pictures.findIndex(Boolean)
export function trophies(a:Profile){
 return [
  {name:'午夜电台',desc:'完成八章故事',earned:a.ending>=0,color:0xdd9f43},
  {name:'栏上飞鸟',desc:'在任意屋脊计时赛中完赛',earned:a.roofBest.some(Boolean),color:0x62c9af},
  {name:'潮汐号',desc:'完成潮汐行动的一个结局',earned:a.tideBest.some(Boolean),color:0x97c5da},
  {name:'五色海龙',desc:'海龙滑梯拿下满分',earned:a.slide.perfect,color:0xfa7139},
  {name:'底层棋王',desc:'战胜一位街坊棋手',earned:a.chess.wins.some(Boolean),color:0xf2ca74},
  {name:'蓝灯熄灭',desc:'完成一份追缉委托',earned:a.chaseBest.some(Boolean),color:0x808ded},
  {name:'绿手指',desc:'三种作物各收获一回',earned:a.flat.garden.every(q=>q.count>0),color:0x74b746},
  {name:'金色爪印',desc:'一次逗猫中收齐十条鱼',earned:a.flat.toyBest>=1000,color:0xf0a048},
  {name:'银镜头',desc:'收集十六张城市明信片',earned:a.pictures.every(Boolean),color:0xb2bdc6}
 ]
}
