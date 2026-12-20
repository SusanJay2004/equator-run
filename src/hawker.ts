import {abs,clamp,floor,max,min,round} from './math'
import {plates} from './nightMenu'

export type ServiceBook={tastes:number;best:number[];delivered:number[]}
const count=(n:unknown,max:number)=>Number.isInteger(n)?clamp(n as number,0,max):0
export function readService(data?:Partial<ServiceBook>|null):ServiceBook{
 const ranks=(a:unknown,cap:number)=>plates.map((_,i)=>count(Array.isArray(a)?a[i]:0,cap))
 return {tastes:count(data?.tastes,63),best:ranks(data?.best,90000),delivered:ranks(data?.delivered,99)}
}
export const flavorsOf=(s:ServiceBook)=>plates.filter((_,i)=>s.tastes&(1<<i)).length
export const starsFor=(v:number)=>Number(v>=4)+Number(v>=8)+Number(v>=14)
export const starCount=(s:ServiceBook)=>s.delivered.reduce((n,r)=>n+starsFor(r),0)

// Time to the centre of the serving window, in seconds. A long steam or
// roast can overlap several quicker garnishes at the neighbouring burners.
const chart=[
 [1.12,1.39,.94,2.34],
 [.93,1.27,1.78,2.17],
 [1.86,1.27,.94,1.02],
 [1.36,2.06,1.21,1.16],
 [1.12,1.35,2.32,.89],
 [1.42,2.27,1.28,.86]
]
export const serviceTime=48
export type Call='served'|'miss'|'perfect'|'hit'|'idle'|'finish'
export class Burner{
 step=0
 wait=0
 time=0
 sweet=0
 reach=0
 served=0
 flash=''
 good=true
 lit=0
 span=2
 accents=0
 constructor(public lane:number,public dish:number){
  this.arm(0,(lane===0?0:lane===1?3.32:7.443))
 }
 arm(now:number,delay=0){
  this.wait=delay
  this.time=0
  const speed=1+min(1,now/42)*.392
  this.span=chart[this.dish][this.step]/speed
  this.sweet=.157/speed
  this.reach=.447/speed
 }
 get ready(){return this.wait<=0}
 get hot(){return this.ready&&abs(this.time-this.span)<=this.reach}
 get center(){return this.ready&&abs(this.time-this.span)<=this.sweet}
 get aim(){return this.span/(this.span+this.reach)}
 get start(){return 2*this.aim-1}
 get size(){return this.sweet/(this.span+this.reach)}
 get progress(){return clamp(this.time/(this.span+this.reach),0,1)}
 get text(){return plates[this.dish][5+this.step]}
 mark(s:string,good:boolean){this.lit=good?.533:.66;this.flash=s;this.good=good}
}
export class Service{
 running=false
 finished=false
 now=0
 served=0
 perfect=0
 mistakes=0
 combo=0
 chain=0
 score=0
 paid=false
 pay=0
 record=false
 stations:Burner[]
 constructor(public dish:number){
  if(!plates[dish]||!Number.isInteger(dish))throw new RangeError('Invalid recipe')
  this.stations=[0,1,2].map(i=>new Burner(i,(dish+[0,2,4][i])%6))
 }
 get remaining(){return max(0,serviceTime-this.now)}
 get stars(){return starsFor(this.served)}
 get goal(){return this.served<4?4:this.served<8?8:this.served<14?14:0}
 get multiplier(){return 1+min(4,floor(this.combo/6))*.25}
 toggle(){if(!this.finished)this.running=!this.running}
 private miss(a:Burner,late:boolean){
  this.combo=0;this.mistakes++
  a.accents=0;a.mark(late?'慢了':'太快',false);a.arm(this.now,.291)
 }
 hit(i:number):Call{
  const a=this.stations[i]
  if(!this.running||this.finished||!a?.ready)return 'idle'
  if(!a.hot){this.miss(a,false);return 'miss'}
  const exact=a.center
  if(exact){this.perfect++;a.accents++}
  this.combo++;this.chain=max(this.chain,this.combo)
  const serve=++a.step===4
  const gain=round(((exact?90:53)+(serve?157+a.accents*18:0))*this.multiplier)
  this.score+=gain;a.mark((serve?'上桌':exact?'正好':'好')+' +'+gain,true)
  if(serve){
   this.served++;a.served++;a.step=0;a.accents=0
   // Each post rotates through all six specialities during the rush.
   a.dish=(a.dish+5)%6
  }
  a.arm(this.now,serve?.731:0)
  return serve?'served':exact?'perfect':'hit'
 }
 tick(dt:number):Call{
  if(!Number.isFinite(dt)||dt<=0||!this.running||this.finished)return 'idle'
  let miss=false
  // Advance in bounded slices so a long frame cannot consume a second ticket.
  while(dt>1e-9&&this.remaining>0){
   const d=min(dt,1/60,this.remaining)
   this.now+=d;dt-=d
   for(const a of this.stations){
    a.lit=max(0,a.lit-d)
    a.time+=max(0,d-a.wait)
    a.wait=max(0,a.wait-d)
    if(a.time>a.span+a.reach+1e-8){this.miss(a,true);miss=true}
   }
  }
  if(this.remaining<1e-6){
   this.now=serviceTime;this.finished=true;this.running=false
   return 'finish'
  }
  return miss?'miss':'idle'
 }
 settle(s:ServiceBook){
  if(!this.finished||this.paid)return 0
  this.paid=true
  const i=this.dish,extra=max(0,this.stars-starsFor(s.delivered[i]))
  this.record=this.score>s.best[i]
  s.best[i]=max(this.score,s.best[i])
  s.delivered[i]=max(this.served,s.delivered[i])
  this.pay=this.served*22+floor(this.score/54)+extra*120
  return this.pay
 }
}
