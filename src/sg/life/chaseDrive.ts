import {dist} from '../../math'
import {nightFiles} from '../../chase'
import {Run,type Ticket,type WorkHost} from './run'
import {calendar,raceStart,stop} from './courses'
import {Patrol} from './patrol'
import {displayTime} from './career'
import {landing} from '../places'
import {cars} from '../../motion'
import {avatarPaint} from '../island'

const box=stop([-466,-5342,90,3.83],'去蓝箱旁取钥匙','','foot',4.23)
const loaners=[
 {...stop([-410.02,-5338.06,89,4.1],'兰影跑车','','foot',6.21),model:3},
 {...stop([-523.98,-5337.43,91,3.77],'纸鸢摩托','','foot',6.21),model:9}
]
export class ChaseDrive extends Run{
 start
 name
 record=0
 activity
 private watch:Patrol
 private selected=0
 private used=0
 private waitFor=0
 private escaped=false
 private clean=0
 private engaged=0
 private key=false
 constructor(h:WorkHost,t:Ticket,here:boolean){
  super(h,t)
  this.watch=new Patrol(h.i)
  const id=t.id,file=this.activity=nightFiles[id]
  this.name=file.title;this.limit=file.limit
  this.start=id===2?raceStart(1):id===1?stop([-500,-5342,90,3.73],file.title,file.subtitle,'foot'):
   id===0&&here&&this.p.mode==='car'?{...raceStart(0),...this.p.pose()}:raceStart(0)
  this.start.title=file.title;this.start.en=file.subtitle
  if(id===2){
   this.stops=calendar[1].access.slice(1,5).map((v,j)=>stop(v,'信标 '+(j+1)+' / 4  ·  靠'+(j%2?'右':'左'),'','car',15.5))
   this.record=3
  }
  if(id===1){this.stops=[{...box,direct:true},{...loaners[0],direct:true}];this.record=1}
  if(id===3)this.record=4
 }
 begin(){
  super.begin()
  this.escaped=this.ticket.id===0
  if(this.ticket.id===1){
   for(const [j,u] of loaners.entries()){
    this.i.parked.push({x:u.x,y:u.y!,z:u.z,yaw:u.yaw!,mode:'car',id:7511+j,
     model:u.model,color:cars[u.model].color,boost:100,durability:100,power:1,paintCode:avatarPaint(cars[u.model].color)})
   }
  }
  this.watch.start(this.activity.heat)
 }
 private get pickup(){return this.ticket.id===1&&!this.escaped}
 private get near(){return loaners.findIndex(k=>dist(k,this.p)<k.radius)}
 act(op:string){
  if(op==='pulse'){
   if(this.watch.pulse()){
    this.used++;this.h.note('已放出残影')
   }else this.h.note('残影充能   ·   '+Math.ceil(this.watch.recharge)+' s')
   return true
  }
  if(op!=='use'&&op!=='toggle')return false
  if(this.pickup){
   if(!this.key){
    if(this.close){this.key=true;this.gate=1;this.h.nav.set(this.goal);this.h.note('已拿到钥匙   ·   再次互动切换目标')}
    return true
   }
   const j=this.near
   if(j>=0){
    if(!this.i.visit({...landing(loaners[j]),mode:'car'}))return true
    this.i.populate();this.escaped=this.loan=true;this.gate=2;this.h.nav.set();this.record=1+j
    this.watch.clear();this.watch.start(this.activity.heat)
   }else{
    this.selected=1-this.selected
    this.stops[1]={...loaners[this.selected],direct:true}
    this.h.nav.set(this.goal)
   }
   return true
  }
  if(op==='use'&&!this.escaped&&this.ticket.id===3){
   if(this.waitFor>0){this.h.note('引诱冷却   ·   '+Math.ceil(this.waitFor)+' s');return true}
   this.watch.signal();this.waitFor=5.4
   this.h.note('已广播位置')
   return true
  }
  return false
 }
 tick(dt:number){
  const p=this.p,w=this.watch,id=this.ticket.id
  this.waitFor=Math.max(0,this.waitFor-dt)
  if(this.limit&&this.elapsed>this.limit){this.finish({win:false,text:'时间到了',copy:this.activity.tag,pay:0});return}
  if(id===2&&!this.escaped&&this.close){
   const g=this.goal,yaw=g.yaw!,side=(p.x-g.x)*Math.cos(yaw)+(p.z-g.z)*Math.sin(yaw)
   if((this.gate%2===0?-1:1)*side>.122&&p.kmh>=85){this.clean++;w.recharge=0;if(w.heat>1)w.heat--;this.h.note('精准过门   ·   残影就绪')}
   if(!this.next())this.escaped=true
  }
  if(id===3&&!this.escaped&&w.sight>0&&p.kmh>=40){
   this.engaged+=dt
   if(this.engaged>=18){this.escaped=true;w.recharge=0;this.h.note('伙伴已通过   ·   设法脱身')}
  }
  const result=w.update(dt,!this.escaped)
  this.cars=w.cars;this.markers=w.trackers
  if(result==='caught')this.finish({win:false,text:'被巡逻队截停',copy:this.activity.tag,pay:0})
  else if(result==='escaped'){
   const best=this.db.chaseBest[this.record],record=!best||best>this.elapsed
   if(record)this.db.chaseBest[this.record]=this.elapsed
   this.db.escapes++
   const pay=this.activity.pay+(id===0?0:350*Number(!this.used)+this.clean*140+(best?0:420))
   this.finish({win:true,pay,text:'摆脱追踪',copy:this.name+'   ·   '+displayTime(this.elapsed),record})
  }
 }
 status(){
  const t=this.ticket.id,w=this.watch
  const bait=t===3&&!this.escaped
  const label=this.escaped?'摆脱巡逻队':this.pickup?this.goal.title:bait?'引开追兵   '+this.engaged.toFixed(1)+' / 18 s':this.goal.title
  const detail=w.lock>.24?'正在被截停':this.escaped?w.losing?'失去视线   ·   '+(w.goal-w.hide).toFixed(1)+' s':'拉开距离   ·   J 放出残影':
   this.pickup?this.key?'到车门边互动':'靠近目标后按互动':bait?'保持可见  ·  40 km/h 以上':'85 km/h 以上   ·   J 放出残影'
  const prompt=this.pickup?this.key?this.near<0?'切换目标':'驾驶'+loaners[this.near].title:this.close?'拿备用钥匙':'':bait?'广播位置':''
  return {header:this.title,label,detail,meter:w.lock>.24?w.lock/4.3:this.escaped?w.hide/w.goal:bait?this.engaged/18:undefined,
   markers:this.markers,prompt,heat:w.heat,body:this.elapsed<6?this.activity.voice[1]:''}
 }
}
