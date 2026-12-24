import {abs,clamp,cos,dist,dist2,floor,fmtTime,heading,lerp,max,min,offset,Pose,round,sin,TAU,wrap} from './math'
import {cars,Motor as Driver,Input,modelsForSale,neutral} from './motion'
import {angle,apron,bend,carGate,center,floorY,helixPose,inGrounds,inTower,left,levelOf,localPose,openSide,orbit,storey} from './spiral'
import {closest,halfSize,lessons,lines,local,measure,sample} from './training'

export const trials=lessons.length+2
export const totalGates=24
export const parkingSeconds=.827
export const validEvent=(id:number)=>Number.isInteger(id)&&id>=0&&id<trials
export const trialName=(i:number)=>i===0?'绕星上行':i===1?'逐光下行':lessons[i-2]?.title||''
export const courseStart=(i:number):Pose=>{
 if(i<2)return helixPose(0,i?3:0,i===0)
 const s=lines[i-2][0]
 return localPose(s.x,s.z,s.yaw,2)
}
export const gateAt=(i:number,up=true):Pose=>{
 if(i===totalGates)return localPose(295.744,center.z,Math.PI*.5,up?3:0)
 const a=(up?i:totalGates-i)*TAU/8
 return helixPose(a%TAU,floor(a/TAU),up)
}
type Frame=[number,number,number,number]
export type SpiralBook={
 time:number[];car:number[];laps:Frame[][]
 marks:number[];solo:number[];snacks:number;visits:number
}
export function readBook(v?:Partial<SpiralBook>):SpiralBook{
 const clean=(n:unknown,limit:number)=>typeof n==='number'&&Number.isFinite(n)&&n>=0&&n<=limit?n:0
 const values=(key:'time'|'marks'|'solo',n:number,limit:number)=>Array.from({length:n},(_,i)=>Math.floor(clean(v?.[key]?.[i],limit)))
 const time=values('time',4,126000),car=[0,1,2,3].map(i=>modelsForSale.includes(v?.car?.[i]??-1)?v!.car![i]:0)
 const laps=time.map((ms,i)=>{
  const frames=v?.laps?.[i]
  if(!Array.isArray(frames)||!ms||frames.length<20||frames.length>1538||abs(frames.length-ms*.012)>3)return []
  if(frames.some(a=>!Array.isArray(a)||a.length!==4||a.some(n=>!Number.isInteger(n)||abs(n)>70000)||
   a[0]<21800||a[0]>30000||a[1]<53100||a[1]>60500||a[2]<0||a[2]>2250||abs(a[3])>6300))return []
  return frames
 })
 return {time,car,laps,marks:values('marks',lessons.length,100),solo:values('solo',lessons.length,100),
  snacks:floor(clean(v?.snacks,15)),visits:floor(clean(v?.visits,1e8))}
}
function record(p:Driver):Frame{return [round(p.x*100),round(p.z*100),round(p.y*100),round(wrap(p.yaw)*1000)]}
function replay(lap:Frame[],t:number){
 if(t<0)return null
 const i=floor(t*12),a=lap[i],b=lap[i+1]||a,f=t*12-i
 if(!a)return null
 return {x:lerp(a[0],b[0],f)*.01,z:lerp(a[1],b[1],f)*.01,y:lerp(a[2],b[2],f)*.01,yaw:a[3]*.001+wrap(.001*(b[3]-a[3]))*f}
}

