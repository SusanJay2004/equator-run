import {calendar} from '../../src/sg/life/courses'
import {LanRun,type Broadcast} from '../../src/sg/life/lanRun'
import type {GroupRace} from '../../src/link'
import {Race} from '../../src/sg/life/race'
import {AirRescue,Strait} from '../../src/sg/life/strait'
import {Bus,Dispatch,Drift} from '../../src/sg/life/service'
import {NightCab,fareSites} from '../../src/sg/life/nightCab'
import {Flyover} from '../../src/sg/life/flyover'
import {ChaseDrive} from '../../src/sg/life/chaseDrive'
import {WestPort} from '../../src/sg/life/yard'
import {nightFiles} from '../../src/chase'
import {displayTime} from '../../src/sg/life/career'
import {landing} from '../../src/sg/places'
import type {Run,WorkHost,Ticket,Activity} from '../../src/sg/life/run'
import type {Profile} from '../../src/save'
import type {Line} from './settings'
import type {Driver} from './driver'

function row(head:string,tag='',note='',id='take'):Line{return {id,head,tag,note}}
type Contract={line:Line;ticket:Ticket}
export function assignments(db:Profile){
 const events:Contract[]=[]
 const add=(kind:Activity,id:number,title:string,tag:string,note:string)=>
  events.push({ticket:{kind,id},line:row(title,tag,note)})
 calendar.forEach((race,id)=>add('race',id,race.name,race.km.toFixed(2)+' km',
  race.route+'    /    '+(db.records[id]?'最佳 '+displayTime(db.records[id]):'目标 '+displayTime(race.par))))
 add('taxi',db.taxi%3,'夜班德士','按里程','停车接送乘客，平稳驾驶赚取小费')
 add('courier',db.orders%3,'热食速递','02:15','完成两单配送')
 add('drift',0,'横滑俱乐部','01:30','弯中拉手刹，连贯横滑达到 1,500 分')
 add('bus',0,'36 路当班','8 站','从乌节开往新达城，靠左停稳后按 E 开门')
 add('bike',0,'飞跃东岸','33 道门','按住 X 做特技，R 返回下一道门前')
 add('sea',0,'逐浪海峡','19 道门','从丹戎海滩驶往西乐索，穿过浮标')
 add('rescue',0,'海上救援','03:12','飞抵东海岸上空，悬停接救两艘救生筏')
 add('yard',0,'西港暗线','04:30','大士港潜入，取回三份证物')
 nightFiles.forEach((f,id)=>add('heat',id,f.title,'追逐 0'+(id+1),f.brief))
 fareSites.forEach((f,id)=>add('cab',id,f.title,f.name,f.profession+'    /    已收录 '+db.cabs.slice(id*2,id*2+2).filter(Boolean).length+' / 2'))
 return events
}

