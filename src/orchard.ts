import {Batch,S,V,Ink,add,between,tone} from './geometry'
import {at,abs,clamp,cos,floor,max,min,offset,RNG,sin,TAU} from './math'
import {Building} from './world'
import {StreetBuilder,LightingMap} from './roads'
import {plant,shrub} from './greenery'
import {wordmarkUV} from './wayfinding'
import {brand} from './retail'
import {DETAIL} from './render'
import {crosswalks} from './streets'

const pearl=0xe6e5da,white=0xfff8e9,dark=0x1a252d,gunmetal=0x40515a,bronze=0xa37c4b,gold=0xffcf77,ivory=0xffeddc,rose=0xff867f,sea=0x79e5db,steel=0x9fa9ae
const palettes=[
 [0x2b3437,0xac7b58,0xffc963],[0xe4d8c4,0x9a6947,0xffe9c7],[0x653135,0xbc824d,0xff976d],
 [0x253956,0x7f9cbb,0x83ddff],[0x0f4941,0xb89d73,0xacffdc],[0xe0d7c6,0x44372c,0xffbe5d],
 [0x32233e,0x926287,0xfc9fdc],[0x153844,0x6b939f,0x5ed1df],[0x8c5736,0xdec29b,0xffea93],[0x463539,0x8e613e,0xffc48e]
]
const pi=Math.PI
const logo=(b:Batch,id:number,x:number,y:number,z:number,w:number,h:number,a=0,c:Ink=white)=>b.panel(x,y,z,w,h,a,c,S.lit,wordmarkUV(id))

