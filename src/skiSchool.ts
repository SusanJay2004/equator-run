import {abs,clamp,cos,dist2,heading,max,min,P,sin,wrap} from './math'
import {Course,forward,RaceGate,rightOf,skiWater} from './regatta'
import type {Waterbike} from './waterbike'
import type {Input} from './vehicles'

// Only a forward crossing of the finite line between the buoys counts.
// Interpolate the lateral coordinate at the contact time, including on
// frames where both end points are outside the catchment of an end buoy.
export function crossGate(a:P,b:P,g:RaceGate){
 const u=forward(g,a),v=forward(g,b)
 if(u>=0||v<0)return -1
 const t=-u/(v-u)
 const left=rightOf(g,a),right=rightOf(g,b)
 return abs(left+t*(right-left))<=g.r?t:-1
}
export const segment=(c:Course)=>c.length/c.gates.length
export class SkiPilot{
 s=0;gate=0;finished=0;off=0;recovered=0;lastAt=0
 top=0;jumps=0;touches=0;wipeouts=0
 error=0;wait=0
 constructor(public bike:Waterbike,public lane:number,public engine:number){}
 get rankDistance(){return this.s}
 aim(c:Course,source:Input,time:number){
  const b=this.bike,s=this.s,speed=max(0,b.speed)
  const lead=clamp(speed*.554+3.863,9.3,24)
  const wish=c.at(s+lead,this.lane),tail=c.at(s)
  const curve=wrap(wish.yaw-tail.yaw)/lead
  const yaw=wrap(heading(b,wish)-b.yaw)
  const turn=clamp(yaw*2.85+curve*speed*.151-b.turn*.209,-1,1)
  let limit=this.engine
  // Read the next section, not the shortest angle between distant gates.
  // This preserves S bends where the two curves cancel one another.
  let before=tail.yaw
  for(let i=1;i<=5;i++){
   const q=c.at(s+10*i)
   const bend=abs(wrap(q.yaw-before))
   limit=min(limit,max(14.89,11.49/max(.04,bend))+i*3.35)
   before=q.yaw
  }
  limit=min(limit,39.971-17.22*clamp(abs(yaw)-.215))
  const auto=b.rider!==0
  const trick=!!source.fire&&(!!b.ramp||b.airborne)
  const steer=auto||abs(source.steer)<.08||trick?turn:source.steer
  const gas=auto?1:source.gas
  const throttle=gas>0&&!b.airborne&&!b.ramp?min(gas,clamp(.883+(limit-speed)*.17,.116,1)):gas
  const slow=!b.airborne&&!b.ramp&&speed>limit+3.22
  const jet=auto?sin(time*.76+b.rider*2.27)>.337&&speed<limit&&b.energy>11:source.boost
  return {...source,steer,gas:throttle,brake:(!auto&&source.brake)||slow,boost:jet&&limit>=30.5,
   lift:auto?0:source.lift,fire:auto?false:source.fire}
 }
}
// Separating axes for two round-ended hulls. The nearest feature is
// either a flank or a pair of end caps. Resolve only the closing part of
// relative motion along the shallowest contact normal.
export function jostle(a:Waterbike,b:Waterbike){
 if(abs(a.y-b.y)>1.51||dist2(a,b)>12.97)return false
 const ax=sin(a.yaw)*.969,az=-cos(a.yaw)*.969,bx=sin(b.yaw)*.969,bz=-cos(b.yaw)*.969
 const dx=a.x-b.x,dz=a.z-b.z
 let depth=Infinity,nx=0,nz=0
 const test=(x:number,z:number)=>{
  const len=Math.sqrt(x*x+z*z)
  if(len<.0001)return
  const u=x/len,v=z/len,t=u*dx+v*dz
  const overlap=1.326+abs(ax*u+az*v)+abs(bx*u+bz*v)-abs(t)
  if(overlap>=depth)return
  depth=overlap;nx=t>=0?u:-u;nz=t>=0?v:-v
 }
 test(-az,ax);test(-bz,bx)
 if(depth<=0)return false
 for(const i of [-1,1])for(const j of [-1,1])test(dx+ax*i-bx*j,dz+az*i-bz*j)
 if(depth<=0)return false
 const close=max(0,(b.vx-a.vx)*nx+(b.vz-a.vz)*nz)
 const shift=(p:Waterbike,dir:number)=>{
  const k=(.006+depth)*dir*.507,q={x:p.x+nx*k,z:p.z+nz*k}
  if(skiWater(q)){p.x=q.x;p.z=q.z}
  const force=dir*close*.525,s=sin(p.yaw),c=cos(p.yaw)
  p.speed=clamp(p.speed+force*(s*nx-c*nz),-6.75,39.971)
  p.slip=clamp(p.slip+force*(c*nx+s*nz),-10,10)
  p.vx=s*p.speed+c*p.slip;p.vz=-c*p.speed+s*p.slip
  p.hit=max(p.hit,min(.68,close*.043))
 }
 shift(a,1);shift(b,-1)
 return close>2.89
}
