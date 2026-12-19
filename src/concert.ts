import {abs,at,clamp,dist2,max,min,mod,round} from './math'
import {hall} from './airfield'

export const concertPose={x:hall.x+15.3,z:hall.z,y:.16,yaw:-Math.PI/2}
export const venue=(p:{x:number;z:number})=>dist2(p,hall)<20**2
export const bpm=120,beat=60/bpm,leadIn=3,songDuration=32,showLength=songDuration+leadIn+1.36
export const timing=.168,perfectTiming=.073
export const concertGoal=72
export const laneKeys=['D','F','J','K']
export const laneColors=['#38e8fe','#81f3a0','#ffd36c','#ff6f9e']
export function inputLane(key:string){
 const i=laneKeys.indexOf(key.slice(3))
 if(i>=0&&key.startsWith('Key'))return i
 if(/^Digit[1-4]$/.test(key))return Number(key.slice(-1))-1
 return ['ArrowLeft','ArrowDown','ArrowUp','ArrowRight'].indexOf(key)
}
const rhythm=[
 '0...1...2...3...','3...1...2...0...','0...2...1.2.3...','1...3...2...0...',
 '0.1.2...0.3.2...','3...2.1.0...3...','1.0.3...2.1.0...','3...1...2.3.1...',
 'a...2...1...a...','0.1.3...2.0.3...','b...0.3.2...1...','2.1.0...3...b...',
 '0.1.2.3.1.2.3...','3.2.1...0.3.2.0.','a...b...0.1.2.3.','b...0...2...a...'
]
export type Note={time:number;lane:number;judgement:0|1|2|-1}
export function concertChart(){
 const notes:Note[]=[]
 rhythm.forEach((bar,i)=>{
  for(const [j,ch] of [...bar].entries()){
   if(ch==='.')continue
   const time=(i*16+j)*beat/4+leadIn
   for(const lane of ch==='a'?[0,3]:ch==='b'?[1,2]:[Number(ch)])notes.push({time,lane,judgement:0})
  }
 })
 return notes
}
export type TapSound='tap0'|'tap1'|'tap2'|'tap3'
export class Concert{
 notes=concertChart()
 elapsed=0;good=0;perfect=0;misses=0;stray=0;combo=0;best=0
 last=-5;lastLane=0;verdict='';offset=0
 lights=[-5,-5,-5,-5]
 pulses=[-5,-5,-5,-5]
 get hits(){return this.good+this.perfect}
 get percent(){return clamp((this.perfect+this.good*.72-this.stray*.47)/this.notes.length)*100}
 get score(){return round(this.percent*100)}
 get pass(){return this.score>=concertGoal*100}
 get done(){return this.elapsed>=showLength}
 get clock(){return this.elapsed-leadIn}
 get grade(){return this.score>=9750?'S':this.score>=9000?'A':this.score>=8000?'B':this.pass?'C':'D'}
 get energy(){return clamp(1-(this.elapsed-max(...this.lights))/.47)}
 tap(lane:number,delta=0){
  if(this.done||this.elapsed<leadIn-.48||this.elapsed>leadIn+songDuration||lane<0||lane>3||!Number.isInteger(lane))return
  const t=this.elapsed+clamp(delta,0,.078)
  if(t-this.pulses[lane]<.066)return
  this.pulses[lane]=t
  let target:Note|undefined,best=timing
  for(const n of this.notes){
   if(n.time>t+timing)break
   if(n.lane!==lane||n.judgement!==0)continue
   const error=abs(n.time-t)
   if(error<=best){target=n;best=error}
  }
  this.last=t;this.lastLane=lane
  if(!target){
   this.stray++;this.combo=0;this.verdict='空拍';this.offset=0;return
  }
  this.offset=round((t-target.time)*1000)
  if(best<perfectTiming){this.perfect++;target.judgement=2;this.verdict='PERFECT'}
  else{this.good++;target.judgement=1;this.verdict='GOOD'}
  this.best=max(this.best,++this.combo)
  this.lights[lane]=t
  return ('tap'+lane) as TapSound
 }
 update(dt:number){
  this.elapsed+=dt
  for(const n of this.notes){
   if(n.time+timing>=this.elapsed)break
   if(!n.judgement){
    n.judgement=-1;this.misses++;this.combo=0
    this.last=this.elapsed;this.verdict='MISS';this.offset=0;this.lastLane=n.lane
   }
  }
 }
}
