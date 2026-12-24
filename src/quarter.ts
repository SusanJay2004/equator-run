import {cos,sin,abs,clamp,max,min,offset,smooth} from './math'
import {bikeModel,cars,Motor as Driver,modelsForSale,paint} from './motion'
import {validFinish} from './finish'
import type {Profile} from './save'
export const line=402.336
export const box=672
export const strips=[
 {name:'湾南大道',nameEn:'BAY SOUTH',other:'米娅',x:-233,z:465,yaw:Math.PI/2,hour:18.497,wet:.43,t:17},
 {name:'灯笼街',nameEn:'CHINATOWN',other:'阿杰',x:-520,z:379,yaw:0,hour:19.46,wet:.86,t:35},
 {name:'机场快线',nameEn:'CHANGI',other:'许澜',x:825,z:-86,yaw:0,hour:7.22,wet:.19,t:1}
] as const
export type VehicleOrder={model:number;finish:number;color:number;power:number}
export type RunEvent='tree'|'red'|'go'|'launch'|'fault'|'gear'|'perfect'|'limit'|'line'|'stop'|'done'
export type RunPhase='stage'|'tree'|'launch'|'pull'|'stop'|'brake'|'result'
export const rpmLow=.792,rpmHigh=.969
const pattern=[0,.254,.413,.579,.733,.889,1.082]
const target=100/3.6
export type Timing={a:number;b:number;va:number;vb:number;gear:number}
export type StripTape={track:number;order:VehicleOrder;release:number;shifts:number[];stop:number;time:number}
export const lane=3.67
export class DragCar{
 gear=1;release=-1;reaction=-1
 speed=0;distance=0;spin=0
 over=0;lock=0;flare=0;hundred=0;trap=0;time=0;delta=0
 perfect=0;late=0;early=0;red=false
 braking=false
 final=0
 readonly pace:number
 readonly thrust:number
 readonly decel:number
 constructor(readonly order:VehicleOrder,readonly track:number){
  const m=cars[order.model],bike=this.bike
  this.pace=m.limit*(1+order.power*(bike?.036:.044))
  const weight=bike?.88:order.model===3?.862:order.model===7?.539:order.model===5?.572:order.model===1?.62:.763
  this.thrust=m.power*weight*(1+order.power*(bike?.073:.088))
  this.decel=11.74+.94*m.grip-.97*strips[track].wet
 }
 get bike(){return this.order.model===bikeModel}
 get maxGear(){return this.gear===6}
 get ratio(){return this.speed/(pattern[this.gear]*this.pace)}
 get optimum(){return !this.maxGear&&this.lock<=0&&this.ratio>=rpmLow&&this.ratio<=rpmHigh}
 get predicted(){return this.distance+this.speed*this.speed/(2*this.decel)}
 get error(){return this.final?this.final-box:this.predicted-box}
 get score(){return this.time+(this.red?.68:0)}
 stage(at:number){
  if(this.release!==-1)return
  this.red=at<0
  this.reaction=max(0,at)
  this.release=this.red?.26:at
 }
 shift(automatic=false):RunEvent|undefined{
  if(this.maxGear||this.time||this.lock>0||this.ratio<.39)return
  const perfect=this.optimum&&!automatic,slow=automatic||this.ratio>rpmHigh
  this.lock=perfect?.066:slow?.24:.23+.45*clamp(rpmLow-this.ratio)
  if(perfect){this.perfect++;this.flare=.579}
  else if(slow)this.late++
  else this.early++
  this.gear++;this.over=0
  return perfect?'perfect':slow?'limit':'gear'
 }
 run(t:number,dt:number,ai:boolean){
  if(this.release<0||t<=this.release||this.final)return
  dt=min(dt,t-this.release)
  const prev=this.speed,s0=this.distance
  let event:RunEvent|undefined
  if(this.time>0){
   if(ai&&this.predicted>=box||this.predicted>box+39)this.braking=true
   this.speed=max(0,prev-(this.braking?this.decel:.483)*dt)
  }else{
   if(ai&&this.ratio>[.947,.981,.893,.989,.901,.971][this.gear-1])this.shift()
   if(this.over>=.49)event=this.shift(true)
   this.lock=max(0,this.lock-dt);this.flare=max(0,this.flare-dt)
   const s=prev/this.pace,cap=this.pace*pattern[this.gear]
   const launch=smooth(0,.61,t-this.release),traction=1-(this.red?.55:.152)*(1-launch)
   const torque=.75+.263*smooth(.284,.683,this.ratio)-.195*smooth(.91,1,this.ratio)
   const downshift=this.gear===1?.98:1-.068*(this.gear-1)
   const thrust=this.lock>0?.05:this.thrust*traction*torque*downshift
   const launchBoost=this.flare>0&&!this.lock?this.thrust*.319:0
   const resistance=.464+.008*prev+.652*this.thrust*s*s
   this.speed=clamp(prev+(thrust+launchBoost-resistance)*dt,0,min(cap,this.pace))
   if(!this.maxGear&&this.speed>=cap-.02)this.over+=dt
   this.spin=min(1,(1-launch)*.756+(this.flare>.38?.37:0))
  }
  const dx=dt*(prev+this.speed)*.5
  this.distance+=dx
  if(!this.hundred&&this.speed>=target)this.hundred=t-dt*(this.speed-target)/max(.00001,this.speed-prev)-this.release
  if(!this.time&&this.distance>=line){
   const part=clamp((line-s0)/dx)
   this.time=t-dt*(1-part)
   this.trap=3.6*(prev+(this.speed-prev)*part);this.flare=this.spin=0
   event='line'
  }
  if(this.braking&&!this.speed){this.final=this.distance;this.spin=0;this.gear=1;this.lock=0}
  return event
 }
 pose(p:Driver,stripe:number,t:number,dt:number,frame?:Timing){
  const seg=strips[this.track],s=frame?(stripe<0?frame.a:frame.b):this.distance
  const v=frame?(stripe<0?frame.va:frame.vb):this.speed
  const a=offset(seg,seg.yaw,s,stripe*lane)
  Object.assign(p,this.order)
  p.x=a.x;p.z=a.z;p.y=0;p.yaw=seg.yaw
  p.vx=v*sin(seg.yaw);p.vz=-v*cos(seg.yaw);p.speed=v
  p.wheel=frame?s/.35:p.wheel+dt*(v+this.spin*11)/.35;p.frontWheel=s/.323
  p.gear=frame?.gear??this.gear
  const rev=this.release<0?.34+.191*sin(t*8.9)+.12*sin(t*21.1):this.ratio
  p.rpm=clamp(rev-.11*Number(this.lock>0)-.105*sin(t*68)*Number(this.over>0),.141,1)
  p.roll=0;p.pitch=frame?.006:this.braking?-.057*clamp(v/11):this.time?0:.038*clamp(v/7)*clamp(1.23-v/56)
  p.skid=frame?0:this.braking?.69*clamp(v/4):this.spin
  p.wheelie=p.bike&&!frame?smooth(4,9,v)*smooth(26,17,v)*.219:0
  p.boosting=!frame&&this.flare>.358&&!this.time
 }
}
export class Quarter{
 readonly a:DragCar
 readonly b:DragCar
 clock=0;t=-4
 phase:RunPhase='stage'
 tree=0;view=0;paused=false
 finishAt=0
 best=0;record=false;prize=0
 readonly film:Timing[]=[]
 note='';until=0
 private interval=0
 private epoch=0;private ticks=0
 private frame=0;private changes:number[]=[];private stop=0
 private gap=.66
 constructor(readonly order:VehicleOrder,readonly track:number,readonly emit:(e:RunEvent)=>void=()=>{},readonly tape?:StripTape){
  this.a=new DragCar(order,track)
  this.b=new DragCar(tape?.order??{...order,finish:[1562,1357,1839][track],color:order.color===3?4:3},track)
 }
 get opponent(){return this.tape?'同学':strips[this.track].other}
 get invite(){
  if(this.a.red||!this.completed)return ''
  const {model,power,color,finish}=this.order
  return '#dash=1.'+[this.track,model,power,color,finish,Math.round(this.a.release*180),this.stop,...this.changes].map(k=>k.toString(36)).join('.')
 }
 get win(){return !!this.b.time&&!!this.a.time&&this.a.score<=this.b.score}
 get inBox(){return !!this.a.final&&abs(this.a.error)<=10}
 get completed(){return this.phase==='result'}
 get gold(){return this.completed&&!this.a.red&&this.win&&this.inBox}
 get key(){return this.track*10+this.order.model}
 private settled=false
 settle(profile:Profile){
  if(this.settled||!this.completed)return false
  this.settled=true
  const i=this.key,ms=Math.round(this.a.score*1000)
  this.best=profile.stripTimes[i]
  if(!this.a.red&&(!this.best||ms<this.best)){
   profile.stripTimes[i]=this.best=ms;this.record=true
  }
  if(this.gold&&!profile.stripGold.includes(i)){
   this.prize=profile.stripGold.some(k=>k%10===this.order.model)?80:280
   profile.stripGold.push(i);profile.money+=this.prize
  }
  return this.record||this.prize>0
 }
 get cue(){
  if(this.phase==='stage')return '预备'
  if(this.phase==='tree')return this.a.red?'抢跑':'等绿灯'
  if(this.phase==='launch')return '发车'
  if(this.phase==='pull')return this.a.maxGear?'全速':this.a.optimum?'升挡':this.a.over>0?'升挡！':'加速'
  if(this.phase==='stop')return this.a.error< -10?'滑行':'制动'
  if(this.phase==='brake')return '减速中'
  return '再来一场'
 }
 private signal(label:string,duration=.79){
  this.note=label;this.until=this.clock+duration
 }
 private change(e:RunEvent){
  if(e==='perfect')this.signal('完美升挡  +  推力')
  if(e==='limit')this.signal(this.a.over?'已到红线':'升挡偏晚')
  if(e==='gear')this.signal('升挡偏早')
  this.emit(e)
 }
 click(seed=Math.random()){
  if(this.completed||this.paused)return
  const a=this.a
  if(this.phase==='stage'){
   this.phase='tree';this.gap=.4+.73*seed
   this.frame=-Math.round(180*(1.83+this.gap));this.t=this.frame/180;this.tree=1;this.emit('tree')
  }else if(this.phase==='tree'){
   if(!a.red){a.stage(this.t);this.emit('fault');this.signal('抢跑   +0.680 s',2.21)}
  }else if(this.phase==='launch')this.release()
  else if(this.phase==='pull'){
   const e=a.shift()
   if(e){this.changes.push(this.frame);this.change(e)}
  }else if(this.phase==='stop'){
   this.stop=this.frame;a.braking=true;this.phase='brake';this.emit('stop')
  }
 }
 private release(){
  this.phase='pull'
  if(!this.a.red){
   this.a.stage(this.t);this.emit('launch')
   this.signal('起步   '+this.a.reaction.toFixed(3)+' s')
  }
 }
 update(delta:number){
  if(this.paused)return
  this.interval+=clamp(delta,0,.2)
  while(this.interval>=1/180){
   this.interval-=1/180;this.step(1/180)
  }
 }
 private step(dt:number){
  this.clock+=dt
  if(this.phase==='stage'||this.completed)return
  if(this.tape&&this.frame>=0)dispatch(this.b,this.tape,this.frame)
  this.t=++this.frame/180
  if(this.phase==='tree'){
   if(this.t>=0){
    this.tree=4;this.phase='launch';this.emit('go')
    if(this.a.red)this.release()
   }else if(this.tree<3&&this.t+this.gap>=-(3-this.tree)*.61){
    this.tree++;this.emit('tree')
   }
  }
  const a=this.a,b=this.b
  if(this.phase==='launch'&&this.t>=2.22)this.release()
  if(!this.tape&&this.t>=[.346,.31,.273][this.track]&&b.release===-1)b.stage(this.t)
  const e=a.run(this.t,dt,false);b.run(this.t,dt,!this.tape)
  if(e==='line'){this.phase='stop';this.note='';this.emit('line')}
  else if(e)this.change(e)
  // Use an integer stride from the first green sample in the 180 Hz solver.
  if(this.t>=0&&this.ticks++%3===0){
   if(!this.film.length)this.epoch=this.t
   this.film.push({a:a.distance,b:b.distance,va:a.speed,vb:b.speed,gear:a.gear})
  }
  if(this.phase==='stop'&&a.braking)this.phase='brake'
  if(a.final&&b.time){
   this.finishAt=this.clock;this.phase='result';this.emit('done')
  }
 }
 replay(freeze=false){
  if(!this.completed)return
  const t=this.a.time+(freeze?0:((this.clock-this.finishAt)%6-3)*.19)
  const point=clamp(60*(t-this.epoch),0,this.film.length-1)
  const first=Math.floor(point)
  const p=this.film[first],q=this.film[first+1]
  if(!q)return p
  const u=point-first
  return {a:p.a+(q.a-p.a)*u,b:p.b+(q.b-p.b)*u,va:p.va+(q.va-p.va)*u,vb:p.vb+(q.vb-p.vb)*u,gear:p.gear}
 }
}

