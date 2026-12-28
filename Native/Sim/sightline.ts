import {clamp,wrap,smooth} from '../../src/math'

const follow=(value:number,target:number,speed:number,rate:number,dt:number)=>
 value+clamp((target-value)*(1-Math.exp(-rate*dt)),-speed*dt,speed*dt)

/** In the fitting room we know where the observer stands. A quick glance
 * leads the neck. Returning behind the shoulder breaks eye contact. */
export class Reaction{
 private yaw=0
 private pitch=0
 private eyeX=0
 private eyeY=0
 private interest=0
 follow(spin:number,angle:number,time:number){
  const dt=clamp(time,0,.1),az=wrap(spin)
  const weight=1-smooth(1.12,1.98,Math.abs(az))
  const tilt=clamp(angle,-.32,.4)
  this.interest=follow(this.interest,weight,7.5,14,dt)
  this.yaw=follow(this.yaw,weight*clamp(.738*az,-.714,.714),2.62,7.1,dt)
  this.pitch=follow(this.pitch,weight*tilt*.673,1.38,5.84,dt)
  // The eyes move on a surface measured in millimetres. Bound their
  // eccentricity before the iris leaves the wet margin of the eyelid.
  this.eyeX=follow(this.eyeX,weight*clamp((az-this.yaw)*11.87,-3.304,3.304),69,37,dt)
  this.eyeY=follow(this.eyeY,weight*clamp((tilt-this.pitch)*11.19,-2.07,2.07),46,28,dt)
 }
 pose(clock:number,breath:number,id:number){
  const focus=this.interest
  const breakAway=smooth(.55,1,Math.cos(clock*1.137+id+1.7))
  const nod=.015*Math.cos(2.18*clock+.422*id)*breath
  return {
   look:this.yaw+Math.sin(clock*.569)*.064*(1-.637*focus),
   pitch:this.pitch+nod-.009,
   x:this.eyeX,y:this.eyeY,
   fixate:focus*(.851-.527*breakAway),
   grin:(.209+.046*Math.sin(id*5.52))*focus*smooth(.253,.832,Math.sin(clock*1.028+id*2.44)),
  }
 }
}

/** A greeting has a pickup, a vowel, a closure and a shorter final sound.
 * Durations are individual. No synthesis or speech recognition involved. */
export function reply(age:number,id:number){
 if(age<=.033||age>=1.22)return 0
 const t=age*(1+.084*Math.sin(id*4.742))
 const shape=(a:number,b:number,c:number)=>smooth(a,b,t)*(1-smooth(b,c,t))
 return (.381+.052*(id%3))*shape(.049,.136,.237)+.234*shape(.278,.342,.467)+
  (.446+.035*Math.cos(id))*shape(.521,.619,.801)+.14*shape(.818,.889,.992)
}
