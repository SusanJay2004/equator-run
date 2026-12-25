// Living facades of the central business district. Sections are in metres
// above the same local datum as the vector extract and the physical hulls.
import {Batch,V,between} from '../geometry'
import {sin,TAU,RNG} from '../math'
import {Tower} from './atlas'
import {Studio} from './atelier'
import {F} from './fabric'
import {edges} from './buildings'
import {backWall} from './boutique'
import {garden,spray} from './trees'
import {arc,pi,changeY} from './loft'

export const ink=0x1c2935,steel=0x61727c,bronze=0xa87f56,aluminium=0x9baeb4,marble=0xe6e5dd,granite=0x7d7f78
export const gold=0xffc074,pearl=0xffebbd,mint=0x87f8b9
export const springLot=1157548672,greenLot=1566865514,oasiaLot=393100847
export const shape=(q:Studio,id:number,x:number,z:number)=>q.a.cell(x,z).towers.filter(t=>t.id===id)
export const center=(t:Tower):V=>{
 let x=0,z=0
 for(let j=0;j<t.points.length;j+=2){x+=t.points[j];z+=t.points[j+1]}
 return [x*2/t.points.length,0,z*2/t.points.length]
}
export function outline(b:Batch,t:Tower,lo:number,hi:number,paint:number,finish:number,k=1,h=k,reverse=false){
 const [u,,v]=center(t)
 const at=(x:number,y:number,z:number,f:number):V=>[u+(x-u)*f,y,v+(z-v)*f]
 edges(t,(x,z,c,s,l,inner,j)=>{
  const a=at(x,lo,z,k),d=at(x,hi,z,h)
  const e=at(x+c*l,lo,z+s*l,k),w=at(x+c*l,hi,z+s*l,h)
  if(reverse)b.quad(a,e,w,d,paint,finish,[j,lo,j+l,hi])
  else b.quad(e,a,d,w,paint,finish,[j+l,lo,j,hi])
 })
}
export function floor(b:Batch,t:Tower,y:number,c:number,f:number,k=1,down=false){
 const centre=center(t),p=changeY(centre,y)
 edges(t,(x,z,u,v,l)=>{
  const a=between(p,[x,y,z],k),d=between(p,[x+u*l,y,z+v*l],k)
  if(down)b.tri(p,a,d,c,f)
  else b.tri(p,d,a,c,f)
 })
}
export function tree(q:Studio,pos:V,h:number,r:RNG,light=false){
 const {b,leaves}=q
 const trunk=changeY(pos,h*.615)
 b.tube(pos,trunk,h*.039,0x644f3a,F.bark,5,h*.022,false)
 const tint=r.pick([0xe6f3df,0xf1f7c2,0xc4e4a5,0x99b58f])
 const yaw=r.range(0,TAU)
 for(let j=0;j<5;j++){
  const a=yaw+TAU*j/5
  const side=arc(trunk,h*.173,a)
  b.beam(changeY(trunk,-h*.28),side,h*.036,0x574638,F.bark)
  spray(leaves,changeY(side,-h*.177),a,h*.839,h*.541,-h*.088,r.pick([0,1,2,7,10]),tint,j%2===1)
 }
 spray(leaves,changeY(trunk,-h*.13),yaw+pi,h*.914,h*.694,h*.122,2,tint,false,true)
 if(light){
  b.cyl(pos[0],pos[1]+.177,pos[2],.617,.347,bronze,F.brass,8)
  b.cyl(pos[0],pos[1]+.338,pos[2],.621,.049,pearl,F.strip,8)
 }
}

