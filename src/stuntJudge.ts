import {abs,at,clamp,cos,dist,max,min,round,sin,type Pose,type P} from './math'
import type {Motor} from './motion'

export const targetScore=2650,meetTime=149
export type Trick='lift'|'rush'|'lean'|'apex'|'launch'|'soar'|'finish'
export type Arch=Pose&{s:number;type:Trick;r:number}
export const trickText:Record<Trick,string>={
 lift:'油门 + X 抬轮',rush:'时速达到 155',lean:'压弯 20°',apex:'穿过正中',launch:'瞄准跳台',soar:'空中按住 X',finish:'冲线'
}
export const layout:[number,Trick,number?][]=[
 [39,'lift'],[106,'apex'],[209,'rush'],[318,'launch'],[390,'soar'],[568,'rush'],
 [679,'apex',-3.72],[777,'apex',2.16],[846,'apex'],[934,'lean'],[1028,'lean'],
 [1160,'apex'],[1252,'lean'],[1390,'lean'],[1532,'apex'],[1678,'rush'],
 [1804,'apex'],[1891,'launch'],[1965,'soar'],[2112,'rush'],[2242,'apex',3.6],
 [2372,'apex',-3.94],[2504,'apex',3.62],[2636,'rush'],[2804,'apex'],
 [2948,'lean'],[3056,'lean'],[3157,'apex'],[3286,'apex'],[3391,'launch'],
 [3464,'soar'],[3603,'rush'],[3710,'finish']
]
export abstract class StuntJudge{
 abstract length:number
 abstract gates:Arch[]
 abstract pose(s:number,side?:number):Pose
 index=0;score=0;hits=0;stars=0;chain=0;best=0;stunts=0;distance=0
 note='';effect=0;bonus=0;completed=false;clock=0
 private bank=0
 private grab=0
 private last:P
 constructor(start:P){this.last=start}
 private armed=true
 get target(){return this.gates[this.index]}
 get win(){return this.completed&&this.score>=targetScore&&this.clock<=meetTime}
 get line(){
  const a=this.target
  return a?(this.index+1)+' / '+this.gates.length+'　·　'+trickText[a.type]:''
 }
 get grade(){return !this.win?'D':this.score>=5300?'S':this.score>=4450?'A':this.score>=3400?'B':'C'}
 get cash(){return this.win?830+round(this.score*.26):0}
 get result(){
  return this.grade+'　·　'+this.score+' / '+targetScore+' 分　·　过门 '+this.hits+' / '+this.gates.length+
   '　·　特技 '+this.stars+' 次　·　最长连中 '+this.best+(this.clock>meetTime?'　·　超时':'')
 }
 // Safe rescue before the next gate, with enough runway to rebuild speed.
 reset(){
  this.bank=this.grab=this.chain=this.effect=0
  this.armed=true
  const s=max(0,this.target.s-(this.target.type==='soar'?163:68))
  const loc=this.pose(s)
  this.last=loc
  return loc
 }
 update(p:Motor,t:number,dt:number){
  this.effect=max(0,this.effect-dt);this.clock=t
  if(t>meetTime||!p.bike||this.completed)return 'end'
  const a=this.target
  const f=(q:P)=>(q.x-a.x)*sin(a.yaw)-(q.z-a.z)*cos(a.yaw)
  const d=f(p),before=f(this.last),range=dist(p,a)
  if(range<55&&d<-.2)this.armed=true
  this.last=at(p.x,p.z)
  this.distance=clamp(a.s+d,0,this.length)
  if(p.impact>5)this.chain=0
  if(range<43&&p.kmh>47)this.bank=max(this.bank,abs(p.roll))
  if(p.air)this.grab=max(this.grab,p.trick)
  if(!this.armed||d<0||before>0&&range>52)return ''
  this.armed=false
  const side=abs((p.x-a.x)*cos(a.yaw)+(p.z-a.z)*sin(a.yaw))
  const hit=side<a.r&&p.speed>1.5&&cos(p.yaw-a.yaw)>.15
  const precise=hit&&side<2.116
  const style=hit&&(a.type==='lift'?p.wheelie>.255:a.type==='rush'?p.kmh>=155:a.type==='lean'?this.bank>.349:
    a.type==='soar'?this.grab>.61:a.type==='launch'?side<2.828:a.type==='finish'||precise)
  if(a.type==='finish'&&!hit){this.armed=true;return ''}
  if(hit){
   this.chain++;this.best=max(this.best,this.chain);this.hits++
   if(style){this.stars++;if(a.type==='soar')this.stunts++}
  }else this.chain=0
  this.bonus=hit?66+(precise?37:0)+(style?a.type==='soar'?255:a.type==='apex'?31:68:0)+min(this.chain,10)*3:0
  this.score+=this.bonus
  this.note=!hit?'漏门':style?({lift:'独轮起步',lean:'极限压弯',rush:'极速',launch:'对准跳台',soar:'飞燕展翅',finish:'冲线',apex:'正中'}[a.type]):precise?'正中':'过门'
  this.bank=this.grab=0;this.effect=1.25
  if(++this.index===this.gates.length){this.completed=true;return 'end'}
  return style?'stunt':hit?'pass':'miss'
 }
}
