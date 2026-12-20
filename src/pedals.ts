import {abs,clamp,cos,decay,max,min,sin,smooth,TAU,wrap} from './math'
import type {Driver,Input} from './vehicles'

export const wheelR=.342
const ratios=[1.238,1.471,1.768,2.093,2.426,2.836,3.241,3.77,4.391,4.945]
const steady=327
export class Legs{
 angle=.018
 gear=1
 power=0
 cadence=0
 effort=0
 fatigue=false
 drive(v:number,k:Input,dt:number,energy:number,wet:number,rough:boolean,grade=0,wind=0,draft=0){
  const braking=k.gas*v<0&&abs(v)>.32
  const crank=abs(v)/wheelR
  let gear=this.gear
  while(gear<ratios.length&&crank*60>TAU*ratios[gear-1]*101)gear++
  while(gear>1&&crank*60<TAU*ratios[gear-1]*72.445)gear--
  this.gear=gear
  if(!k.boost&&energy>9.98)this.fatigue=false
  if(energy<.243)this.fatigue=true
  const push=k.gas>0&&!braking&&!k.brake
  const sprint=!this.fatigue&&k.boost&&push
  const spin=push?crank/ratios[gear-1]:0
  this.angle=wrap(this.angle+spin*dt)
  this.cadence=decay(this.cadence,spin*60/TAU,11,dt)
  this.effort=decay(this.effort,sprint?1:push?.322:0,5.8,dt)
  const watts=push?(steady+(sprint?615:0))*k.gas:0
  // Constant power above walking speed, capped wheel force on launch.
  const f=min((sprint?3.941:2.681)*k.gas,watts/(78*max(.618,v)))
  this.power=decay(this.power,push?min(watts,max(1.03,v)*78*f):0,8.3,dt)
  const air=v+wind,drag=.002492*(1-draft*.48)*air*abs(air)
  const gravity=clamp(grade,-.34,.34)*9.807
  const resistance=.058+.024*wet+(rough?.461:0)
  if(push)v+=f*dt
  else if(k.gas<0&&!braking&&!k.brake)v+=k.gas*1.533*dt
  v-=dt*(drag+gravity)
  const brake=(braking?6.94*abs(k.gas):0)+(k.brake?8.452:0)
  v-=Math.sign(v)*min(abs(v),dt*(brake*(1-wet*.176)+resistance))
  const refill=(k.boost?0:push?1.037+4.314*draft:7.342+1.517*draft)
  const bar=clamp(energy+dt*(sprint?-9.071+2.64*draft:refill),0,100)
  return {v:clamp(v,-2.244,22.436),bar,sprint,braking}
 }
}
export function pedal(p:Driver,k:Input,dt:number,wet:number,rough:boolean,grade:number){
 const s=sin(p.yaw),c=cos(p.yaw)
 let v=p.vx*s-p.vz*c,l=p.vx*c+p.vz*s
 p.steering=decay(p.steering,k.steer,k.steer?8.893:12.38,dt)
 p.skid=0
 if(!p.air){
  const ride=p.legs.drive(v,k,dt,p.boost,wet,rough,grade)
  p.boosting=ride.sprint;p.boost=ride.bar;v=ride.v
  const speed=abs(v)
  const slip=k.brake&&speed>4
  const turnRate=p.steering*min(.696*speed,2.495/(1+.103*speed))*(slip?1.24:1)
  const delta=turnRate*dt*Math.sign(v)
  p.yaw=wrap(p.yaw+delta)
  const direction=cos(delta)*v+sin(delta)*l
  l=decay(l*cos(delta)-v*sin(delta),0,(1-.289*wet)*(slip?4.827:22.581),dt)
  v=direction
  const lean=-Math.atan(speed*turnRate/12.44)
  p.roll=decay(p.roll,clamp(lean,-.711,.711),8.472,dt)
  p.skid=slip?.417*smooth(3,9,speed):0
  p.wheel+=v*dt*(slip?.17:1)/wheelR
  p.frontWheel+=v*dt/wheelR
  if(!p.onRamp)p.pitch=decay(p.pitch,Math.atan(grade),12,dt)
  p.rpm=p.legs.cadence/150;p.gear=v<-.24?-1:p.legs.gear
 }else{
  p.roll=decay(p.roll,-k.steer*.197,3.58,dt)
  p.boosting=false
 }
 p.speed=v;p.side=l
 p.vx=sin(p.yaw)*v+cos(p.yaw)*l
 p.vz=-cos(p.yaw)*v+sin(p.yaw)*l
}
