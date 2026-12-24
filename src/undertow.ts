import {position,flightDoor,aftBoat} from './liner'
import {jammer} from './wardens'
import {Backbeat,Tuner} from './backbeat'
import {abs,dist,fmtTime,max,min,Pose,round} from './math'

// Music and messages are original. All action takes place on the existing
// walkable ship. The same coordinates feed the mission, the chart and props.
export const festival=position(0,0,2,Math.PI*.5)
export const doorway=position(51.47,1.534,0,Math.PI)
export const transducer=position(51.47,8.49,0,Math.PI*.5)
export const turntable=position(55.3,0,2,Math.PI*.5)
export const tripwires=[
 {p:position(51.47,3.788),h:1.489,half:2.081},
 {p:position(51.47,6.236),h:1.424,half:4.183}
]
export const approach=['假面舞会','无声航道']
export const getaway=['破浪','越城']
export const passages=[
 ['舞池里的暗号','在顶层跳对八步，借舞曲延长相位盾。','玻璃舞厅　/　C 层'],
 ['舷窗下的暗道','穿过红外线，在海图桌调准三道声纹。','航海图室　/　A 层'],
 ['从水面消失','沿十道浮标穿过锚地，驶向西港外海。','船尾快艇　/　A 层'],
 ['从云里消失','爬升到两百多米，俯冲进滨海湾的灯海。','飞行甲板　/　B 层']
]
export const finale=[
 ['海面上的唱片','艇尾拖出一条白线。电台里传来裙摆擦过话筒的沙沙声。沈雁说，别剪掉，那是我走上台的声音。'],
 ['云上的舞厅','飞机掠过灯塔。楼里一扇窗先亮了，接着是第二扇、第三扇。沈雁在对讲机里数着，她从来没见过这么大的舞厅。'],
 ['海峡的底噪','调音台上还留着海水的噼啪声。沈雁把它混进前奏，西港的夜班工人听出了自家渡船的汽笛。'],
 ['高空来信','塔台在公用频段听到了那首歌。一架末班客机替沈雁捎了个口信。她的小女儿说，妈妈，明天也唱给我听。']
] as const
export type Phase='prologue'|'invite'|'floor'|'groove'|'service'|'wire'|'tune'|'array'|'fight'|'bridge'|'needle'|'choice'|'exit'|'chase'|'down'|'finale'|'clear'
export const intro=[
 [0,3.72,'滨海湾邮轮中心　·　23:47','货船都关了灯。只有潮汐号还在开舞会。'],
 [3.72,7.84,'沈雁　/　歌手','林岚，拍卖会上那张母盘，是我女儿第一次听见我唱歌的录音。'],
 [7.84,11.82,'林岚　/　夜班信使','你要我把它买回来？'],
 [11.82,16.48,'沈雁　/　歌手','不。零点一分，把它放给整座城听。']
] as const
export const theft=[
 [0,2.9,'林岚','母盘到手。背面还有字。'],
 [2.9,6.16,'沈雁','“给没能挤进舞厅的人。”　我爸刻的。'],
 [6.16,9.21,'船内广播','驾驶台有人闯入。封锁登船桥。']
] as const
export const ending=[
 [0,3.77,'林岚','沈雁，收音机打开了吗？'],
 [3.77,8.4,'夜航电台　·　00:01','下一首歌，《凌晨一分》。献给没能挤进舞厅的人。']
] as const
export const routeGoals:Partial<Record<Phase,{p:Pose,title:string,action:string,r:number,deck:string}>>={
 floor:{p:festival,title:'去玻璃舞厅找沈雁',action:'接过领舞的手',r:2.69,deck:'C'},
 service:{p:doorway,title:'找到航海图室的红光门',action:'观察红外线',r:1.79,deck:'A'},
 wire:{p:transducer,title:'蹲下穿过两束红光',action:'贴上音叉',r:1.828,deck:'A'},
 array:{p:jammer,title:'去船头展开信号阵列',action:'启动阵列',r:2.15,deck:'C'},
 bridge:{p:turntable,title:'到驾驶台取回唯一的母盘',action:'取走母盘',r:2.537,deck:'C'}
}
export const transfers=[
 {p:aftBoat,title:'去船尾的接驳快艇',action:'发动快艇',r:4.05,deck:'A'},
 {p:flightDoor,title:'去船尾的飞行甲板',action:'驾驶直升机',r:3.842,deck:'B'}
]
export const proximity=(p:Pose,q:typeof transfers[number])=>dist(p,q.p)<q.r&&abs(p.y-q.p.y)<1.03
export type Take={
 index:number;time:number;value:number;medal:string;grade:number;status:string;accuracy:string;parries:number;marks:number;centre:number;dodges:number;total:number;clean:boolean;resets:number;claim:boolean;pay:number
}
export type RaidStat={dancer?:Backbeat;dial?:Tuner;alarm:boolean;hits:number;shots:number;damage:number;parry:number;centre:number;rings:number;evaded:number;strikes:number;retries:number;entry:number;route:number;time:number}
export function payout(r:RaidStat,claim:boolean):Take{
 const {dancer,dial,entry,route,evaded,centre}=r
 const total=r.rings
 const accuracy=r.shots?min(100,round(100*r.hits/r.shots)):0
 const marks=dancer?dancer.hits:max(0,12-(r.alarm?6:0)-(dial?.errors||0)*2)
 const clean=!r.retries&&!r.alarm&&!r.strikes&&(!dancer||dancer.passed)
 const craft=dancer?'合拍 '+marks+' / 12':(r.alarm?'触发红外线':'未触发警报')+'　调音失误 '+(dial?.errors||0)
 const technique=r.shots?'命中 '+accuracy+'%':'无射击'
 const badge=min(1200,max(0,round((320-r.time)*6)))
 // Zero is the save sentinel for an undiscovered ending. Even a long,
 // difficult run earns the master and cannot collect its first bonus twice.
 const value=max(1,2500+120*marks+min(840,r.parry*117)+min(1000,evaded*170)+centre*108+
   (clean?650:0)+max(0,600-r.damage*5)+badge-r.retries*290-r.strikes*90)
 const grade=value>=6800&&clean?3:value>=5000?2:1
 const pay=round(value*.48)+(claim?750:0)
 return {index:entry*2+route,time:r.time,value,grade,medal:['','铜','银','金'][grade],status:craft,marks,accuracy:technique,
  parries:r.parry,centre,dodges:evaded,total,clean,resets:r.retries,claim,pay}
}
export function summary(q:Take){
 return q.medal+'牌　'+fmtTime(q.time)+'　'+q.status+'　'+q.accuracy+'　反弹 '+q.parries+' 次　诱饵 '+q.dodges+' 次'
}

// Xbox order. Never let the shield button fall through to global mute.
export function tideButton(phase:Phase,i:number){
 const map:Record<number,string>={0:'Space',1:'KeyF',2:'KeyE',4:'KeyV',5:'KeyU',8:'KeyT',9:'Escape',11:'KeyX',12:'KeyQ',13:'KeyR'}
 if(phase==='invite'||phase==='choice')Object.assign(map,{0:'Enter',14:'ArrowLeft',15:'ArrowRight'})
 if(phase==='groove')Object.assign(map,{12:'ArrowUp',13:'ArrowDown',14:'ArrowLeft',15:'ArrowRight'})
 if(phase==='chase'||phase==='fight')map[5]='KeyK'
 if(phase==='chase')map[12]='KeyU'
 if(phase==='fight')map[7]='KeyJ'
 return map[i]
}
