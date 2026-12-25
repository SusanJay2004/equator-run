import {dist,dist2} from '../../math'
import {GroupRace,Standing,type Member} from '../../link'
import {displayTime} from './career'
import {calendar,circuit,raceStart,type Stop} from './courses'
import {Run,type WorkHost} from './run'

export interface Broadcast{
 race:GroupRace|null
 id:number
 deadline:number
 participants:Member[]
 withdraw:()=>void
}

export function positions(r:GroupRace,members:Member[],goal:{x:number,z:number}[]){
 const left=(p:Standing)=>{
  const driver=members.find(c=>c.id===p.id)
  return driver&&goal[p.gate]?dist(driver,goal[p.gate]):Infinity
 }
 return [...r.players].sort((a,b)=>{
  if(a.out!==b.out)return a.out?1:-1
  if(a.time&&b.time)return a.time-b.time
  if(a.time||b.time)return a.time?-1:1
  return b.gate-a.gate||left(a)-left(b)||a.id-b.id
 })
}

// One common race clock. Menus suspend local driving only. The room owns
// splits, level checks and finish order, never the player's profile.
export class LanRun extends Run{
 name:string
 start:Stop
 readonly raceId:number
 private position=0
 private total=0
 private me:number
 constructor(host:WorkHost,private group:Broadcast,r:GroupRace){
  super(host,{kind:'race',id:r.track})
  this.me=group.id
  this.raceId=r.id
  const c=calendar[r.track],line=circuit(host.i,r.track)
  if(!line)throw Error('无法连接到联机赛道')
  this.name=c.name+' · 车队'
  this.limit=c.par
  this.stops=line.points
  this.wait=Math.max(.01,r.remaining)
  this.start=raceStart(r.track)
  const index=r.players.findIndex(m=>m.id===this.me)
  const space=Math.min(8.132,line.stations[0]/18)
  const q=line.line.sample(space*(r.players.length-1-index),undefined,index%2?.851:-.851)
  if(index>=0&&this.i.access.clear(q,this.db.model))this.start={...this.start,...q}
 }
 begin(){
  super.begin()
  const cars=this.i.traffic.cars
  for(let j=cars.length-1;j>=0;j--)if(dist2(cars[j],this.p)<72**2)cars.splice(j,1)
  this.tick()
 }
 step(){if(!this.report)this.tick()}
 tick(){
  const {race:r,id,deadline,participants}=this.group
  const mine=r?.players.find(p=>p.id===this.me)
  if(id!==this.me||!r||this.raceId!==r.id||!mine||mine.out){
   this.wait=0
   this.finish({text:'已离开比赛',copy:'个人计时记录保持不变',win:false,pay:0})
   return
  }
  const elapsed=(performance.now()-deadline)*.001
  this.wait=r.phase==='countdown'?Math.max(.01,-elapsed):0
  this.elapsed=mine.time||Math.max(0,elapsed)
  this.position=positions(r,participants,this.stops).findIndex(q=>q.id===this.me)+1
  this.total=r.players.length
  if(mine.time){
   this.gate=this.stops.length
   this.finish({text:'第 '+this.position+' 名',copy:displayTime(mine.time)+'   ·   '+this.total+' 人联机',win:true,pay:0})
   return
  }
  if(r.phase==='ended'){
   this.finish({text:'比赛已结束',copy:'通过 '+mine.gate+' 道检查点',win:false,pay:0})
   return
  }
  if(this.gate!==mine.gate){
   this.gate=mine.gate
   this.h.nav.set(this.goal)
  }
 }
 status(){
  const detail='第 '+this.position+' 名 / '+this.total+'   ·   联机计时'
  const label=this.wait>0?'全员发车   '+this.time:this.goal?.title||'已抵达'
  return {header:this.name+'    '+displayTime(this.elapsed),detail,label,meter:this.gate/this.stops.length}
 }
 release(){
  if(!this.report&&this.group.id===this.me&&this.group.race?.id===this.raceId)this.group.withdraw()
  super.release()
 }
}
