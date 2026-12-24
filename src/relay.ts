import {abs,clamp,decay,lerp,max,min,Pose,round,sin,smooth} from './math'
import {services,trackHeight,Train} from './rail'
import type {Motor as Driver,Input} from './motion'

export const maintenanceY=trackHeight+3.925
export const relayStart:Pose={x:-844,z:services[2].z,y:maintenanceY,yaw:Math.PI/2}
export const handOff=35.5,lastJump=45.4,winch=66,finalPickup=72.5
export const targets=[18,-16,12,-19,18,6]
export const cargo=[0,1,3,4]
export const relayLabels=['车头 · 频谱芯片','车尾 · 密封录音','右侧并行快车','车尾 · 模拟母带','车头 · 解码器','中段 · 空中接应']
export const buttonVerbs=['截取','截取','飞跃','截取','截取','抓吊索']
export const beamTypes=['低位扫描','高位扫描','右侧扫描','左侧扫描']
export const dodge=['起跳','滑铲','向左','向右']
export const beamKeys=['Space','X','A','D']
export const sweepers=[
 {x:-673,type:0},{x:-607,type:1},{x:-414,type:2},{x:-330,type:0},{x:-263,type:1},
 {x:209,type:3},{x:303,type:0},{x:499,type:1},{x:567,type:0}
]
export const liftTime=4.69
export const pulses=[16.37,31.821,58.238]
const leapTime=1.04
const zA=services[2].z,zB=services[3].z
// The night run is an express on both tracks. These are positions along
// the guideway, independent of render speed, including the second train's
// run-in, parallel running and the first train dropping behind the second.
export function express(t:number,b=false):Train{
 const speed=22,u=clamp(t/5.5)
 const dist=2*(u*5.5)**2+speed*max(0,t-5.5)
 const lag=clamp(handOff-t,0,32),sep=clamp(t-lastJump,0,13)
 const x=-822+dist+(b?-.277*lag*lag:-.461*sep*sep)+(b?0:-11.986*max(0,t-lastJump-13))
 return {x,z:b?zB:zA,speed:speed*u+(b?.554*lag:-.922*sep),stop:-1,next:-1,last:-1,holding:0,door:0,eta:0,elapsed:t,service:services[2],run:b?1:0}
}
type Checkpoint={t:number;at:number;lateral:number;score:number;index:number;missed:number;alerts:number;evaded:number;focus:number;jam:number;done:number}
export type RelayCue='grab'|'leap'|'touchdown'|'rope'|'bump'|'avoid'|'jump'|'slide'|'back'|'finish'|'warning'
export class Relay{
 t=-2.9;at=-22;side=0;pace=0;face=1;vx=0
 jump=0;slide=0;shake=0;stun=0;snatch=0;step=0
 focus=6;focusing=false
 leap=0;lift=0
 index=0;score=0;missed=0;alerts=0;evaded=0
 view=0
 action=0;duck=0;hop=0
 failed=0;why='';retries=0
 flash='';flashTime=0
 jam=0;done=-1;wave=0
 danger=false;win=false
 private hit=0
 private startSide=0
 private startAt=0
 private check=this.snapshot()
 get second(){return this.index>=3}
 get phase(){return this.index<2?0:this.index===2?1:this.index<5?2:3}
 get target(){return targets[min(this.index,5)]}
 get dx(){return this.target-this.at}
 get close(){return abs(this.dx)<(this.index===2?3.25:2.44)}
 get opening(){return this.index===2?handOff:this.index===5?winch:0}
 get end(){return this.index<3?lastJump:finalPickup}
 get ready(){return this.close&&this.t>=this.opening&&this.t<=this.end&&this.eta>.93&&!this.leap&&!this.lift&&!this.stun&&!this.snatch&&!this.failed&&this.jump<.12}
 get leapArc(){return this.leap?sin(Math.PI*(this.leap/leapTime)):0}
 get raised(){return smooth(0,3.58,this.lift)}
 get boarding(){return smooth(3.35,4.52,this.lift)}
 get height(){return this.leapArc*1.38+4.11*this.jump*(1-this.jump)}
 get train(){return express(this.t,this.second)}
 get x(){return this.train.x+this.at}
 get z(){return this.train.z+this.side}
 get speed(){return this.train.speed+this.pace}
 get avoid(){return sweepers[this.hit]}
 get eta(){return this.avoid?(this.avoid.x-this.x)/max(12.8,this.speed):Infinity}
 get total(){return max(0,this.score+(this.win?1550+round(this.focus*72)+round((finalPickup-this.t+liftTime)*88):0)-this.retries*555)}
 get perfect(){return this.win&&!this.retries&&!this.missed}
 get rank(){return this.perfect?'S':this.total>=6800?'A':this.total>=4800?'B':'C'}
 get payout(){return 720+round(this.total*.176)}
 get brief(){return this.rank+' · '+this.total.toLocaleString('en-US')+' 分　避开 '+this.evaded+'/'+sweepers.length+' · 反制 '+this.jam+' · 回溯 '+this.retries+' 次'}
 get window(){return pulses.findIndex((q,i)=>i>this.done&&this.t>q-2.27&&this.t<=q+.283)}
 get offset(){return pulses[this.window]-this.t}
 get synced(){return this.window>=0&&abs(this.offset)<.283}
 counter(){
  const n=this.window
  if(n===-1||this.failed)return false
  const diff=abs(this.offset)
  this.done=n
  if(diff>=.283){this.say('反制过早，等信号重叠');return false}
  const pts=diff<.12?700:440
  this.jam++;this.wave=1.44;this.score+=pts;this.focus=min(6,this.focus+1.62)
  this.say((pts===700?'完美反制':'成功反制')+'　+'+pts)
  return true
 }
 get chopper():Pose{
  const t=this.t,approach=smooth(57.4,winch,t)
  return {x:express(t,true).x+6+.273+23*(1-approach),z:zB-1.137-2.74*(1-approach),
   y:maintenanceY+10.64+14*(1-approach)+.28*sin(t*2.77)+5.88*this.boarding,yaw:Math.PI*.5}
 }
 private snapshot():Checkpoint{
  return {t:this.t,at:this.at,lateral:this.side,score:this.score,index:this.index,missed:this.missed,alerts:this.alerts,evaded:this.evaded,focus:this.focus,jam:this.jam,done:this.done}
 }
 private save(){this.check=this.snapshot()}
 retry(){
  const c=this.check
  this.retries++;this.at=c.at;this.side=c.lateral;this.index=c.index
  this.jam=c.jam;this.done=c.done;this.wave=0
  this.score=c.score;this.missed=c.missed;this.alerts=c.alerts;this.evaded=c.evaded;this.t=c.t;this.focus=max(2,c.focus)
  this.hit=this.missed+this.evaded
  this.jump=this.slide=this.shake=this.stun=this.snatch=this.leap=this.lift=this.failed=0
  this.pace=this.step=this.vx=this.action=this.hop=this.duck=0;this.face=this.dx>=0?1:-1
  this.danger=this.focusing=this.win=false;this.why=''
  this.say('已回到检查点',1.66)
 }
 private say(message:string,t=1.15){this.flash=message;this.flashTime=t}
 private fail(message:string){this.failed=2.16;this.why=message}
 request(){this.action=.5}
 crouch(){this.duck=.193}
 takeoff(){this.hop=.188}
 place(p:Driver){
  const a=this.chopper,b=this.boarding,f=this.raised
  p.x=lerp(this.x,a.x,b);p.z=lerp(this.z,a.z,b*.67)
  p.y=maintenanceY+this.height+f*(a.y-maintenanceY-.867)+b*1.22
  p.yaw=Math.PI/2*this.face+this.leapArc*1.558
  p.step=this.step;p.air=!!(this.jump||this.lift||this.leap)
  p.duck=max(clamp(this.slide*8),clamp(this.snatch*4),this.stun*.83)
  p.crouch=!!this.slide;p.speed=abs(this.pace);p.vx=this.speed;p.vy=0;p.vz=this.vx
 }
 private engage():RelayCue{
  this.action=0;this.pace=0;this.face=1;this.vx=0
  this.jump=this.slide=this.hop=this.duck=0
  if(this.index===2){
   this.leap=.00001;this.startAt=this.at;this.startSide=this.side
   this.say('越过双轨',1.41)
   return 'leap'
  }else if(this.index===5){
   this.lift=.00001;this.startAt=this.at;this.startSide=this.side
   this.say('握紧，带你离开这里！',2.35)
   return 'rope'
  }
  this.index++;this.score+=850;this.snatch=.546
  this.say('已截取　+850')
  return 'grab'
 }
 private obstacle():RelayCue|undefined{
  const next=this.avoid
  if(!next)return
  if(next.x>this.x){
   if(this.eta<1.94&&!this.danger){this.danger=true;return 'warning'}
   return
  }
  this.hit++;this.danger=false
  const good=[this.height>.415,this.slide>.023&&this.height<.04,this.side<-.31,this.side>.31][next.type]
  if(good){
   this.evaded++;this.score+=310
   this.say('避开扫描　+310',.79)
   return 'avoid'
  }
  this.shake=.529;this.stun=.655;this.missed++;this.alerts++
  this.say('信号暴露 · '+this.alerts+' / 4',1.34)
  if(this.alerts>=4)this.fail('四次触发警报，信号被锁定')
  return 'bump'
 }
 private run(dt:number,k:Input):RelayCue|undefined{
  let cue:RelayCue|undefined
  this.snatch=max(0,this.snatch-dt);this.stun=max(0,this.stun-dt)
  this.shake=max(0,this.shake-dt);this.jump=max(0,this.jump-dt);this.slide=max(0,this.slide-dt)
  if(this.hop&&!this.jump&&!this.stun){this.hop=this.slide=this.snatch=0;this.jump=1;cue='jump'}
  if(this.duck&&!this.jump&&!this.stun){this.duck=this.snatch=0;this.slide=1.06;cue='slide'}
  this.hop=max(0,this.hop-dt);this.duck=max(0,this.duck-dt)
  const moving=!this.snatch&&!this.stun
  this.vx=decay(this.vx,moving?k.steer*4.85:0,17,dt)
  this.side=clamp(this.side+this.vx*dt,-1.028,1.028)
  let speed=moving?k.gas*7.52:0
  // Pull up at terminals even if a player presses forward continuously.
  // This keeps the small target operable with the on-screen buttons.
  if(this.close&&speed*this.dx>0)speed*=clamp(abs(this.dx)/1.08)
  if(abs(this.dx)<.075&&moving&&k.gas)speed=0
  this.pace=decay(this.pace,speed,this.close?20:12,dt)
  this.at=clamp(this.at+this.pace*dt,-25.46,25.46)
  if(abs(this.pace)>.16)this.face=this.pace>0?1:-1
  this.step+=dt*(abs(this.pace)*2.14+abs(this.vx)*.68)
  this.action=max(0,this.action-dt)
  return cue
 }
 update(p:Driver,k:Input,delta:number):RelayCue|undefined{
  const cue=this.advance(k,delta)
  this.place(p)
  return cue
 }
 private advance(k:Input,delta:number):RelayCue|undefined{
  if(this.failed){
   this.failed-=delta
   if(this.failed<=0){this.retry();return 'back'}
   return
  }
  this.focusing=this.t>0&&k.boost&&this.focus>0&&!this.lift&&!this.leap
  if(this.focusing)this.focus=max(0,this.focus-delta)
  const dt=delta*(this.focusing?.392:this.leap?.591:this.lift?.866:1)
  this.t+=dt;this.flashTime=max(0,this.flashTime-dt);this.wave=max(0,this.wave-dt)
  if(this.t<0)return
  if(this.lift){
   this.lift+=dt
   const f=smooth(0,.32,this.lift)
   this.at=lerp(this.startAt,6,f);this.side=lerp(this.startSide,0,f)
   if(this.lift>=liftTime){this.win=true;return 'finish'}
   return
  }
  if(this.leap){
   this.leap+=dt
   const f=clamp(this.leap/leapTime)
   this.side=lerp(this.startSide,zB-zA,f);this.at=lerp(this.startAt,13.9,f)
   if(f>=1){
    this.index=3;this.alerts=0;this.leap=this.side=0;this.score+=1200;this.snatch=.365
    this.say('成功换轨　+1200',1.84)
    this.save()
    return 'touchdown'
   }
   return
  }
  if(this.t>this.end){
   this.fail(this.index===2?'错过并车时机，提前到右侧跳板':this.index===5?'接应机已离开，靠近吊索按互动键':'未能及时收齐本车的两份载荷')
   return 'bump'
  }
  if(k.jump)this.takeoff()
  const action=this.run(dt,k)
  const obstacle=this.obstacle()
  if(this.action>0&&this.ready)return this.engage()
  if(this.t>=30&&this.index===2&&this.check.index!==2&&this.t<=33.25&&!this.stun)this.save()
  if(this.t>=60&&this.index===5&&this.check.index!==5&&this.t<=61.33&&!this.stun)this.save()
  return obstacle||action
 }
}
