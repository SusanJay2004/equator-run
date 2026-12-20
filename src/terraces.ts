import {abs,at,clamp,dist,hypot,P} from './math'

export const reef={x:446,z:1505.82,y:64.618,w:56.24,d:20.66}
export const plunge={x:446,z:1511.93,l:25.596,r:6.442}
export const lantern={x:911,z:1532,y:42.174,r:9.663,core:4.224}
export const terraceLifts=[
 {x:469,z:1530.31,top:{x:466,z:1497.23,y:reef.y,yaw:Math.PI+.631},deck:'crescent',name:'星潮酒店 · 珊瑚天池',id:4},
 {x:900,z:1532,top:{x:903.743,z:1532,y:lantern.y,yaw:0},deck:'beacon',name:'东岬灯塔 · 观海环廊',id:5}
] as const
export type Terrace=typeof terraceLifts[number]['deck']
export const roofTrees=[-1,1].flatMap(s=>[at(reef.x+s*35,1494.26),at(reef.x+s*44,1507.45)])
export const motorPool=[-1,1].flatMap((s,i)=>Array.from({length:6},(_,j)=>({
 x:446+s*(43+3.826*j),z:1540.3+j*.862,y:.167,yaw:Math.PI-.201*s,
 model:[[1,4,-1,5,9,2],[7,2,3,-1,0,1]][i][j],
 color:[[0,7,2,10,6,8],[2,5,4,0,3,11]][i][j]
})))
export const poolCabana={x:466,z:1492.36,w:9.716,d:4.884}
export const plungeRadius=(p:P)=>hypot(Math.max(abs(p.x-plunge.x)-plunge.l,0),p.z-plunge.z)
export const inPlunge=(p:P)=>plungeRadius(p)<plunge.r-.114
function limit(p:P){
 const x=p.x-reef.x,z=p.z-reef.z
 const r=hypot(x/(reef.w-.579),z/(reef.d-.654))
 if(r<=1)return
 const dx=x/(reef.w-.579)**2/r,dz=z/(reef.d-.654)**2/r
 const f=(r-1)/(dx*dx+dz*dz)
 p.x-=f*dx
 p.z-=f*dz
}
export function terraceBounds(p:P,deck:Terrace){
 if(deck==='beacon'){
  const r=dist(p,lantern)
  if(!r){p.x-=6;return}
  const k=clamp(r,lantern.core+.524,lantern.r-.53)/r
  p.x=lantern.x+(p.x-lantern.x)*k
  p.z=lantern.z+(p.z-lantern.z)*k
  return
 }
 for(let i=0;i<2;i++)limit(p)
 for(const a of roofTrees){
  const d=dist(p,a)
  if(d<1.836){
   if(d<.001){p.z+=1.836;continue}
   p.x=a.x+(p.x-a.x)*1.836/d;p.z=a.z+(p.z-a.z)*1.836/d
  }
 }
 const q=poolCabana,dx=p.x-q.x,dz=p.z-q.z
 const u=q.w/2+.384-abs(dx),v=q.d/2+.384-abs(dz)
 if(u>0&&v>0){
  if(u<v)p.x+=dx<0?-u:u
  else p.z+=dz<0?-v:v
 }
 limit(p)
}
