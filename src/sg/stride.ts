import {smooth,lerp,mod,TAU,sin,cos,wrap,clamp} from '../math'

// Step distance in the world, shared by the motor's presentation clock,
// the two floor probes and the ankle targets. Velocities are independent.
export function stepMetres(speed:number){
 // Roll from a walking step to a cadence target. Stride and cadence
 // both increase through the jog, instead of a flurry of short steps.
 const walk=.599+.165*smooth(.50,1.818,speed)
 const minute=143+33*smooth(1.77,3.45,speed)+24*smooth(3.12,6.12,speed)+54*smooth(5.72,9.77,speed)
 return lerp(walk,speed*60/minute,smooth(1.36,1.91,speed))
}
export const stepRate=(speed:number)=>Math.PI/stepMetres(speed)
export const work=(speed:number)=>smooth(.022,.913,speed)
export const dash=(speed:number)=>smooth(2.86,6.01,speed)

// Hermite interpolation of the airborne ankle. Units are metres and the
// derivatives at lift-off and heel-strike equal the speed of the ground.
export function recover(q:number,plant:number,centre:number,span:number){
 const v=(q-plant)/(1-plant),d=span*(1-plant)
 const a=span*(plant-centre),z=-span*centre
 const back=.705+.024*(span-3.36),front=-.411-.036*(span-3.36)
 const chunk=(v:number,w:number,lo:number,hi:number,m:number,n:number)=>{
  const v2=v*v,v3=v2*v
  return lo+(hi-lo)*(3*v2-2*v3)+w*((v3-2*v2+v)*m+(v3-v2)*n)
 }
 if(v<.139)return chunk(v/.139,.139,a,back,d,0)
 if(v<.41)return chunk((v-.139)/.271,.271,back,.317,0,-2.76)
 if(v<.812)return chunk((v-.41)/.402,.402,.317,front,-2.76,0)
 if(v<.943)return chunk((v-.812)/.131,.131,front,z-.041,0,.58)
 return chunk((v-.943)/.057,.057,z-.041,z,.58,d)
}
export function pace(phase:number,speed:number,side:number,across=0){
 const cycle=mod(phase/TAU+(side<0?.5:0),1)
 const running=dash(speed)
 // Double support at a walk. At a sprint there are two short airborne
 // intervals per cycle. Match ground speed exactly between plant and release.
 const span=2*stepMetres(speed)
 const contact=lerp(.604-.102*smooth(1.34,3.182,speed),(.793-.032*running)/span,smooth(2.57,4.08,speed))
 const plant=contact*(1-(.491-.06*running)*across)
 const centre=plant*lerp(.449-.134*running,.50,across)
 const transfer=smooth(plant,1,cycle)
 const travel=span*(cycle-centre-transfer)
 let along=cycle<=plant||!running?travel:lerp(travel,recover(cycle,plant,centre,span),running)
 // Keep support linear. Round off only the airborne overshoot so that
 // reversing the trailing foot cannot bring both ankles to the same point.
 const limit=span*plant*.5
 if(cycle>plant&&across){
  const edge=span*(along>0?plant-centre:centre)
  const dx=Math.abs(along)-edge
  if(dx>0)along=lerp(along,Math.sign(along)*(edge+.016*Math.tanh(dx/.016)),across)
 }
 return {cycle,running,plant,along,limit}
}

// Toe bearing follows the path even though the camera always faces forward.
// Reversing along a diagonal trades the lead foot for the trailing foot.
export function bearing(side:number,forward:number){
 const reverse=smooth(.068,.605,-forward)
 return Math.atan2(side,Math.hypot(forward,.207))*(1.-2*reverse)
}
export function footing(phase:number,speed:number,side:number,id:number,axisX=0,axisF=1,heading?:number){
 const m=work(speed),sign=id===1||id===2?-1:1
 const toe=heading??bearing(axisX,axisF),slip=Math.abs(axisX*cos(toe)-axisF*sin(toe))
 const shift=smooth(.06,.88,slip)
 const {cycle:q,running:r,plant,along,limit}=pace(phase,speed,side,Math.max(shift,.574*Math.abs(axisX),-axisF*.774*dash(speed)))
 const stagger=[.106,.068,.134,.117][id]
 const outside=.083-.027*r+(.026+.027*r)*Math.abs(axisX)*(1-shift)+.024*Math.max(0,-axisF)+(.029+limit*slip)*shift
 const x=lerp((id%2?.155:.132)*side,side*cos(toe)*outside-along*axisX,m)
 const z=lerp(.012+stagger*sign*side,along*axisF+side*sin(toe)*outside,m)
 // Ground probes at mid-sole rather than at the raised ankle.
 const open=lerp((.128+.053*(id%2)+.043*side)*side,.061*side+toe,m)
 return {x,z:z-.043,ankle:z,plant,running:r,cycle:q,open,shift,toe}
}