export class Shifts{
 run?:Run
 private settled=false
 constructor(readonly g:Driver){}
 get choosing(){return this.run instanceof NightCab&&this.run.trip.choosing}
 get result(){return !!this.run?.report}
 get interrupt(){return this.result||this.choosing}
 private make(t:Ticket):Run{
  const {i,nav,save}=this.g
  const h:WorkHost={i,nav,db:save.profile,note:(s,n)=>this.g.notify(s,n)}
  switch(t.kind){
   case 'race':return new Race(h,t)
   case 'taxi':case 'courier':return new Dispatch(h,t)
   case 'cab':return new NightCab(h,t)
   case 'drift':return new Drift(h,t)
   case 'bus':return new Bus(h,t)
   case 'bike':return new Flyover(h,t)
   case 'sea':return new Strait(h,t)
   case 'rescue':return new AirRescue(h,t)
   case 'heat':return new ChaseDrive(h,t,false)
   case 'yard':return new WestPort(h,t)
  }
 }
 network(group:Broadcast,r:GroupRace){
  const {i,nav,save}=this.g
  const h:WorkHost={i,nav,db:save.profile,note:(s,n)=>this.g.notify(s,n)}
  return this.board(()=>new LanRun(h,group,r))
 }
 start(ticket:Ticket){return this.board(()=>this.make(ticket))}
 private board(create:()=>Run){
  const {g}=this
  if(g.career.live)return '请先结束当前章节或追捕'
  if(g.room)return '离开室内后再出发'
  try{
   const run=create()
   if(!this.run)g.snapshot()
   this.leave(false)
   if(!g.enter(landing(run.start)))return '起点暂时被占用'
   this.settled=false
   this.run=run
   run.begin()
   g.i.sync()
   g.changes++
   return ''
  }catch(e){
   this.leave()
   return e instanceof Error?e.message:'该活动暂时无法进入'
  }
 }
 leave(street=true){
  const {g,run}=this
  if(!run)return
  run.release()
  this.run=undefined
  g.i.others.length=0
  if(street&&run.loan){
   const spot=g.i.recall()
   if(!spot.effect&&g.save.last){
    const h=g.save.last
    g.enter({point:h,yaw:h.yaw,y:h.y,mode:h.mode,model:h.model})
   }
  }
  g.index.tick(g.i.p)
  g.warp++;g.changes++
 }
 key(key:string){
  const r=this.run
  if(!r)return false
  const action:Record<string,string>={E:'use',J:'pulse',F:'toggle',R:'recall',X:'crouch'}
  if(Object.hasOwn(action,key)&&r.act(action[key])){
   if(key==='R'||key==='F'){this.g.warp++;this.g.planted.reset()}
   return true
  }
  return false
 }
 step(dt:number,a:Parameters<Run['step']>[1]){
  const r=this.run
  if(!r)return
  if(!this.interrupt)r.step(dt,a)
  if(this.result&&!this.settled){
   this.settled=true
   this.g.log.check()
   this.g.changes++
  }
 }

 panel(){
  const {run:r,g}=this
  const db=g.save.profile
  if(!r)return {title:'城市活动',latin:'SINGAPORE   /   ON DUTY',rows:assignments(db).map(q=>q.line),tip:'上下浏览    Enter  前往起点',action:'出发'}
  if(r instanceof NightCab&&r.trip.choosing){
   const f=r.trip.fare
   return {title:f.name,latin:f.tag,detail:f.opening,rows:[
    row(f.direct,'直达',f.finish.name,'straight'),row(f.detour,'绕路',f.extra.name+' → '+f.finish.name,'detour'),row('结束行程','','','leave')]}
  }
  const f=r.report
  const rows:Line[]=[]
  if(!f)rows.push(row('继续活动','Y',r.status().label,'play'))
  if(r instanceof NightCab&&r.receipt){
   const h=r.receipt
   rows.push(row('查看车票','★ '+(h.rating/10).toFixed(1),'车费 S$ '+h.base+'   /   小费 S$ '+h.tip+'   /   '+displayTime(h.seconds),'receipt'))
  }
  if(r instanceof LanRun)rows.push(row(f?'返回街头':'退出比赛','','','leave'))
  else rows.push(row('从头再来','','','retry'),row('选择其他活动','','','list'),row(f?'回到街上':'结束活动','','','leave'))
  return {title:f?.text||r.name,latin:f?(f.record?'PERSONAL BEST':f.win?'COMPLETE':'RETRY'):'IN PROGRESS   /   '+displayTime(r.elapsed),
   detail:f?(f.copy+'    收入 S$ '+f.pay+'    余额 S$ '+db.money):r.status().detail,rows}
 }
 choose(id:string,index:number){
  const r=this.run
  if(id==='take'){
   const next=assignments(this.g.save.profile)[index]
   return next?this.start(next.ticket):'找不到这项活动'
  }
  if(!r)return ''
  if(id==='leave'||id==='list')this.leave()
  if(id==='retry')return this.start(r.ticket)
  if((id==='straight'||id==='detour')&&r instanceof NightCab&&!r.choose(id==='straight'?0:1))return '乘客还没有上车'
  return ''
 }
}
