import {abs,clamp,cos,decay,lerp,max,min,P,Pose,round,sin,smooth,TAU,wrap} from './math'
import {cycleZ} from './marinePark'
import {wheelR} from './pedals'
import type {Driver,Input} from './vehicles'

export const jerseys=[
 {cn:'星橘',frame:0xf55213,top:0xf97521,panel:0x182b45,bib:'01'},
 {cn:'海盐',frame:0x008f94,top:0x43d5b2,panel:0x093646,bib:'08'},
 {cn:'波罗蜜',frame:0xffd12e,top:0xf8db20,panel:0x17314c,bib:'12'},
 {cn:'莓红',frame:0xd72247,top:0xc9123d,panel:0xfcf3d2,bib:'17'},
 {cn:'蓝调',frame:0x3446be,top:0x2456bf,panel:0xffead3,bib:'24'},
 {cn:'白鹭',frame:0xd3d9d2,top:0xfff4d4,panel:0x752045,bib:'31'}
]
export const cycleNames=['林岚','孟飞','俞安','凯文','阿杰','薇薇']
export const startFlag=1559.25,finishFlag=2312.75
export const length=finishFlag-startFlag
export const races=[
 {name:'追日',en:'SUN CHASER',hour:7.03,wet:.098,dir:1,crowd:0,goal:'单人计时 · 68 秒内完赛',copy:'直线不必转向。按住前进，适时冲刺。精力耗尽时松开冲刺，让肌肉缓一缓。',fee:420},
 {name:'破风',en:'ON THE WHEEL',hour:18.669,wet:.172,dir:-1,crowd:3,goal:'追逐赛 · 第一个冲过终点',copy:'贴在前车后方 2 到 12 米，省力并恢复体力。靠太近会自动减速，提前变线超车。',fee:640},
 {name:'绿衫之夜',en:'THE GREEN JERSEY',hour:19.633,wet:.714,dir:1,crowd:5,goal:'积分赛 · 总分第一',copy:'四次抢分。每次前四名得 5、3、2、1 分，终点双倍。同分按终点顺序排位。',fee:870}
]
export type RecordBook={kit:number;best:number[];stars:number[];runs:number[];points:number;draft:number}
export function readPeloton(o?:Partial<RecordBook>|null):RecordBook{
 const n=(q:unknown,hi:number)=>typeof q==='number'&&Number.isFinite(q)?clamp(q,0,hi):0
 const a=(v:unknown,hi:number)=>races.map((_,i)=>Math.floor(n(Array.isArray(v)?v[i]:0,hi)))
 return {kit:Math.floor(n(o?.kit,5)),best:a(o?.best,144000),stars:a(o?.stars,3),runs:a(o?.runs,99999),points:Math.floor(n(o?.points,25)),draft:round(n(o?.draft,1440))}
}
export type VeloResult={id:number;kit:number;won:boolean;time:number;rank:number;points:number;draft:number;top:number;stars:number;personal:boolean;reward:number;cards:{rank:number;name:string;points:number;kit:number;ms:number;prizes:number[]}[];lines:number[]}
export type Rider=Pose&{id:number;kit:number;s:number;v:number;lane:number;side:number;roll:number;spin:number;crank:number;effort:number;pedal:number;steer:number;points:number;crossed:number[];skip:number;target:number}
export const startX=(dir:number)=>dir===1?startFlag:finishFlag
export function veloMark(x:number,dir:number,lane=0):Pose{
 const a=cycleZ(x+.5)-cycleZ(x-.5)
 return {x,z:cycleZ(x)+dir*lane,y:.174,yaw:dir*Math.PI*.5+Math.atan(a)}
}
const make=(dir:number,id:number,kit:number,lane:number,s:number):Rider=>({
 ...veloMark(startX(dir)+s*dir,dir,lane),id,kit,lane,s,
 v:0,roll:0,side:0,spin:0,crank:0,effort:0,pedal:0,steer:0,points:0,crossed:[],skip:0,target:lane
})
export function align(q:Rider,dir:number,dt:number){
 const x=startX(dir)+dir*q.s,yaw=q.yaw
 const h=veloMark(x,dir,q.lane)
 q.x=x;q.z=h.z
 q.yaw=h.yaw+Math.atan2(q.side,max(1.28,q.v))
 const turn=wrap(q.yaw-yaw)/dt
 q.roll=decay(q.roll,clamp(-Math.atan(q.v*turn/12.27),-.612,.612),7.974,dt)
 q.steer=decay(q.steer,clamp(turn/(.412*q.v+1),-.33,.33),13.788,dt)
}
const slots=[-1.822,1.814,0,-.921,.92]
const costs=[5,3,2,1]
export class Peloton{
 dir:number
 lines:number[]
 group:Rider[]=[]
 time=-3
 scoreAt=0
 sprintPlace=0
 wind=0
 draft=0
 tucked=0
 lead?:Rider
 danger=false
 hold=0
 top=0
 finished=false
 event
 constructor(public id:number,kit:number){
  const r=this.event=races[id]
  this.dir=r.dir;this.lines=id===2?[188,393,584,length]:[length]
  for(let j=0;j<=r.crowd;j++){
   const q=make(r.dir,j,(kit+j)%6,j?slots[j-1]:0,j===3?-2.29:0)
   q.crank=j*.854
   this.group.push(q)
  }
 }
 get self(){return this.group[0]}
 get rank(){
  const last=this.lines.length-1,stamp=this.self.crossed[last]
  return this.group.filter(a=>stamp===undefined?a.s>this.self.s:a.crossed[last]<stamp).length+1
 }
 get placed(){
  return this.group.slice().sort((a,b)=>b.points-a.points||b.crossed.length-a.crossed.length||(a.crossed.at(-1)??999)-(b.crossed.at(-1)??999)||b.s-a.s)
 }
 get standing(){return this.id===2?this.placed.indexOf(this.self)+1:this.rank}
 get index(){return this.self.crossed.length}
 get delta(){return max(0,(this.lines[this.index]??length)-this.self.s)}
 get ahead(){return this.lead?max(0,this.lead.s-this.self.s):0}
 get hint(){
  if(this.time<0)return '按住前进准备出发'
  if(this.danger)return '太近了 · 变线超车'
  if(this.scoreAt>0)return '抢线第 '+this.sprintPlace+' 名　+'+(costs[this.sprintPlace-1]||0)+' 分'
  if(this.delta<73)return this.index===this.lines.length-1?'终点在前 · 站起来冲刺':'抢分点在前 · 准备冲刺'
  if(this.draft>.22)return '正在跟车 · 恢复体力'
  return this.lead?'向'+(this.lead.lane>this.self.lane?'右':'左')+'靠近前车':'找空档 · 保持踏频'
 }
 point(s:number){return veloMark(startX(this.dir)+s*this.dir,this.dir)}
 approach(){
  const path:P[]=[this.self]
  const end=this.lines[this.index]??length
  for(let s=this.self.s+12;s<end;s+=12)path.push(this.point(s))
  path.push(this.point(end))
  return path
 }
 sync(p:Driver){
  const a=this.self
  p.x=a.x;p.z=a.z;p.y=a.y;p.yaw=a.yaw
  p.roll=a.roll;p.pitch=p.side=0;p.steering=a.steer/.369
  p.vx=sin(a.yaw)*a.v;p.vz=-cos(a.yaw)*a.v;p.speed=a.v
  p.wheel=p.frontWheel=a.spin
  p.rpm=p.legs.cadence/150;p.gear=p.legs.gear
 }
 private bot(q:Rider,dt:number){
  q.skip-=dt
  let next:Rider|undefined
  for(const a of this.group)if(a!==q&&a.s>q.s&&abs(a.lane-q.lane)<.823&&a.s-q.s<12.3&&(!next||a.s<next.s))next=a
  const gap=(next?.s??Infinity)-q.s
  const impulse=this.id===2?min(...this.lines.map(s=>s>=q.s-1.248?s-q.s:Infinity)):length-q.s
  const attack=smooth(91-q.id*7,26,impulse)
  let pace=(this.id===1?10.802:10.151)+.826*sin(q.id*2.813+q.s*.026)+.652*cos(q.id*2.097-q.s*.03)+2.657*attack
  if(this.id===1)pace+=.814*cos(q.id+q.s*.012)
  if(q.skip<=0||next&&gap<5.1&&next.v<pace-.416){
   q.skip=max(.334,2.415+sin(q.id+this.time*3.917))
   let penalty=9999,best=q.lane
   for(const u of [-2.08,-1.059,0,1.059,2.08]){
    let cost=abs(q.lane-u)*.673+.131*abs(u)+.276*sin(u+this.time)
    for(const a of this.group){
     if(a===q)continue
     const d=a.s-q.s
     if(d< -5.13||d>12.362)continue
     if(abs(a.lane-u)<.933){
      if(d>3.48&&a.v>=pace-.15)cost-=1.6
      else if(d>2.12)cost+=max(0,pace-a.v)*(13-d)
      else cost+=14
     }
     if(abs(d)<2.36&&(q.lane-a.lane)*(u-a.lane)<0)cost+=25
    }
    if(cost<penalty){penalty=cost;best=u}
   }
   q.target=best
  }
  const old=q.lane
  q.side=decay(q.side,clamp(2.392*(q.target-old),-1.68,1.68),5.6,dt)
  q.lane=clamp(old+dt*q.side,-2.444,2.444)
  if(next&&gap<3.4)pace=min(pace,next.v+max(-3,(gap-2.435)*1.84))
  q.v=clamp(q.v+clamp(pace-q.v,-8*dt,(q.v<4?2.577:q.v<8?1.913:.788)*dt),0,17.43)
  q.spin+=q.v*dt/wheelR
  q.pedal=decay(q.pedal,min(q.v*2.103,8.601+attack*2.802+.784*sin(this.time*2+q.id)),8,dt)
  q.crank=wrap(q.crank+q.pedal*dt)
  q.effort=decay(q.effort,lerp(.417,1,attack),5,dt)
 }
 private settle(q:Rider,oldLane:number,dt:number){
  // Resolve a side-by-side overlap before a pass. A tyre may not cut
  // across another wheel, even when a rider changes lines very quickly.
  for(const a of this.group){
   if(q===a)continue
   const gap=a.s-q.s
   if(abs(gap)<1.916&&abs(a.lane-q.lane)<.777){
    q.lane=oldLane;q.side=0
   }
   if(gap>=0&&gap<3.191&&abs(q.lane-a.lane)<.777&&a.s<=length+1.81){
    q.v=min(q.v,max(0,a.v+(gap-2.078)*3.972))
    if(q.id===0)this.danger=true
   }
  }
  const last=q.s,u=cycleZ(q.x+.5)-cycleZ(q.x-.5)
  q.s+=Math.sqrt(max(0,q.v*q.v-q.side*q.side)/(1+u*u))*dt
  align(q,this.dir,dt)
  const i=q.crossed.length,goal=this.lines[i]
  if(goal===undefined||q.s<goal)return false
  const clock=this.time-dt*clamp((q.s-goal)/(q.s-last||1))
  q.crossed.push(clock)
  return true
 }
 private award(q:Rider,k:number){
  if(q.crossed[k]===undefined||this.id!==2)return 0
  const place=this.group.filter(a=>a.crossed[k]<q.crossed[k]||a.crossed[k]===q.crossed[k]&&a.id<q.id).length
  return (costs[place]||0)*(k===this.lines.length-1?2:1)
 }
 private judge(i:number,player=false){
  const order=this.group.filter(a=>a.crossed[i]!==undefined).sort((a,b)=>a.crossed[i]-b.crossed[i])
  if(player&&i<this.lines.length-1){
   this.sprintPlace=order.indexOf(this.self)+1
   this.scoreAt=1.62
  }
  for(const q of this.group){
   q.points=0
   if(this.id!==2)continue
   for(let k=0;k<q.crossed.length;k++)q.points+=this.award(q,k)
  }
 }
 tick(p:Driver,k:Input,dt:number){
  if(this.finished)return
  const before=this.time
  this.time+=dt
  const a=this.self
  if(this.time<0){
   this.sync(p)
   if(Math.ceil(-this.time)!==Math.ceil(-before))return 'tick'
   return
  }
  this.scoreAt-=dt
  const s=a.s
  this.wind=this.id===0?-.327:this.id===1?.84:1.263+1.324*sin(s*.0197)
  this.danger=false;this.lead=undefined
  for(const q of this.group){
   if(q===a||q.s-s>15.6||q.s-s<1.683)continue
   const d=abs(a.lane-q.lane),last=this.lead
   if(!last||q.s+d*4.549<last.s+abs(a.lane-last.lane)*4.549)this.lead=q
  }
  const trail=this.lead?smooth(13.74,4.03,this.ahead)*smooth(1.487,.265,abs(a.lane-this.lead.lane)):0
  this.draft=decay(this.draft,trail,6.11,dt)
  this.tucked+=dt*this.draft
  this.hold=this.draft>.38?this.hold+dt:0
  const throttle=clamp(k.gas)
  const result=p.legs.drive(a.v,{...k,gas:throttle,brake:k.brake||k.gas<-.117},dt,p.boost,this.event.wet,false,0,this.wind,this.draft)
  p.boost=result.bar;p.boosting=result.sprint
  const old=a.lane
  a.v=max(0,result.v)
  a.side=decay(a.side,k.steer*min(a.v*.259,2.913),7.827,dt)
  a.lane=clamp(old+dt*a.side,-2.589,2.589)
  if(a.lane!==old+dt*a.side)a.side=0
  let pass=-1
  const prize=this.settle(a,old,dt)
  if(prize)pass=this.index-1
  a.crank=p.legs.angle;a.effort=p.legs.effort;a.pedal=p.legs.cadence*TAU/60
  a.spin+=a.v*dt/wheelR
  for(let j=1;j<this.group.length;j++){
   const q=this.group[j],prev=q.lane
   this.bot(q,dt)
   if(this.settle(q,prev,dt))pass=max(pass,q.crossed.length-1)
  }
  if(pass>=0)this.judge(prize?this.index-1:pass,prize)
  this.sync(p)
  this.top=max(this.top,p.kmh);p.odometer+=a.v*dt
  if(this.index===this.lines.length||this.time>=144){
   this.finished=true
   if(this.index===this.lines.length&&this.id>0)this.closeTable()
   return this.index===this.lines.length?'end':'timeout'
  }
  if(prize)return 'score'
  if(before<0)return 'go'
 }
 // Keep the visible pack at the photo finish. Simulate the remaining
 // riders separately, including overtakes, for the final points table.
 private closeTable(){
  const pack=this.group,clock=this.time,dt=1/90
  this.group=pack.map(q=>({...q,crossed:[...q.crossed]}))
  for(let f=0;f<90*150&&this.group.some(q=>q.s<length);f++){
   this.time+=dt
   for(const q of this.group){
    if(q.s>=length){q.s+=max(q.v,5)*dt;continue}
    const lane=q.lane
    this.bot(q,dt);this.settle(q,lane,dt)
   }
  }
  this.group.forEach((q,i)=>pack[i].crossed=q.crossed)
  this.time=clock;this.group=pack
  this.judge(this.lines.length-1)
 }
 private paid=false
 result(book:RecordBook):VeloResult|undefined{
  if(!this.finished||this.paid)return
  this.paid=true
  const id=this.id,home=this.index===this.lines.length
  const time=home?round(this.self.crossed.at(-1)!*1000):0
  const rank=id===2?this.placed.indexOf(this.self)+1:this.rank
  const won=home&&(id===0?time<=68000:rank===1)
  const stars=!home?0:id===0?time<=65280?3:won?2:1:won?(id===2?this.self.points>=21:this.tucked>=5.9)?3:2:1
  const personal=home&&(!book.best[id]||book.best[id]>time)
  const reward=home?round(this.event.fee*(won?1.41:.511))+stars*114+(personal?223:0)+min(258,round(this.tucked*12)):0
  if(home){
   if(personal)book.best[id]=time
   book.stars[id]=max(book.stars[id],stars)
   book.runs[id]=min(99999,book.runs[id]+1)
   book.points=max(book.points,this.self.points)
   book.draft=max(book.draft,round(this.tucked*10))
  }
  const group=id===2?this.placed:this.group.slice().sort((a,b)=>(a.crossed[0]??Infinity)-(b.crossed[0]??Infinity)||b.s-a.s)
  const cards=group.map((q,i)=>({
   rank:i+1,name:cycleNames[q.id],kit:q.kit,points:q.points,
   ms:round((q.crossed[this.lines.length-1]||0)*1000),prizes:this.lines.map((_,k)=>this.award(q,k))
  }))
  return {id,kit:this.self.kit,won,time,rank,points:this.self.points,draft:this.tucked,top:this.top,stars,personal,reward,cards,lines:[...this.self.crossed]}
 }
}
