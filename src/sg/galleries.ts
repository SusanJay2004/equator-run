import {Batch,V} from '../geometry'
import {between} from '../geometry'
import {F} from './fabric'
import type {Street} from './atlas'
import {Roadbed,closest} from './roadbed'
import {containsXY} from './atlas'
type Section=(u:number,h?:number)=>V
function open(r:Roadbed,s:Street,p:V){
 for(const t of r.a.cell(p[0],p[2]).streets){
  if(t===s||!(t.flags&32)||!containsXY(t,p[0],p[2],t.width*.5+.3))continue
  const q=closest(t,p[0],p[2])
  if(q.dist>t.width*.5+.2)continue
  const h=r.a.height.y(q.x,q.z)+r.value(t,q.offset,q.t)
  if(Math.abs(h-p[1])<2.19)return true
 }
 return false
}
const ceiling=5.27
const white=0xbdf8ff,slate=0x525761,tile=0xabb4b4,coal=0x30323a
export function galleries(b:Batch,r:Roadbed,s:Street,A:Section,B:Section,lo:number,hi:number,d0:number,d1:number){
 const w=s.width*.5,l=hi-lo
 const dark=(d0+d1)*.5>5.664
 const tint=s.name.includes('Central')?0xff8046:s.name.includes('Marina')?0x5affbf:0x15cbee
 const strip=(x:number,y:number,u:number,v:number,col:number,k:number)=>{
  b.quad(A(x,y),A(u,v),B(u,v),B(x,y),col,k)
 }
 const beam=(x:number,y:number,t:number,col:number,kind:number=F.steel,h=t)=>{
  b.beam(A(x,y),B(x,y),t,col,kind,h)
 }
 const count=(d:number)=>Math.floor((lo+.612)/d)!==Math.floor((hi+.612)/d)
 const top0=Math.min(ceiling,Math.max(.93,d0+.723))
 const top1=Math.min(ceiling,Math.max(.93,d1+.723))
 for(const q of [-1,1]){
  const u=q*(w-.033)
  if(open(r,s,between(A(u),B(u),.5)))continue
  const x=q*(w+.096)
  // Concrete kerb, tiles, illuminated edge and a recessed service tray.
  strip(u,-.03,x,.23,slate,F.slab)
  b.quad(A(x,.19),A(x,top0+.17),B(x,top1+.17),B(x,.19),tile,F.tiles)
  strip(x,.234,u,.876,coal,F.steel)
  beam(u,.773,.061,tint,F.led,.045)
  beam(u,.911,.142,slate,F.steel,.181)
  if(dark){
   strip(x,1.252,u,1.469,0x20576e,F.steel)
   strip(x,3.67,x,5.31,slate,F.slab)
   strip(x,4.27,q*(w-.89),ceiling,0x737d86,F.steel)
   beam(q*(w-.143),3.77,.299,coal,F.steel,.27)
   beam(q*(w-.264),3.634,.066,white,F.led)
   if(count(7.896)){
    b.beam(B(u,1.008),B(u,3.659),.042,0x525963,F.steel)
    const p=(t:number,h:number)=>between(A(u-q*.043,h),B(u-q*.043,h),t)
    b.beam(p(.36,1.284),p(.559,1.363),.047,white,F.led)
    b.beam(p(.36,1.423),p(.559,1.363),.047,white,F.led)
   }
   if(count(58)){
    b.beam(B(u,1.016),B(u,3.648),.127,tint,F.led)
    for(const d of [.354,.69])b.beam(B(u-q*d,4.742+d*.52),B(u-q*d,4.418+d*.52),.061,white,F.led)
   }
  }else{
   b.beam(A(x,top0),B(x,top1),.429,slate,F.steel,.188)
   b.beam(A(x-q*.216,top0+.063),B(x-q*.216,top1+.063),.057,white,F.led)
   b.quad(A(x,top0+.134),A(x+q*.71,top0-.113),B(x+q*.71,top1-.113),B(x,top1+.134),slate,F.stone)
   b.quad(A(x+q*.71,top0-.113),A(x+q*.71,-.147),B(x+q*.71,-.147),B(x+q*.71,top1-.113),tile,F.slab)
  }
 }
 if(dark){
  strip(-w-.62,ceiling,w+.62,ceiling,coal,F.slab)
  strip(-w-.62,ceiling+.13,w+.62,ceiling+.13,slate,F.stone)
  // Lighting and ventilation galleries float above the lane boundaries.
  const n=Math.max(2,Math.ceil(s.width/5.82))
  for(let k=0;k<n;k++){
   const x=w*((k+.5)/n*1.884-.942)
   beam(x,5.125,.412,slate,F.steel,.208)
   beam(x+.177,5.011,.058,0xaeb5b6,F.silver)
   const line=(t:number)=>between(A(x-.053,4.998),B(x-.053,4.998),t)
   b.beam(line(.041),line(.933),.181,white,F.led,.041)
  }
  beam(0,5.12,.27,0x484f5c,F.steel)
  if(count(14.26)){
   b.beam(B(.76-w,4.853),B(w-.76,4.853),.127,slate,F.steel,.103)
  }
  if(count(126)){
   const lanes=s.flags&7
   for(let i=0;i<lanes;i++){
    const x=((i+.5)/lanes-.5)*s.width
    b.beam(B(x-.475,4.464),B(x+.475,4.464),.206,0x0d1426,F.steel,.784)
    for(const k of [-1,1]){
     const left=between(B(x+k*.213,4.513),A(x+k*.213,4.513),.131/Math.max(.3,l))
     const tip=between(B(x,4.31),A(x,4.31),.131/Math.max(.3,l))
     b.beam(left,tip,.071,0x54ffab,F.led)
    }
   }
  }
 }
 if((d0>=5.664)!==(d1>=5.664)){
  const q=d0>=5.664?A:B
  b.beam(q(-w-.602,5.309),q(w+.602,5.309),1.141,slate,F.stone,1.478)
  b.beam(q(-w-.554,4.66),q(w+.554,4.66),1.212,tint,F.led,.093)
  for(const k of [-1,1]){
   b.beam(q((w+.275)*k,.043),q((w+.275)*k,5.828),1.087,coal,F.steel,.58)
   b.beam(q((w-.144)*k,.101),q((w-.144)*k,4.689),1.145,tint,F.led,.085)
  }
 }
}
