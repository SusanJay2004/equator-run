import {Batch,S,UV,V} from './geometry'
import {abs,cos,offset,RNG,sin,TAU} from './math'
import {markUV} from './marks'
import {arches,Arch,bazaar,displayStand,standDepth} from './flowerLane'
import type {Building} from './world'
import type {StreetBuilder} from './roads'
import {DETAIL,FINE} from './render'

const gold=0xfaba43,cream=0xffedb1,plum=0x811e4c,pink=0xf35098,sea=0x046261,bronze=0x735036
const thread=[0x009490,0xd62a66,0x293fa1,0x9e1372,0x24a3ad,0xeca12b,0x893bb5,0xe83c28]
function ornament(b:Batch,i:number,x:number,y:number,z:number,w:number,h=w,a=0){
 const u=(i%3)/3,v=i<3?.5:0
 const uv:UV=[u+.0013,v+.002,u+1/3-.0013,v+.498]
 b.panel(x,y,z,w,h,a,0xffffff,S.festival,uv)
}
function arch(m:Batch,d:Batch,a:Arch){
 const hue=a.style===0?sea:plum,bulbs=a.style===0?0x5affcf:0xff7b94
 m.place(a.x,0,a.z,a.yaw,()=>{
  for(const k of [-1,1]){
   const x=k*12.67
   m.box(x,.57,0,1.44,.87,1.42,hue)
   m.box(x,5.22,0,.9,8.54,.9,hue)
   for(const y of [1.12,1.46,6.19,6.62,9.87])m.box(x,y,0,1.19,.15,1.12,gold,S.neon)
   m.cyl(x,9.86,0,1.1,.69,hue,0,8,.64)
   m.cyl(x,10.29,0,.67,.22,gold,S.lamp,8,.49)
   m.cyl(x,10.74,0,.43,.73,plum,0,8,.06)
   for(const s of [-1,1]){
    m.box(x+s*.371,3.82,0,.043,4.63,.94,gold,S.strip)
    m.box(x,3.82,s*.463,.14,4.61,.015,bulbs,S.strip)
    ornament(m,2,x,7.95,.59*s,3.09)
    ornament(m,1-a.style,6.9*k,9.91,.51*s,3.29)
   }
  }
  // Two curved ribs carry the title, and the lamp chains hang from the inner rib.
  const arc=(i:number,j:number):V=>[i*1.58,10.31-j*.669-2.94*(i/8)**2,0]
  for(let j=0;j<=1;j++)for(let i=-8;i<8;i++){
   const p=arc(i,j),q=arc(i+1,j)
   m.beam(p,q,.68,hue,0,.29)
   for(const s of [-1,1]){
    const r:V=[p[0],p[1],.357*s],t:V=[q[0],q[1],.357*s]
    m.beam(r,t,.064,j===0?bulbs:gold,S.strip)
   }
   if(j===0)m.beam(p,arc(i+1,1),.11,gold)
  }
  m.box(0,8.78,0,8.51,2.13,1,gold)
  for(const k of [-1,1]){
   m.panel(0,8.78,.521*k,8.39,2.04,k===-1?0:Math.PI,0xffffff,S.signLight,markUV(a.label))
   ornament(m,a.style,0,12.53,.38*k,6.12,6.12)
   for(const t of [-1,1]){
    ornament(m,2,t*4.69,9.51,k*.59,1.798)
    ornament(m,2,t*9.49,8.82,k*.42,1.29)
   }
  }
  for(let i=-4;i<=4;i++)m.box(i*.57,11.92,0,.034,3.64-abs(i)*.14,.04,bronze)
 })
 d.place(a.x,0,a.z,a.yaw,()=>{
  for(const k of [-1,1]){
   ornament(d,4,k*12.67,1.51,-.73,1.47,1.48)
   ornament(d,4,k*12.67,1.51,.73,1.47,1.48)
   for(const s of [-1,1]){
    ornament(d,3,k*12.67,4.16,s*.482,.837,3.8)
    for(let j=0;j<5;j++)d.box(k*12.67,2.03+.82*j,s*.491,.28,.17,.04,cream,S.strip)
   }
   for(let j=0;j<4;j++){
    const x=k*(4.6+j*1.87)
    const h=9.79-(x/12.6)**2*2.98
    d.box(x,h-.62,0,.031,1.31,.038,gold)
    ornament(d,2,x,h-.84,0,1.07)
   }
   ornament(d,5,k*2.01,7.27,-.03,4.19,1.47)
  }
  for(let i=0;i<35;i++){
   const v=i*TAU/35
   d.box(3.11*cos(v),12.51+2.91*sin(v),0,.114,.114,.118,i%3?gold:bulbs,S.lamp)
  }
 })
}
function swags(b:Batch,x:number,z:number,yaw:number,n:number){
 b.place(x,0,z,yaw,()=>{
  const cable=(i:number):V=>[i*2.109,7.42+(i/7)**2*1.69,0]
  for(let i=-7;i<=7;i++){
   const p=cable(i)
   if(i<7)b.beam(p,cable(i+1),.036,bronze)
   const w=i===0?3.38:i%2===0?1.64:.58
   const k=i===0?(n%3):i%2===0?2:3
   ornament(b,k,p[0],p[1]+(i!==0?-.168:.17),p[2]-.05,w,i%2?1.26:w)
   b.box(p[0],p[1]-.12,0,.065,.51,.074,n%2?cream:pink,S.strip)
   if(i%2===0&&i<6){
    const q=cable(i+2)
    ornament(b,5,p[0]+2.11,(p[1]+q[1])*.5-.56,.09,4.18,1.27)
   }
  }
 })
}
export function flowerStreet(sc:StreetBuilder){
 for(const a of arches){
  const b=new Batch(),near=new Batch()
  arch(b,near,a)
  sc.attach(b,0,586,a.x,a.z)
  sc.attach(near,FINE,154,a.x,a.z)
  sc.glow(a,25,a.style?0xff8049:0xffc455,.421)
  for(const k of [-1,1]){
   const u=offset(a,a.yaw,0,k*11.7)
   sc.glow(u,11,a.style?0xff2679:0x32d7fd,.71)
   sc.shade(u,2.94,2.94,.55)
  }
 }
 for(const z of [-550,-377.5]){
  const b=new Batch()
  for(let i=-2;i<=2;i++){
   const v=z+i*17.63
   swags(b,400,v,0,i+2)
   sc.glow({x:400,z:v},20,i%2?0xff9471:0xe76ab9,.36)
  }
  sc.attach(b,DETAIL,358,400,z)
 }
 for(const x of [100,300,505]){
  const b=new Batch()
  for(let j=-2;j<=2;j++)swags(b,x+j*24,-465,Math.PI/2,j+2)
  sc.attach(b,DETAIL,342,x,-465)
 }
}
export function shopDisplay(b:Batch,p:Building,tile:number,w:number,stripe:boolean){
 const hot=bazaar(p),r=new RNG(p.seed+131)
 if(!hot&&!r.chance(.32))return
 const z=stripe?-14.47:-12.93,h=stripe?2.37:3.19
 if(hot||r.chance(.6)){
  for(let i=-1;i<=1;i++)ornament(b,5,i*w*.306,h-.29,z,w*.31,.83)
  for(const k of [-1,1])ornament(b,3,k*(w*.5-.66),2.14,-12.55,1.13,1.86)
 }
 if(!hot)return
 for(const k of [-1,0,1]){
  const dx=k*w*.294
  b.box(dx,8.37,-10.55,w*.231,.13,.44,cream)
  if(p.seed%3===0)ornament(b,2,dx,8.76,-10.65,.806,.806)
  b.box(dx,5.581,-10.84,w*.232,.115,.78,plum)
  b.box(dx,6.292,-11.19,w*.232,.067,.068,gold)
  for(let j=-3;j<=3;j++)b.box(dx+j*.437,5.932,-11.19,.043,.691,.042,sea)
 }
 const u=r.pick(thread)
 for(const k of [-1,1]){
  b.box(k*(w*.5-.26),2.7,-12.46,.52,.08,.061,u)
  b.box(k*(w*.5-.26),1.275,-12.46,.54,.16,.076,u)
  b.box(k*(w*.5-.26),1.445,-12.46,.54,.04,.076,gold)
 }
 if(!displayStand(p))return
 const flowers=tile===7||tile===3||tile===5
 const spice=tile===2||tile===6&&p.seed%2===0,silk=tile===4
 const label=(flowers?84:spice?86:silk?88:tile===6?90:92)+p.seed%2
 b.place(-3.81,0,-standDepth,0,()=>{
  b.box(0,.543,0,3.69,.72,1.11,tile===4?plum:sea)
  b.box(0,.892,0,3.75,.083,1.13,0xd69b58)
  b.box(0,.26,0,3.73,.068,1.136,gold)
  b.panel(0,.562,-.569,2.16,.517,0,0xffffff,S.signLight,markUV(label))
  for(const k of [-1,1]){
   b.cyl(k*1.71,1.76,.451,.036,1.71,bronze,0,4)
   b.box(k*1.503,.585,-.564,.314,.087,.016,gold)
  }
  b.box(0,2.61,.452,3.54,.078,.072,gold)
  if(flowers){
   for(const k of [-1,0,1]){
    ornament(b,3,1.06*k,1.877,.389,1.104,1.448)
    b.cyl(1.12*k,1.095,-.165,.218,.321,bronze,0,7,.31)
    ornament(b,4,1.12*k,1.51,-.167,.73,.84)
    ornament(b,4,1.12*k,1.51,-.167,.81,.85,Math.PI*.52)
    for(let j=-1;j<=1;j++)b.oval(k*1.12+j*.194,1.46+.098*cos(j*2),-.283,.142,.114,.134,r.pick([pink,cream,0xff592b,gold]),0,5,3)
   }
  }else if(silk){
   for(let j=-3;j<=3;j++){
    const c=r.pick(thread),x=j*.465
    b.panel(x,1.926,.381,.459,1.368,0,c,S.silk)
    for(let i=0;i<4;i++)b.tube([x,.991+i*.13,.246],[x,1.015+i*.13,-.424],.066,r.pick(thread),0,6)
   }
  }else{
   for(const k of [-1,1])ornament(b,3,k*1.42,2.17,.375,.514,.868)
   for(let i=0;i<6;i++){
    const x=(i-2.5)*.59,c=spice?[0xd84613,0xeb9c1b,0x86271c,0xe8670f,0xad6633,0x9d9838][i]:[0x9db728,0xffbd2f,0xdf5931,0x6d9825,0xc34644,0xe59624][i]
    b.cyl(x,1.067,0,.184,.302,0xb79459,0,7,.279)
    b.cyl(x,1.229,0,.288,.058,gold,0,7)
    if(spice)b.cyl(x,1.348,0,.29,.217,c,0,9,.041)
    else for(let j=0;j<5;j++){
     const a=TAU*j/4
     b.oval(x+(j<4?.146*cos(a):0),j<4?1.297:1.436,j<4?.146*sin(a):0,.11,.117,.106,c,0,5,3)
    }
    b.box(x,1.063,-.279,.176,.107,.01,0xfff8d3)
   }
  }
 })
}
