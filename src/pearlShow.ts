import {abs,clamp,cos,floor,hypot,lerp,max,min,round,sin} from './math'
import {parade} from './silkFlight'

export const acts=[
 {name:'一盏引潮',part:'序',bpm:94,bars:12,reach:1.418,reward:529,tip:'两拍追一颗珠。停在珠子上，等外圈收拢时敲鼓。',colour:'#b12c27'},
 {name:'踏浪穿云',part:'舞',bpm:111,bars:16,reach:1.294,reward:846,tip:'留心急转后的连珠。红珠敲鼓，青珠击钹。',colour:'#1a7069'},
 {name:'月满东海',part:'合',bpm:129,bars:24,reach:1.233,reward:1270,tip:'从月牙阵转入双环，最后八小节按拍连击。',colour:'#4a3665'}
]
// Width and height of the central play plane correspond to an undistorted
// projection on the painted stage across portrait, cinema and TV aspects.
export const archField=(aspect:number,view=0)=>max(view===1?6.796:5.295,(view===1?11.628:8.856)/aspect)
export const boundary={x:6.146,y:2.275}
export type Voice='drum'|'metal'
export type BanSound=Voice|'good'|'bad'|'blaze'|'end'
export type Pearl={i:number;x:number;y:number;t:number;voice:Voice;gain:number;error:number;distance:number;contact?:number;hit?:Voice;type:'waiting'|'perfect'|'right'|'catch'|'lost'}
export type Flourish={x:number;y:number;hit:number;kind:Voice;great:boolean;salute:boolean}
export type Playbill={best:number[];count:number[];stars:number[];chain:number}
export type PlayReview={id:number;points:number;max:number;best:number;chain:number;perfect:number;right:number;catch:number;lost:number;stars:number;medal:boolean;record:boolean;reward:number;timing:number;offset:number;duet:boolean;log:Pearl[]}

export function readBill(a?:Partial<Playbill>):Playbill{
 const value=(y:unknown,top:number)=>typeof y==='number'&&Number.isFinite(y)?clamp(floor(y),0,top):0
 const arr=(k:unknown,t:number)=>acts.map((_,i)=>value(Array.isArray(k)?k[i]:0,t))
 const count=arr(a?.count,99999),best=arr(a?.best,100)
 return {count,best,stars:arr(a?.stars,3).map((x,i)=>count[i]?min(x,rating(best[i])):0),chain:value(a?.chain,128)}
}
export const rating=(n:number)=>n>=91?3:n>=72?2:n>=45?1:0

// The same sixteen beats in the score and dance use different steps.
// A bar of two broad sweeps can turn into a turn, a catch and a dive.
export function procession(id:number){
 const list:Pearl[]=[],a=acts[id],sec=60/a.bpm
 const add=(beat:number,x:number,y:number,high:boolean)=>{
  const i=list.length
  const z:Pearl={i,x,y,t:sec*beat,voice:high?'metal':'drum',gain:0,error:0,distance:0,type:'waiting'}
  list.push(z)
 }
 for(let j=0;j<a.bars;j++){
  const b=j*4
  const steps=id===0?[0,2]:id===1?j%4===3?[0,1,2,3]:[0,2,3]:
   j>=16||j%4===2?[0,1,2,3]:j%4===1?[0,1,2]:[0,2,3]
  for(const k of steps){
   const beat=b+k,fast=id===2&&j>=16
   const group=floor(j/4)
   const phase=(beat%16)*Math.PI/8
   const w=group%2?-1:1
   const y=group===0?1.667*sin(phase*2):group===1?1.994*cos(phase):
    group===2?1.951*sin(phase*2+.291):group===3?1.827*sin(phase):
    1.994*sin(phase*2+.534*(group-4))
   const x=(fast?5.543:5.356)*sin(phase)*w
   const high=id===0?false:k===3||k===1&&j%2===0||fast&&j%2===1&&k===2
   add(beat,x,y,high)
  }
 }
 return list
}
type Scene='ready'|'live'|'bow'|'done'

