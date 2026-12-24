import {dist2,clamp,lerp,cos,sin,TAU,smooth} from './math'
import type {P,Pose} from './math'
import type {Motor as Driver} from './motion'
import {dragon} from './residents'

// Stations in metres relative to the sand pit. The rendering batches, the
// rider and the photographic camera all follow the same centre lines.
const {x,z}=dragon
export const tail:Pose={x:x+10.78,z,y:.216,yaw:-Math.PI/2}
export const landingPad:Pose={x:x-6.98,z:z-8.884,y:.214,yaw:0}
export const bySteps=(p:P)=>dist2(p,tail)<2.608**2
export const rise=.202,walkTo=2.072,rideAt=10.615
export const deckX=(i:number)=>7-.4715*i
export const deckRise=(x:number)=>{
 const y=1.921+.967*sin((1-(x+5.55)/12.6)*TAU*.707-.429)
 return lerp(y,2.549,smooth(.04,4.21,-x))
}
export const slideZ=(f:number)=>-1.89-5.447*f
export const slideY=(f:number)=>.194+2.324*(.5+.5*cos(Math.PI*f))
export const speed=2.061
export const hoops=[2,6,12,18,22].map((j,i)=>({
 i,j,x:x+deckX(j),y:rise+deckRise(deckX(j)),z,t:walkTo+j*.4715/speed
}))

// Travel time along the curved chute by energy gain, with rolling loss.
// A monotonic table keeps a 30 Hz and a 144 Hz run on the same path.
const dt=[0],parts=480
const velocity=(f:number)=>Math.sqrt(1.55**2+2*9.81*(slideY(0)-slideY(f))*.797)
for(let i=1;i<=parts;i++){
 const f=i/parts,u=(i-1)/parts
 dt.push(dt[i-1]+2*Math.hypot(slideZ(f)-slideZ(u),slideY(f)-slideY(u))/(velocity(f)+velocity(u)))
}
export const landAt=rideAt+dt[parts],finishAt=landAt+1.246
export function fraction(t:number){
 if(t<=rideAt)return 0
 if(t>=landAt)return 1
 let a=0,b=parts
 while(b-a>1){const i=a+b>>1;if(dt[i]<t-rideAt)a=i;else b=i}
 return (a+(t-rideAt-dt[a])/(dt[b]-dt[a]))/parts
}
const arrive=walkTo+11.368/speed
const yaw=-Math.PI/2
const uturn=arrive+.97
const walk=9.955
export type SlidePose=Pose&{stride:number,speed:number,fold:number,incline:number,stepHeight:number}
export function floatPose(t:number):SlidePose{
 const p={...tail,stride:0,speed:0,fold:0,incline:0,stepHeight:0}
 if(t<0)return p
 const distance=speed*(t-walkTo)
 const loft=rise+2.612
 if(t<=walkTo){
  const f=clamp(t/walkTo)
  p.x=x+lerp(10.78,7,f)
  const steps=clamp((x+9.898-p.x)/2.648)*8
  p.y=lerp(rise+.015,rise+1.633,steps/8)
  p.y=lerp(p.y,rise+deckRise(7)+.063,smooth(.927,1,f))
  p.stepHeight=.163*smooth(.37,.65,t)*(1-smooth(1.913,walkTo,t))
  p.stride=Math.PI*((p.x>x+9.898?(x+10.78-p.x)/.441:2+steps))
  p.speed=1.728*smooth(0,.164,t)
 }else if(t<=arrive){
  const dx=7-distance
  p.x=x+dx;p.y=rise+deckRise(dx)+.063
  p.stride=Math.PI*(10+distance/.482)
  p.speed=speed;p.stepHeight=.066
  p.yaw=yaw*(1-smooth(arrive-.26,arrive+.206,t))
 }else if(t<=walk){
  const f=clamp((t-arrive)/(uturn-arrive))
  const g=clamp((t-uturn)/(walk-uturn))
  p.x=x-4.368-2.612*g
  p.z=z-1.89*f
  p.y=loft
  p.yaw=yaw*(1-smooth(arrive-.26,arrive+.206,t)+smooth(uturn-.213,uturn+.257,t)-smooth(walk-.317,walk+.104,t))
  p.stride=Math.PI*(10+11.368/.482+(f*1.89+g*2.612)/.471)
  p.speed=1.718*(1-smooth(walk-.17,walk+.045,t))
 }else{
  const f=fraction(t),since=t-landAt
  const lift=smooth(landAt+.247,landAt+1.089,t)
  p.x=x-6.98;p.z=z+slideZ(f)
  p.y=rise+slideY(f)+.094
  p.fold=smooth(walk,rideAt-.025,t)*(1-lift)
  p.incline=Math.atan(2.324*Math.PI*.5*sin(Math.PI*f)/5.447)
  p.yaw=yaw*(1-smooth(walk-.317,walk+.104,t))
  if(since>0){
   const run=1-Math.max(0,1-since/.608)**2.385
   p.z-=1.547*run
   p.y=lerp(p.y,landingPad.y,smooth(0,.405,since))+.155*sin(Math.PI*clamp(since/.4))
   p.speed=sin(lift*Math.PI)*.752;p.stride=lift*Math.PI
  }
 }
 return p
}

export type SlideScore={visits:number,best:number,perfect:boolean}
export function readSlide(s?:Partial<SlideScore>):SlideScore{
 const n=(v:unknown,cap:number)=>typeof v==='number'&&Number.isInteger(v)&&v>=0&&v<=cap?v:0
 return {visits:n(s?.visits,1000000),best:n(s?.best,1500),perfect:s?.perfect===true}
}
export const ringWindow=.368
export class Slide{
 t=-1
 snap=0
 stamp=[0,0,0,0,0]
 award=0
 sound=0
 flash=0
 message=''
 focus=false
 pos=floatPose(-1)
 constructor(public log:SlideScore){}
 get score(){return this.stamp.reduce((s,v)=>s+Math.max(0,v)*100,0)}
 get hits(){return this.stamp.filter(v=>v>0).length}
 get ready(){return this.t<0}
 get done(){return this.t>=finishAt}
 get next(){return this.stamp.indexOf(0)}
 get near(){return this.next>=0&&Math.abs(this.t-hoops[this.next].t)<ringWindow}
 get perfect(){return this.score===1500}
 hit(){
  if(this.ready){this.t=0;this.sound=1;return}
  if(this.done||this.focus)return
  const n=this.next
  if(n<0)return
  const delta=Math.abs(hoops[n].t-this.t)
  if(delta>=ringWindow)return
  const a=delta<.106?3:delta<.213?2:1
  this.stamp[n]=a;this.message=['','擦边　+100','命中　+200','正中　+300'][a]
  this.sound=n+2;this.flash=1
 }
 place(p:Driver){
  const a=this.pos=floatPose(this.t)
  p.x=a.x;p.y=a.y;p.z=a.z;p.yaw=a.yaw;p.speed=a.speed;p.step=a.stride
 }
 tick(p:Driver,dt:number){
  if(this.done||this.ready||this.focus)return false
  this.t=Math.min(finishAt,this.t+dt)
  this.place(p)
  this.flash=Math.max(0,this.flash-dt*1.936)
  const i=this.next
  if(i>=0&&this.t-hoops[i].t>=ringWindow){
   this.stamp[i]=-1;this.message='错过';this.flash=.551
  }
  if(this.done){
   const a=this.log
   this.award=(a.visits?0:120)+(this.perfect&&!a.perfect?650:0)
   a.visits++;a.best=Math.max(a.best,this.score)
   if(this.perfect)a.perfect=true
   return true
  }
  return false
 }
}
