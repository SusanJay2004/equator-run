import {dist,dist2} from '../../math'
import {cars} from '../../motion'
import {Infiltration,copyTime,exhibitsText,exhibits,finalLeg,scanAction,scanRadius,yardLimit} from '../../harbor'
import {containers,eastGate,exhibitsAt,gateLane,yardDoor,yardPoint,berthPoint} from '../tuasPlan'
import {displayTime} from './career'
import {stop} from './courses'
import {Patrol} from './patrol'
import {Run,type Ticket,type WorkHost} from './run'

const relays=[
 stop([-25840,4059.74,-90,.11],'穿过干扰门 1','Tuas F2 Avenue','car',23),
 stop([-26408.93,3730.13,-4,.11],'穿过干扰门 2','Tuas Port Boulevard','car',23)
]
const drop=stop([-26408.04,2658,0,.11],'交还母带','Tuas Port Boulevard','car',19)
const exit=stop([eastGate.x,eastGate.z,0,eastGate.y],'回到东门','East Gate','foot',6.2)
const road=stop([eastGate.x,4071.6,0,.08],'向北驶出货场','Tuas F2 Avenue','car',22)
export class WestPort extends Run{
 name='西港暗线'
 start=stop([yardDoor.x,yardDoor.z,-90,yardDoor.y],'西港暗线','Tuas Port','foot')
 yard=new Infiltration({buildings:containers})
 watch:Patrol
 private nextLeg=0
 private car=0
 private reachedStreet=false
 get moving(){return this.gate>=finalLeg}
 get hidden(){return !this.yard.alarms}
 get contact(){
  const {p}=this
  return {...yardPoint(p),air:p.air,mode:p.mode,speed:p.speed,crouch:p.crouch}
 }
 constructor(h:WorkHost,t:Ticket){
  super(h,t)
  this.limit=yardLimit
  this.watch=new Patrol(h.i,gateLane)
  this.stops=[
   ...exhibitsAt.map(({x,z},i)=>({...stop([x,z,0,.059],exhibitsText[i],'Tuas Port','foot',scanRadius),direct:true,walk:()=>this.route()})),
   {...exit,direct:true,walk:()=>this.route()},{...road,direct:true},...relays,drop]
 }
 begin(){
  super.begin()
  const db=this.db
  this.car=db.model
  this.i.parked.push({...eastGate,mode:'car',id:7823,model:this.car,color:db.colors[this.car]??cars[this.car].color,
   finish:db.finishes[this.car],power:db.tune[this.car]||0,boost:100,durability:100})
  this.h.note('进入货场　·　避开巡逻机的扫描扇面')
 }
 route(){
  if(this.moving)return []
  const target=exhibits[this.gate]??yardPoint(eastGate)
  return this.yard.route(this.contact,target).map(berthPoint)
 }
 act(cmd:string){
  const y=this.yard
  if(cmd==='crouch'&&!this.moving){
   if(!this.p.air)this.p.crouch=!this.p.crouch
   return true
  }
  if(cmd==='pulse'){
   if(this.moving){
    this.h.note(this.watch.pulse()?'已放出残影':this.watch.heat?'残影充能　·　'+Math.ceil(this.watch.recharge)+' s':'追踪已解除')
   }else{
    const n=y.pulse(this.contact)
    this.h.note(n<0?'脉冲充能　·　'+Math.ceil(y.cooldown)+' s':'脉冲已释放　·　干扰 '+n+' 架巡逻机')
   }
   return true
  }
  if(cmd!=='use'&&cmd!=='toggle')return false
  if(this.moving){this.h.note(this.goal.title);return true}
  if(this.gate<exhibits.length){
   if(!y.begin(this.gate,this.contact)&&!y.copying)this.h.note(this.goal.title+'　·　靠近金色光柱按 E')
   return true
  }
  if(!this.close||this.p.air){this.h.note('先靠近东门的车');return true}
  if(!this.i.visit({point:eastGate,mode:'car',yaw:0,model:this.car,y:eastGate.y})){
   this.h.note('东门暂时堵塞，请稍后再试')
   return true
  }
  this.i.populate()
  this.next()
  this.watch.start(this.hidden?1:Math.min(4,2+y.alarms))
  this.h.note('向北开到路口左转　·　甩掉追兵或穿过干扰门',3.1)
  return true
 }
 private drive(dt:number){
  const w=this.watch,y=this.yard
  const v=w.update(dt)
  this.cars=w.cars;this.markers=w.trackers
  if(v==='caught'){this.finish({win:false,text:'被巡逻队截停',copy:'母带未送达',pay:0});return}
  if(this.p.z<4083||Math.abs(this.p.x-eastGate.x)>64)this.reachedStreet=true
  if(v==='escaped')this.db.escapes++
  y.waveAge=Math.min(1,y.waveAge+dt*1.37)
  const relay=relays[y.tuned]
  if(w.heat&&relay&&dist2(relay,this.p)<23**2){
   y.tuned++;y.wave=yardPoint(this.p);y.waveAge=0
   if(this.hidden||y.tuned>=2){
    w.clear();this.db.escapes++
    this.h.note('追踪已切断　·　交还母带')
   }else{
    const pressure=Math.max(1,w.heat-2)
    w.clear();w.start(pressure)
    this.h.note('第一道干扰门已启动　·　路口右转向北')
   }
  }
  const k=!this.reachedStreet?0:!w.heat?3:y.tuned+1
  if(k!==this.nextLeg){
   this.nextLeg=k;this.gate=finalLeg+k
   this.h.nav.set(this.goal)
  }
  if(w.heat||dist(this.p,drop)>=drop.radius)return
  const db=this.db,record=!db.yardBest||db.yardBest>this.elapsed
  db.vaults++
  if(this.hidden)db.quiet++
  if(record)db.yardBest=this.elapsed
  const pay=2200+(this.hidden?1200:0)+Math.round(Math.max(0,this.limit-this.elapsed)*3)
  this.finish({win:true,record,text:'母带已交接',pay,copy:displayTime(this.elapsed)+'　·　'+(this.hidden?'零警报 +S$ 1,200':'警报 '+y.alarms+' 次')})
 }
 tick(dt:number){
  if(this.elapsed>=this.limit){this.finish({win:false,pay:0,text:'货船已经离港',copy:'错过了交接时间'});return}
  if(this.moving){this.drive(dt);return}
  const y=this.yard,result=y.update(dt,this.elapsed,this.gate,this.contact)
  if(result==='alert')this.h.note('警报 '+y.alarms+'　·　巡逻加快，撤离时会有更多追兵')
  else if(result==='cancel')this.h.note('离开了取证范围　·　回到标记旁按 E 重试')
  else if(result==='take'){
   this.h.note(scanAction[this.gate]+'　·　'+(this.gate<2?exhibitsText[this.gate+1]:'回到东门上车'))
   this.next()
  }
  this.markers=y.guards.map((g,i)=>({...berthPoint(g),id:'scanner'+i,title:'巡逻机',
   fan:g.stun?undefined:()=>y.fan(g,35).map(berthPoint),color:g.stun?'#95e8e1':'#ff725e'}))
 }
 status(){
  const y=this.yard,w=this.watch,header=this.title,markers=this.markers
  if(this.moving){
   const label=this.goal.title,detail=this.gate===finalLeg?'沿通道向北，驶出后左转':w.heat?
    (w.losing?'失去视线　·　'+(w.goal-w.hide).toFixed(1)+' s':'穿过干扰门或甩掉追兵　·　J 残影'):'前往大士港林荫道交接'
   return {header,heat:w.heat,markers,label,detail,meter:w.lock>.21?w.lock/4.3:w.heat?w.hide/w.goal:undefined}
  }
  const done=this.gate===3
  const label=y.copying?scanAction[this.gate]:done?'回到东门　·　靠近车按 F':this.goal.title
  const detail=(this.p.crouch?'X 起身':'X 蹲行')+'　·　'+(y.cooldown?'脉冲 '+Math.ceil(y.cooldown)+' s':'J 脉冲')+'　·　'+(y.spotted?'正在暴露':'警报 '+y.alarms)
  const prompt=y.copying?'保持在光柱附近':this.close?done?'上车':scanAction[this.gate]:''
  return {header,markers,label,detail,prompt,meter:y.copying?y.copy/copyTime:y.exposure}
 }
 release(){this.watch.clear();super.release()}
}
