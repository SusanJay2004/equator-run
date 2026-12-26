import {clamp,smooth} from '../math'
import type {Cue} from './soundCues'
import type {Place} from './tenants'

export function roomSound(place?:Place){
 if(place==='cafe'||place==='restaurant')return 'ceramic'
 if(place==='lobby'||place==='hotel')return 'foyer'
}

/** Foot IK alternates contacts at half turns. Resets, lifts, flights and
 * teleporting to a shop mustn't produce a catch-up burst of footsteps. */
export class Footfalls{
 private previous=NaN
 next(phase:number,live:boolean){
  const before=this.previous
  this.previous=live?phase:NaN
  if(!(phase>before&&phase-before<Math.PI))return 0
  const plant=Math.floor(phase/Math.PI)
  return plant===Math.floor(before/Math.PI)?0:plant%2?-1:1
 }
}

export function levelAt(metres:number,occluded:number){
 const range=Math.max(0,metres-2)
 return (1-smooth(81,160,range))*(1-.784*clamp(occluded))/(1+.115*range+.0024*range*range)
}

type Centre={x:number,y:number,z:number}
export function passing(ear:Centre&{vx:number,vz:number},yaw:number,c:Centre&{speed:number,yaw:number}){
 const x=c.x-ear.x,z=c.z-ear.z,y=c.y-ear.y
 const dist=Math.sqrt(x*x+y*y+z*z)
 const span=Math.max(3,dist)
 const closing=((ear.vx-c.speed*Math.sin(c.yaw))*x+(ear.vz+c.speed*Math.cos(c.yaw))*z)/span
 return {
  dist,pan:.88*(x*Math.cos(yaw)+z*Math.sin(yaw))/span,
  shift:clamp(343/(343-closing),.77,1.29)
 }
}

export function engineMix(model:number,speed:number,rpm:number,skid:number,air:boolean){
 const v=Math.abs(speed),bike=model===9||model===10,heavy=model===8||model===13
 const rev=clamp(rpm-.09,0,.93)
 // Different rev limits for the twins, coaches, roadsters and inline sixes.
 const pitch=bike?.592+2.159*rev:heavy?.61+1.152*rev:
  (.408+1.425*rev)*(model===1?.83:model===2?1.07:model===12?1.18:1)
 const idle:Cue=bike?'kite':heavy?'diesel':'sport'
 const throttle=model===11?0:(heavy?.404:bike?.365:.278)+.313*rev
 const wheels=air?0:.345*smooth(.8,36,v)+.073*smooth(.16,10,v)
 const slip=air||model===11?0:smooth(3.26,12,v)*smooth(.101,.795,skid)
 return {pitch,throttle,wheels,slip,idle}
}

/** Blend tail into head in decoded sample coordinates. Both ends land on
 * consecutive source samples, even if the device resampled the asset. */
export function spliceLoop(out:Float32Array,src:Float32Array,offset:number,overlap:number){
 out.set(src.subarray(offset+overlap,offset+overlap+out.length))
 for(let j=0,b=out.length-overlap;j<overlap;j++){
  const f=.5-.5*Math.cos(Math.PI*j/(overlap-1))
  out[b+j]+=f*(src[offset+j]-out[b+j])
 }
}
