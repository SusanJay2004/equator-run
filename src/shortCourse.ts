import {abs,clamp,floor,lerp,max,min,RNG,round,sin,smooth} from './math'
import {depth,laneX,length,lanes,startBlock,surface} from './bathPlan'
import {baths} from './townPlan'

export type WaterCue='set'|'go'|'miss'|'dive'|'catch'|'pull'|'turn'|'length'|'end'
export type Beat='left'|'right'|'push'
export const meets=[
 {name:'一口气',label:'25 米',lengths:1,time:12.79,hour:11.8,bonus:465,tip:'先练起跳，再找左右手的节奏，这段够短，可以全程冲刺'},
 {name:'金色折返',label:'50 米',lengths:2,time:25.63,hour:18.321,bonus:748,tip:'触壁前看准金色区域蹬壁，转身越快，后半程越占先'},
 {name:'流光夜泳',label:'100 米',lengths:4,time:53.43,hour:20.249,bonus:1164,tip:'四趟都要游完，起步留点力气，最后再冲刺'}
]
export const names=['小璐','文博','林岚','苏菲亚','浩然','阿扬']
export const mine=2
export const laneColors=[0xf78d30,0x628aff,0xffd523,0xff516e,0x67ffd9,0xe1e0ff]
export type PoolBook={times:number[];wins:number[];starts:number[];turns:number;streak:number}
export function readSwim(o?:Partial<PoolBook>):PoolBook{
 const num=(v:unknown,t=99999)=>typeof v==='number'&&Number.isFinite(v)?clamp(floor(v),0,t):0
 const list=(v:unknown)=>meets.map((_,i)=>num(Array.isArray(v)?v[i]:0))
 const starts=list(o?.starts)
 const times=meets.map((m,i)=>{
  const v=o?.times?.[i]
  return typeof v==='number'&&v>6*m.lengths&&v<94*m.lengths?round(v*1000)/1000:0
 })
 return {starts,wins:list(o?.wins).map((v,i)=>min(v,starts[i])),times,turns:num(o?.turns),streak:num(o?.streak,255)}
}
export type PoolResult={event:number;time:number;times:number[];rank:number;points:number;perfect:number;best:number;record:boolean;prize:number;
 walls:number;splits:number[];reaction:number;mistakes:number;fastest:number;first:boolean;falseStart:boolean}
const pad=(i:number)=>String(i).padStart(2,'0')
export function swimTime(t:number){
 if(!(t>0))return '—'
 const k=round(t*100)
 return (k>=6000?floor(k/6000)+'′':'')+pad(floor(k/100)%60)+'.'+pad(k%100)
}
type Stroke=-1|1
type State='stand'|'count'|'race'|'finish'|'over'
export class Swimmer{
 path=0
 lap=0
 velocity=0
 strokes=0
 energy=1
 gas=false
 spent=false
 dive=-1
 turn=0
 turnQuality=0
 kick=0
 arm:Stroke=-1
 next=.641
 last=-1
 age=2
 launchTime=-1
 ready=false
 finish=0
 split:number[]=[]
 period=.624
 push=0
 angle=0
 jet=0
 ageTurn=9
 bestSpeed=0
 get reverse(){return this.lap%2===1}
 get direction(){return this.reverse?-1:1}
 get offset(){return this.finish?length:this.path-this.lap*length}
 get gap(){return length-this.offset}
 get straight(){return this.dive>=.732&&this.turn<=0&&this.ready&&!this.finish}
 get catching(){return this.straight&&this.offset<length-.286}
 get onMark(){return this.turn>0||this.straight&&this.gap<=1.494}
 get fatigue(){return smooth(.258,.043,this.energy)}
 get edge(){
  if(!this.ready)return startBlock
  if(this.dive<.74)return lerp(startBlock,depth-this.path-.33,smooth(.013,.735,this.dive))
  return this.direction*clamp(depth-this.offset,-depth+.436,depth-.412)
 }
 get x(){return baths.x+laneX(this.id)}
 get z(){return baths.z+this.edge}
 get y(){return surface}
 get yaw(){return this.reverse?Math.PI:0}
 constructor(readonly id:number,readonly thrust:number){}
 launch(time:number,q:number){
  if(this.ready)return
  this.ready=true;this.launchTime=time;this.dive=0
  this.velocity=3.691+q*1.671
  this.next=time+1.114
  this.jet=1
 }
 armPull(time:number,power:number){
  if(!this.catching)return
  const forward=this.gas&&!this.spent
  const fast=forward?1:0
  this.strokes++
  const weak=this.spent?.657:1-.244*this.fatigue
  const amount=(.261+.531*power)*this.thrust*weak*(1+.196*fast)
  this.velocity=min(3.631,this.velocity+amount)
  this.energy=clamp(this.energy-(.0145+.003*power+fast*.045))
  if(this.energy<=.022){this.spent=true;this.gas=false}
  this.age=0;this.jet=clamp(.6+.346*power)
  this.arm=this.arm===1?-1:1
  this.last=time
  this.period=(forward?.524:.638)+(1-weak)*.299
  this.next=time+this.period
 }
 tick(dt:number,time:number,total:number){
  if(!this.ready||this.finish)return
  this.jet=max(0,this.jet-dt*2.354)
  this.dive+=dt;this.age+=dt;this.ageTurn+=dt
  if(this.strokes){
   const goal=Math.PI*(this.strokes-1+clamp(this.age/this.period))
   this.angle+=min(dt*12.36,max(0,goal-this.angle))
  }
  this.energy=clamp(this.energy+dt*(this.spent?.116:this.gas?.007:.042))
  if(this.spent&&this.energy>.326)this.spent=false
  if(this.turn>0){
   this.turn=max(0,this.turn-dt)
   if(!this.turn){
    this.lap++
    this.velocity=2.097+2.788*this.turnQuality
    this.next=time+.683
    this.jet=.92;this.arm=-1;this.age=2
    this.energy=clamp(this.energy+.061)
    this.push=0;this.turnQuality=0
   }
   return
  }
  const dv=this.dive<.61?-.183*this.velocity:.268-.339*this.velocity*this.velocity
  this.velocity=max(.531,this.velocity+dv*dt)
  this.path+=this.velocity*dt
  this.kick+=dt*(this.velocity*4.643+2.879)
  if(this.catching)this.bestSpeed=max(this.bestSpeed,this.velocity)
  const goal=(this.lap+1)*length
  if(this.path>=goal){
   const t=time-(this.path-goal)/max(.001,this.velocity)
   this.path=goal;this.split.push(t);this.velocity=0
   if(this.lap===total-1)this.finish=t
   else{
    this.turnQuality=this.push
    this.turn=(1-this.push)*.629+.366
    this.ageTurn=0
   }
  }
 }
}

