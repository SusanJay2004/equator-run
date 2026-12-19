export type P = {x:number, z:number}
export type Pose = P & {yaw:number,y:number}
export const TAU=Math.PI*2, {sin,cos,abs,min,max,hypot,atan2,sqrt,floor,round}=Math
export const clamp=(n:number,a=0,b=1)=>min(b,max(a,n))
export const lerp=(a:number,b:number,f:number)=>a+(b-a)*f
export const smooth=(a:number,b:number,n:number)=>{const u=clamp((n-a)/(b-a));return u*u*(3-2*u)}
export const decay=(a:number,b:number,k:number,dt:number)=>lerp(a,b,1-Math.exp(-k*dt))
export const wrap=(n:number)=>n-Math.floor((n+Math.PI)/TAU)*TAU
export const turn=(a:number,b:number,k:number,dt:number)=>a+wrap(b-a)*(1-Math.exp(-k*dt))
export const mod=(n:number,d:number)=>((n%d)+d)%d
export const at=(x:number,z:number):P=>({x,z})
export const mix=(a:P,b:P,t:number)=>at(lerp(a.x,b.x,t),lerp(a.z,b.z,t))
export const dist2=(a:P,b:P)=>(a.x-b.x)**2+(a.z-b.z)**2
export const dist=(a:P,b:P)=>hypot(a.x-b.x,a.z-b.z)
export const heading=(a:P,b:P)=>atan2(b.x-a.x,a.z-b.z)
export const offset=(p:P,yaw:number,front=0,right=0):P=>at(p.x+sin(yaw)*front+cos(yaw)*right,p.z-cos(yaw)*front+sin(yaw)*right)
export function project(p:P,a:P,b:P){const x=b.x-a.x,z=b.z-a.z;return clamp(((p.x-a.x)*x+(p.z-a.z)*z)/(x*x+z*z||1))}
export function polyLength(ps:P[]){let d=0;for(let i=1;i<ps.length;i++)d+=dist(ps[i-1],ps[i]);return d}
export function along(ps:P[],s:number):P {
  for(let i=1;i<ps.length;i++){const d=dist(ps[i-1],ps[i]);if(s<=d)return mix(ps[i-1],ps[i],s/(d||1));s-=d}
  return ps[ps.length-1]
}
export class RNG{
  constructor(public seed=1){}
  next(){let x=this.seed|0;x^=x<<13;x^=x>>>17;x^=x<<5;this.seed=x;return (x>>>0)/4294967296}
  range(a:number,b:number){return a+this.next()*(b-a)}
  int(n:number){return floor(this.next()*n)}
  pick<T>(a:readonly T[]){return a[this.int(a.length)]}
  chance(p:number){return this.next()<p}
}
export function fmtTime(s:number){
 const n=round(max(0,s)*100)
 return floor(n/6000)+':'+pad(n/100%60)+'.'+pad(n%100)
}
export const meters=(d:number)=>d<1000?Math.round(d)+' m':(d/1000).toFixed(2)+' km'
export const pad=(n:number)=>String(Math.floor(n)).padStart(2,'0')
export const clock=(h:number)=>pad(mod(h,24))+':'+pad(mod(h*60,60))
