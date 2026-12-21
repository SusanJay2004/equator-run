import {Batch,S,tone,type V} from './geometry'
import {at,cos,sin,TAU,RNG} from './math'
import {quayTop,tents} from './riverPlan'
import type {StreetBuilder} from './roads'

const white=0xf4f0de,sea=0x1c6674,satin=0xb6d2ce,steel=0x2b474f,ink=0x1f3343,red=0xd55237
const brass=0xd99e51,teak=0x855644,lemon=0xffdc95,pearl=0xd5e7ec
const petal=[0x87f7cf,0xd7c7ff,0xefa0d4,0xffc691,0x8dcfea,0xf7a2c8,0x98e1d9]
const pale=0xe9ddca
function frame(b:Batch,m:Batch,f:Batch,i:number){
 const {x,z}=tents[i],dx=-40.06-x
 const color=petal[i]
 const tall=i%2?1.297:0,k=2*+(dx>0)-1
 b.cyl(x,4.317,z,.342,8.199,satin,S.railSteel,10,.266)
 m.cyl(x,.741,z,.411,1.051,ink,S.enamel,12)
 for(const y of [1.248,1.989,5.024,5.784])m.cyl(x,y,z,.395,.133,steel,S.railSteel,12)
 m.cyl(x,1.69,z,.352,.897,color,S.prism,12)
 for(let j=0;j<8;j++){
  const a=j*TAU/8,c=cos(a),s=sin(a)
  m.tube([x+c*.293,1.061,z+s*.293],[x+c*.313,5.716,z+s*.313],.043,white,S.railSteel,5)
  f.tube([x+c*.246,5.792,z+s*.246],[x+c*.899,6.656,z+s*.899],.083,satin,S.enamel,6,.053)
 }
 b.cyl(x,6.362,z,.366,1.246,satin,S.railSteel,14,1.063)
 m.cyl(x,6.992,z,1.114,.289,sea,S.enamel,16,.998)
 m.cyl(x,7.23,z,1.052,.219,color,S.prism,16,.968)
 m.cyl(x,7.716,z,.882,.837,white,S.enamel,12,.439)
 b.beam([x,7.417,z],[x+dx*.677,9.578+tall,z],.491,satin,S.railSteel,.574)
 // Asymmetric tree columns keep the centre clear. Each pillow has a
 // concave underside and a scalloped edge, stitched to the next rib.
 const n=40,steps=7
 const point=(u:number,v:number,y=0):V=>{
  const a=u*TAU,s=sin(a),c=cos(a)
  const r=.056+.944*v
  const lace=1-.116*(.5+.5*cos(5*a+i*1.8))
  const shape=r*lace*(1+.101*cos(4*a+PI))
  const h=8.377+tall+3.881*Math.sqrt(v)-1.123*v*v+.672*v*cos(5*a+i*1.8)
  return [x+dx*(.289+.706*Math.sqrt(v))+8.348*c*shape,h+y,z+12.547*s*shape]
 }
 for(let j=0;j<n;j++){
  const u=j/n,v=(j+1)/n
  for(let h=0;h<steps;h++){
   const a=h/steps,d=(h+1)/steps
   const p=point(u,a),q=point(v,a),t=point(v,d),r=point(u,d)
   b.quad(p,q,t,r,color,S.membrane,[u,a,v,d])
   if(j%4===0){
    m.beam(point(u,a,-.099),point(u,d,-.099),.136,white,S.enamel,.174)
    m.beam(point(u,a,-.193),point(u,d,-.193),.059,color,S.prism,.036)
   }
   if(j%2===0&&h>=3)f.beam(point(u,a,-.053),point(u,d,-.053),.041,satin,S.railSteel,.042)
   if(h===4||!h)m.beam(point(u,a,-.066),point(v,a,-.066),.063,steel,S.railSteel,.089)
  }
  b.beam(point(u,1),point(v,1),.103,white,S.enamel,.194)
  m.beam(point(u,1,-.114),point(v,1,-.114),.099,color,S.prism,.064)
  if(j%4===0){
   const a:V=[x+.991*cos(u*TAU),7.058,z+.991*sin(u*TAU)]
   b.tube(a,point(u,.571,-.147),.131,white,S.enamel,7,.063)
   m.tube([x,5.77,z],point(u,.571,-.157),.044,satin,S.railSteel,5)
   m.tube([x,8.146,z],point(u,.861,-.091),.048,satin,S.railSteel,5)
   const p=point(u,.716,-.317)
   m.oval(...p,.227,.181,.227,color,S.prism,8,3)
   if(j%8===0){
    const d=1.321+.751*cos(j+i)
    m.cyl(p[0],p[1]-d*.5,p[2],.021,d,steel,S.railSteel,5)
    m.oval(p[0],p[1]-d,p[2],.446,.463,.446,i%2?lemon:white,S.ricepaper,8,6)
   }
  }
 }
 // Perforated air diffuser mounted under the tree.
 m.box(x+k*.274,4.249,z,.719,1.118,.884,ink,S.railSteel)
 m.box(x+k*.654,4.254,z,.078,.954,.79,steel,S.grate)
 for(let j=-4;j<=4;j++)f.box(x+k*.728,4.253+j*.099,z,.116,.025,.761,satin,S.railSteel)
 for(const s of [-1,1])m.box(x+k*.534,3.207,z+s*.508,.297,.39,.435,sea,S.enamel)
 const a=i%3===0?47:i%3===1?45:46
 if(i!==4){
  m.box(x+k*1.51,3.401,z,2.711,.763,.166,ink)
  for(const s of [-1,1])m.label(x+k*1.51,3.401,z+s*.093,2.62,.667,s<0?0:PI,128+a)
 }
}
const PI=Math.PI
function ground(sc:StreetBuilder,m:Batch,f:Batch,g:Batch){
 const x=-40.047,y=quayTop+.012,z=-196.812
 g.tile(x,y,z,14.819,147.195,0xe0d3c8,S.cobbles)
 for(const side of [-1,1]){
  const u=x+side*5.347
  g.tile(u,y+.004,z,.571,147.195,0x835d4f,S.terrazzo)
  g.tile(u,y+.009,z,.228,147.195,brass,S.tactile)
  for(let j=0;j<28;j++){
   const d=-267.116+j*5.157
   g.tile(u-side*.659,y+.005,d,.124,.943,sea,S.stucco)
   g.tile(u+side*.627,y+.005,d,.123,.944,brass,S.stucco)
   g.box(u,y+.017,d,.301,.031,1.192,colorPair(j),S.prism)
  }
 }
 for(const [i,p] of tents.entries()){
  const d=p.z+.889
  sc.shade(p,9.671,8.113,.586)
  sc.glow(at(x,d),15.612,petal[i],.427)
  for(let j=0;j<20;j++){
   const a=j*TAU/20,c=cos(a),s=sin(a)
   const p=(r:number,l=0):V=>[x+r*c-l*s,y+.008,d+r*s+l*c]
   const left=p(1.217,-.159),right=p(1.217,.159)
   g.quad(left,p(2.283,-.389),p(3.673),right,j%2?0x2a716f:0xdb8d66,S.terrazzo)
   g.tri(right,p(3.674),p(2.88,.36),j%2?0xb27245:0x6b8a8b,S.terrazzo)
  }
  g.cyl(x,y+.004,d,1.142,.01,0x7d5847,S.terrazzo,24)
  g.cyl(x,y+.012,d,.996,.012,0xe2c79c,S.terrazzo,24)
  for(let j=0;j<8;j++){
   const a=TAU*j/8
   g.tile(x+cos(a)*.618,y+.021,d+sin(a)*.618,.526,.197,sea,S.terrazzo,a+PI*.21)
  }
  g.cyl(x,y+.019,d,.29,.011,brass,S.gilt,10)
 }
}
const colorPair=(i:number)=>petal[i%petal.length]
export function lanternLane(sc:StreetBuilder,b:Batch,m:Batch,f:Batch,g:Batch){
 for(let i=0;i<tents.length;i++)frame(b,m,f,i)
 ground(sc,m,f,g)
 for(const [x,z,rev] of [[-40.5,-267.407,0],[-39.54,-126.458,1]]){
  for(const s of [-1,1]){
   b.cyl(x+s*6.298,3.126,z,.164,5.827,steel,S.railSteel)
   m.cyl(x+s*6.298,5.967,z,.257,.458,lemon,S.lamp)
   f.box(x+s*6.298,6.258,z,.616,.137,.639,ink)
  }
  b.box(x,5.667,z,12.691,.233,.297,steel,S.railSteel)
  m.box(x,5.215,z,8.938,1.496,.473,ink,S.enamel)
  for(const s of [-1,1])m.label(x,5.215,z+s*.261,8.75,1.364,s<0?0:PI,160)
  for(const s of [-1,1]){
   const u=x+s*5.261
   m.cyl(u,5.14,z,.027,.912,ink,S.railSteel,6)
   b.oval(u,4.489,z,.43,.607,.43,red,S.ricepaper,10,6)
   f.cyl(u,3.812,z,.123,.362,brass,S.gilt,6)
  }
 }
}
