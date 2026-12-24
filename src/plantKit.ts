import type {Batch,Ink,UV,V} from './geometry'
import {RNG,cos,sin,TAU} from './math'
export function plant(b:Batch,x:number,y:number,z:number,w:number,h:number,a:number,i:number,tilt=0,ink:Ink=0xffffff){
 const u=(i%4)/4,c=cos(a)*w*.5,s=sin(a)*w*.5
 const top=i<4,uv:UV=[u+.004,top?.628:.089,u+.246,top?.921:.461]
 const dx=-sin(a)*tilt*h,dz=cos(a)*tilt*h
 const normal:V=[sin(a),.5,-cos(a)]
 b.quad([x-c,y,z-s],[x+c,y,z+s],[x+c+dx,y+h,z+s+dz],[x-c+dx,y+h,z-s+dz],ink,top?1:.31,uv,normal)
}
export function shrub(b:Batch,x:number,z:number,r:RNG,kind=4+r.int(4),size=1,y=.154){
 const a=r.range(0,TAU),h=size*(kind===4?1.26:kind===5?.83:kind===6?.805:.67)
 for(let i=-1;i<=1;i++){
  plant(b,x,y,z,size*1.47,h*r.range(.894,1.13),a+i*1.047,kind,r.range(-.29,.29))
 }
}