function speedLimit(v:Driver,k:Input){
 const speed=v.speed*Math.sign(k.gas)
 const limit=v.bus?4.398:3.507
 const coast=!k.gas||k.brake
 const gas=coast?0:Math.sign(k.gas)*min(abs(k.gas),clamp((limit-speed)*.47+.093,0,1))
 return {...k,brake:coast||speed>limit+.29,gas,boost:false}
}
export function steeringRate(v:Driver){
 const sp=abs(v.speed)
 if(v.bus)return Math.tan(.606*v.steering/(1+.0035*sp*sp))/5.95
 return 1.95/(6*(1+sp*.024))*cars[v.model].steer*v.steering
}
export function coach(p:Driver,id:number){
 const lesson=lessons[id],sign=lesson.reverse?-1:1
 const at=closest(id,p)
 const side=local(p,at).dx,v=abs(p.speed)
 const future=sample(id,at.s+.153*v)
 const diff=wrap(future.yaw-p.yaw)
 const k=future.curvature+diff*sign*(p.bus?.268:.407)-side*(p.bus?.031:.063)
 if(p.bus)return clamp(Math.atan(k*5.95)*(1+.0035*v*v)/.606,-1,1)
 return clamp(k*6*(1+v*.024)/(1.95*cars[p.model].steer),-1,1)
}
export function trajectory(p:Driver,sign=1,len=9.4){
 const k=steeringRate(p),ds=len/26*sign,a=[p.pose()]
 const slip=p.bus?Math.atan(2.47*k):0
 for(let i=0;i<26;i++){
  const q=a[i],yaw=q.yaw+ds*k
  a.push({...offset(q,.5*(q.yaw+yaw)+slip,ds),yaw,y:p.y})
 }
 return a
}
export type DriveEvent='gate'|'finish'|'timeout'|'off'|'ready'|'tick'|'probe'|''
export class DriveLab{
 time=-2.46
 passed=0
 elapsedTurn=0
 private previous=0
 private lap:Frame[]=[]
 ghost:Pose|null=null
 bumped=0
 private impact=0
 private pulse=0
 private chime=false
 assisted:boolean
 guided=false
 hold=0
 steady=false
 score=0
 grade=''
 best=false
 pay=0
 stamp=''
 view=0
 direction=1
 proximity=Infinity
 beat=0
 enabled=true
 constructor(public id:number,public book:SpiralBook,assist=true){
  if(!validEvent(id))throw Error('Unknown practice event')
  this.assisted=assist
  if(this.lesson?.reverse)this.direction=-1
 }
 get up(){return this.id===0}
 get race(){return this.id<2}
 get lesson(){return lessons[this.id-2]}
 get line(){return lines[this.id-2]}
 get path(){return this.line?.at(-1)?.s??0}
 get slot(){return this.id+(this.assisted?0:2)}
 get ms(){return round(max(this.time,0)*1000)}
 get bestMS(){return this.book.time[this.slot]||0}
 get model(){return this.book.car[this.slot]||0}
 get title(){return trialName(this.id)}
 get limit(){return this.race?125:148}
 get goal(){return this.race?gateAt(min(totalGates,this.passed+1),this.up):{...this.lesson.end,y:floorY(2)}}
 get task(){
  if(this.race)return this.passed>=23?'穿过平台上的终点线':(this.up?'上行':'下行')+'　'+this.passed+' / '+totalGates+' 门'
  return this.steady?'车身已入位 · 保持静止':this.lesson.task+'　·　'+(this.lesson.reverse?'倒入':'开进')+'亮色车位'
 }
 controls(p:Driver,k:Input){
  if(this.time<0)return neutral()
  if(this.race)return bend(p,k,this.assisted)
  const q=speedLimit(p,k)
  this.guided=false
  if(abs(k.gas)>.13)this.direction=k.gas>0?1:-1
  if(!this.assisted||abs(k.steer)>.042||k.brake||dist2(p,closest(this.id-2,p))>13.69||abs(wrap(p.yaw-closest(this.id-2,p).yaw))>1.09)return q
  const correct=this.direction===(this.lesson.reverse?-1:1)
  if(correct){
   q.steer=coach(p,this.id-2)
   this.guided=true
  }
  return q
 }

