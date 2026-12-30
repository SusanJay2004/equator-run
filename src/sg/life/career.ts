import {clamp,dist,type Pose} from '../../math'
import type {Profile} from '../../save'
import type {Island} from '../island'
import {Guidance} from '../guidance'
import {landing,metres,modeLabel} from '../places'
import type {Moment} from '../moment'
import {air,east,finales,flyer,harbour,landingSite,names,onSite,story,startAt,type Step} from './story'
import {stationDoor} from '../hillStreet'
import {Patrol} from './patrol'

type Page='choice'|'end'|'retry'
export type Events={
 save:()=>void
 note:(s:string,seconds?:number)=>void
 open:(page:Page)=>void
 refresh:()=>void
}
const hint:Partial<Record<NonNullable<Step['trigger']>,string>>={
 launch:'登上快艇',dock:'靠岸换车',lift:'登上直升机',land:'降落换车',choice:'选择录音归属'
}
export const displayTime=(secs:number)=>{
 const n=Math.ceil(10*Math.max(0,secs)),s=Math.floor(n/10)
 return Math.floor(s/60)+':'+String(s%60).padStart(2,'0')+'.'+n%10
}
export const moneyText=(v:number)=>'S$ '+Math.round(v).toLocaleString('en-US')

// Hill Street, entrance on the east pavement of the historic landmark.
// The holding room is a fictional 2070 interior within the same footprint.
export {stationDoor}
export const holdingRoom={x:-398.9,z:-526,y:.27,yaw:0}
type Detention={left:number;total:number;taken:number;exit:Pose}
export class Career{
 custody?:Detention
 readonly patrol:Patrol
 playing=false
 timer=0
 budget=0
 page:Page|''=''
 reason=''
 private voice=0
 private brokeAway=false
 constructor(readonly i:Island,private getProfile:()=>Profile,readonly nav:Guidance,readonly send:Events){
  this.patrol=new Patrol(i)
  i.street.remark=t=>this.send.note(t,1.91)
  i.street.collectCash=amount=>{
   const db=this.db
   db.proceeds=Math.min(db.money,db.proceeds??0)+amount
   db.money+=amount
   this.send.note('捡到 '+moneyText(amount)+'   ·   被捕会没收',2.34)
   this.send.save()
  }
  i.street.report=(n,cause)=>{
   if(!this.playing)this.patrol.alert(n,cause)
  }
 }
 get db(){return this.getProfile()}
 get stage(){return this.playing?this.chapter?.stages[this.db.stage]:undefined}
 get chapter(){return story[this.db.chapter]}
 get goal(){return this.stage?.trigger==='escape'?undefined:this.stage}
 get live(){return this.playing||!!this.patrol.heat||!!this.custody}
 detain(stars:number,resume=0){
  const {i,db}=this
  if(this.custody)return
  const taken=Math.min(db.money,db.proceeds??0)
  db.money-=taken;db.proceeds=0
  const total=resume||4.5+stars*1.61
  const door=stationDoor
  this.nav.set()
  i.others.length=0
  const ok=i.visit({point:door,mode:'foot',yaw:door.yaw})
  const exit=ok?i.p.pose():{...door,y:i.pavement.at(door.x,door.z)}
  this.custody={left:total,total,taken,exit}
  db.detained=total
  i.p.mode='foot';i.p.place(holdingRoom)
  i.sync()
  this.send.refresh()
  this.send.note('已被截停   ·   旧禧街警察局',1.77)
  this.send.save()
 }
 private serve(dt:number){
  const cell=this.custody!,i=this.i
  this.db.detained=cell.left=Math.max(0,cell.left-dt)
  if(cell.left>0)return
  this.custody=undefined
  delete this.db.detained
  i.p.place(cell.exit)
  i.sync();i.populate()
  this.send.refresh()
  this.send.note('已获释   ·   禧街 140 号',3)
  this.send.save()
 }
 get time(){return this.timer>0?displayTime(this.timer):''}
 private finish(){
  const db=this.db
  this.timer=this.budget=0
  db.money+=this.chapter.pay
  this.send.note(this.chapter.name+'   ·   +'+moneyText(this.chapter.pay),3.97)
  db.stage=0;db.chapter++
  if(!this.chapter){
   this.stop();this.signal('end')
  }
 }
 private signal(page:Page){
  this.page=page;this.send.open(page)
 }
 private change(){
  const {db}=this
  db.stage++
  if(db.stage>=this.chapter.stages.length)this.finish()
  if(this.stage)this.enter()
  this.send.save()
 }
 private enter(){
  const s=this.stage
  if(!s)return
  if(s.seconds)this.timer=this.budget=s.seconds
  if(s.heat){this.brokeAway=false;this.patrol.start(s.heat)}
  this.voice=9.39
  if(s.trigger==='escape'){
   if(this.brokeAway){this.change();return}
   if(!this.patrol.heat)this.patrol.start(2)
  }
  this.nav.set(this.goal)
 }
 prepare(){
  const c=this.chapter?this.db.chapter:0,s=this.chapter?this.db.stage:0
  return startAt(c,s)
 }
 begin(){
  this.stop()
  const {db}=this
  if(!this.chapter){db.stage=db.chapter=0;db.ending=-1}
  this.playing=db.story=true
  db.stage=this.prepare().stage
  this.brokeAway=false
  this.enter();this.send.save()
 }
 stop(){
  if(this.playing)this.nav.set()
  this.timer=this.budget=this.voice=0
  this.page='';this.patrol.clear();this.playing=false
  this.db.story=false
 }
 private fail(reason:string){
  this.reason=reason;this.timer=0
  this.patrol.clear();this.signal('retry')
 }
 choose(index:number){
  if(this.page!=='choice'||this.stage?.trigger!=='choice'||!Number.isInteger(index)||!finales[index])return
  this.db.ending=index
  this.db.money+=finales[index].reward
  this.patrol.clear()
  this.change()
 }
 get nearby(){
  const s=this.stage
  if(!s||!s.trigger||!hint[s.trigger]||!onSite(this.i.p,s))return
  const p=this.i.p
  if(s.trigger==='land'&&(p.y>10.3||p.mode!=='heli'))return
  if(s.trigger==='dock'&&p.mode!=='boat')return
  if(s.trigger==='launch'||s.trigger==='lift'){
   if(p.mode!=='foot'&&p.mode!=='car')return
  }else if(s.mode!==p.mode)return
  return hint[s.trigger]
 }
 use(){
  const s=this.stage
  if(!s||!this.nearby)return false
  if(s.trigger==='choice'){this.patrol.clear();this.signal('choice');return true}
  const to=s.trigger==='launch'?landingSite(harbour,'南岸码头','boat'):
   s.trigger==='dock'?landingSite(flyer,'摩天轮码头'):
   s.trigger==='lift'?landingSite(air,'樟宜上空','heli'):landingSite(east,'东海岸')
  if(!this.i.visit(landing(to))){
   this.send.note('接驳点被占用，稍后再试')
   return true
  }
  this.i.populate()
  this.send.refresh()
  this.change()
  return true
 }
 recall(){
  if(!this.playing&&this.patrol.heat){this.send.note('先摆脱追踪再叫车');return true}
  if(!this.playing)return false
  if(this.patrol.heat||this.timer||this.stage?.mode==='boat'||this.stage?.mode==='heli'||this.stage?.trigger==='escape'){
   this.send.note('从当前路段起点重试')
   this.fail('重新就位')
   return true
  }
  return false
 }
 update(dt:number){
  if(this.page)return
  if(this.custody){this.serve(dt);return}
  if(this.db.proceeds&&this.db.money<this.db.proceeds)this.db.proceeds=this.db.money
  const p=this.i.p
  if(this.patrol.heat){
   const stars=this.patrol.heat
   const result=this.patrol.update(dt)
   if(result==='escaped'){
    this.brokeAway=true;this.db.escapes++
    this.send.note('成功脱身')
    if(this.stage?.trigger==='escape'){this.change();return}
    this.send.save()
   }
   if(result==='caught'){
    if(this.playing)this.fail('被巡逻队截停')
    else this.detain(stars)
    return
   }
  }
  const s=this.stage
  if(!s)return
  this.voice=Math.max(0,this.voice-dt)
  if(this.timer>0){
   this.timer-=dt
   if(this.timer<=0){this.fail('时间到了');return}
  }
  if(s.trigger==='escape'||p.mode!==s.mode||!onSite(p,s))return
  if(s.trigger==='choice'){this.use();return}
  if(!s.trigger||s.trigger==='foot')this.change()
 }
 status(touch=false):Moment{
  const s=this.stage,p=this.i.p,patrol=this.patrol,heat=patrol.heat
  const m:Moment={heat,markers:heat?patrol.trackers:[]}
  if(this.custody){
   const {left,total,taken}=this.custody
   return {header:'旧禧街警察局   /   2070',label:'拘留中',meter:1-left/total,
    detail:'距释放   '+Math.ceil(left)+' 秒',body:taken?'没收涉案现金   −'+moneyText(taken):'随身财物已登记'}
  }
  if(s){
   const d=dist(p,s)
   const op=s.trigger
   const title=String(this.db.chapter+1).padStart(2,'0')+'  '+this.chapter.name
   m.header=title+'     '+(this.db.stage+1)+' / '+this.chapter.stages.length+(this.timer?'      '+this.time:'')
   m.label=s.title
   if(this.timer)m.meter=clamp(this.timer/this.budget)
   if(this.voice)m.body=names[s.line[0]]+'   '+s.line[1]
   if(op!=='escape'){
    if(this.nearby){
     m.prompt=this.nearby;m.detail=(touch?'点互动':'按 E')+' · '+this.nearby
    }else if(s.mode!==p.mode&&!(op==='launch'||op==='lift')){
     if(s.mode==='foot')m.detail=(touch?'点离开':'按 F 下车')+'   ·   '+metres(d)
     else if(s.mode==='car')m.detail=(touch?'到车边点上车':'按 F 上车或按 R 叫车')+'   ·   '+metres(d)
     else m.detail=modeLabel[s.mode]+'   ·   从主线菜单重新就位'
    }else if(s.altitude||op==='land'){
     m.detail='高度 '+Math.round(p.y)+' m   ·   '+(s.altitude?'目标 ≥ '+s.altitude+' m':'目标 ≤ 10 m')+(touch?'':'   ·   空格 / X')
    }else m.detail=(op&&hint[op]||modeLabel[s.mode])+'   ·   '+metres(this.nav.left||d)
   }
  }
  if(heat){
   const close=patrol.lock>.24,f=patrol.losing
   if(!s){m.header='追踪中';m.label='避开巡逻队'}
   m.detail=close?p.mode==='foot'?'巡逻员正在截停你，快跑':'正在被截停，尽快驶离':
    f?'失去视线   ·   '+(patrol.goal-patrol.hide).toFixed(1)+' s':
    p.mode==='foot'&&isFinite(patrol.officer)?'步巡员   ·   '+Math.ceil(patrol.officer)+' m   ·   找遮挡':'拉开距离或转入支路'
   m.meter=close?patrol.lock/4.3:patrol.hide/patrol.goal
  }
  return m
 }
}