export type Footing=ReturnType<typeof footing>&{turn?:number;lift?:number}
// A look change should move the view immediately. On the ground, pivot
// on the trailing sole and take a short lifted step with the other one.
export class TurnSteps{
 private soles:number[]=[]
 private foot=-1
 private at=0
 private span=0
 private from=0
 private end=0
 private last=0
 private lastYaw=0
 private next=0
 reset(){this.soles.length=0;this.foot=-1}
 sample(yaw:number,time:number,speed:number,feet:Pick<Footing,'x'|'ankle'|'z'|'lift'|'open'|'turn'>[]){
  if(speed>.87){this.reset();return}
  if(!this.soles.length){
   this.soles.push(yaw,yaw);this.last=time;this.lastYaw=yaw
   return
  }
  const dt=time-this.last
  const rate=dt>.0001?clamp(wrap(yaw-this.lastYaw)/dt,-5,5):0
  this.last=time;this.lastYaw=yaw
  for(let i=0;i<2;i++){
   // Limit knee torsion even for a single mouse event of half a turn.
   const diff=wrap(this.soles[i]-yaw)
   if(Math.abs(diff)>.587)this.soles[i]=yaw+Math.sign(diff)*.587
  }
  let lift=0
  if(this.foot!==-1){
   const u=clamp((time-this.at)/this.span)
   const reach=this.from+this.end*smooth(0,1,u)
   this.soles[this.foot]=yaw+clamp(wrap(reach-yaw),-.587,.587)
   lift=.061*sin(Math.PI*u)**2
   if(u>=1){this.next=1-this.foot;this.foot=-1}
  }
  if(this.foot===-1&&speed<.2){
   const a=wrap(yaw-this.soles[0]),b=wrap(yaw-this.soles[1])
   const magnitude=Math.max(Math.abs(a),Math.abs(b))
   if(magnitude>.176||magnitude>.069&&Math.abs(a-b)>.139){
    this.foot=Math.abs(a)>Math.abs(b)+.007?0:Math.abs(b)>Math.abs(a)+.007?1:this.next
    this.at=time
    this.span=.218-.063*smooth(.65,3.75,Math.abs(rate))
    this.from=this.soles[this.foot]
    this.end=wrap(yaw-this.from)+clamp(rate*this.span*.692,-.251,.251)
   }
  }
  const gain=1-smooth(.14,.87,speed)
  for(let i=0;i<2;i++){
   const f=feet[i],turn=gain*wrap(this.soles[i]-yaw)
   if(Math.abs(turn)<1e-6&&(i!==this.foot||!lift))continue
   const c=cos(turn),s=sin(turn)
   const x=c*f.x-s*f.ankle,z=s*f.x+c*f.ankle
   f.x=x;f.z+=z-f.ankle;f.ankle=z;f.open+=turn
   f.turn=turn
   if(i===this.foot)f.lift=gain*lift
  }
 }
}

