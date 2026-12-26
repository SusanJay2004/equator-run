import {type P,clamp,decay,lerp,hypot,sin,cos} from '../../math'
import {bearing,stepRate,Planted} from '../stride'
import {motionTime} from '../inbetween'

const still=()=>({x:0,z:0,step:0,stride:0,axisX:0,axisF:1,ankleTurn:0})

// The floor plan resolves furniture contact first. Both the sounds and
// the boots then cover exactly the distance the visitor actually moved.
export class RoomWalk{
 private soles=new Planted()
 private now=still()
 private before=still()
 private dt=0
 get phase(){return this.now.step}
 get pace(){return this.now.stride}
 reset(){
  this.dt=0;this.now=still();this.before=still();this.soles.reset()
 }
 tick(p:P,dx:number,dz:number,yaw:number,dt:number){
  if(dt<=0)return
  if(this.dt&&hypot(this.now.x+dx-p.x,this.now.z+dz-p.z)>.012)this.reset()
  const b=this.before,a=this.now
  this.before=a;this.now=b;this.dt=dt
  a.x=p.x-dx;a.z=p.z-dz
  b.x=p.x;b.z=p.z
  const distance=hypot(dx,dz),speed=distance/dt
  const s=sin(yaw),c=cos(yaw)
  const x=speed>.23?(c*dx+s*dz)/distance:0
  const f=speed>.23?(s*dx-c*dz)/distance:0
  b.axisX=decay(a.axisX,x,18.3,dt);b.axisF=decay(a.axisF,f,18.3,dt)
  b.ankleTurn=a.ankleTurn+clamp(decay(0,bearing(x,f)-a.ankleTurn,24,dt),-dt*11.3,dt*11.3)
  b.step=a.step+distance*stepRate(speed)
  b.stride=decay(a.stride,speed,14,dt)
 }
 sample(p:P,yaw:number,id:number,time:number,fraction=1){
  if(this.dt&&hypot(this.now.x-p.x,this.now.z-p.z)>.012)this.reset()
  const b=this.now,a=this.before,u=clamp(fraction)
  const clock=motionTime(time,this.dt,u)
  const frame={
   x:this.dt?lerp(a.x,b.x,u):p.x,z:this.dt?lerp(a.z,b.z,u):p.z,yaw,clock,
   step:lerp(a.step,b.step,u),stride:lerp(a.stride,b.stride,u),
   axisX:lerp(a.axisX,b.axisX,u),axisF:lerp(a.axisF,b.axisF,u),
   ankleTurn:lerp(a.ankleTurn,b.ankleTurn,u)
  }
  return {...frame,feet:this.soles.sample(frame,id,clock,true)}
 }
}
