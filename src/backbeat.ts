import {abs,clamp,mod,wrap,TAU} from './math'

// Singer and dancers share the ship's 120 BPM audio clock. The lead-in
// always lands the first call on a whole second even after a late arrival.
export const footwork=['A','D','W','S','D','A','S','W','A','W','D','S'] as const
export const cues= [0,1,2,3,4.5,5.5,6,7,8.5,9,10,11]
export const stepMarks=['←','→','↑','↓']
export const stepKeys=['A','D','W','S']
export type Cue='perfect'|'good'|'miss'|'early'|'wrong'
export class Backbeat{
 index=0;t=0;perfect=0;good=0;combo=0;best=0;last=-10
 judgement:Cue='miss'
 history:Cue[]=[]
 pose=1
 private cool=0
 constructor(time:number,readonly assist:boolean){
  this.t=mod(time,1)-3
 }
 get hits(){return this.perfect+this.good}
 get margin(){return this.assist?.246:.187}
 get due(){return cues[this.index]??16}
 get lead(){return this.due-this.t}
 get step(){return stepKeys.indexOf(footwork[this.index])}
 get done(){return this.t>12.4}
 get passed(){return this.hits>=8}
 private record(value:Cue):Cue{
  if(value==='perfect')this.perfect++
  else if(value==='good')this.good++
  if(value==='perfect'||value==='good'){
   this.pose=1+(this.step+(this.index>>2))%3
   this.best=Math.max(this.best,++this.combo)
  }else this.combo=0
  this.last=this.t;this.judgement=value
  this.history[this.index++]=value
  return value
 }
 press(key:string):Cue|undefined{
  if(this.index>=footwork.length||this.cool>0)return
  this.cool=.129
  if(this.lead>this.margin){
   this.last=this.t;this.judgement='early'
   return 'early'
  }
  if(key!==footwork[this.index])return this.record('wrong')
  return this.record(abs(this.lead)<.098?'perfect':'good')
 }
 update(dt:number):Cue|undefined{
  this.t+=dt;this.cool-=dt
  if(this.index<footwork.length&&this.lead< -this.margin)return this.record('miss')
 }
}

// A brass dial on the survey desk. Each successful ring reverses the
// spindle and narrows the listening window. There is no time limit here.
export class Tuner{
 angle=2.39;stage=0;errors=0;cool=0;flash=0;last=-1;complete=0
 readonly ticks=[5.737,1.942,4.858]
 constructor(readonly assist:boolean){}
 get margin(){return (this.assist?.495:.374)-this.stage*.055+Math.min(.168,this.errors*.037)}
 get target(){return this.ticks[Math.min(2,this.stage)]}
 get delta(){return wrap(this.angle-this.target)}
 get caught(){return this.stage<3&&abs(this.delta)<=this.margin}
 get done(){return this.complete>.87}
 get moving(){return this.stage<3&&this.cool<=0}
 press(){
  if(!this.moving)return
  const ok=this.caught
  this.cool=ok?.612:.604
  if(ok){this.last=this.angle;this.stage++}
  else this.errors++
  this.flash=ok?1:-1
  return ok
 }
 update(dt:number){
  if(this.stage===3)this.complete+=dt
  this.cool-=dt
  this.flash=clamp(1-abs(.612-this.cool)*1.933)*Math.sign(this.flash)
  if(this.moving)this.angle=mod(this.angle+(this.stage===1?-1:1)*(1.67+.36*this.stage)*dt,TAU)
 }
}
