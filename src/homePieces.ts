import {Batch,V,tone} from './geometry'
import {A,artUV} from './homeMaterial'
import {cos,RNG,sin,TAU} from './math'
import type {Finish} from './address'

export const gold=0xd8a458,ivory=0xffefd2,cream=0xfff7ec,ink=0x162938,brass=0xaf7332,umber=0x39251f,teal=0x1b6967,green=0x6e9d52,red=0xe45429,peach=0xff8845,cyan=0x43d5ae,half=Math.PI*.5
export const sides=[-1,1]
export const pages=[0xe0c173,0xaa4535,0x237c73,0x4c787c,0xf8e6c4,0x2b4248,0x5d435e,0xa04331,0xed6b36,0xa9c0b8]
export function cushion(b:Batch,x:number,y:number,z:number,w:number,h:number,d:number,c:number,flip=false,yaw=0){
 b.place(x,y,z,yaw,()=>{
  // Piped seams and a slightly raised crown keep couch pillows soft.
  const l=w*.5,v=h*.5,k=d*.5,t=Math.min(.092,k*.515,v*.515,l*.515)
  const ring=(s:number,r:number):V[]=>{
   const a=l-r,e=k-r
   return [[-a+t,s,-e],[a-t,s,-e],[a,s,-e+t],[a,s,e-t],[a-t,s,e],[-a+t,s,e],[-a,s,e-t],[-a,s,-e+t]]
  }
  const levels=[ring(-v,t*.781),ring(-v+t,0),ring(v-t,0),ring(v,t*.781)]
  for(let j=0;j<8;j++){
   const m=(j+1)%8
   for(let i=0;i<3;i++){
    const a=levels[i],e=levels[i+1]
    b.quad(a[m],a[j],e[j],e[m],tone(c,[.829,1,1.064][i]),A.cloth)
   }
   b.tri(levels[3][m],levels[3][j],[0,v+.011,0],c,A.cloth)
   b.tri(levels[0][j],levels[0][m],[0,-v,0],c,A.cloth)
   if(flip)b.beam(levels[3][m],levels[3][j],.014,ivory,A.cloth)
  }
 })
}
export function frame(b:Batch,x:number,y:number,z:number,w:number,h:number,yaw:number,i:number,screen=false,c=umber){
 b.place(x,y,z,yaw,()=>{
  b.box(0,0,0,w+.114,h+.114,.073,c,screen?A.base:A.teak)
  b.box(0,0,-.044,w+.049,h+.049,.021,screen?ink:ivory)
  b.panel(0,0,-.06,w,h,0,cream,screen?A.poster:A.print,artUV(i))
 })
}
export function pot(b:Batch,x:number,y:number,z:number,r:number,h:number,c:number=ivory){
 b.cyl(x,y+h*.46,z,r*.745,h*.92,c,A.base,12,r)
 b.cyl(x,y+h*.923,z,r*1.09,h*.154,tone(c,.833),A.base,12)
 b.cyl(x,y+h*1.003,z,r*.93,.023,umber,A.soil,12)
 b.cyl(x,y+.02,z,r*.898,.035,tone(c,.762),A.base,12)
}
export function stem(b:Batch,x:number,y:number,z:number,angle:number,length:number,rise:number,width:number,c:number,curve=.34){
 const f=sin(angle),d=-cos(angle)
 const at=(t:number,q:number,fold=0):V=>{
  const span=q*Math.pow(Math.max(0,sin(t*Math.PI)),.754)*width*.5
  return [x+length*f*t-d*span,y+rise*t+curve*sin(t*Math.PI)*length+fold*span*q,z+length*d*t+f*span]
 }
 let a=at(0,0),l=a,r=a
 for(let i=1;i<5;i++){
  const t=i/4,m=at(t,0),left=at(t,1,-.364),right=at(t,-1,-.364)
  b.quad(a,m,left,l,tone(c,.769+.049*i),A.leaf)
  b.quad(a,r,right,m,tone(c,.919+.047*i),A.leaf)
  a=m;l=left;r=right
 }
}
export function plant(b:Batch,x:number,y:number,z:number,k:number,kind=0,c=teal){
 const r=new RNG(971+Math.round(100*(25+x)+100*(15+z))+kind*2000)
 pot(b,x,y,z,k*.189,k*.307,c)
 const tall=kind===1
 if(tall)b.tube([x,y+.26*k,z],[x+.024*k,y+.872*k,z],.028*k,umber,A.teak,6,k*.012)
 for(let i=0;i<(tall?19:11);i++){
  const t=i/(tall?18:10),a=i*2.39,h=y+k*(tall?.438+.43*t:.291)
  const color=r.pick([0x246249,0x549939,0x377342,0x527b32,0x77a43c])
  stem(b,x,h,z,a,k*r.range(.217,.422)*(1-t*.542),k*(t-.18)*(tall?.453:.723),r.range(.095,.162)*k,color,tall?.241:.376)
 }
 if(kind===2)for(let i=0;i<6;i++){
  const x1=x+sin(i*2.39)*.17*k,z1=z+cos(i*2.39)*.17*k,y1=y+(.72+r.next()*.28)*k
  b.tube([x,y+.274*k,z],[x1,y1,z1],.009*k,green,A.leaf,4)
  b.oval(x1,y1,z1,.041*k,.047*k,.04*k,i%2?red:peach,A.cloth,7,4)
 }
}
export function mug(b:Batch,x:number,y:number,z:number,r=.069,c=ivory){
 b.cyl(x,y+.015,z,r*1.491,.029,c,A.base,14)
 b.cyl(x,y+.03+.916*r,z,r*.861,1.831*r,c,A.base,14,r)
 b.cyl(x,y+.032+1.831*r,z,r*.852,.008,umber,A.base,14)
 b.ring([x+r,y+.03+1.011*r,z],.585*r,.217*r,c,A.base,10,true,-half,half,1.066)
}
export function vase(b:Batch,x:number,y:number,z:number,k:number,c=ivory){
 b.cyl(x,y+.082*k,z,.092*k,.166*k,c,A.base,12,.132*k)
 b.cyl(x,y+.226*k,z,.132*k,.127*k,c,A.base,12,.049*k)
 b.cyl(x,y+.326*k,z,.052*k,.082*k,c,A.base,12)
 for(let i=0;i<5;i++){
  const a=i*2.61,p:V=[x+.157*k*sin(a),y+(.543+.076*i)*k,z+.142*k*cos(a)]
  b.tube([x,y+.34*k,z],p,.006*k,green,A.leaf,4)
  stem(b,x,y+.445*k,z,-a,.172*k,.076*k,.09*k,0x41823e)
  for(let j=0;j<4;j++)b.oval(p[0]+.039*k*sin(j*half),p[1],p[2]+.039*k*cos(j*half),.032*k,.037*k,.033*k,i%2?red:cream,A.cloth,5,3)
  b.oval(p[0],p[1]+k*.022,p[2],.031*k,.03*k,.031*k,gold,A.base,5,3)
 }
}
export function books(b:Batch,x:number,y:number,z:number,width:number,r:RNG,h=.35){
 let k=-width*.5
 while(k<width*.5-.038){
  const a=r.range(.027,.073),t=r.range(.726,1.131)*h
  b.box(x+k+a*.5,y+t*.5,z,a*.96,t,.243,r.pick(pages),A.cloth)
  b.box(x+k+a*.5,y+t*.777,z-.126,a*.87,.012,.013,ivory)
  if(r.chance(.35))b.box(x+k+a*.5,y+t*.477,z-.127,a*.43,t*.33,.015,gold)
  k+=a
 }
}
export function legs(b:Batch,w:number,h:number,d:number,c=umber,t=.055){
 for(const s of sides)for(const j of sides)b.beam([w*s*.458,0,d*j*.453],[w*s*.373,h,d*j*.382],t,c,A.teak)
}
export function drawer(b:Batch,x:number,y:number,z:number,w:number,h:number,d:number,f:Finish,n=2,rows=2,light=false){
 b.place(x,y,z,0,()=>{
  legs(b,w,.165,d,ink,.077)
  b.box(0,.055+h*.476,0,w,h-.166,d,tone(f.wood,.63),A.teak)
  for(let j=0;j<rows;j++)for(let i=0;i<n;i++){
   const a=w/n,v=(h-.172)/rows,u=(i+.5)*a-w*.5,l=.108+v*(j+.5)
   const c=light?f.wash:f.wood
   b.box(u,l,-d*.496,a-.021,v-.021,.06,c,light?A.base:A.teak)
   b.box(u,l,-d*.52,a-.102,v-.085,.043,tone(c,.927),light?A.cane:A.teak)
   b.box(u,l+v*.213,-d*.554,.181,.026,.053,brass,A.metal)
  }
  b.box(0,h-.034,0,w+.037,.068,d+.089,light?f.tile:tone(f.wood,1.124),light?A.tile:A.teak)
 })
}
export function lamp(b:Batch,x:number,y:number,z:number,h:number,c=gold,s=.24){
 b.cyl(x,y+.036,z,s*.756,.072,ink,A.metal,14)
 b.cyl(x,y+h*.432,z,.019,h*.81,brass,A.metal,8)
 const length=s*1.472
 b.oval(x,y+h-length*.559,z,s*.689,length*.43,s*.689,0xffb95a,A.light,10,5)
 b.cyl(x,y+h-length*.5,z,s,length,c,A.cane,16,s*.641,false)
 for(const q of [0,1])b.ring([x,y+h-q*length,z],s*(q?.99:.647),.018,ivory,A.light,16)
}
export function pendant(b:Batch,x:number,z:number,k=1,color=peach){
 b.cyl(x,2.948,z,.014,.82,ink,A.base,6)
 b.cyl(x,3.29,z,.107,.092,ink,A.metal)
 b.oval(x,2.53,z,.153*k,.179*k,.153*k,0xffde93,A.light,12,7)
 b.cyl(x,2.677,z,.343*k,.34,color,A.cane,18,.098,false)
 b.ring([x,2.515,z],.341*k,.032,ivory,A.light,18)
 for(let i=0;i<16;i++)b.beam([x+.336*k*sin(i*TAU/16),2.509,z+.336*k*cos(i*TAU/16)],[x+.099*k*sin(i*TAU/16),2.843,z+.099*k*cos(i*TAU/16)],.019,brass,A.metal)
}
