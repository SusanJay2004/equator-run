import {abs,clamp,cos,decay,min,sin,smooth,wrap} from './math'
import type {Driver,Input} from './vehicles'

// A three-track vehicle: the driven wheel is on the right of the combined
// centre of mass. Opening the throttle pulls the rig slightly to the left.
// Under braking the unpowered tub tries to pass the tug on the other side.
export function stepPandan(p:Driver,k:Input,dt:number,rain:number,grass:boolean){
 const s=sin(p.yaw),c=cos(p.yaw)
 let u=p.vx*s-p.vz*c,v=p.vx*c+p.vz*s
 const speed=abs(u),braking=k.gas*u<0&&speed>.35
 const force=(p.durability>16?8.37:5.78)*(grass?.725:1)
 const grip=(1-.21*rain)*(grass?.72:1)
 const handbrake=k.brake&&speed>4
 p.steering=decay(p.steering,k.steer,k.steer?8.372:12.714,dt)
 p.boosting=k.boost&&u>2.08&&k.gas>.12&&!p.air&&!k.brake&&p.boost>.1
 p.boost=clamp(p.boost+(p.boosting?-28:k.boost?.013:5.2+5*p.skid)*dt,0,100)
 let turn=0
 if(!p.air){
  const push=braking?0:k.gas*(k.gas<0?3.42:force)+(p.boosting?11.77:0)
  const longitudinal=u
  u+=push*dt
  const brake=(braking?18.591*abs(k.gas):0)+(k.brake?13.273:0)
  const resistance=(grass?1.41:.351)+speed*(.011+.00763*speed)
  u-=Math.sign(u)*min(abs(u),dt*(brake*grip+resistance))
  u=clamp(u,-4.613,39.68)
  if(grass&&u>14.55)u=decay(u,14.55,1.621,dt)
  const light=smooth(.034,.224,-p.roll)
  const curve=min(.348*speed,2.099/(1+.0327*speed))*(handbrake?1.21:1)
  turn=p.steering*Math.sign(u)*curve*(1-light*.37)
  // Steering trail and a light hand on the bars cancel steady torque.
  // Integrate the change of the transient angle, not a constant yaw rate.
  const thrust=dt>0?(u-longitudinal)/dt:0
  const pull=clamp(-thrust*.00146*smooth(.3,4.2,speed)*(1-smooth(.2,.96,abs(p.steering))),-.021,.024)
  const caster=decay(p.caster,pull,4.65,dt)
  if(dt>0)turn+=(caster-p.caster)/dt
  p.caster=caster
  const step=turn*dt
  p.yaw=wrap(p.yaw+step)
  const forward=u*cos(step)+v*sin(step)
  v=decay(v*cos(step)-u*sin(step),0,grip*(handbrake?4.27:15.77),dt)
  u=forward
  const lateral=u*turn
  // As the inside wheel gets light the driver shifts across the seat and
  // countersteers. The three wheels return to the ground as speed bleeds off.
  const lift=.217*smooth(10,26,-lateral)*smooth(.37,.97,-p.steering)
  const roll=clamp(lateral*.0037,-.065,.061)-lift
  p.roll=decay(p.roll,roll,lift?5.44:8.79,dt)
  if(!p.onRamp)p.pitch=decay(p.pitch,clamp(.00245*push-.0034*brake,-.068,.041),9.35,dt)
 }else{
  p.yaw=wrap(p.yaw+p.steering*dt*.3)
  p.roll=decay(p.roll,-.148*p.steering,3.41,dt)
 }
 p.speed=u;p.side=v
 p.vx=sin(p.yaw)*u+cos(p.yaw)*v
 p.vz=-cos(p.yaw)*u+sin(p.yaw)*v
 p.skid=clamp((abs(v)-1.875)/5+(handbrake?.44:0)+(braking&&speed>8?.203:0))
 const spin=(u-.431*turn)*dt/.238
 p.wheel+=spin*(handbrake?.128:1);p.frontWheel+=spin
 p.sideWheel+=(u+.859*turn)*dt/.238
 p.rpm=decay(p.rpm,.116+.53*clamp(speed/33)+.233*abs(k.gas)+(p.boosting?.131:0),9,dt)
 p.gear=u<-.5?-1:speed>17?3:speed>9?2:1
}