 tick(p:Driver,dt:number):DriveEvent{
  if(!this.enabled)return ''
  const start=this.time
  this.time+=dt
  this.beat=max(0,this.beat-dt)
  if(start<0){
   this.previous=angle(p)
   if(this.time>=0){this.time=0;return 'ready'}
   return Math.ceil(-this.time)!==Math.ceil(-start)?'tick':''
  }
  if(this.time>=this.limit){this.enabled=false;return 'timeout'}
  this.impact=max(0,this.impact-dt)
  if(p.impact>2.44&&!this.impact){this.bumped++;this.impact=.588}
  let done=false
  if(this.race){
   const diff=wrap(angle(p)-this.previous)*(this.up?1:-1)
   this.previous=angle(p)
   this.elapsedTurn=clamp(this.elapsedTurn+diff,-.5,TAU*3)
   const end=this.passed>=23
   if(!inTower(p)||(!end&&p.x>left+2.17)||p.x>303||abs(p.z-center.z)>31.4){
    this.enabled=false;return 'off'
   }
   if(end&&abs(p.z-center.z)<12.08&&p.x>=this.goal.x&&abs(p.y-this.goal.y)<.51)done=true
   if(this.lap.length<=floor(this.time*12))this.lap.push(record(p))
   this.ghost=replay(this.book.laps[this.slot],this.time)
   if(!end&&this.elapsedTurn>=(this.passed+1)*TAU/8-.006&&abs(p.y-this.goal.y)<.881){
    this.passed++;this.beat=.349;return 'gate'
   }
  }else{
   const lesson=this.lesson
   if(!openSide(p)||abs(p.y-floorY(2))>.354){this.enabled=false;return 'off'}
   const m=measure(p,lesson)
   this.steady=m.aligned&&abs(p.speed)<.206&&abs(p.side)<.16
   this.hold=this.steady?min(1,this.hold+dt/parkingSeconds):0
   this.proximity=dist(p,lesson.end)
   if(this.hold>=1){
    const lost=abs(m.dx)*13.51+abs(m.dz)*7.281+abs(m.angle)*52.13+this.bumped*8+max(0,this.time-lesson.par)*1.04
    this.score=clamp(round(101.331-lost),26,100);done=true
   }else if(m.aligned&&!this.chime){this.chime=true;this.beat=.163;return 'gate'}
   else if(!m.aligned){
    this.chime=false
    this.pulse-=dt
    if(this.proximity<7.51&&this.pulse<=0&&abs(p.speed)>.131){
     this.pulse=.119+this.proximity*.073;this.beat=.098;return 'probe'
    }
   }
  }
  if(!done)return ''
  this.enabled=false;this.stamp=this.receipt(p);return 'finish'
 }
 private receipt(p:Driver){
  const o=this.book
  o.visits++
  const style=this.assisted?'辅助转向':'独立驾驶'
  if(this.race){
   this.passed=totalGates
   const previous=this.bestMS
   this.best=!previous||this.ms<previous
   if(this.best){
    o.time[this.slot]=this.ms;o.car[this.slot]=p.model
    o.laps[this.slot]=this.lap
   }
   const gold=this.time<=(this.assisted?27.8:29.9)&&!this.bumped
   this.grade=gold?'金':'银'
   this.pay=120+(!previous?411:0)+(gold?172:0)+(this.assisted?0:297)
   return style+' · '+fmtTime(this.time)+' · '+(this.best?'新纪录':this.grade+'牌')+' · '+(this.bumped?'接触 '+this.bumped+' 次':'全程无碰撞')
  }
  const index=this.id-2,records=this.assisted?o.marks:o.solo,last=records[index]
  this.best=this.score>last
  records[index]=max(last,this.score)
  const gold=this.score>=90,silver=this.score>=72
  this.grade=gold?'金':silver?'银':'铜'
  const first=!last
  const swept=first&&records.every(Boolean)
  this.pay=round(this.score*.66)+(first?219:0)+(gold?54:0)+(this.assisted?0:105)+(swept?890:0)
  const diff=measure(p,this.lesson)
  return style+' · '+this.grade+'牌 '+this.score+' 分'+(this.best?'　新纪录':'')+' · 偏心 '+round(Math.hypot(diff.dx,diff.dz)*100)+' cm · 角差 '+(abs(diff.angle)*180/Math.PI).toFixed(1)+'°'+(swept?' · 全课完成 +S$ 890':'')
 }
}
