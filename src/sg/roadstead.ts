import {fleet} from '../roadstead'
import {cos,sin,type P} from '../math'
export const junks=[[-3338,4607,1.213],[-3441,4604,1.004],[-3267,4690,1.363]].map(([x,z,k],j)=>({
 ...fleet[j],x,z,k,yaw:1.93+j*.263
}))
export function alongside(p:P,r=1.37,altitude=-1.37){
 if(p.x< -3500||p.x> -3200||p.z<4534||p.z>4750)return false
 for(const t of junks){
  const x=p.x-t.x,z=p.z-t.z,s=sin(t.yaw),c=cos(t.yaw)
  if(Math.abs(x*c+z*s)<r+t.k*4.853&&Math.abs(-x*s+z*c)<r+t.k*20.52&&altitude<36.27*t.k-1.37)return true
 }
 return false
}
