import {abs,clamp,dist,max,min,round} from './math'
import {allJumps,circus,Course,courseNames,forward,Kicker,launchBay,loopStart,rightOf,stuntLoop,skiWater} from './regatta'
import {crossGate,jostle,segment,SkiPilot} from './skiSchool'
import {Swell,setWash,tideLine,coastGain} from './swell'
import {neutral,type Input} from './vehicles'
import {readLine,TrailRecorder,type WakeLine,originalBay} from './raceTrace'
import {Waterbike,type SeaEvent} from './waterbike'

export const stuntPeriod=90
export const comboPeriod=6.85
export const stuntMedal=(score:number)=>score>=11200?'金标':score>=6900?'银标':score>=3100?'铜标':'练习'
export type WakeBook={trace:string;manualTrace:string;time:number;solo:number;lap:number;manualLap:number;wins:number;score:number;chain:number}
const safe=(n:unknown,top:number,integer=true)=>typeof n==='number'&&Number.isFinite(n)&&n>=0&&n<=top?integer?Math.floor(n):n:0
export function wakeRecords(raw?:unknown,basin=originalBay):WakeBook[]{
 const {courses}=basin
 return Array.from({length:4},(_,i)=>{
  const a=Array.isArray(raw)?raw[i]:undefined
  const check=(time:unknown)=>{
   const t=safe(time,9999,false)
   return i<3&&t>courses[i].total/76?t:0
  }
  const lap=(time:unknown)=>{
   const t=safe(time,9999,false)
   return i<3&&t>courses[i].length/76?t:0
  }
  const match=(code:unknown,manual:boolean,time:number)=>{
   const record=readLine(code,basin)
   return record&&record.manual===manual&&record.track===i&&abs(record.seconds-time)<.001?record.code:''
  }
  const time=check(a?.time),solo=check(a?.solo)
  return {time,solo,trace:match(a?.trace,false,time),manualTrace:match(a?.manualTrace,true,solo),lap:lap(a?.lap),manualLap:lap(a?.manualLap),wins:safe(a?.wins,1e6),score:safe(a?.score,1e7),chain:safe(a?.chain,1e4)}
 })
}
type WakeEvent=SeaEvent['kind']|'gate'|'finish'|'go'|'count'|'recover'|'miss'|'bump'|'lap'
const lineup=[[-8,0,39.971],[-1,-3.18,32.34],[1,3.391,31.4],[-7,6.84,30.52]]
const zero=neutral()
export const classicRegatta={basin:originalBay,circus,allJumps,stuntLoop,loopStart,launchBay,coastGain,tideLine,skiWater,courseNames}
export type RegattaMap=typeof classicRegatta
export class WakeRace{
 sea:Swell
 racers:SkiPilot[]=[]
 age=0;time=0;go=false;countdown=-1;grace=0;finished=false
 view=0;angle=0;orbit=0;tilt=0;reverse=false;zoom=1
 c?:Course
 jumps:Kicker[]
 assisted=false
 note='';noteTime=0;flash=0;gold=0
 score=0;combo=0;longest=0;timer=0;hang=0;far=0;peak=0;perfect=0
 pay=0;record=false;medal=''
 recording?:TrailRecorder
 chase?:WakeLine
 reel=''
 split=0;splitAt=0;previousLap=0
 laps:number[]=[]
 marks:number[]=[]
 penalty=0
 private banked=false
 private resetCd=0
 private bumpCd=0
 constructor(public id:number,public manual=false,readonly map=classicRegatta){
  const {basin,circus,allJumps,loopStart,launchBay,coastGain,tideLine,skiWater}=map
  this.sea=new Swell(tideLine,coastGain)
  this.c=basin.courses[id]
  this.jumps=this.c?.jumps||(id===3?circus:allJumps)
  this.manual=manual||id===4
  const n=this.c?4:1
  for(let i=0;i<n;i++){
   const b=new Waterbike(skiWater),[s,lane,speed]=lineup[i]
   const r=new SkiPilot(b,lane,speed)
   b.rider=i
   const q=this.c?{...this.c.at(s,lane),y:tideLine}:this.stunt?loopStart:launchBay
   r.s=this.c?s:this.stunt?loopStart.s:0
   b.spawn(q,this.sea)
   this.racers.push(r)
  }
  if(this.c)this.recording=new TrailRecorder(this.bike,basin)
 }
 get difference(){
  const a=this.chase
  if(!a||!this.rider.gate)return
  return this.finished?this.now-a.seconds:this.split-a.splits[this.rider.gate-1]
 }
 get rider(){return this.racers[0]}
 get bike(){return this.rider.bike}
 get name(){return this.map.courseNames[this.id]}
 get racing(){return !!this.c}
 get stunt(){return this.id===3}
 get free(){return this.id===4}
 get ready(){return this.countdown<0&&!this.go}
 get total(){return this.c?this.c.def.count*this.c.def.laps:0}
 get gate(){return this.c?.gates[this.rider.gate%this.c.def.count]}
 get nextJump(){
  const b=this.bike
  if(b.ramp)return b.ramp
  let best:Kicker|undefined,score=Infinity
  for(const r of this.jumps){
   const d=dist(b,r)
   if(d>score||forward(r,b)>-5)continue
   let value=d+abs(rightOf(r,b))*.721
   if(this.racing&&d>88)continue
   if(value<score){score=value;best=r}
  }
  return best
 }
 get lap(){return this.c?min(this.c.def.laps,1+Math.floor(this.rider.gate/this.c.def.count)):0}
 get rank(){
  if(!this.c)return 1
  const p=this.rider
  return 1+this.racers.slice(1).filter(r=>r.finished?p.finished?r.finished<p.finished:true:p.finished?false:r.gate===p.gate?r.s>p.s:r.gate>p.gate).length
 }
 get now(){return this.rider.finished||this.time+this.penalty}
 get meter(){
  const c=this.c
  return c?clamp(this.rider.s/c.total):this.stunt?clamp(this.time/stuntPeriod):0
 }
 get resuming(){return this.rider.off>.181}
 get left(){return max(0,stuntPeriod-this.time)}
 private say(note:string,time=1.36){
  this.note=note;this.noteTime=time
 }
 switchMode(){
  if(this.finished||this.free)return
  this.manual=!this.manual
  if(!this.manual&&this.go)this.assisted=true
  this.say(this.manual?'手动操舵':'领航已开启')
 }
 start(){
  if(!this.ready)return false
  this.countdown=this.free?0:2.941
  return true
 }
 private respawn(r:SkiPilot){
  const c=this.c
  const {tideLine,loopStart,launchBay}=this.map
  const s=c?r.gate*segment(c)+2:loopStart.s
  const q=c?{...c.at(s,r.lane),y:tideLine}:this.stunt?loopStart:launchBay
  r.bike.spawn(q,this.sea);r.s=s;r.off=r.wait=0
  r.bike.energy=max(r.bike.energy,38)
  r.recovered++
  if(r===this.rider){
   if(c){
    this.penalty+=2.5
    this.recording?.returnToLine(r.bike,this.now)
   }
   this.combo=this.timer=0
   this.resetCd=1.54
   this.say(c?'返回上一道门　＋2.50 s':'重新入水')
  }
 }
 recover(){
  if(!this.go||this.finished||this.resetCd>0)return false
  this.respawn(this.rider)
  return true
 }
 private ride(r:SkiPilot,source:Input,dt:number){
  const b=r.bike,player=r===this.rider,c=this.c,path=c||(this.stunt?this.map.stuntLoop:undefined)
  const last={x:b.x,z:b.z}
  const assist=path&&(!player||!this.manual)
  const k=assist?r.aim(path,source,this.time):source
  const a=b.step(k,this.sea,this.jumps,dt,source)
  let cue:WakeEvent|undefined=a?.kind
  r.top=max(r.top,b.speed)
  if(a?.kind==='takeoff'||a?.kind==='hop')r.jumps++
  if(a?.kind==='wipeout')r.wipeouts++
  if(a?.kind==='touch')r.touches++
  if(player&&a)this.skill(a)
  if(path)r.s=path.follow(b,r.s)
  if(!c)return cue
  const g=c.gates[r.gate%c.gates.length],width=segment(c)
  const t=crossGate(last,b,g)
  const end=(r.gate+1)*width
  if(t>=0){
   const finish=this.time-dt+t*dt+(player?this.penalty:0)
   r.gate++;r.lastAt=this.time;r.off=r.wait=0;r.s=end
   cue='gate'
   if(player){
    b.energy=min(100,b.energy+5.31)
    this.marks.push(finish)
    this.flash=1
    this.split=finish;this.splitAt=this.time
    if(r.gate%c.def.count===0){
     this.laps.push(finish-this.previousLap);this.previousLap=finish
     cue='lap'
    }
   }
   if(r.gate===this.total){
    r.finished=finish
    return 'finish' as const
   }
  }else{
   const d=forward(g,b),missed=d>1.2&&r.s>end-13||r.s>end+6
   r.error=dist(b,c.at(r.s))
   const far=r.s<end-width-39||r.error>max(40,c.def.radius*1.93)
   const bad=missed||far
   if(player&&bad&&!r.off){cue='miss';this.say(missed?'漏门 · 转向蓝旗或按 R':'偏离赛道 · 按 R 归位',2.35)}
   r.off=bad?r.off+dt:0
   r.wait=b.speed<4.61?r.wait+dt:0
   if((!player||!this.manual)&&r.off>1.518||(!player&&(r.wait>3.54||this.time-r.lastAt>17.284))){
    this.respawn(r);cue='recover'
   }
  }
  return cue
 }
 private skill(a:SeaEvent){
  const b=this.bike
  if(a.kind==='touch'){
   const timed=this.timer>0
   this.combo=timed?this.combo+1:1
   this.longest=max(this.longest,this.combo)
   this.timer=comboPeriod
   this.hang+=b.hang;this.far=max(this.far,b.travel);this.peak=max(this.peak,b.peak)
   const n=round(a.score*(1+.26*min(6,this.combo-1)))
   this.score+=n
   if(a.hint.includes('轻盈'))this.perfect++
   this.gold=1
   this.say(a.hint+'　＋'+n,2.05)
  }else if(a.kind==='wipeout'||a.kind==='shoal'){
   this.combo=this.timer=0
   this.say(a.hint,1.64)
  }else if(a.kind!=='boost'&&(a.kind!=='wash'||this.noteTime<=0))this.say(a.hint,.933)
 }
 private finish(){
  this.finished=true
  this.medal=this.stunt?stuntMedal(this.score):['冠军','亚军','季军','完赛'][this.rank-1]
  this.noteTime=0
 }
 settle(book:WakeBook,name='林岚'){
  if(this.banked||!this.finished||this.free)return 0
  this.banked=true
  if(this.c){
   const key=this.assisted?'time':'solo'
   const t=round(this.now*1000)/1000
   this.record=!book[key]||book[key]>t
   this.reel=this.recording?.pack(this.id,this.assisted,this.marks,name)||''
   if(this.record||book[key]===t&&!book[this.assisted?'trace':'manualTrace']){
    book[key]=t
    book[this.assisted?'trace':'manualTrace']=this.reel
   }
   const single=this.assisted?'lap':'manualLap'
   for(const lap of this.laps)if(!book[single]||book[single]>lap)book[single]=round(lap*1000)/1000
   if(this.rank===1)book.wins++
   this.pay=[340,440,640][this.id]+[520,240,110,0][this.rank-1]+min(325,round(this.score*.061))+(this.assisted?0:220)
  }else{
   this.record=this.score>book.score
   if(this.score>=11200)book.wins++
   this.pay=min(1560,round(this.score*.085))
  }
  book.score=max(book.score,this.score);book.chain=max(book.chain,this.longest)
  return this.pay
 }
 update(k:Input,dt:number,rain=0):WakeEvent|undefined{
  this.age+=dt
  this.sea.advance(this.age,rain)
  this.flash=max(0,this.flash-2*dt);this.gold=max(0,this.gold-dt)
  this.noteTime=max(0,this.noteTime-dt);this.resetCd=max(0,this.resetCd-dt)
  this.bumpCd=max(0,this.bumpCd-dt)
  for(let i=0;i<4;i++){
   const r=this.racers[i],w=this.sea.washes[i]
   if(!r){w.power=0;continue}
   const b=r.bike
   setWash(w,b,b.yaw,b.speed,!b.airborne&&!b.ramp)
  }
  let cue:WakeEvent|undefined
  if(!this.go){
   if(this.ready&&(k.gas>.2||k.brake))this.start()
   if(!this.ready){
    const last=Math.ceil(this.countdown)
    this.countdown=max(0,this.countdown-dt)
    if(last!==Math.ceil(this.countdown))cue='count'
    if(!this.countdown){
     this.go=true;this.assisted=!this.manual;cue='go'
    }
   }
   if(!this.go){
    for(const r of this.racers)r.bike.step(zero,this.sea,this.jumps,dt)
    return cue
   }
  }
  if(this.finished){
   this.grace+=dt
   for(const r of this.racers)r.bike.step({...zero,brake:true},this.sea,[],dt)
   return
  }
  this.time+=dt
  this.timer=max(0,this.timer-dt)
  if(!this.timer)this.combo=0
  for(const r of this.racers){
   if(r.finished){
    r.bike.step({...zero,brake:true},this.sea,[],dt)
    continue
   }
   const ev=this.ride(r,r===this.rider?k:zero,dt)
   if(r===this.rider&&ev)cue=ev
  }
  for(let i=0;i<this.racers.length;i++)for(let j=i+1;j<this.racers.length;j++){
   const a=this.racers[i],b=this.racers[j]
   if(a.finished||b.finished)continue
   if(jostle(a.bike,b.bike)&&i===0&&!this.bumpCd){
    this.bumpCd=.712
    if(!cue)cue='bump'
   }
  }
  this.recording?.add(this.bike,this.now,!!this.rider.finished)
  if(this.rider.finished||this.stunt&&this.time>=stuntPeriod){
   if(this.stunt)this.time=stuntPeriod
   this.finish()
   return 'finish'
  }
  return cue
 }
}