// Each frontage has its own shallow curve. Two continuous sweeps tie
// the stacked galleries to the wave of the rain canopy below.
export function frontage(p:Building,b:Batch,m:Batch,f:Batch,plants:Batch,sc:LightingMap){
 const yaw=p.z<-465?pi:0,center=offset(p,yaw,p.d*.5+.416)
 const r=new RNG(p.seed+3689),span=p.w+.428
 const id=floor((p.x+900)/180)*2+Number(p.z<-465),style=palettes[id]||palettes[1]
 const [stone,rib,accent]=style,L=min(19.4,p.h-.2)
 const depth=clamp(abs(center.z+465)-17.39,2.38,8.8),out=min(depth,6.46)
 const upper=L>16,frame=upper?12.82:10.35
 const count=span>52?5:3,unit=span/count,phase=p.seed*.0471
 const z=(u:number)=>-(.52+out*(.46+.285*cos(phase+u*4.6)))
 const y=(u:number)=>6.338+.761*cos(phase+u*5.715)
 const store=(i:number)=>112+(id*5+i*3+(p.seed%5))%8
 b.place(center.x,0,center.z,yaw,()=>{
  b.box(0,L*.5,.163,span,L,.672,stone,S.sandstone)
  b.box(0,5.81,-.18,span,1.78,.354,dark)
  b.box(0,frame+.136,-.317,span+.333,.515,.87,rib)
  b.box(0,L-.046,-.07,span+.68,.51,1.32,stone)
  const num=18
  for(let j=0;j<num;j++){
   const u=j/num,v=(j+1)/num,x0=(u-.5)*span,x1=(v-.5)*span
   const a:V=[x0,y(u),z(u)],e:V=[x1,y(v),z(v)]
   const g:V=[x0,.69+y(u),0],h:V=[x1,.69+y(v),0]
   b.quad(a,e,h,g,0x60757e,S.window)
   b.beam(a,e,.52,rib,0,.667)
   b.beam(add(a,[0,.031,-.27]),add(e,[0,.031,-.27]),.119,accent,S.strip)
   const c:V=[x0,frame+2.69*sin(phase+u*5.71),z(u)*.81]
   const d:V=[x1,frame+2.69*sin(phase+v*5.71),z(v)*.81]
   if(upper){
    b.beam(c,d,.55,stone,0,.971)
    b.beam(add(c,[0,-.285,-.31]),add(d,[0,-.285,-.31]),.104,accent,S.strip)
    b.beam(c,[x0,c[1]+.49,-.11],.121,rib)
   }
  }
 })
 m.place(center.x,0,center.z,yaw,()=>{
  for(let i=0;i<count;i++){
   const xx=-span*.5+unit*(i+.5),num=store(i),tile=brand(num)[2]
   // Shop fronts are angled glass with individual lettering, transoms and piers.
   const width=unit-.53
   m.window(xx,2.48,-.216,width,4.612,0,tile)
   m.box(xx,5.53,-.447,unit-.23,1.591,.285,dark)
   m.box(xx,.242,-.39,unit,.126,.624,stone)
   logo(m,num-102,xx,5.548,-.615,min(8.74,width*.745),1.27)
   for(const s of [-1,1])m.box(xx+s*unit*.5,3.153,-.392,.421,6.1,.599,stone,S.sandstone)
   if(upper){
    m.window(xx,9.836,-.207,width,5.276,0,brand(store(i+1))[2])
    m.box(xx,6.966,-.352,unit,.292,.51,rib)
    m.box(xx,12.565,-.48,unit,.377,.922,rib)
    for(const j of [-1,0,1])m.box(xx+j*unit/3,9.898,-.351,.149,5.025,.165,dark)
    m.box(xx,7.694,-1.116,unit-.13,.896,.07,0x497682,S.window)
    m.box(xx,8.179,-1.109,unit,.106,.15,steel,S.chrome)
   }
   const q=offset(center,yaw,2.481,xx)
   sc.glow(q,14.76,i%2?accent:0xffdebb,.521)
   sc.shade(q,unit*1.24,9,.47)
  }
  for(let j=0;j<=18;j++){
   const u=j/18,x=(u-.5)*span,pt:V=[x,y(u),z(u)]
   m.beam(pt,[x,y(u)+.69,0],.138,rib)
   const foot:V=[x,L-.297,-.487]
   if(p.seed%3!==0)m.beam(foot,[x+.64,frame+.268,-.48],.263,rib)
   if(j%3===0)m.beam([x,9.914,-.06],pt,.086,steel,S.chrome)
   if(j%3===1){
    const k=offset(center,yaw,-pt[2],x)
    sc.glow(k,13,accent,.296)
   }
  }
  const l=min(17,span*.369)
  m.box(0,L-2.409,-.918,l+.824,3.608,.792,dark)
  logo(m,id,0,L-2.389,-1.362,l,3.081,0,ivory)
  if(p.h>27){
   const size=min(16.2,span*.272,p.h-L-1.3),s=r.chance(.5)?1:-1
   m.box(s*span*.291,L+size*.55,-.81,size+.492,size+.525,1.142,dark)
   m.panel(s*span*.291,L+size*.55,-1.4,size,size,0,(p.seed%6)<<16,S.screenWrap)
   for(const side of [-1,1])m.box(s*span*.291+side*(size*.5+.1),L+size*.55,-1.356,.095,size+.16,.09,accent,S.lamp)
  }
 })
 f.place(center.x,0,center.z,yaw,()=>{
  for(let i=0;i<count;i++){
   const xx=unit*(i+.5)-span*.5
   for(const sign of [-1,1]){
    for(const dx of [.022,1.514,unit*.333])f.box(xx+sign*dx,2.463,-.302,.098,4.47,.128,rib,S.chrome)
    f.box(xx+sign*.169,1.589,-.383,.056,1.031,.084,ivory,S.chrome)
    f.box(xx+sign*.741,1.29,-.328,1.374,.067,.059,steel)
    f.box(xx+sign*(unit*.5-.25),4.953,-.722,.083,2.02,.068,ivory,S.lamp)
   }
   f.box(xx,3.351,-.318,unit-.39,.083,.157,rib)
   f.box(xx,4.781,-.513,unit-.45,.112,.631,rib)
   f.box(xx,.514,-.83,2.63,.124,.721,0x535351)
   for(const k of [-1,1])f.box(xx+k*.247,1.441,-.343,.183,.244,.05,steel,S.chrome)
  }
  for(let j=0;j<18;j++){
   const u=(j+.5)/18,x=(u-.5)*span
   const l=out*.415
   f.box(x,y(u)-.264,z(u),1.323,.123,.47,white,S.lamp)
   f.beam([x,y(u)+.52,0],[x,y(u)-.124,z(u)+.12],.052,accent,S.lamp)
  }
 })
 for(let j=0;j<20;j++){
  const q=offset(center,yaw,1.27,(r.next()-.5)*(span-2))
  if(upper&&j%5)shrub(plants,q.x,q.z,r,4+r.int(4),r.range(1.093,1.69),12.55)
  if(j%2===0)plant(plants,q.x,10.62,q.z,1.391,2.576,yaw,6,.118)
 }
}

