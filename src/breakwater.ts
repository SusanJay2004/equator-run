import {abs,at,clamp,cos,dist,heading,hypot,lerp,max,min,mix,offset,Pose,P,sin,wrap} from './math'
import {flightPad,skiff} from './liner'
import {heliCruise,type Motor as Driver,type Input} from './motion'

// The sea treatment crosses below two lanes of the viaduct. The air route
// climbs over Tanjong and Chinatown, then dives down the centre of the bay.
const passages=[
 [
  [-393,974,-1.65,27],[-548,950,-1.65,30],[-708,1008,-1.65,31],[-871,1026,-1.65,32],
  [-1013,921,-1.65,29],[-1160,828,-1.65,33],[-1196,654,-1.65,35],[-1243,493,-1.65,31],
  [-1190,311,-1.65,31],[-1251,171,-1.65,36]
 ],
 [
  [-372,947,68,36],[-573,900,155,49],[-558,671,228,57],[-590,471,262,57],[-386,268,268,58],
  [-34,185,232,60],[156,182,148,51],[318,252,102,43],[446,233,63,46]
 ]
]
export type Passage=Pose&{r:number}
export const departures=[skiff,{...flightPad,y:flightPad.y+.31,yaw:-Math.PI*.5}]
export const seaLanes=passages.map((gates,i)=>gates.map(([x,z,y,r],j)=>{
 const prev=gates[j-1],from=prev?at(prev[0],prev[1]):departures[i]
 return {x,z,y,r,yaw:heading(from,{x,z})}
}))
export type ChaseEvent='takeoff'|'gate'|'direct'|'flare'|'evade'|'wound'|'lock'|'rocket'|'wreck'|'end'|'late'
type V=P&{y:number}
export const range3=(a:V,b:V)=>hypot(a.x-b.x,a.z-b.z,a.y-b.y)
export class Breakwater{
 readonly gates:Passage[]
 readonly spawn:Pose
 readonly budget:number
 i=0;t=0;leg=0;centre=0
 timer=7.41
 flare=0;cool=0;evaded=0;strikes=0
 warning=0;flash=0;banner=0;detail=''
 wave=0
 private mark:V|null=null
 private missile:V|null=null
 private firing=false
 private deflected=false
 private held=0
 private buffer=false
 coPilot=false
 constructor(readonly air:boolean,public assist:boolean,route?:{gates:Passage[];spawn:Pose}){
  const j=+air
  this.gates=route?.gates??seaLanes[j]
  this.spawn=route?.spawn??departures[j]
  this.budget=air?129:116
 }
 get target(){return this.gates[this.i]}
 get done(){return this.i===this.gates.length}
 get mode(){return this.air?'heli':'boat'}
 get shot(){return this.missile}
 get lock(){return this.timer<2.64&&this.timer>=0}
 get travel(){return this.timer<1.09&&this.timer>0}
 get window(){return this.timer<(this.assist?1.46:1.06)&&this.timer>0}
 get countdown(){return max(0,this.budget-this.t)}
 get start(){return this.air?1.18:.035}
 get broken(){return this.t>=this.budget}
 get controls(){return this.air?'W 前进 · A D 转向 · 空格上升 · X 下降':'W 加速 · A D 转向 · 空格刹车'}
 private launch(p:Driver,d:Pose=this.spawn){
  p.mode=this.mode
  p.move(d)
  p.durability=p.boost=100
  this.timer=7.41;this.leg=this.t;this.held=.55
  this.firing=this.deflected=this.buffer=false
  this.cool=this.flare=this.warning=this.flash=this.banner=0
  this.mark=this.missile=null
 }
 begin(p:Driver){
  this.i=this.t=this.wave=this.centre=this.strikes=this.evaded=0
  this.launch(p)
 }
 recover(p:Driver){
  const from=this.gates[this.i-1]
  if(!from||!this.target||this.broken){this.begin(p);return}
  this.launch(p,{...from,yaw:heading(from,this.target)})
 }
 decoy(){
  if(!this.done&&this.cool<=0)this.buffer=true
 }
 control(p:Driver,k:Input,dt:number){
  if(this.done)return k
  this.held=max(0,this.held-dt)
  if(this.air&&this.i===0&&abs(p.x-this.spawn.x)<15&&p.y<30.8){
   return {...k,steer:0,strafe:0,lift:1,gas:0,brake:false}
  }
  if(!this.coPilot||k.gas<=.07)return k
  const target=this.target
  const angle=wrap(heading(p,target)-p.yaw),d=dist(p,target)
  // Leave braking, power and deliberate countersteer to the driver. Feed
  // just the same analogue inputs as an ordinary controller, never snap.
  if(abs(k.steer)>.19)this.held=.294
  const steer=this.held>0?k.steer:clamp(angle*(this.air?2.42:2.172),-1,1)
  let throttle=clamp(1-(abs(angle)-.495)*.77,.13,1),lift=k.lift
  if(this.air){
   const dy=target.y-p.y
   const rate=heliCruise(k.boost),next=this.gates[this.i+1]
   // Allow the rotors to lose forward speed before banking. A long
   // straight can still use full collective at either cruise speed.
   const turn=next?abs(wrap(next.yaw-target.yaw)):0
   const corner=clamp(49/(.526+turn),32,rate)
   const approach=clamp((d-target.r-26)/(rate*1.69))
   const cornerSpeed=lerp(corner,rate,approach)
   const need=(abs(dy)-target.r*.32)/16.3+.262
   const speed=min(cornerSpeed,(d+6)/max(.21,need))
   throttle*=clamp(speed/rate,.142,1)
   if(abs(lift)<.07)lift=clamp((dy-p.vy*.184)/max(6.2,14.1*d/max(24,speed)), -1,1)
  }
  return {...k,steer,lift,gas:k.gas*throttle}
 }
 pursuer(p:Driver,n=0):Pose{
  const ride=this.t<1.44?1-this.t/1.44:0
  const swing=sin(this.t*.783+n*2.72),u=sin(this.t*.545+n*Math.PI+1.77)
  const q=offset(p,p.yaw,-4+29*u+ride*6,(n?1:-1)*(11+swing*4.5))
  const bridge=this.air?0:clamp((148-abs(q.x+480))/86)
  const y=p.y+(this.air?7:8)+cos(2.1*this.t+n)*1.32+22*ride+14*bridge
  return {...q,y,yaw:heading(q,p)}
 }
 private toast(detail:string){this.detail=detail;this.banner=1.32}
 private salvo(p:Driver,dt:number):ChaseEvent|undefined{
  this.timer-=dt
  let event:ChaseEvent|undefined
  if(this.timer<2.64&&this.timer+dt>=2.64)event='lock'
  if(this.buffer&&this.cool<=0){
   this.flare=this.assist?1.477:1.08
   this.cool=3.63
   event='flare'
  }
  this.buffer=false
  if(this.timer<1.09&&!this.firing){
   this.firing=true;this.deflected=false
   this.mark=this.pursuer(p,this.wave%2)
   event='rocket'
  }
  if(!this.firing)return event
  const origin=this.mark!,time=clamp(1-this.timer/1.09)
  if(this.flare>0&&this.timer<this.flare)this.deflected=true
  const side=this.deflected?24*time**2:0,goal=offset(p,p.yaw,0,this.wave%2?side:-side)
  this.missile={...mix(origin,goal,time),y:lerp(origin.y,p.y+1.03,time)+sin(time*3.142)*1.47}
  if(this.timer>0)return event
  const blocked=this.deflected
  this.wave++
  this.firing=false;this.missile=null
  this.timer=6.4+.54*cos(this.t*2.913)+(this.assist?.64:0)
  if(blocked){
   this.evaded++;p.durability=min(100,p.durability+6);this.flash=.5
   this.toast('诱饵生效　·　耐久 +6')
   return 'evade'
  }
  this.warning=.54;this.strikes++
  p.durability=max(0,p.durability-(this.assist?15:21))
  this.toast('追踪弹命中　·　红框时按 K 干扰')
  return 'wound'
 }
 update(p:Driver,dt:number):ChaseEvent|undefined{
  if(this.done)return
  this.t+=dt
  this.banner=max(0,this.banner-dt)
  this.warning=max(0,this.warning-dt)
  this.flash=max(0,this.flash-dt)
  this.cool=max(0,this.cool-dt);this.flare=max(0,this.flare-dt)
  const action=this.salvo(p,dt)
  if(this.broken)return 'late'
  if(p.durability<=0)return 'wreck'
  const q=this.target,d=range3(p,q)
  if(d<q.r){
   const side=(p.x-q.x)*cos(q.yaw)+(p.z-q.z)*sin(q.yaw)
   const perfect=hypot(side,p.y-q.y)<q.r*.57
   this.i++;this.leg=this.t
   this.centre+=+perfect
   if(this.done)return 'end'
   if(perfect){
    p.durability=min(100,p.durability+4)
    this.toast('贴近圆心　·　耐久 +4')
   }
   return perfect?'direct':'gate'
  }
  return action
 }
}
