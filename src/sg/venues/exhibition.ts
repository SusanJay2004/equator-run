import {Batch,type V} from '../../geometry'
import {TAU,RNG,cos,sin,lerp} from '../../math'
import {arc,pi,up,changeY} from '../loft'
import {F} from '../fabric'
import {walkY,collection,entryAngle,ascent,rampStart,rampStop,museum} from '../lotusPlan'
import type {Studio} from '../atelier'
import {bench} from '../fixtures'
import {hang} from './hang'

const alloy=0x9c9d9f,gilt=0xc18951,metal=0x283944,ivory=0xece7db,sun=0xffbc64,teal=0x6bffe4
const sides=[-1,1]
const around=(r:number,a:number,y=0)=>arc([0,walkY+y,0],r,a)
function flower(b:Batch,x:number,z:number,a:number,w:number,type:number){
 const pt=(u:number,r:number,h:number)=>arc([x,3.528+w*h,z],w*r,u+a)
 for(let i=0;i<12;i++){
  const t=(i+.181)*TAU/12,k=(i+.974)*TAU/12
  const col=[0x52653b,0x56835d,0x416b54,0x368266][type%4]
  b.tri(pt(0,0,-.011),pt(k,1,.036),pt(t,1,.036),col,F.leaf)
  b.tri(pt(0,0,-.011),pt(k,1,.036),pt(t+TAU/12,1,.036),0x719461,F.leaf)
 }
 if(type%3)return
 const colour=type%2===0?0xffacc9:ivory
 b.tube(pt(0,0,-.041),pt(0,.056,.514),.013,0x177a35,F.leaf,5)
 for(let j=0;j<12;j++){
  const u=TAU*j/12,d=j%2===0?.19:.33
  const left=pt(u-.528,.164,.561),right=pt(u+.528,.164,.561)
  const tip=pt(u,d,.727+(j%2===0?.11:0))
  b.tri(left,right,pt(u,.042,.479),0x9e3869,F.silk)
  b.tri(right,left,tip,colour,F.silk)
 }
 b.oval(...pt(0,0,.628),w*.11,w*.136,w*.11,sun,F.strip,7,3)
}
function approach(q:Studio){
 const {b,w,sign}=q
 const pos=(r:number,s:number,h:number):V=>{
  const p=around(r,entryAngle)
  return [p[0]+s*sin(entryAngle),ascent(Math.max(rampStop,r))+h,p[2]-s*cos(entryAngle)]
 }
 for(let j=0;j<27;j++){
  const r=lerp(rampStart,32.073,j/27),v=lerp(rampStart,32.073,(j+1)/27)
  const mid=(r+v)*.5
  b.quad(pos(r,-3.771,.004),pos(r,3.771,.004),pos(v,3.771,.004),pos(v,-3.771,.004),j%2?0xd2c4ac:0xc5b89f,F.slab,undefined,up)
  b.beam(pos(r,0,-.396),pos(v,0,-.396),7.608,0x726a6a,F.stone,.754)
  b.beam(pos(r,-3.571,.013),pos(r,3.571,.013),.038,metal,F.steel,.023)
  for(const k of sides){
   b.beam(pos(r,k*3.615,.007),pos(r,k*3.615,1.194),.077,gilt,F.brass)
   b.beam(pos(r,k*3.617,1.19),pos(v,k*3.617,1.19),.076,gilt,F.brass)
   b.beam(pos(r,k*3.615,1.114),pos(v,k*3.615,1.114),.035,sun,F.strip)
   b.beam(pos(r,k*3.615,.431),pos(v,k*3.615,.431),.029,alloy,F.silver)
   b.beam(pos(r,k*3.629,.672),pos(v,k*3.629,.672),.023,alloy,F.silver)
   if(j%5===2){
    const u=pos(mid,k*3.121,.006)
    b.cyl(...changeY(u,.402),.104,.805,metal,F.silver,9)
    b.cyl(...changeY(u,.831),.102,.07,sun,F.bulb,9)
    q.light(...changeY(u,1.1),6.97,sun,1.023)
   }
  }
  if(j%5===1)b.cyl(...pos(mid,0,-3.641),.737,6.571,0x8d8781,F.stone,10,.49)
 }
 const a=entryAngle+pi*.5
 for(const k of sides){
  const p=pos(71.511,k*3.26,-.008)
  b.cyl(...changeY(p,2.331),.136,4.672,gilt,F.brass,10,.118)
  b.cyl(...changeY(p,4.389),.142,.173,teal,F.strip,9)
 }
 const [x,y,z]=pos(71.511,0,4.089)
 q.place(x,y,z,a,()=>{
  b.box(0,0,0,7.031,.911,.241,metal,F.silver)
  b.box(0,-.439,0,7.049,.043,.261,sun,F.strip)
  w.name(sign,'LOTUS  GALLERY',0,.026,-.133,5.609,.458,0,ivory)
  w.name(sign,'MARINA  BAY',0,.026,.133,4.911,.458,pi,ivory)
 })
}
export function garland(q:Studio){
 const {b}=q
 q.place(museum.x,0,museum.z,0,()=>{
  for(let j=0;j<128;j++){
   const t=entryAngle+TAU*j/128,u=entryAngle+TAU*(j+1)/128
   const c=j%4===1?0xb7a583:0xc6bb9e
   const a=(v:number,h=0)=>around(v,t,h)
   const d=(v:number,h=0)=>around(v,u,h)
   for(const [r,o] of [[21.403,24.337],[24.337,30.882],[30.882,32.556]]){
    const ink=r>30||r<22?0x4d6663:c
    b.quad(a(r),a(o),d(o),d(r),ink,F.slab,undefined,up)
   }
   for(const r of [21.396,32.551]){
    b.quad(a(r),d(r),d(r,-.513),a(r,-.513),metal,F.silver)
    if(r>30&&(j<=2||j>=125))continue
    const v=r>30?32.378:21.521
    b.beam(a(v),a(v,1.216),.055,gilt,F.brass)
    b.beam(a(v,1.217),d(v,1.217),.067,gilt,F.brass)
    b.beam(a(v,1.153),d(v,1.153),.033,sun,F.strip)
    b.beam(a(v,.647),d(v,.647),.016,alloy,F.silver)
   }
   for(const r of [24.337,25.032,30.882])b.beam(a(r,.012),d(r,.012),.07,r===24.337?sun:metal,r===24.337?F.strip:F.steel,.019)
   b.beam(a(24.338,.011),a(30.881,.011),.036,metal,F.steel,.017)
  }
  approach(q)
 })
}
export function exhibition(q:Studio){
 const {b}=q,r=new RNG(114513)
 for(const [i,p] of collection.entries()){
  const a=p.angle+pi/2
  q.place(p.x,walkY,p.z,a,()=>{
   b.box(0,.162,0,5.024,.324,1.049,0x1a3739,F.stone)
   b.box(0,.317,0,5.039,.031,1.058,i%2?sun:teal,F.strip)
   b.box(0,2.19,0,4.514,3.681,.337,metal,F.steel)
   b.box(0,4.033,.037,4.981,.076,1.204,gilt,F.brass)
   b.box(0,3.968,-.459,4.779,.054,.084,ivory,F.strip)
   for(const s of sides){
    b.box(s*2.248,2.164,0,.092,3.652,.339,gilt,F.brass)
    b.box(s*2.108,2.19,-.178,.034,3.151,.046,ivory,F.silver)
    b.box(0,2.186+s*1.583,-.178,4.181,.034,.046,ivory,F.silver)
   }
   if(i%2&&i!==15){
    bench(b,0,0,-7.32,2.647,pi)
    if(i%4===1)q.guest(-.231,0,-7.301,pi,3777+i*33,.512)
   }
   q.light(0,3.716,-1.311,7.968,i%2?0xffdc96:0xbff9fa,1.373)
  })
 }
 hang(q)
 q.place(museum.x,0,museum.z,0,()=>{
  for(let i=0;i<144;i++){
   const a=i*.7729
   const R=r.range(i%2?12.3:34.28,i%2?19.51:39.71)
   for(let j=0;j<4;j++){
    const [x,,z]=around(R+r.range(-.5,.5),a+r.range(.0,.027))
    flower(b,x,z,a,.255+.253*r.next(),Math.floor(r.next()*12))
   }
  }
 })
}
