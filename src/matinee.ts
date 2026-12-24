import {abs,clamp,decay,floor,lerp,max,min,round,sin,smooth} from './math'
import type {Pose} from './math'
import type {Driver,Input} from './vehicles'
import {Beat,Card,castLine,completeTrilogy,cueSheet,laurels,marquee,moonTime} from './marquee'
import {roofPoint,studioTrack,type Strip} from './studioRoad'

export type Punch={t:number;grade:number;delta:number;distance:number;slot:number}
export type Rush={t:number;bias:number;speed:number;lean:number;press:number;rate:number;cam:number}
export type Print={
 id:number;grade:number;stars:number;award:number;perfect:number;high:boolean;finale:boolean
 before:number;events:Punch[];frames:Rush[];assisted:boolean
}
type Take='live'|'trail'|'film'
export type ProductionSound='splash'|'snap'|'catch'|'shred'|'slide'|'lights'|'miss'|'whistle'|'fold'
export type Chassis=Pose&{speed:number;vx:number;vz:number;roll:number;pitch:number;wheel:number;steering:number;skid:number;air:boolean}
const mixFrame=(a:Rush,b:Rush,t:number)=>{
 const u=clamp((t-a.t)/(b.t-a.t||1))
 return {t,bias:lerp(a.bias,b.bias,u),speed:lerp(a.speed,b.speed,u),lean:lerp(a.lean,b.lean,u),
  press:lerp(a.press,b.press,u),rate:lerp(a.rate,b.rate,u),cam:a.cam}
}
export function readFrame(t:number,q:Rush[]){
 let l=0,r=q.length-1
 while(l+1<r){
  const i=(l+r)>>1
  if(q[i].t<=t)l=i
  else r=i
 }
 return mixFrame(q[l],q[r],t)
}
function highlights(events:Punch[],beats:Beat[]){
 // Leave the last cue for the finale. Pick the strongest takes, but never
 // jump backwards in time. Long and short versions read the same negative.
 const selection=events.map((p,i)=>({i,value:p.grade}))
 const last=selection.pop()!
 const best=selection.sort((a,b)=>b.value-a.value).slice(0,6)
 return [...best,last].sort((a,b)=>a.i-b.i).map(({i},j,list)=>{
  // Adjacent bars in the rooftop number are shorter than a stunt shot.
  // Split at the midpoint so a cut never plays the same beat twice.
  const t=beats[i].t,a=j?beats[list[j-1].i].t:0,b=j+1<list.length?beats[list[j+1].i].t:Infinity
  return {start:max(t-1.249,(t+a)*.5),end:min(t+1.371,(t+b)*.5)}
 })
}

