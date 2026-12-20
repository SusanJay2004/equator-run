import {abs,clamp,hypot,max,min,P,RNG} from './math'

export const singles=2.59,post=3.05,baseline=6.7,serviceLine=1.98
export const courtFloor=.194
export const tape=(x:number)=>1.524+.026*clamp((x/post)**2)
export const inCourt=(p:P)=>abs(p.x)<=singles&&abs(p.z)<=baseline
export type Side=0|1
export const other=(p:Side)=>(1-p) as Side
export const sign=(p:Side)=>p===0?1:-1
export type Bird=P&{y:number}
export type Stroke='clear'|'drop'|'smash'
export const shotName={clear:'高远',drop:'吊球',smash:'扣杀'}
const g=9.807,lift=1.126,drag=.187
const horizontal=(d:number)=>Math.expm1(d*drag)
// xz uses quadratic resistance. Gravity and a linear damping term govern
// the vertical component. The analytic solution keeps line calls identical
// for a replay, the predictive footwork target and real-time play.
export class BirdFlight{
 d:number;stretch:number;cross:number;clearance:number;speed:number;cut:number
 meet:number;peak:number;last:number;high:number
 constructor(public start:Bird,public end:P,public duration:number,public drift=0,public serve=false){
  this.d=hypot(end.x-start.x,end.z-start.z)
  this.stretch=max(.00001,this.d*drag)
  this.cut=horizontal(this.d)
  const fraction=clamp(start.z/(start.z-end.z||1))
  this.cross=duration*this.timeAt(fraction)
  const net=this.at(this.cross)
  this.clearance=net.y-tape(net.x)
  const v0=lift*(g*duration/lift-start.y)/(-Math.expm1(-lift*duration))-g/lift
  this.speed=hypot(this.cut/(drag*duration),v0)
  this.peak=clamp(Math.log(max(.001,1+lift*v0/g))/lift,0,duration)
  this.high=this.height(this.peak)
  // Contact is legal only after the shuttle has passed the net. The
  // forecast stops on the descending side of the shot.
  this.meet=this.descending(1.517)
  this.last=this.descending(.272)
 }
 timeAt(fraction:number){return Math.expm1(fraction*this.stretch)/max(.00001,this.cut)}
 height(t:number){
  const {duration,start}=this
  const vertical=Math.expm1(-lift*t)/Math.expm1(-lift*duration)
  return start.y+(duration*g/lift-start.y)*vertical-t*g/lift
 }
 at(time:number):Bird{
  const {start,end,stretch,duration}=this
  const t=clamp(time,0,duration)
  const u=t>=duration?1:Math.log1p(t/duration*this.cut)/stretch
  return {x:start.x+(end.x-start.x)*u+this.drift*4*u*(1-u),
   y:max(0,this.height(t)),z:start.z+(end.z-start.z)*u}
 }
 descending(y:number){
  let lo=max(this.peak,this.cross+.024),hi=this.duration
  if(this.height(lo)<=y)return min(lo,hi)
  for(let k=0;k<13;k++){
   const m=(lo+hi)*.5
   if(this.height(m)>y)lo=m;else hi=m
  }
  return hi
 }
 contact(kind:Stroke){
  return kind==='smash'?this.descending(2.238):kind==='drop'?this.descending(1.275):this.meet
 }
 judge(side:Side){
  if(this.clearance<.023)return 'net'
  if(!inCourt(this.end)||this.end.z*sign(side)>=0)return 'out'
  if(this.serve&&(abs(this.end.z)<serviceLine||this.start.x*this.end.x>0))return 'short'
  return 'in'
 }
}
export type StrokePlan={kind:Stroke;side:Side;aim:number;deep:number;quality:number;serve:boolean;wind:number}
export function strike(p:Bird,plan:StrokePlan,rng:RNG){
 const {quality:q,side,aim,deep,kind,serve,wind}=plan
 const s=sign(side)
 // An underarm high or low serve always starts diagonally. Harder,
 // later contact carries more lateral spread, especially in crosswinds.
 const off=(1-q)**1.41,hard=kind==='smash',drop=kind==='drop'
 const bounce=serve?(drop?2.759:5.875):hard?4.19:drop?1.345:5.873
 const length=bounce+deep*(serve?.214:hard?1.057:drop?.641:.536)+rng.range(-1,1)*off*(serve?.451:3.249)
 const line=serve?-Math.sign(p.x||s)*(1.452+.524*abs(aim)):aim*(hard?2.193:drop?2.092:2.187)
 const x=line+rng.range(-1,1)*off*(serve?.354:hard?2.449:2.1)+wind*(.094+.237*off)
 const end={x,z:-max(.472,length)*s}
 const d=hypot(end.x-p.x,end.z-p.z)
 const drive=serve?drop?.799+min(1,d/10)*.184:1.642+min(1,d/12)*.271:
  hard?.341+.0184*d+(1-q)*.173:drop?.703+.033*d+(1-q)*.102:1.155+.052*d+q*.081
 const target=.023+(drop?.074:hard?.113:.29)
 let f=new BirdFlight(p,end,drive,wind*.143,serve)
 const protect=serve||!hard&&q>.312||hard&&p.y>1.535&&q>.39
 if(protect&&f.clearance<target){
  // Increase loft just enough to clear the tape. Do not make a late,
  // below-net smash magically climb from underneath the shuttle.
  let lo=drive,hi=2.376
  for(let j=0;j<8;j++){
   const t=(lo+hi)*.5,a=new BirdFlight(p,end,t,wind*.143,serve)
   if(a.clearance<target)lo=t
   else hi=t
  }
  f=new BirdFlight(p,end,hi,wind*.143,serve)
 }
 return f
}
