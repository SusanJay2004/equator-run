import {Batch,V,add,unit,tone,sub,cross,scale,between} from '../geometry'
import {RNG,lerp,clamp,cos,sin,smooth,TAU} from '../math'
import {sculpt,pi,pipe,xyz,arc,changeY,smoothChain,plus,up} from './loft'

// Profiles describe a fitted section in millimetres. The same continuous
// surface is sampled by base cloth, piping, patches, seams and zippers.
export type Band=[number,number,number,number?,number?] // h, rx, rz, offset Z / X
export type Sample=(a:number,y:number,d?:number)=>V
export type Effect=(a:number,y:number)=>number
export function drape(sections:Band[],cx=0,crease:Effect=()=>0,power=1):Sample{
 function signed(x:number){return power===1?x:Math.sign(x)*Math.abs(x)**power}
 return (a:number,y:number,d=0)=>{
  let i=0
  while(i<sections.length-2&&sections[i+1][0]<y)i++
  const p=sections[i],q=sections[i+1],o=sections[i-1]||p,r=sections[i+2]||q
  const h=q[0]-p[0],t=clamp((y-p[0])/h)
  const w=t*t,k=w*t
  function blend(j:number){
   const a=p[j]||0,b=q[j]||0,m=(b-(o[j]||0))/(q[0]-o[0])*h,n=((r[j]||0)-a)/(r[0]-p[0])*h
   return a+(b-a)*(3*w-2*k)+m*(k-2*w+t)+n*(k-w)
  }
  const push=crease(a,y)+d
  return [(cx+blend(4)+(blend(1)+push)*signed(sin(a)))*.001,y*.001,(blend(3)-(blend(2)+push)*signed(cos(a)))*.001]
 }
}
export type Rows=[number,number][] // angle, h
export function coords(rows:Rows,t:number){
 let i=0
 while(i<rows.length-2&&rows[i+1][1]<t)i++
 const p=rows[i],q=rows[i+1]
 return lerp(p[0],q[0],clamp((t-p[1])/(q[1]-p[1])))
}
export const TA=TAU
export type Guide=(y:number)=>number
export function piece(b:Batch,s:Sample,a:number|Guide,c:number|Guide,lo:number,hi:number,colour:number,mat:number,d=0,n=20,m=6){
 const f=(u:number,v:number):V=>{
  const y=lerp(lo,hi,v),k=typeof a==='number'?a:a(y),w=typeof c==='number'?c:c(y)
  return s(lerp(k,w,u),y,d)
 }
 sculpt(b,f,n,m,colour,mat,true,[0,lo*.001,1,hi*.001])
}
export function skirt(b:Batch,s:Sample,lo:number,hi:number,colour:number,mat:number,d=0,n=32,m=4){
 piece(b,s,0,TA,lo,hi,colour,mat,d,n,m)
}
export function cord(b:Batch,s:Sample,p:Rows,c:number,material:number,r=1.1,d=1.9,steps=16,closed=false){
 const f=smoothChain(p.map(([a,h])=>s(a,h,d)))
 pipe(b,f,steps,r*.001,c,material,closed?7:5,closed)
}
export function seam(b:Batch,s:Sample,a:number|Guide,start:number,end:number,r:number,c:number,material:number,d=2,n=18){
 pipe(b,t=>{
  const h=lerp(start,end,t)
  return s(typeof a==='number'?a:a(h),h,d)
 },n,r*.001,c,material,6)
}
export function tape(b:Batch,s:Sample,h:number,r:number,c:number,material:number,d=2,n=33){
 pipe(b,t=>s(t*TA,h,d),n,r*.001,c,material,6)
}
export function pocket(b:Batch,s:Sample,lo:number,hi:number,angle:number,width:number,c:number,m:number,span:number){
 const bound=(y:number)=>width*(1-.155*smooth(.832,1,Math.abs((y-lo)/(hi-lo)-.5)*2))
 piece(b,s,y=>angle-bound(y),y=>angle+bound(y),lo,hi,c,m,span,7,9)
 for(const k of [-1,1]){
  seam(b,s,y=>angle+k*bound(y),lo,hi,1.146,tone(c,1.349),m,span+.876,10)
  const y=k>0?hi:lo
  piece(b,(u,t)=>s(u,y,span*t*.01),angle-bound(y),angle+bound(y),2,100,c,m,0,8,2)
  sculpt(b,(u,t)=>{const h=lerp(lo,hi,t);return s(angle+k*bound(h),h,span*u)},2,9,c,m,k>0)
 }
}
export function softGroove(y:number,h:number,w:number){return Math.exp(-(((y-h)/w)**2))}
export function folds(a:number,y:number,base:number,sway=1){
 const f=y-base
 const s=41*sin(a+.826)
 const k=f-s
 const d=3.72*softGroove(k,-2,12)-2.41*softGroove(k,-14,6)
 const q=5.63*softGroove(f+.32*s,36,17)-3.72*softGroove(f+.32*s,11,11)
 return sway*(d+q)
}