export function gallery(q:Studio,t:Tower,name:string,scheme:number[],accent:number,dark=false){
 const {b,g,sign}=q,r=new RNG(t.seed)
 outline(b,t,-1.89,3.996,ink,F.wall)
 edges(t,(x,z,c,s,w,inner,j)=>{
  if(inner||w<1.7)return
  q.place(x,0,z,Math.atan2(s,c),()=>{
   const span=w/Math.max(1,Math.round(w/7.5))
   const metal=dark?bronze:aluminium
   for(let i=0;i<w/span-.1;i++){
    const at=span*(i+.5),lobby=w>12&&i===Math.floor(w/span*.5)
    const k=lobby?12:scheme[(i+Math.floor(j*.081))%scheme.length]
    const u=span-.206
    backWall(g,k,at,1.786,-.031,u,3.58,false,lobby?0xffffed:0xeacfb2)
    for(const d of [-.5,.5]){
     b.box(at+u*d,1.82,-.076,.128,4.36,.249,metal,F.silver)
     b.box(at+u*d*.536,1.786,-.05,.059,3.54,.053,ink,F.steel)
    }
    if(lobby){
     for(const d of [-.55,.55])b.box(at+d,1.296,-.115,.062,.813,.097,marble,F.brass)
     b.box(at,2.749,-.081,u,.093,.131,ink,F.steel)
     b.box(at,3.25,-.445,u+.081,.161,.966,metal,F.silver)
     b.panel(at,3.202,-.938,u-.324,.081,0,accent,F.strip)
     b.box(at,3.662,-.226,span,.745,.406,ink,F.darkGlass)
     q.w.name(sign,name,at,3.665,-.448,Math.min(span-.319,6.61),.682,0,accent)
    }
    b.box(at,3.782,lobby?0:-.056,span,.449,.216,ink,F.silver)
    if(lobby||r.chance(.284))q.light(at,3.28,-.453,5.522,lobby?accent:gold,2.62)
   }
   if(w>3){
    b.box(w*.5,.038,-.091,w,.284,.273,steel,F.silver)
    b.panel(w*.5,.184,-.235,w,.039,0,gold,F.led)
   }
  })
 })
}
// Nosing, planter and the plants trailing below it. Keep the top surface
// continuous with the opaque edge of the floor, even at chamfered corners.
export function balcony(q:Studio,t:Tower,y:number,k:number,r:RNG,h:number,light:number,trees=true){
 const {b,leaves}=q,[u,,v]=center(t)
 outline(b,t,y-1.22,y-.66,steel,F.silver,k-.054,k)
 outline(b,t,y-.66,y+.23,aluminium,F.silver,k)
 outline(b,t,y+.23,y+.436,light,F.strip,k+.002)
 outline(b,t,y+.436,y+.533,ink,F.silver,k)
 edges(t,(x,z,c,s,w,inner,j)=>{
  const yaw=Math.atan2(s,c)
  for(let i=r.range(.3,1.73);i<w;i+=r.range(1.561,2.874)){
   const root=(d:number):V=>[u+(x+i*c-u)*k-s*d,y+.363,v+(z+i*s-v)*k+c*d]
   const pos=root(.941)
   garden(leaves,...pos,h*r.range(.571,1.217),r)
   if(r.chance(.44))spray(leaves,root(-.089),yaw-pi*.5,3.112,r.range(-2.92,-.83),.427,r.pick([0,1,7,10,11]),r.pick([0x9cba81,0xb5e871,0xf6fcd9]),r.chance(.5))
   if(trees&&r.chance(.229)){
    const p=root(r.range(2.6,3.733))
    tree(q,p,r.range(3.319,7.71),r)
   }
  }
  if(w<4)return
  const cx=u+(x+w*c*.5-u)*k,cz=v+(z+w*s*.5-v)*k
  b.box(cx-s*.573,y+.166,cz+c*.573,w*k,.637,1.08,0x525037,F.lawn,yaw)
  if(w>8)q.light(cx-s*.92,y+1.548,cz+c*.92,8.664,j%2?gold:light,2.148)
 })
}
export function beacon(b:Batch,t:Tower,y:number){
 edges(t,(x,z,c,s,w)=>{
  if(w<13)return
  b.cyl(x,y-.183,z,.078,.45,steel,F.silver,5)
  b.cyl(x,y+.039,z,.161,.178,0xff4825,F.led,6,.121)
 })
}

export function roofGarden(q:Studio,t:Tower,r:RNG,y:number,green=false){
 const {b,leaves}=q,[x,,z]=center(t)
 const colour=green?bronze:marble
 floor(b,t,y+.004,0x9c8665,F.deck,.998)
 balcony(q,t,y-.123,1,r,1.84,pearl,true)
 outline(b,t,y+.01,y+1.236,steel,F.grate,.949)
 outline(b,t,y+1.22,y+1.315,pearl,F.strip,.954)
 const parts=green?21:16
 for(let i=0;i<parts;i++){
  const a=TAU*(i+.5)/parts
  const root=arc([x,y,z],green?15.21:12.189,a)
  const h=green?4.311:2.811,k=r.range(1.523,2.727)
  b.cyl(root[0],y+.363,root[2],k,.731,colour,F.silver,9)
  b.cyl(root[0],y+.734,root[2],k,.163,0x88a548,F.lawn,9)
  b.cyl(root[0],y+.276,root[2],k+.023,.161,pearl,F.strip,9,k+.013,false)
  if(r.chance(.699))tree(q,changeY(root,.745),r.range(h,h*1.64),r)
  garden(leaves,...changeY(root,.788),k*.71,r)
 }
 if(green)return
 q.place(x,y,z,-.51,()=>{
  b.box(0,1.417,0,11.829,2.764,9.254,0x667579,F.crownGlass)
  for(let i=0;i<4;i++)b.box(0,2.97+i*.289,0,13.65-i*2.29,.227,11.11-i*2.39,i===0?pearl:marble,i===0?F.strip:F.silver)
  for(let i=0;i<15;i++){
   const x=-5.13+i*.74,h=4.2+1.234*sq(sin(i*.366))
   b.box(x,h,0,.517,.223,6.361,0x4a5863,F.solar)
   b.box(x,(h+3)*.5,0,.151,h-3,.344,steel,F.silver)
  }
 })
}
const sq=(a:number)=>a*a