function dispatch(car:DragCar,tape:StripTape,tick:number){
 if(tape.release===tick)car.stage(tick/180)
 if(tape.shifts.includes(tick)&&!car.shift())return false
 if(tape.stop&&tape.stop===tick){
  if(!car.time||car.braking)return false
  car.braking=true
 }
 return true
}
// An invitation contains only the setup and input ticks. The reader runs
// the same vehicle model to derive the time instead of trusting a score.
export function readDash(hash:string):StripTape|undefined{
 if(hash.length>65||!/^#dash=1(?:\.(?:0|[1-9a-z][\da-z]{0,2})){7,12}$/.test(hash))return
 const [track,model,power,color,finish,release,stop,...shifts]=hash.slice(8).split('.').map(n=>Number.parseInt(n,36))
 if(!strips[track]||!modelsForSale.includes(model)||power>3||!paint[color]||!validFinish(finish)||model===bikeModel&&finish)return
 if(release>400||stop>7800||shifts.some((k,i)=>k<=(i?shifts[i-1]:release)||k>7800))return
 const order={model,power,color,finish},tape={track,order,release,stop,shifts,time:0}
 const car=new DragCar(order,track)
 for(let i=0;i<=8100;i++){
  if(!dispatch(car,tape,i))return
  car.run((i+1)/180,1/180,false)
  if(car.final){
   if(stop>i||shifts.some(k=>k>i))return
   return {...tape,time:car.time}
  }
 }
}