const autoLaunch=.754
function laneTime(sw:Swimmer,stamp:number){
 return sw.finish?sw.finish:stamp
}
export class ShortCourse{
 event:typeof meets[number]
 field:Swimmer[]
 me:Swimmer
 mode:State='stand'
 time=0
 count=0
 arrival=0
 poseTime=0
 camera=0
 cues:WaterCue[]=[]
 falseStart=false
 perfect=0
 total=0
 misses=0
 best=0
 streak=0
 walls=0
 last=''
 flash=0
 pin=0
 pressed=0
 effort=false
 private scheduled=-1
 private saved=false
 private rng:RNG
 private tasks:{reaction:number;power:number;off:number;late:number;push:number}[]=[]
 constructor(public course:number,seed=1991){
  this.rng=new RNG(seed||29);this.event=meets[course]
  const r=this.rng
  this.field=Array.from({length:lanes},(_,id)=>{
   const difficulty=[.673,.865,.933][course]+[-.152,.053,0,.098,-.074,-.213][id]+r.range(-.029,.063)
   const power=clamp(.295+difficulty*.636,.45,.985)
   this.tasks.push({reaction:r.range(.106,.411)+.28*(1-difficulty),power,off:r.range(-.017,.063),late:r.range(.067,.361),push:clamp(power-.143+r.range(-.311,.184),.126,.969)})
   return new Swimmer(id,id===mine?1:.345+difficulty*.686)
  })
  this.me=this.field[mine]
 }
 get distance(){return this.event.lengths*length}
 get next(){return this.me.next-this.time}
 get side(){return this.me.arm<0?'left':'right'}
 get atWall(){return this.me.lap<this.event.lengths-1&&this.me.gap<=1.494&&this.me.straight}
 get wallIn(){return this.me.gap/max(.01,this.me.velocity)}
 get mark(){return this.mode==='race'&&!this.me.ready||this.atWall}
 get waiting(){return this.mode==='stand'||this.mode==='count'||this.mode==='race'&&!this.me.ready}
 get place(){
  const me=this.me
  let n=1
  for(const a of this.field){
   if(a===me)continue
   if(me.finish?a.finish&&a.finish<me.finish:a.path>me.path)n++
  }
  return n
 }
 private say(s:string,good=0){
  this.last=s;this.flash=.664;this.pin=good
 }
 private add(s:WaterCue){this.cues.push(s)}
 private combo(){
  this.perfect++;this.streak++;this.best=max(this.best,this.streak)
 }
 private launch(q:number){
  this.me.launch(this.time,q)
  this.say(this.falseStart?'抢跳　延迟出发':q>.84?'起跳漂亮':q>.32?'出发':'自动出发',q>.82?1:0)
  this.add('dive')
 }
 start(){
  if(this.mode!=='stand')return
  this.mode='count';this.time=-3.33;this.count=3
  this.me.gas=this.effort
  this.add('set')
 }
 boost(){
  if(this.me.spent||this.me.finish)return
  this.effort=!this.effort
  this.me.gas=this.effort
  this.say(this.effort?'冲刺 · 加快节奏':'巡航 · 回复体力')
 }
 hit(k:Beat){
  const me=this.me
  if(this.mode==='stand'){this.start();return}
  if(this.mode==='count'){
   if(this.time< -2.795||this.falseStart)return
   if(k==='push'&&this.time>=-.089)this.scheduled=.047
   else if(this.time> -1.916){
    this.scheduled=.931;this.falseStart=true
    this.say('抢跳　延迟起跳',-1);this.add('miss')
   }
   return
  }
  if(this.mode!=='race')return
  if(!me.ready){
   if(!this.falseStart)this.launch(smooth(.676,.178,this.time))
   return
  }
  if(!me.straight||me.dive<.941)return
  if(k==='push'){
   if(this.atWall){
    if(me.push)return
    const q=.264+.736*smooth(.762,.297,this.wallIn)
    me.push=q
    if(q>.835){this.walls++;this.say('转身准备 · 完美',1)}
    else this.say('转身准备')
    this.add('turn')
   }else this.say(me.lap<this.event.lengths-1?'离池壁还远':'最后一趟　直取终点')
   return
  }
  if(!me.catching||this.pressed>0)return
  this.pressed=.173
  if(this.next>.319){this.say('等绿灯');return}
  this.total++
  if(k!==this.side){
   this.say(this.side==='left'?'换左手':'换右手',-1)
   this.streak=0;this.misses++;this.add('miss')
   return
  }
  const late=this.next<0,diff=abs(this.next)
  const score=.314+.686*smooth(.339,.063,diff)
  me.armPull(this.time,score)
  if(me.spent)this.effort=false
  if(diff<=.127){this.combo();this.say(this.streak>1?'精准 × '+this.streak:'精准划水',1);this.add('catch')}
  else{
   this.streak=0
   this.say(diff>.216?late?'慢了一拍':'抢了一拍':'跟上了')
   this.add('pull')
  }
 }
 private ai(a:Swimmer){
  const s=this.tasks[a.id]
  if(!a.ready){
   if(this.time>=s.reaction)a.launch(this.time,s.power)
   return
  }
  if(a.finish||a.turn>0)return
  if(a.gap<.91)a.push=s.push
  if(!a.catching||this.time<a.next+s.off)return
  const first=a.path<8,finish=a.path>this.distance-11.81
  a.gas=!a.spent&&(first&&this.course>0||finish||this.course===2&&a.lap===2&&a.energy>.45)
  const strength=clamp(s.power+sin(a.strokes*.932+a.id*23.761)*.097+this.rng.range(-.113,.118),.232,.99)
  a.armPull(this.time,strength)
  s.off=this.rng.range(-.043,.116)*s.late
 }
 advance(dt:number){
  const me=this.me
  this.poseTime+=dt
  this.flash=max(0,this.flash-dt)
  this.pressed=max(0,this.pressed-dt)
  if(this.mode==='stand'||this.mode==='over')return
  this.time+=dt
  if(this.mode==='count'){
   const n=min(3,Math.ceil(-this.time))
   if(this.time>=-1e-8){this.mode='race';this.time=max(0,this.time);this.add('go')}
   else{if(n<this.count){this.count=n;this.add('set')}return}
  }
  const prior=me.turn
  if(!me.ready&&this.time>=(this.scheduled>=0?this.scheduled:autoLaunch))this.launch(this.falseStart?0:this.scheduled>=0?1:.14)
  for(const a of this.field){
   if(a.id!==mine)this.ai(a)
   a.tick(dt,this.time,this.event.lengths)
  }
  if(this.mode==='finish'){
   this.arrival+=dt
   if(this.arrival>2.242)this.mode='over'
   return
  }
  if(me.turn>0&&prior<=0){this.add('length');this.say(me.push?'转身':'自动转身 · 速度损失',me.push?.8:-1)}
  if(me.turn===0&&prior>0)this.add('dive')
  if(me.finish){
   this.mode='finish'
   this.add('end');this.say('触壁　'+swimTime(me.finish),1)
  }
 }
 result(book:PoolBook){
  if(this.saved||this.mode!=='over')return
  this.saved=true
  // Finish the other lanes against their own clocks. The result card shows
  // their actual simulated times, even if the player was far ahead.
  for(let k=0;k<18000&&this.field.some(a=>!a.finish);k++){
   this.time+=1/90
   for(const a of this.field)if(!a.finish){this.ai(a);a.tick(1/90,this.time,this.event.lengths)}
  }
  const a=this.me,i=this.course,time=round(a.finish*1000)/1000,rank=this.place
  const first=!book.wins[i]&&rank===1,record=!book.times[i]||time<book.times[i]
  if(record)book.times[i]=time
  book.starts[i]=min(book.starts[i]+1,99999)
  if(rank===1)book.wins[i]=min(book.wins[i]+1,99999)
  book.streak=max(book.streak,this.best);book.turns=min(99999,book.turns+this.walls)
  const points=this.perfect*40+this.walls*125+this.best*17
  const prize=round(this.event.bonus*[1,.714,.496,.28,.147,.06][rank-1])+(first?303:0)+min(392,round(points*.173))
  const out:PoolResult={event:i,time,times:this.field.map(v=>laneTime(v,this.time)),rank,points,
   perfect:this.perfect,best:this.best,record,prize,walls:this.walls,splits:a.split.slice(),reaction:a.launchTime,
   mistakes:this.misses,fastest:a.bestSpeed,first,falseStart:this.falseStart}
  return out
 }
}
