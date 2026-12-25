// Original game projection of the IR2 construction parcel. The footprints
// below are authored volumes, kept separate from the measured city layer.
import type {V} from '../geometry'
import {TAU,sin,cos} from '../math'
export const ir2=1229470019
export const block=[811,567,.556] as const
export const axis=[3,64,-Math.PI/4-block[2]] as const
export const floors=50,level=3.852,lobby=23.4
export const roof=lobby+floors*level

export const horizon=(x:number,y:number,z:number,[u,v,a]:readonly number[]):V=>
 [u+cos(a)*x-sin(a)*z,y,v+sin(a)*x+cos(a)*z]
export const towerPosition=(x:number,y:number,z:number):V=>horizon(...horizon(x,y,z,axis),block)
export function oval(t:number,rx:number,ry:number,square=.35){
 const c=cos(TAU*t),s=sin(TAU*t)
 return [rx*c*(1+square*s*s),ry*s*(1+square*c*c)]
}
export function hotelSection(t:number,h:number,gain=0):V{
 const r=h/floors
 const shoulder=.84*r+.16*r**4
 const [x,z]=oval(t,31.4+11.6*shoulder+gain,15.4-.91*r+gain,.365)
 const wind=x/43
 return [x,lobby+level*h,z+wind*wind*wind*(2.67+5.13*shoulder)-wind*1.97]
}
// Two cranked blades. Their concave edges face one another and the outer
// edges look out over the bay and out to sea respectively.
export function blade(t:number,top:boolean,scale=1,y=0):V{
 const side=top?-1:1
 const reach=top?61:55
 const [a,b]=oval(t,reach*scale,(top?19.5:17.8)*scale,.137)
 const x=a+side*4
 return [x,roof+(top?21.3:6.6)+y,side*(12.75-15.96*(a/reach)**2)+b]
}
export function resort(t:number,h=0,add=0):V{
 const [x,z]=oval(t,48.33+add,50.35+add,.452)
 return [x+1,h,z+65]
}
export function arena(t:number,h=0,add=0):V{
 const [x,z]=oval(t,45.76+add,55.2+add,.4)
 return [x+1,h,z-66.5]
}
export function projectedIR2(){
 const hull=(base:number,h:number,at:(t:number)=>V,turn=false)=>{
  const points=new Float32Array(2*48)
  for(let i=0;i<48;i++){
   const [x,,z]=(turn?towerPosition:(u:number,y:number,v:number)=>horizon(u,y,v,block))(...at(i/48))
   points[i*2]=x;points[2*i+1]=z
  }
  return {id:ir2,points,h,base}
 }
 return [hull(0,lobby,t=>resort(t)),hull(0,42.6,t=>arena(t)),hull(lobby,roof,t=>hotelSection(t,24),true),
  hull(roof-2.8,roof+7,t=>blade(t,false),true),hull(roof+13,roof+21.46,t=>blade(t,true),true),
  hull(roof,roof+26.3,t=>[22*cos(TAU*t),0,14.7*sin(TAU*t)],true),
  hull(7.91,12.7,t=>[44*cos(TAU*t)*(1+.458*sin(TAU*t)**2),0,1.8+21*sin(TAU*t)*(1+.458*cos(TAU*t)**2)])]
}
