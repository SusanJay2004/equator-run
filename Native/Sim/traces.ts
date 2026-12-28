import type {TraceMark} from '../../src/sg/encounter'
import {smooth} from '../../src/math'
import {unitHash} from '../../src/sg/atlas'

export function traces(stains:readonly TraceMark[],base:ArrayLike<number>){
 const decals:number[][]=[]
 for(const item of stains){
  const x=-item.z*100-base[0],y=item.x*100-base[1],z=item.y*100-base[2]
  const d=Math.hypot(x,y,z)
  if(d>=6100)continue
  const {age}=item
  const alpha=.944*smooth(.041,.353,age)*(1-smooth(16,23,age))*(1-smooth(4350,6100,d))
  if(alpha<.002)continue
  const radius=item.size*(78+61*smooth(.102,2.55,age))
  decals.push([x,y,z,item.yaw,radius,alpha,unitHash(item.seed)])
 }
 return decals
}