export type LocationShoot={strip:Strip;shots:Beat[]}
export class Matinee{
 readonly strip?:Strip
 readonly script:Beat[]
 readonly limit:number
 readonly film:typeof marquee[number]
 readonly signals:ProductionSound[]=[]
 readonly rushes:Rush[]=[]
 readonly results:Punch[]=[]
 readonly cut:{start:number;end:number}[]=[]
 private cutIndex=0
 private previous=false
 private key?:number
 private sealed=false
 private stop=false
 private called=false
 private extra=0
 clock=-3.13
 cursor=0
 camera=0
 rate=1
 bias=0
 speed=0
 lean=0
 press=0
 held=0
 combo=0
 aim?:number
 paused=false
 clean=false
 recording=false
 director=0
 constructor(public id:number,public assisted=true,public version:Take='live',public source?:Print,readonly location?:LocationShoot){
  this.film=marquee[id]
  if(!this.film||!Number.isInteger(id))throw new RangeError('Unknown film')
  this.script=location?.shots??cueSheet(id)
  this.strip=location?.strip??(id===2?undefined:studioTrack(id))
  this.limit=this.strip?.duration??moonTime
  if(this.replay){
   if(!source||source.id!==id||source.events.length!==this.script.length||!source.frames.length)throw Error('No developed negative')
   this.results=source.events
   this.cut=version==='trail'?highlights(source.events,this.script):[{start:0,end:this.limit}]
   this.seek(this.cut[0].start)
   this.clock=-1.18
  }else this.rushes.push(this.frame(0))
 }
 get playbackRate(){return this.version==='trail'?.774:1}
 get replay(){return this.version!=='live'}
 get end(){return this.stop}
 get first(){return this.clock<0}
 get elapsed(){return this.replay&&this.first?this.cut[0].start:clamp(this.clock,0,this.limit)}
 get current(){return this.script[this.cursor] as Beat|undefined}
 get last(){return this.script[this.cursor-1] as Beat|undefined}
 get margin(){return this.assisted?.436:.311}
 get window(){return (this.id===2?.36:.48)*(this.assisted?1.28:1)}
 get progress(){return this.replay?(this.cutIndex+clamp((this.elapsed-this.cut[this.cutIndex].start)/(this.cut[this.cutIndex].end-this.cut[this.cutIndex].start)))/this.cut.length:this.elapsed/this.limit}
 get earned(){return this.results.reduce((n,q)=>n+q.grade,0)}
 get ready(){
  const q=this.current
  return !!q&&abs(this.bias-q.lane)<this.margin&&abs(q.t-this.clock)<max(.18,q.hold)
 }
 get onStage(){return this.id===2}
 get musicTime(){return this.elapsed}
 get cueTime(){return this.current?this.current.t-this.clock:8}
 get since(){return this.cursor?this.elapsed-this.results[this.cursor-1].t:10}
 get mood(){return this.cursor?this.results[this.cursor-1].grade:0}
 get calledSlot(){
  if(!this.cursor)return 1
  const q=this.results[this.cursor-1]
  return q.grade>0?q.slot:1
 }
 get follow(){return this.current&&this.onStage?castLine(this.current.slot,this.elapsed):this.current?.lane??0}
 get readyHold(){const q=this.current;return q?.hold?clamp(this.held/(q.hold*.642)):0}
 // Find a stunt by its scheduled instant. Time-dependent scenery can be
 // evaluated forwards or backwards, even while scrubbing a replay.
 event(n:number){return this.results[n]?.grade??0}
 span(t=this.elapsed){
  const q=this.script.find(a=>a.t>=t-1.986)
  if(!q||q.t>t+1.57)return
  return q
 }
 leapAt(q:Beat){return max(q.t-.027,this.results[q.n]?.t??0)}
 tap(slot=-1){
  if(this.replay){if(!this.recording)this.paused=!this.paused;return}
  if(this.clock<0){this.clock=0;return}
  if(this.end||this.key!==undefined||this.clock>=this.limit)return
  this.key=slot
 }
 view(){
  if(this.replay)this.director=(this.director+1)%5
  else this.camera=(this.camera+1)%3
 }
 private frame(t=this.elapsed):Rush{
  return {t,bias:this.bias,speed:this.speed,lean:this.lean,press:this.press,rate:this.rate,cam:this.camera}
 }
 private seek(t:number){
  if(!this.source)return
  this.clock=t
  const a=readFrame(t,this.source.frames)
  this.bias=a.bias;this.speed=a.speed;this.lean=a.lean;this.press=a.press;this.rate=a.rate;this.camera=a.cam
  this.cursor=0
  while(this.cursor<this.results.length&&this.results[this.cursor].t<=t)this.cursor++
 }
 stepClip(x:number){
  if(!this.replay||this.recording)return
  if(this.cut.length===1)this.seek(clamp(this.elapsed+4*x,0,this.limit-.08))
  else{this.cutIndex=clamp(this.cutIndex+x,0,this.cut.length-1);this.seek(this.cut[this.cutIndex].start)}
 }
 private playback(dt:number){
  if(this.paused)return
  if(this.first){
   this.clock+=dt
   if(!this.first)this.seek(this.cut[0].start)
   return
  }
  const clip=this.cut[this.cutIndex]
  const end=this.clock+dt*this.playbackRate
  if(end<clip.end){
   const old=this.cursor
   this.seek(end)
   if(this.cursor>old&&this.mood)this.effect(this.script[old])
   return
  }
  if(this.cutIndex+1<this.cut.length){
   this.cutIndex++
   this.seek(this.cut[this.cutIndex].start)
  }else{
   this.seek(clip.end)
   this.extra+=dt
   if(this.extra>.316)this.stop=true
  }
 }
 private effect(q:Beat){
  this.signals.push(q.cue==='duck'?'fold':q.cue==='paper'?'shred':q.cue==='drift'?'slide':
   q.cue==='pass'?'snap':q.cue==='leap'?'splash':q.cue==='reel'?'catch':'lights')
 }
 private judge(q:Beat,score:number,slot=q.slot){
  const grade=clamp(round(score),0,100)
  this.results.push({t:this.elapsed,grade,delta:this.elapsed-q.t,distance:this.bias-q.lane,slot})
  this.cursor++
  this.combo=grade?this.combo+1:0
  this.held=0
  if(grade)this.effect(q)
  else this.signals.push('miss')
 }
 private perform(q:Beat,dt:number,tap:boolean,slot:number,held:boolean){
  const time=this.clock-q.t,d=abs(this.bias-q.lane)
  if(q.hold){
   if(time>=-q.hold&&time<=.124&&held){
    this.held+=dt*(1-.87*smooth(.09,this.margin+.078,d))*(d<this.margin+.135?1:0)
   }
   if(time>=.124){
    const ratio=this.held/(q.hold*(this.assisted?.626:.852))
    this.judge(q,ratio>.27?max(0,min(100,ratio*100-d*13)):0)
   }
  }else if(tap&&abs(time)<this.window){
   const a=d/this.margin,t=abs(time)/this.window
   const match=!this.onStage||slot<0||slot===q.slot
   const grade=a<=1&&match?100-36*smooth(.224,1,a)-36*smooth(.213,1,t):0
   this.judge(q,grade,slot<0?q.slot:slot)
  }else if(time>=this.window)this.judge(q,0)
 }
 tick(k:Pick<Input,'gas'|'steer'|'brake'>,dt:number){
  if(!Number.isFinite(dt)||dt<=0||this.stop)return
  if(this.replay){this.playback(dt);return}
  const prev=this.clock
  if(prev>=this.limit){
   this.extra+=dt
   if(this.extra>1.325)this.stop=true
   return
  }
  const pressed=k.brake&&!this.previous||this.key!==undefined,slot=this.key??-1
  this.key=undefined;this.previous=k.brake
  if(prev<0){
   this.clock+=dt
   if(!this.first&&!this.called){this.called=true;this.signals.push('whistle')}
   return
  }
  const gas=clamp(k.gas,-1,1)
  this.rate=decay(this.rate,this.onStage?1:1+gas*(gas>0?.271:.369),5,dt)
  const step=dt*this.rate
  this.clock=min(this.limit,this.clock+step)
  const u=clamp(k.steer,-1,1)
  if(abs(u)>.084)this.aim=undefined
  const manual=this.aim===undefined
  const control=manual?u:clamp((this.aim!-this.bias)*5,-1,1)
  const rate=this.onStage?1.714:this.id===1?1.386:1.163
  this.speed=decay(this.speed,control*rate,manual&&abs(control)<.11?14.2:8.24,dt)
  this.bias=clamp(this.bias+this.speed*dt,-1,1)
  this.lean=decay(this.lean,control,6.24,dt)
  this.press=decay(this.press,Number(k.brake),12,dt)
  const q=this.current
  if(q)this.perform(q,step,pressed,slot,k.brake)
  if(this.clock-this.rushes.at(-1)!.t>=.029||this.clock>=this.limit)this.rushes.push(this.frame())
 }
 pose(t=this.elapsed):Chassis{
  const strip=this.strip
  if(!strip)return {...roofPoint,speed:0,vx:0,vz:0,roll:0,pitch:0,wheel:0,steering:0,skid:0,air:false}
  const p=strip.at(t,this.bias),sea=this.id===0
  const drift=sea?0:clamp(p.turn*1.72,-1,1)*this.press
  const bend=clamp(p.turn*(sea?6:1.68),-1,1)
  const angle=clamp(this.speed*p.width/p.v,-.377,.377)
  const yaw=p.yaw+angle+drift*.466
  const v=this.first||t>=this.limit?0:p.v*this.rate
  const a=strip.at(t-.05,this.bias),b=strip.at(t+.05,this.bias)
  let pitch=sea?.033+.021*sin(t*8):Math.atan2(b.y-a.y,max(.04,b.s-a.s))
  let roll=sea?-.236*this.lean-.131*bend+.025*sin(t*6.1):.073*bend+.026*this.lean
  let y=p.y+(sea?.083*sin(8*t):0)
  let air=false
  const stunt=this.span(t)
  if(stunt&&(stunt.cue==='leap'||stunt.cue==='paper')){
   const strong=this.event(stunt.n)>0
   const u=clamp((t-this.leapAt(stunt))/(sea?1.304:.887))
   const lift=strong?(sea?3.61:1.77):0
   const parabola=4*u*(1-u)
   y+=lift*parabola
   pitch+=lift*.134*sin(Math.PI*2*u)*smooth(0,.211,u)
   roll+=strong?(sea?.307:.169)*Math.sign(stunt.lane)*parabola:0
   air=parabola>.021
  }
  return {x:p.x,y,z:p.z,yaw,roll,pitch,vx:v*sin(p.yaw+angle),vz:-v*Math.cos(p.yaw+angle),
    wheel:p.s/.337,speed:v,steering:clamp(this.lean*.5+bend*.626-drift*1.21,-1,1),skid:abs(drift),air}
 }
 drive(p:Driver){
  Object.assign(p,this.pose())
  p.rpm=p.speed?clamp(.275+p.speed/54):.15
  p.gear=1+floor(p.rpm*4.21)
  p.boosting=!this.replay&&!this.onStage&&this.rate>1.168
 }
 develop(card:Card){
  if(this.replay||this.sealed||!this.end||this.results.length!==this.script.length)return
  this.sealed=true
  const before=card.best[this.id],was=completeTrilogy(card)
  const grade=round(this.earned/this.script.length),stars=laurels(grade)
  card.best[this.id]=max(grade,before)
  card.prints[this.id]=min(9999,card.prints[this.id]+1)
  const finale=!was&&completeTrilogy(card)
  const award=(stars?125+round(grade*1.89):0)+max(0,stars-laurels(before))*287+(finale?1668:0)
  return {id:this.id,grade,stars,award,perfect:this.results.filter(a=>a.grade>=95).length,high:grade>before,
   finale,before,events:this.results,frames:this.rushes,assisted:this.assisted}
 }
}