export class PearlShow{
 id:number
 duet:boolean
 free:boolean
 act:typeof acts[number]
 pearls:Pearl[]
 mode:Scene='ready'
 head={x:0,y:0}
 aim={x:0,y:0}
 history:Flourish[]=[]
 signal:BanSound[]=[]
 clock=0
 beat:number
 duration:number
 poseTime=0
 curtain=0
 pointer=false
 index=0
 run=0
 longest=0
 perfect=0
 right=0
 catches=0
 lost=0
 points=0
 flash=0
 message=''
 mood=0
 strike=-10
 call=-10
 voice:Voice='drum'
 camera=0
 guide=false
 sequence=0
 private closed=false
 constructor(public track:number){
  this.free=track===6;this.id=track%3;this.duet=track>=3&&!this.free
  this.act=acts[this.id]
  this.beat=60/this.act.bpm;this.duration=this.act.bars*this.beat*4
  this.pearls=this.free?[]:procession(this.id)
  this.clock=-4*this.beat
 }
 get peak(){return this.pearls.length*100}
 get pending(){return this.pearls[this.index]}
 get playing(){return this.mode==='live'||this.mode==='bow'}
 get pulse(){return this.clock/this.beat}
 get intro(){return this.clock<0}
 get lead(){return this.beat*(this.id===0?2.39:1.954)}
 get window(){return this.id===0?.227:this.id===1?.203:.179}
 get radius(){return this.act.reach}
 get aimDistance(){
  const q=this.pending
  return q?hypot(this.head.x-q.x,this.head.y-q.y):99
 }
 get atTarget(){return this.aimDistance<=this.radius}
 start(){
  if(this.mode!=='ready')return
  this.mode='live';this.clock=this.free?0:-4*this.beat;this.sequence++
 }
 private say(message:string,mood:number){
  this.message=message;this.mood=mood;this.flash=this.beat*1.241
 }
 gesture(x:number,y:number){
  this.pointer=true;this.guide=false
  this.aim.x=clamp(x,-boundary.x,boundary.x);this.aim.y=clamp(y,-boundary.y,boundary.y)
 }
 private burst(x:number,y:number,hit:Voice,big:boolean,show=false){
  if(this.history.length>=17)this.history.shift()
  this.history.push({x,y,kind:hit,hit:this.poseTime,great:big,salute:show})
 }
 private settle(q:Pearl,voice:Voice|undefined){
  if(q!==this.pending||q.type!=='waiting')return
  const time=this.clock-q.t,miss=!voice&&q.contact!==undefined?q.contact:this.aimDistance,at=miss<=this.radius,yes=voice===q.voice
  const exact=at&&yes&&abs(time)<=.104&&miss<=this.radius*.773
  const assisted=!voice&&at&&!this.duet
  q.type=exact?'perfect':at&&yes?'right':assisted?'catch':'lost'
  q.gain=exact?100:at&&yes?84:assisted?60:0
  q.hit=voice;q.error=time;q.distance=miss;this.index++
  if(q.gain){
   this.run++;this.longest=max(this.run,this.longest)
   if(exact)this.perfect++
   else if(yes)this.right++
   else this.catches++
   this.points+=q.gain
   this.call=this.poseTime
   this.burst(q.x,q.y,q.voice,exact)
   this.say((exact?'合拍':yes?'跟上了':'接珠')+'　+'+q.gain,exact?2:1)
   if(this.run%8===0){
    this.burst(q.x>0?-4:4,1.879,q.voice,true,true)
    this.signal.push('blaze')
   }else this.signal.push('good')
  }else{
   this.run=0;this.lost++
   this.say(!at?'龙头靠近珠子':voice?'换件乐器':'漏了节拍',-1)
   if(voice||this.duet)this.signal.push('bad')
  }
 }
 hit(v:Voice|'any'){
  if(this.mode==='ready'){this.start();return}
  if(this.mode!=='live'||this.clock-this.strike<.146)return
  const q=this.pending,voice=v==='any'?this.duet?'drum':q?.voice||'drum':v
  this.voice=voice;this.strike=this.clock;this.call=this.poseTime
  this.signal.push(voice)
  if(this.free){
   this.burst(this.head.x,this.head.y,voice,true)
   if(voice==='metal')this.burst(-this.head.x*.85,1.391,voice,true,true)
   return
  }
  if(!q)return
  const e=this.clock-q.t
  if(e< -this.window){this.say('等光圈收拢',0);return}
  if(e<=this.window)this.settle(q,voice)
 }
 private steer(dt:number,x:number,y:number){
  const len=hypot(x,y)
  if(len>.082){this.pointer=false;this.guide=false}
  const u=this.head
  if(this.guide){
   const p=parade(this.poseTime)
   this.aim.x=p.x;this.aim.y=p.y
  }else if(!this.pointer){
   const k=dt*9.423/max(1,len)
   this.aim.x=clamp(u.x+x*k,-boundary.x,boundary.x)
   this.aim.y=clamp(u.y+y*k,-boundary.y,boundary.y)
   if(len<=.082&&this.pending&&this.aimDistance<.71){
    const w=1-Math.exp(-dt*5.139)
    this.aim.x=lerp(u.x,this.pending.x,w);this.aim.y=lerp(u.y,this.pending.y,w)
   }
  }
  const dx=this.aim.x-u.x,dy=this.aim.y-u.y
  const k=this.pointer||this.guide?min(1-Math.exp(-dt*24),11.285*dt/max(.001,hypot(dx,dy))):1
  u.x+=dx*k;u.y+=dy*k
 }
 tick(dt:number,x=0,y=0){
  if(this.mode==='done')return
  this.poseTime+=dt;this.flash=max(0,this.flash-dt)
  this.steer(dt,x,y)
  if(!this.playing)return
  this.clock+=dt
  if(this.free){
   if(this.clock>=this.duration){
    this.sequence++;this.clock-=this.duration;this.strike=-10
   }
   return
  }
  if(this.mode==='bow'){
   this.curtain+=dt
   if(this.curtain>2.19)this.mode='done'
   return
  }
  const q=this.pending
  if(q&&this.clock>=q.t-.058&&this.clock<=q.t+this.window)q.contact=min(q.contact??99,this.aimDistance)
  if(q&&this.clock>q.t+this.window)this.settle(q,undefined)
  if(this.clock>=this.duration){
   this.mode='bow'
   this.signal.push('end')
   for(const s of [-1,1])this.burst(s*4.67,1.216,'metal',true,true)
   this.say('谢幕',1)
  }
 }
 review(book:Playbill){
  if(this.mode!=='done'||this.closed||this.free)return
  this.closed=true
  const id=this.id,stars=rating(round(this.points*100/this.peak))
  const n=round(this.points*100/this.peak),record=n>book.best[id],medal=stars>book.stars[id]
  book.stars[id]=max(book.stars[id],stars);book.best[id]=max(n,book.best[id])
  book.count[id]=min(99999,book.count[id]+1);book.chain=max(book.chain,this.longest)
  const strikes=this.pearls.filter(q=>q.hit)
  const timing=round(strikes.reduce((v,q)=>v+abs(q.error)*1000,0)/max(1,strikes.length))
  const offset=round(strikes.reduce((v,q)=>v+q.error*1000,0)/max(1,strikes.length))
  const r:PlayReview={id,points:this.points,max:this.peak,best:book.best[id],chain:this.longest,perfect:this.perfect,right:this.right,
   catch:this.catches,lost:this.lost,stars,medal,record,timing,offset,duet:this.duet,log:this.pearls,
   reward:stars?round(this.act.reward*n*.01)+(medal?168*stars:0):0}
  return r
 }
}
