import {Batch,Ink,S,V,between} from './geometry'
import {StreetBuilder} from './roads'
import {DETAIL,FINE,SMALL} from './render'
import {abs,at,cos,offset,RNG,sin,TAU} from './math'
import {stalls,counter,Stall} from './food'
import {stallPitch} from './guild'

const ink=0x182936,cream=0xf5ead3,gold=0xf9b44b,bulb=0xffd388,red=0xc6382e,teal=0x116955,brass=0xc99348
const steel=0xb9c7ca,wood=0x714132
function dish(b:Batch,x:number,y:number,z:number,i:number,size:number,a=0){
 const u=i%3/3,v=1-Math.floor(i/3)*.5
 b.panel(x,y,z,size,size,a,cream,S.food,[u+.003,(v-.496)*8/11+3/11,u+.33,(v-.004)*8/11+3/11])
}
export function lampion(b:Batch,x:number,y:number,z:number,c:Ink,s=1){
 b.cyl(x,y,z,.284*s,.42*s,c,S.neon,9,.29*s)
 b.cyl(x,y+.251*s,z,.272*s,.11*s,c,S.strip,9,.17*s)
 b.cyl(x,y-.246*s,z,.166*s,.087*s,gold,S.strip,8,.255*s)
 b.cyl(x,y-.42*s,z,.049*s,.277*s,gold,S.lamp,5)
 b.cyl(x,y+.342*s,z,.112*s,.085*s,black,0,6)
}
const black=0x211c24
export function mealTable(b:Batch,x:number,z:number,parasol:boolean,c:Ink){
 b.cyl(x,.648,z,.104,.932,steel,S.chrome,7)
 b.cyl(x,1.06,z,.788,.094,cream,0,12)
 b.cyl(x,.215,z,.273,.062,ink,0,8)
 for(const s of [-1,1]){
  for(const t of [-1,1]){
   const dx=x+s*.834,dz=z+t*.834
   b.cyl(dx,.456,dz,.064,.527,steel,0,6)
   b.cyl(dx,.705,dz,.222,.076,c,0,9)
   const u=x+s*.377,v=z+t*.377
   b.cyl(u,1.119,v,.172,.023,s*t<0?teal:wood,S.enamel,9)
   b.cyl(u,1.177,v,.094,.091,cream,S.enamel,9,.147)
   b.cyl(u,1.221,v,.139,.011,t>0?0xe46620:0xbb671e,0,9)
   b.cyl(u+.027,1.228,v-.031,.042,.012,0xffde99,0,6)
   b.cyl(u-.046,1.228,v+.009,.036,.011,0x739132,0,5)
   b.cyl(u+.036,1.23,v+.053,.022,.017,red,0,5)
  }
  b.cyl(x+s*.222,1.218,z,.054,.22,s>0?red:brass,0,7,.051)
  b.cyl(x+s*.222,1.364,z,.043,.073,cream,0,6,.014)
 }
 b.box(x,1.194,z+.15,.166,.159,.099,teal,S.paint)
 b.box(x,1.29,z+.15,.118,.056,.016,cream,S.cloth)
 if(parasol){
  b.cyl(x,1.68,z,.035,3.08,ink,0,7)
  const point=(i:number,y:number,r:number):V=>[x+sin(i*TAU/12)*r,y,z+cos(i*TAU/12)*r]
  for(let i=0;i<12;i++){
   const a=i%2?c:cream
   b.tri(point(i,2.697,1.99),point(i+1,2.697,1.99),[x,3.32,z],a)
   b.quad(point(i,2.697,1.99),point(i+1,2.697,1.99),point(i+1,2.51,1.99),point(i,2.51,1.99),a)
  }
 }
}
export function kiosk(b:Batch,m:Batch,s:Stall,id:number,brand?:import('./geometry').UV){
 const c=s.accent
 b.box(0,2.22,.69,8.72,4.19,3.14,c,S.brick)
 b.box(0,1.73,-.925,8.25,3.05,.17,ink)
 b.window(0,1.83,-1.042,8.02,2.36,0,s.tile)
 b.box(0,.63,-1.7,8.4,1.07,1.2,c,S.brick)
 b.box(0,1.163,-1.73,8.59,.118,1.29,steel,S.chrome)
 b.box(0,.602,-2.34,6.77,.59,.088,c)
 b.box(0,3.47,-2.34,8.82,1.39,.28,ink)
 if(brand)b.panel(0,3.47,-2.493,6.17,1.27,0,cream,S.food,brand)
 else b.label(0,3.47,-2.493,6.17,1.27,0,s.sign)
 for(const side of [-1,1]){
  if(id<6)dish(b,side*3.74,3.47,-2.497,id,1.206)
  else b.window(side*3.74,3.47,-2.497,1.232,1.163,0,s.tile)
  b.box(side*4.267,1.82,-2.15,.194,3.57,.21,ink)
  b.box(side*4.267,1.66,-2.267,.099,1.92,.06,gold,S.lamp)
  if(brand)b.panel(side*2.193,.658,-2.394,2.087,.47,0,cream,S.food,brand)
  else b.label(side*2.193,.658,-2.394,2.087,.47,0,s.sign,false)
  b.box(side*3,.53,-3.27,.773,.688,.772,wood,S.brick)
  b.box(side*3,.868,-3.27,.831,.087,.831,0xa75b41,S.brick)
  b.tile(side*3,.914,-3.27,.735,.736,0x462f26)
  for(let i=0;i<26;i++){
   const a=i*2.399,r=.317+.181*sin(i*6.763),rise=.573+.374*cos(i*4.35),tone=[0x589928,0x2a7343,0x89af3d,0x256842][i%4]
   const p=(d:number,y:number,w=0):V=>[side*3+d*sin(a)+w*cos(a),.909+y,-3.27+d*cos(a)-w*sin(a)]
   const root=p(.047,0),l=p(r*.75,rise*.835,-.073),right=p(r*.75,rise*.835,.073)
   const peak=p(r*.688,rise*.873),tip=p(r*1.524,rise*.76)
   b.quad(root,l,tip,peak,tone,S.foliage)
   b.quad(root,peak,tip,right,tone,S.foliage)
  }
  b.box(0,4.293,side*1.54,8.998,.174,3.03,teal)
  b.quad([-4.6,4.129,3.18*side],[4.6,4.129,3.18*side],[4.6,5.113,0],[-4.6,5.113,0],c,S.tileRoof,[0,0,9.2,3.4])
  b.box(0,4.135,side*3.155,9.204,.133,.18,teal)
  b.box(0,4.224,side*3.16,9.193,.032,.189,bulb,S.lamp)
 }
 b.box(0,5.125,0,9.35,.193,.26,gold)
 m.box(0,2.74,-2.26,8.44,.056,.064,cream,S.lamp)
 for(const i of [-1,0,1]){
  m.box(i*2.33,2.664,-1.79,.015,.65,.015,ink)
  m.cyl(i*2.33,2.36,-1.79,.251,.227,c,0,9,.123)
  m.cyl(i*2.33,2.245,-1.79,.201,.064,bulb,S.lamp,9)
 }
 for(const i of [-3,-2,-1,0,1,2,3]){
  const x=1.91+i*.396
  m.cyl(x,1.305,-1.992,.158,.169,cream,0,8,.171)
  m.cyl(x,1.391,-1.992,.157,.017,[0xed8038,0x849733,0x9e3c21][(i+3)%3],0,7)
 }
 for(const i of [-1,1]){
  m.cyl(-1.85+i*.48,1.442,-1.79,.38,.444,steel,S.chrome,12)
  m.cyl(-1.85+i*.48,1.679,-1.79,.385,.052,ink,0,12)
  m.cyl(-1.85+i*.48,1.71,-1.79,.349,.018,0xe38231,0,12)
 }
 for(let i=0;i<6;i++){
  m.cyl(-3.11,1.283+i*.061,-1.62,.135,.126,cream,0,7,.201)
  const x=2.584+i*.189
  m.cyl(x,1.338,-2.125,.071,.213,[red,brass,ink][i%3],0,6,.059)
  m.cyl(x,1.474,-2.125,.042,.062,cream,0,6,.017)
 }
 for(const k of [-1,1])lampion(m,k*3.42,2.34,-2.043,id%2?0xf77526:0xf53f26)
 m.box(-3.98,1.13,-3.965,.135,1.862,1.37,ink)
 for(const k of [-1,1]){
  if(id>=6)m.window(-3.98+k*.073,1.161,-3.965,1.24,1.24,k*Math.PI/2,s.tile)
  else dish(m,-3.98+k*.073,1.161,-3.965,id,1.24,k*Math.PI/2)
 }
}
function gate(b:Batch,x:number,z:number){
 b.place(x,0,z,0,()=>{
  for(const s of [-1,1]){
   b.cyl(s*11.542,4.11,0,.532,8.2,red,0,12)
   b.cyl(s*11.542,.79,0,.79,1.41,0x857e6f,0,8,.679)
   for(const y of [1.43,1.87,5.89,6.25,7.826])b.cyl(s*11.542,y,0,.625,.19,brass,0,12)
   b.beam([s*11.542,5.96,0],[s*8.72,8.047,0],.44,teal)
   for(const at of [2.2,5.6,8.94])lampion(b,at*s,6.29,0,0xf43516,1.65)
  }
  b.box(0,7.93,0,25.73,1.94,.982,red)
  b.box(0,6.971,0,25.54,.19,1.16,brass)
  for(const s of [-1,1]){
   b.box(0,8.34,s*.559,10.116,2.56,.257,brass)
   b.label(0,8.34,s*.697,9.83,2.35,s===1?Math.PI:0,120)
   for(let i=-9;i<=9;i++){
    const y=(t:number)=>9.32+.877*(abs(t)/10)**3
    const a=i*1.4,bx=a+1.4
    b.quad([a,y(i),s*1.926],[bx,y(i+1),s*1.926],[bx,y(i+1)+1.52,0],[a,y(i)+1.52,0],teal,S.tileRoof,[0,0,1.4,2.51])
    b.beam([a,y(i),s*1.926],[bx,y(i+1),s*1.926],.157,gold,S.strip)
    b.box(a,y(i)-.48,s*.43,.21,1.2,1.8,red)
   }
  }
 })
}
export function markets(sc:StreetBuilder){
 for(const [i,s] of stalls.entries()){
  const b=new Batch(),m=new Batch(),q=counter(s)
  b.tile(s.x,.217,s.z,i===0?20:9.88,i===0?79:10.5,0xb7a88f,S.concrete)
  b.place(q.x,0,q.z,s.yaw,()=>kiosk(b,b,s,i))
  sc.glow(s,13,0xffb974,.88)
  if(i===0){
   for(const k of [-3,-2,-1,1,2,3]){
    const a=(k+6)%6,j=stalls[a]
    m.place(q.x,0,q.z+k*stallPitch,s.yaw,()=>kiosk(m,m,j,a))
    sc.glow(at(s.x,s.z+k*stallPitch),12,0xffac60,.64)
    mealTable(m,s.x-1.9,s.z+k*stallPitch,true,k%2?teal:red)
    mealTable(m,s.x-1.9,s.z+k*stallPitch+3.96*Math.sign(k),false,k%2?red:teal)
   }
   gate(b,-520,-65);gate(b,-520,45)
   for(let j=-4;j<=4;j++){
    const z=-10+j*11.5
    let prev:V=[-538,7.3,z]
    for(let k=1;k<=12;k++){
     const f=k/12,pt:V=[-538+f*43,7.3-1.86*sin(Math.PI*f),z]
     m.beam(prev,pt,.03,ink)
     lampion(m,pt[0],pt[1]-.34,z,(j+k)%4?0xf03819:0xf99825,1.12)
     prev=pt
    }
    sc.glow(at(-520,z),14,0xff6239,.397)
   }
  }else if(i!==1){
   m.place(q.x,0,q.z,s.yaw,()=>{for(const j of [-1,1])mealTable(m,j*3.17,-5.3,true,s.accent)})
  }
  sc.attach(b,DETAIL,426,s.x,s.z);sc.attach(m,DETAIL,219,s.x,s.z)
 }
}
