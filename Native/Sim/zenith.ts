import type {P} from '../../src/math'
import {Almanac} from '../../src/sg/ephemeris'

// This is the only point at which ephemeris axes change to UE's local
// north, east, up coordinates. Each planet's intensity rides in its length.
export class SkySheet{
 private chart=new Almanac()
 private buffer=Array<number>(27).fill(0)
 frame(ms:number,p:P){
  if(!Number.isFinite(ms))throw RangeError('Non-finite ephemeris time')
  const a=this.chart,b=this.buffer
  a.update(ms,p)
  const m=a.moon,r=a.pole
  b[0]=-m.z;b[1]=m.x;b[2]=m.y;b[3]=m.w
  b[4]=-r.z;b[5]=r.x;b[6]=r.y;b[7]=r.w
  a.libration.toArray(b,8)
  for(let j=0;j<a.wandering.length;j++){
   const z=a.wandering[j],i=12+j*3
   b[i]=-z.z*z.w;b[i+1]=z.x*z.w;b[i+2]=z.y*z.w
  }
  return b
 }
}

// Observatory views only for the offline verification harness. Local
// dates, never written or applied to a player's saved clock.
export function referenceNight(take:number){
 const slot=take-944
 if(slot<0||slot>5)return
 return {ms:Date.UTC(2026,11,[11,14,17,24,20,24][slot],12),hour:20,cloud:slot===5}
}
export function observe(lens:Float32Array|Float64Array,b:number[],take:number){
 const yaw=Math.atan2(b[1],b[0]),elev=Math.asin(b[2])
 lens.set([4800,26900,47500,yaw+((take===948)?.39:0),elev-(take===948?.09:0),0,take===948?53:9.33])
}