interface Anchor{cycle:number;x:number;z:number;yaw:number;course:number}
export class Planted{
 private pins:(Anchor|undefined)[]=[]
 private turns=new TurnSteps()
 private previous=-1
 private model=-1
 private last:{x:number;z:number}|undefined
 reset(){
  this.turns.reset();this.previous=-1;this.pins.length=0;this.last=undefined
 }
 sample(p:{x:number;z:number;yaw:number;step:number;stride:number;speed?:number;axisX?:number;axisF?:number;ankleTurn?:number},id:number,clock:number,allow:boolean){
  if(id!==this.model||clock<this.previous||clock-this.previous>.21||!allow||
   this.last&&Math.hypot(p.x-this.last.x,p.z-this.last.z)>.88)this.reset()
  this.model=id;this.previous=clock;this.last={x:p.x,z:p.z}
  const c=cos(p.yaw),s=sin(p.yaw),g=smooth(.36,1.06,p.stride)
  const feet:Footing[]=[-1,1].map((side,i)=>{
   const f:Footing=footing(p.step,p.stride,side,id,p.axisX,p.axisF,p.ankleTurn)
   const {cycle:q,plant}=f
   // Travel directions and speeds can change within a planted step.
   // Hold its bearing in world space until toe-off. Blend out support
   // on hard pivots, jumps, teleports and when returning to rest.
   if(!allow||q>plant+.097||!g){this.pins[i]=undefined;return f}
   const x=p.x+c*f.x-s*f.ankle,z=p.z+s*f.x+c*f.ankle
   const pin=this.pins[i]
   if(!pin&&g<.981)return f
   if(!pin||q<pin.cycle-.001){
    this.pins[i]={cycle:q,x,z,yaw:p.yaw+f.open,course:p.yaw}
    return f
   }
   pin.cycle=q
   const dx=pin.x-x,dz=pin.z-z,d=Math.hypot(dx,dz)
   const bend=Math.abs(wrap(pin.course-p.yaw))
   // Finish the weight transfer at toe-off for normal forward strides.
   // Free a foot sooner under torsion, especially when braking sideways.
   const quiet=(1-smooth(.04,.31,Math.abs(p.axisX||0)))*(1-smooth(3.25,4.28,p.stride))*smooth(.3,.87,p.axisF??1)
   const fade=g*(1-smooth(lerp(plant*.656,plant-.023,quiet),plant+.038,q))
   // Acceleration changes the parametrised stride faster than the
   // planted boot can follow. Keep additional reach for a straight
   // launch and relinquish it for a sudden change of bearing.
   const reachLimit=.111+(.153-.095*smooth(.061,.481,Math.abs(wrap(pin.yaw-p.yaw-f.open))))*(1-smooth(.619,.921,q/plant))
   const stopping=smooth(.08,.42,1.-(p.speed??p.stride)/Math.max(.1,p.stride))
   const pinned=stopping*(1-smooth(.39,.521,Math.hypot(pin.x-p.x,pin.z-p.z)))
   const braking=pinned*(1-smooth(.204,.431,d)*smooth(.052,.267,bend))
   // A sharp change of heading under load calls for a small recovery step.
   // Unweight the boot before moving its contact, and release the ankle
   // smoothly instead of snapping directly to the maximum reach.
   const tension=smooth(.12,.53,Math.abs(wrap(pin.yaw-p.yaw-f.open)))
   const rotation=tension*smooth(.061,.219,d)
   if(rotation)f.lift=.051*rotation*g*(1-smooth(.71,1.096,q/plant))
   const excess=Math.max(0,d-.64*reachLimit)
   const settled=d-excess+.36*reachLimit*Math.tanh(excess/(.36*reachLimit))
   const travel=lerp(Math.min(d,reachLimit),settled,tension)
   const hold=fade*lerp(d>.0001?travel/d:1,1,braking)
   const yaw=clamp(wrap(pin.yaw-p.yaw-f.open),-.428,.428)
   f.x+=hold*(c*dx+s*dz)
   const reach=hold*(c*dz-s*dx)
   f.ankle+=reach;f.z+=reach
   f.open+=fade*yaw
   return f
  })
  if(allow)this.turns.sample(p.yaw,clock,p.stride,feet)
  return feet
 }
}

// Keep the take-off side for the entire flight. Drive landing travel from
// the vertical speed just before contact, independent of the render rate.
export const jumpLead=(phase:number)=>cos(phase-.818)>0?-1:1
export class JumpTrack{
 lead=1
 vy=0
 compression=0
 private last=-Infinity
 private flying=false
 private impact=0
 private down=-Infinity
 reset(){
  this.last=this.down=-Infinity
  this.flying=false;this.impact=this.compression=this.vy=0
 }
 sample(p:{air:boolean;step:number;vy:number;swim:number;jumpSide?:number;touchSpeed?:number},clock:number){
  if(clock<this.last||clock-this.last>.22||p.swim>.05)this.reset()
  if(p.swim>.05)return
  this.last=clock
  if(p.air){
   if(!this.flying)this.lead=p.jumpSide||jumpLead(p.step)
   this.flying=true;this.compression=0
   this.vy=Number.isFinite(p.vy)?p.vy:0
   return this
  }
  if(this.flying){
   this.flying=false
   this.down=clock
   this.impact=smooth(1.47,7.26,p.touchSpeed||-this.vy)
  }
  const t=clock-this.down
  if(t>.352)return
  this.compression=this.impact*smooth(0,.088,t)*(1-smooth(.088,.352,t))
  return this
 }
}
