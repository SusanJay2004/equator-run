import {Batch,S,V,tone} from './geometry'
import {SMALL,DETAIL} from './render'
import type {Scenery} from './roads'
import {lerp,sin,cos} from './math'
import {fleet} from './roadstead'
import {pennant} from './shorefront'

const teak=0x75452d,oak=0xa26940,rope=0x70482e,ink=0x142630,paper=0xffebc7,light=0xffc876
export function timberRig(a:typeof fleet[number]){
 const {hull,trim,sail,band}=a
 const b=new Batch(),m=new Batch(),d=new Batch()
 const cuts=[[-22,.19,7.643],[-19,1.832,5.827],[-14,3.713,4.676],[-9,4.641,4.154],[4,4.91,4.216],[11,4.589,4.976],[16,3.687,5.893],[20,2.374,6.414]]
 for(const s of [-1,1]){
  for(let i=1;i<cuts.length;i++){
   const [z1,w1,h1]=cuts[i-1],[z2,w2,h2]=cuts[i]
   const p=(z:number,w:number,y:number,q:number):V=>[s*w*(.855+q*.145),lerp(-.663,y,q),z]
   const row=(from:number,to:number,c:number)=>{
    b.quad(p(z1,w1,h1,from),p(z2,w2,h2,from),p(z2,w2,h2,to),p(z1,w1,h1,to),c)
   }
   row(-.114,.336,0x8c4034);row(.336,.417,trim);row(.417,.841,hull);row(.841,.907,trim);row(.907,1,hull)
   b.quad([0,h1,z1],[s*w1,h1,z1],[s*w2,h2,z2],[0,h2,z2],oak,S.teak)
   m.beam([s*w1,h1+.936,z1],[s*w2,h2+.936,z2],.16,trim)
   for(let j=z1;j<z2;j+=1.477){
    const t=(j-z1)/(z2-z1),w=lerp(w1,w2,t),h=lerp(h1,h2,t)
    d.box(s*w,h+.42,j,.097,1.142,.111,teak)
    if(i>2&&i<7)m.tube([s*(w-.29),h-1.361,j],[s*(w-.07),h-1.36,j],.184,ink,S.glass,8)
   }
  }
  b.beam([s*2.12,4.96,20],[s*2.61,8.171,20.61],.291,trim)
 }
 b.box(0,2.28,20,4.717,8.243,.207,hull)
 b.box(0,5.796,7.951,6.18,2.997,11.497,teak,S.teak)
 b.box(0,7.423,7.91,6.966,.339,12.213,trim)
 b.box(0,8.244,10.286,4.731,1.811,5.143,hull,S.shutter)
 b.box(0,9.231,10.271,5.763,.213,5.719,paper)
 for(const i of [-1,1]){
  for(let j=0;j<6;j++)m.box(i*3.129,6.031,3.546+j*1.671,.117,1.021,1.28,j%2?light:0x435452,j%2?S.strip:S.glass)
  for(const t of [-1,0,1])m.box(i*2.391,8.493,10.252+t*1.452,.098,.793,1.082,light,S.strip)
  d.cyl(i*2.112,7.639,16.221,.13,4.453,ink,0,7)
  m.box(i*2.112,9.932,16.221,.409,.581,.429,i===1?0x42f0b4:0xff4226,S.lamp)
 }
 b.beam([0,5.826,-17],[0,9.496,-30],.362,teak)
 for(let mast=0;mast<2;mast++){
  const pos=mast?7.167:-7.11,h=mast?31.14:35.56
  b.tube([0,2,pos],[0,h,pos+.571],.413,teak,0,9,.18)
  m.cyl(0,h+.26,pos+.574,.336,.436,light,S.lamp,8)
  m.place(0,h-.156,pos+.571,0,()=>pennant(m,3.581,1.38,band,paper))
  for(const s of [-1,1])for(let j=-1;j<2;j++){
   const zz=pos+j*2.762
   m.beam([0,h-1.1,pos+.53],[s*4.286,4.352,zz],.057,rope)
   for(let v=0;v<9;v++){
    const q=.19+v*.063
    d.oval(4.286*s*q,h-1.1-(h-5.45)*q,lerp(pos+.53,zz,q),.096,.166,.096,light,S.lamp,6,4)
   }
  }
  const L=mast?11.7:13.038,floor=mast?10:7.638
  const point=(u:number,v:number):V=>{
   const span=lerp(L,L*.637,v)
   const slope=lerp(1.483,4.78,v)
   return [-.271-.144*u*span-1.574*sin(Math.PI*u)*(.537+.482*sin(v*Math.PI)),lerp(floor,h-8.715,v)+slope*u,pos+.451+u*span]
  }
  const high:V=[-.229,h-1.024,pos+.619]
  b.tri(point(0,1),point(1,1),high,sail)
  m.beam(point(1,1),high,.077,rope)
  for(let j=0;j<10;j++){
   const v=j*.1
   for(let n=0;n<10;n++){
    const u=n*.1
    b.quad(point(u,v),point(u+.1,v),point(u+.1,v+.1),point(u,v+.1),j===2||j===7?band:tone(sail,.901+.088*sin(n+.7)+.04*cos(j*.5)),S.cloth)
    if(j%2===0)d.beam(point(u,v),point(u+.1,v),.043,rope)
   }
  }
  for(const u of [0,1])m.beam(point(0,u),point(1,u),.184,teak)
 }
 const top:V=[0,34.37,-6.571],nose:V=[0,9.454,-29.996]
 m.beam(top,nose,.128,rope)
 const jibs:V[][]=[
  [[0,10.337,-28.38],[0,32.186,-7.37],[-.578,10.967,-20.983]],
  [[0,11.131,-20.4],[0,30.243,-7.872],[-1.861,8.294,-9.27]]
 ]
 for(const [i,[a,c,q]] of jibs.entries()){
  b.tri(a,c,q,i?sail:band)
  m.beam(a,q,.16,trim);m.beam(c,q,.151,trim)
 }
 for(let j=0;j<23;j++)m.oval(0,lerp(top[1],nose[1],j/23),lerp(top[2],nose[2],j/23),.137,.183,.137,j%3?light:0xff763e,S.lamp,6,4)
 return {b,m,d}
}
export function timberSails(sc:Scenery){
 for(const a of fleet){
  const {x,z,yaw,k}=a
  const {b,m,d}=timberRig(a)
  for(const [s,layer,distance] of [[b,0,1865],[m,SMALL,973],[d,DETAIL,319]] as const){
   const draw=sc.attach(s,layer,distance,x,z)
   if(draw){draw.position.set(x,-1.752,z);draw.rotation.y=-yaw;draw.scale.setScalar(k);draw.updateMatrix()}
  }
 }
}
