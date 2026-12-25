import type {Session} from './main'
import {escape,el,toast} from './dom'
import {button,drawer,entry,fold,money,primary,slim,sub} from './ui'
import {LanRun} from '../life/lanRun'
import {Race} from '../life/race'
import {Bus,Dispatch,Drift} from '../life/service'
import {fareSites,NightCab} from '../life/nightCab'
import {FareView} from '../life/fareView'
import {cabBook} from '../../cab'
import {fareCell} from '../../fares'
import {Flyover} from '../life/flyover'
import {ParkwayView} from '../life/parkwayView'
import {AirRescue,Strait} from '../life/strait'
import {HoistView,RegattaView} from '../life/marineView'
import {WestPort} from '../life/yard'
import {YardView} from '../life/yardView'
import {ChaseDrive} from '../life/chaseDrive'
import {Run,type Ticket,type WorkHost,type Activity} from '../life/run'
import {calendar,circuit} from '../life/courses'
import {displayTime} from '../life/career'
import {echoURL,isEcho,parseEcho,type Echo} from '../life/echo'
import {signature} from '../../timecard'
import {nightFiles} from '../../chase'
import {cars} from '../../motion'

const face=(j:number)=>'<span class="taxi-face" style="background-position:'+fareCell(j)+'"></span>'
const eventTable=[
 ['taxi','car','夜班德士','停车接送乘客，平稳驾驶赚取小费。','按里程结算'],
 ['courier','timer','热食速递','在 135 秒内完成两单配送。','2 分 15 秒'],
 ['drift','race','横滑俱乐部','打方向的同时拉手刹，接连滑过弯道。','90 秒   ·   目标 1,500'],
 ['bus','car','36 路当班','乌节站到新达城会展中心。左侧停稳后按互动开门。','市区段   ·   8 站']
] as const
const cmd=(kind:Activity,id=0)=>'event|'+kind+'|'+id
const line=(label:string,text:string)=>'<div class="line-key opposite"><span>'+escape(label)+'</span><b>'+escape(text)+'</b></div>'
const stamp=(seconds:number)=>seconds?displayTime(seconds):'—'
const textBox=(name:string,label:string,value='',length=20000)=>'<input id="'+name+'" type="text" spellcheck="false" class="personal" autocomplete="off" placeholder="'+label+'" aria-label="'+label+'" maxlength="'+length+'" value="'+escape(value)+'">'
export class Agenda{
 private page='all'
 private id=0
 private code=''
 private invitation?:Echo
 run?:Run
 constructor(private a:Session){}
 get active(){return !!this.run}
 get racing(){return !!this.run&&!this.run.report}
 get db(){return this.a.db}
 private create(ticket:Ticket){
  const {i,nav,db}=this.a,h:WorkHost={i,nav,db,note:(s,t)=>this.a.hud.note(s,t)}
  switch(ticket.kind){
   case 'yard':return new WestPort(h,ticket)
   case 'cab':return new NightCab(h,ticket)
   case 'race':return new Race(h,ticket)
   case 'bike':return new Flyover(h,ticket)
   case 'sea':return new Strait(h,ticket)
   case 'rescue':return new AirRescue(h,ticket)
   case 'bus':return new Bus(h,ticket)
   case 'taxi':case 'courier':return new Dispatch(h,ticket)
   case 'drift':return new Drift(h,ticket)
   case 'heat':return new ChaseDrive(h,ticket,!this.a.title&&!this.active&&this.a.point.mode==='car')
  }
 }
 private setPage(page:string,id=0){
  this.page=page;this.id=id
  if(this.a.panel!=='jobs')this.a.show('jobs')
  else this.paint()
 }
 open(){
  if(this.run instanceof LanRun&&!this.run.report){this.a.show('online');return}
  this.setPage(this.run instanceof NightCab&&this.run.trip.choosing?'choice':this.run?.report?'result':this.run?'current':'all')
 }
 private accept(code:string){
  const e=parseEcho(code,id=>circuit(this.a.i,id)?.points)
  if(!e)return false
  this.invitation=e
  this.setPage('letter')
  return true
 }
 hash(){
  const hash=location.hash
  const m=/^#(race|taxi|bus|drift|courier|chase|cab|yard)(?:=(\d+))?$/.exec(hash)
  if(hash.startsWith('#lap=')){
   const code=hash.slice(5)
   if(!isEcho(code)||!this.accept(code))toast('赛道战书损坏或版本不符，请检查链接。')
  }else if(m){
   if(m[1]==='race')this.setPage('race',calendar[+m[2]]?+m[2]:0)
   else if(m[1]==='yard')this.start({kind:'yard',id:0})
   else if(m[1]==='cab'){
    if(+m[2]>0&&+m[2]<7)this.start({kind:'cab',id:+m[2]-1})
    else this.setPage('cab')
   }else if(m[1]==='chase')this.setPage('hunt')
   else this.setPage('all')
  }else return false
  if(location.protocol!=='file:')history.replaceState(null,'',location.pathname+location.search)
  return true
 }
 private paper(){
  const e=this.invitation!
  const c=calendar[e.track],stored=this.db.inbox.includes(e.code)
  drawer('来自 '+e.name+' 的战书','TIME TRIAL   /   2070',
   sub(c.name,c.en)+'<p>'+c.route+'</p>'+
   line('对手用时',displayTime(e.seconds))+line('同款座驾',cars[e.model].name)+
   line('动力等级',String(e.power+1))+
   '<p>对手的影像由记录的路线近似还原。影车不会与你相撞，挑战完毕会归还借车。</p>'+
   (stored?slim('desk|forget','从收件箱移除'):slim('desk|store','存入收件箱','save'))+
   sub('分段时间')+e.splits.map((s,j)=>line('检查点 '+(j+1),displayTime(s))).join(''),
   slim('desk|mail','收件箱')+primary('desk|try','挑战影车','race'))
 }
 private inbox(){
  drawer('计时战书','TIME TRIAL   /   INBOX',
   sub('比赛署名')+textBox('handle','你的昵称',this.db.callsign,24)+button('desk|name','保存昵称')+
   sub('导入战书')+textBox('lap-code','粘贴 2070 影车链接')+button('desk|read','查看挑战')+
   sub('收件箱',this.db.inbox.length+' / 6')+
   this.db.inbox.map((code,j)=>{
    const e=parseEcho(code)
    return e?entry('desk|in|'+j,'timer',calendar[e.track].name,e.name+'   ·   '+displayTime(e.seconds)):''
   }).join('')+
   sub('我的最佳影车')+calendar.map((c,j)=>this.db.reels[j]?entry('desk|copy|'+j,'copy',c.name,stamp(this.db.records[j])):'').join('')+
   '<p>分享链接包含比赛署名、车辆配置、时间和压缩后的路线。请使用昵称。</p>',
   slim('desk|all','所有活动'))
 }
 private async copy(code:string){
  if(!code)return
  const link=echoURL+code
  try{await navigator.clipboard.writeText(link);toast('已复制影车链接，包含比赛署名和路线');return}catch{}
  this.code=code
  this.setPage('copy')
  el<HTMLInputElement>('share-code').select()
 }
 private cabList(){
  const scores=this.db.cabs
  drawer('夜班来客','AFTER HOURS   /   '+cabBook(scores)+' 位乘客    ·    '+scores.filter(Boolean).length+' / 12 张车票',
   '<p>驶入左侧黄色车位，减速后按互动接客。平稳驾驶可以多赚小费。每位乘客都有两条路线。</p>'+
   fareSites.map((f,j)=>{
    const routes=f.tokens.map((title,k)=>{
     const best=scores[j*2+k]
     return '<span'+(best?' class="collected"':'')+'>'+(best?title+'    ★ '+(best/10).toFixed(1):(k?'绕路':'直达')+'   ·   未收录')+'</span>'
    }).join('')
    return '<button class="taxi-person" data-cmd="'+cmd('cab',j)+'">'+face(j)+'<div><small>'+f.name+'   /   '+f.profession+'</small><b>'+f.title+'</b>'+routes+'</div></button>'
   }).join(''),
   slim('desk|all','所有活动'))
 }
 private destination(r:NightCab){
  const a=r.trip,f=a.fare
  drawer(f.name,f.profession+'   /   '+f.tag,
   '<figure class="cab-story">'+face(a.n)+'<figcaption>'+f.opening+'</figcaption></figure>'+
   sub('怎么走')+entry('desk|route|0','compass',f.direct,f.finish.name)+
   entry('desk|route|1','map',f.detour,f.extra.name+'   →   '+f.finish.name),
   slim('desk|exit','结束行程'))
 }
 private ticket(r:NightCab){
  const rc=r.receipt
  if(!rc)return ''
  return '<div class="taxi-receipt">'+face(rc.n)+'<div>'+line(r.trip.fare.name,'★ '+(rc.rating/10).toFixed(1))+
   line('车程',displayTime(rc.seconds))+line('精准停靠',rc.aligned+' / '+rc.stops)+
   line('车费',money(rc.base))+line('小费',money(rc.tip))+
   (rc.first?line('首次收录',money(280)):'')+'</div></div>'
 }
 private releaseAfter(){
  const r=this.run
  if(!r)return
  this.release(true)
  this.a.close(true);this.a.save()
 }
 release(back=false){
  const r=this.run
  if(!r)return
  r.release()
  this.a.r.v.props?.dispose();this.a.r.v.props=undefined
  this.run=undefined
  this.a.i.others.length=0;this.a.r.v.guests.length=0
  if(back&&r.loan)this.a.i.recall()
 }
 paint(){
  const {db,run,page,id}=this
  const footer=slim('desk|all','所有活动')
  const back=slim('close','返回')
  const c=calendar[id]
  if(run instanceof LanRun&&run.report){
   const f=run.report
   drawer(f.text,run.name,'<p>'+escape(f.copy)+'</p>'+entry('online','globe','查看车队排名','本场成绩由房间记录'),primary('desk|exit','回到街上','play'))
   return
  }
  if(page==='cab'){this.cabList();return}
  if(page==='choice'&&run instanceof NightCab&&run.trip.choosing){this.destination(run);return}
  if(page==='copy'){
   drawer('复制影车链接','SHARE   /   TIME TRIAL',textBox('share-code','分享链接',echoURL+this.code)+'<p>复制完整链接给同学。链接含比赛署名和路线。</p>',slim('jobs','返回'))
   return
  }
  if(page==='letter'&&this.invitation){this.paper();return}
  if(page==='mail'){this.inbox();return}
  if(run&&page==='result'&&run.report){
   const f=run.report
   drawer(f.text,(f.record?'PERSONAL BEST   /   ':'')+run.name,
    '<p>'+escape(f.copy)+'</p>'+(run instanceof NightCab?this.ticket(run):'')+line('成绩',f.win?'完成':'未达标')+
    line('奖励','+'+money(f.pay))+line('余额',money(db.money))+
    (f.code?entry('desk|share','copy','复制影车战书','链接包含昵称和行驶路线'):'')+
    (run instanceof NightCab?entry('desk|cab','car','其他乘客'):'')+entry('desk|all','tab','更多活动'),
    slim('desk|exit','回到街上')+primary('desk|retry','再来一次','rewind'))
   return
  }
  if(run&&page==='current'){
   drawer(run.name,'IN PROGRESS   /   '+displayTime(run.elapsed),
    '<p>'+escape(run.status().label||run.name)+'</p>'+
    entry('desk|retry','rewind','从头重试')+entry('desk|exit','close','结束活动')+
    entry('desk|all','tab','选择其他活动'),back+primary('resume','继续','play'))
   return
  }
  if(page==='race'&&c){
   drawer(c.name,c.en+'   /   '+c.km.toFixed(2)+' km',
    '<p>'+c.route+'</p>'+line('目标',displayTime(c.par))+line('个人最佳',stamp(db.records[id]))+
    line('检查点',String(c.cuts.reduce((a,b)=>a+b,0)))+line('达标奖金',money(c.pay))+
    sub('发车')+'<p>依次通过发光的检查点，留意弯道前的刹车距离。两名车手会同场起跑。紫色影车会沿你的最佳路线回放。</p>'+
    (db.reels[id]?entry('desk|copy|'+id,'copy','分享个人最佳','复制战书链接'):''),
    footer+primary(cmd('race',id),'进入发车区','race'))
   return
  }
  if(page==='hunt'){
   drawer('蓝灯逃脱','NIGHT FILES',
    nightFiles.map((item,j)=>entry(cmd('heat',j),'star',item.title,item.brief)).join('')+
    '<p>J 放出残影。巡逻车失去视线时，右上角的星级会在倒计时后消失。</p>',footer)
   return
  }
  drawer('城市活动','SINGAPORE   /   2070',
   (run?entry('jobs','play',run.name,run.report?'查看成绩':'进行中'):'')+
   sub('公路赛')+
   calendar.map((x,j)=>entry('desk|race|'+j,'race',x.name,x.route)).join('')+
   entry('desk|mail','timer','计时战书',db.inbox.length+' 封挑战')+
   sub('街道')+
   entry('desk|cab','car','夜班来客','六位乘客   ·   '+db.cabs.filter(Boolean).length+' / 12 张车票')+
   eventTable.map(([id,icon,name,detail,reward])=>entry(cmd(id,id==='taxi'?db.taxi%3:id==='courier'?db.orders%3:0),icon,name,detail+'   ·   '+reward)).join('')+
   entry(cmd('yard'),'star','西港暗线','大士港 · 三件证物与追逐　·　'+(db.yardBest?'最快 '+stamp(db.yardBest):'4 分 30 秒'))+
   entry('desk|hunt','star','蓝灯逃脱','四份追逐档案')+
   entry(cmd('bike'),'race','飞跃东岸','33 道技巧门   ·   按住 X 做特技   ·   149 秒')+
   sub('海峡')+entry(cmd('sea'),'boat','逐浪海峡','丹戎海滩至西乐索   ·   19 道浮标门   ·   2 分 08 秒')+
   entry(cmd('rescue'),'heli','海上救援','东海岸空中接救   ·   2 艘救生筏   ·   3 分 12 秒'),back+primary('desk|race|0','金沙冲刺','race'))
 }
 handle(op:string,v:string,b:string){
  if(op==='jobs'){this.open();return true}
  if(op==='event'){
   this.start({kind:v as Activity,id:+b})
   return true
  }
  if(op!=='desk')return false
  const db=this.db,run=this.run
  if(v==='route'&&run instanceof NightCab){
   if(run.choose(b==='1'?1:0))this.a.close(true)
   return true
  }
  if(v==='read'){
   const raw=el<HTMLInputElement>('lap-code').value.trim()
   if(!this.accept(raw.split('#lap=').at(-1)!))toast('战书无效，请检查链接')
  }else if(v==='name'){
   const n=signature(el<HTMLInputElement>('handle').value)
   if(n){db.callsign=n;this.a.book.write();toast('已保存昵称');this.inbox()}
   else toast('请输入昵称')
  }else if(v==='store'||v==='forget'){
   const c=this.invitation?.code
   if(!c)return true
   db.inbox=db.inbox.filter(s=>s!==c)
   if(v==='store')db.inbox=[c,...db.inbox].slice(0,6)
   this.a.book.write();this.setPage('mail')
  }else if(v==='try'&&this.invitation)this.start({kind:'race',id:this.invitation.track,challenge:this.invitation})
  else if(v==='in')this.accept(db.inbox[+b])
  else if(v==='exit')this.releaseAfter()
  else if(v==='copy')void this.copy(db.reels[+b])
  else if(v==='share'&&run?.report?.code)void this.copy(run.report.code)
  else if(v==='retry'&&run)this.start(run.ticket)
  else this.setPage(v,+b||0)
  return true
 }
 start(t:Ticket){
  try{
   const run=this.create(t)
   if(run)void this.a.go({...run.start,title:run.name},false,undefined,run)
  }catch(e){toast(e instanceof Error?e.message:'无法进入这项活动')}
 }
 begin(r:Run){
  this.run=r
  r.begin();this.a.chapter()
  const v=this.a.r.v
  if(r instanceof NightCab)v.props=new FareView(v,r)
  if(r instanceof Flyover)v.props=new ParkwayView(v,r)
  if(r instanceof WestPort)v.props=new YardView(v,r)
  if(r instanceof Strait)v.props=new RegattaView(v,r)
  if(r instanceof AirRescue)v.props=new HoistView(v,r)
 }
 step(dt:number,k:Parameters<Run['step']>[1]){
  const r=this.run
  if(!r||r.report)return
  r.step(dt,k)
  if(r instanceof NightCab&&r.trip.choosing){this.setPage('choice');return}
  if(r.report){
   this.a.log.check();this.a.save();this.setPage('result')
  }
 }
 input(cmd:string){
  if(cmd==='pulse'&&!this.active){
   const p=this.a.career.patrol
   if(!p.heat)return false
   this.a.hud.note(p.pulse()?'已放出残影':'残影充能   ·   '+Math.ceil(p.recharge)+' s')
   return true
  }
  if(!this.run||this.a.panel||!this.a.playing)return false
  const r=this.run
  if(r.act(cmd))return true
  if(r instanceof LanRun&&cmd==='recall'){this.a.show('online');return true}
  if(cmd==='recall'){fold('从头重试？','将重新开始本次活动。','重试','desk|retry');return true}
  if(cmd==='garage'||cmd==='toggle'||cmd==='use'){this.open();return true}
  return false
 }
}