function bridge(b:Batch,m:Batch,x:number,i:number){
 const z=-465,c=i%2?0x89fdf1:0xffd78d
 b.box(x,9.47,z,6.82,.86,62.5,0xe8e5d2)
 b.box(x,9.03,z,4.37,.37,62.5,gunmetal)
 b.box(x,14.6,z,7.81,.57,62.5,pearl)
 for(const s of [-1,1]){
  b.box(x+s*3.31,10.65,z,.093,1.6,62.5,0x477076,S.window)
  b.box(x+s*3.46,11.471,z,.197,.131,62.5,steel,S.chrome)
  b.box(x+s*3.41,9.281,z,.131,.124,62.5,c,S.lamp)
  b.box(x+s*3.89,14.611,z,.118,.098,62.5,c,S.lamp)
  const p=x+3.53*s,a=s*pi*.5
  b.box(p,12.076,z,.41,3.08,15.85,dark)
  logo(b,19,p+s*.227,12.1,z,13.7,2.664,a)
  for(let j=-7;j<=7;j++){
   const d=z+j*4
   m.box(x+s*3.28,12.15,d,.36,4.61,.319,gunmetal)
   m.beam([x+s*3.262,10.06,d-1.705],[x+s*3.262,14.22,d+1.76],.122,pearl)
   m.box(x,14.186,d,5.56,.18,.43,ivory,S.lamp)
   m.box(x,8.814,d,3.697,.08,.273,c,S.lamp)
  }
 }
 for(let j=-3;j<=3;j++)m.box(x+.917*j,8.721,z,.194,.28,62.5,bronze)
}
function petals(b:Batch,x:number,z:number,a:number,n:number){
 const p=(i:number,y:number,r:number):V=>[x+cos(a)*i,y,z+sin(a)*i]
 for(let i=0;i<5;i++){
  const t=i*TAU/5+.761,r=2.07,stem:V=[x,n,z]
  const crown=p(r*cos(t),n+r*sin(t),0)
  const wing=(s:number)=>p(r*.7*cos(t)+s*.82*sin(t),n+r*.7*sin(t)-s*.82*cos(t),0)
  for(const s of [-1,1]){
   const q=wing(s)
   b.beam(stem,q,.138,gold,S.lamp)
   b.beam(q,crown,.136,ivory,S.neon)
   b.beam(between(stem,crown,.13),between(q,crown,.28),.06,rose,S.strip)
  }
 }
 b.oval(x,n,z,.41,.41,.41,gold,S.neon,10,5)
}
export function orchardStreet(sc:StreetBuilder){
 const b=new Batch(),m=new Batch(),z=-465
 for(const [i,x] of crosswalks.entries()){
  bridge(b,m,x,i)
  sc.shade(at(x,z),15,66,.89)
  for(let j=-3;j<=3;j++)sc.glow(at(x,z+j*5.8),10,i?sea:gold,.33)
 }
 for(const x of [-805,-757,-664,-473,-402,-302,-127,-58]){
  for(const s of [-1,1]){
   const z0=z+14.1*s
   b.cyl(x,4.621,z0,.228,9.19,gunmetal,0,8,.15)
   m.cyl(x,1.16,z0,.41,2.13,bronze,S.chrome)
   for(let j=0;j<3;j++)m.cyl(x,1.826+j*.204,z0,.421,.059,ivory,S.lamp)
   for(let j=0;j<13;j++){
    const u=j/13,v=(j+1)/13,l:V=[x,8.1+3.28*(1-(1-u)**2),z0-s*14.11*u]
    const r:V=[x,8.1+3.28*(1-(1-v)**2),z0-s*14.11*v]
    m.beam(l,r,.088,bronze)
    if(j%2===1){
     m.cyl(l[0],l[1]-.612,l[2],.032,1.21,steel,0,4)
     m.oval(l[0],l[1]-1.36,l[2],.121,.211,.148,j%3===1?gold:rose,S.lamp,6,3)
    }
   }
   petals(m,x,z+7.02*s,pi/2,9.86)
   sc.glow(at(x,z+s*10),18,0xffb851,.34)
  }
 }
 sc.attach(b,0,1140,-446,z);sc.attach(m,DETAIL,965,-446,z)
}
