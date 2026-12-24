import {Batch,S,V} from './geometry'
import {radius} from './hoops'
import {TAU,cos} from './math'

const dark=0x202f34
export function makeBall(){
 const b=new Batch()
 b.oval(0,0,0,radius,radius,radius,0xff7229,S.cloth,19,13)
 const point=(angle:number,i:number):V=>{
  const a=angle,r=radius+.00132
  const t=i===0?0:i===1?Math.PI/2:(i===2?1:-1)*(.81+.43*cos(2*a))
  return [Math.cos(a)*r,Math.sin(t)*Math.sin(a)*r,Math.cos(t)*Math.sin(a)*r]
 }
 for(let i=0;i<4;i++)for(let j=0;j<32;j++)b.tube(point(TAU*j/32,i),point(TAU*(j+1)/32,i),.0049,dark,0,4,.0049,false)
 return b
}
