import {Batch,type V} from '../geometry'
import {cos,sin,RNG,TAU} from '../math'
import {F} from './fabric'
import {garden,spray} from './trees'
import type {Lettering} from './wordmarks'
import type {Crossing} from './walkways'

const silver=0xb2c0bd,graphite=0x202d35,steel=0x45515a,glass=0x91bec4,brass=0xb69158,ivory=0xffe6bd
const lift=(t:number,kind:number)=>sin(Math.PI*t)*(kind===5?.54:kind===6?.197:.382)
const bow=(t:number,kind:number)=>sin(TAU*t)*(kind===4?.644:kind===6?-.44:.185)
// Local X travels between the two towers. The deck and the street
// facing keels follow the same shallow vertical and horizontal curves.
export function passage(c:Crossing,t:number,z:number,h=0):V{
 return [(t-.5)*c.len,h+lift(t,c.kind),z+bow(t,c.kind)]
}
export function promenade(b:Batch,s:Batch,leaves:Batch,g:Batch,c:Crossing,w:Lettering){
 const k=c.kind,n=Math.ceil(c.len/2.42),blue=k===6||k===7
 const brassBand=k===4||k===7
 const lamp=blue?0x71ebff:0xffda91
 const trim=brassBand?0xcdb48b:0xcad1cd
 const rng=new RNG(7267+Math.floor(c.len*98))
 const P=(t:number,z:number,h:number)=>passage(c,t,z,h)
 const crest=(t:number)=>4.19+sin(Math.PI*t)*(k===5?1.15:k===6?.46:.199)
 const half=c.len*.5
 for(let i=0;i<n;i++){
  const u=i/n,v=(i+1)/n
  const segment=(z:number,h:number,d:number,a:number,colour:number,code=F.silver,top=false)=>{
   b.beam(P(u,z,h+(top?crest(u):0)),P(v,z,h+(top?crest(v):0)),d,colour,code,a)
  }
  const panel=(z:number,h:number,Z:number,H:number,color:number,code:number,normal:V,top=false,mesh=b)=>{
   const l=top?crest(u):0,r=top?crest(v):0
   mesh.quad(P(u,z,l+h),P(v,z,r+h),P(v,Z,r+H),P(u,Z,l+H),color,code,[0,0,c.len/n,Math.hypot(z-Z,h-H)],normal)
  }
  // Openings in the balustrade show the real floor, roof and opposite
  // facade through two sheets of laminated glass.
  panel(-3.61,0,3.61,0,0x857f76,F.stone,[0,1,0])
  panel(-3.84,-.823,3.84,-.823,steel,F.fascia,[0,-1,0])
  panel(-3.79,.456,3.79,.456,0x363a3d,F.solar,[0,1,0],true)
  panel(-3.79,0,3.79,0,0xb49070,F.wood,[0,-1,0],true)
  b.beam(P(u,-3.817,-.854),P(u,3.817,-.854),.116,graphite,F.steel,.146)
  b.beam(P(u,-3.68,crest(u)-.046),P(u,3.68,crest(u)-.046),.114,steel,F.steel,.083)
  if(i%2===0)b.beam(P(u,-1.328,-.954),P(u,1.328,-.954),.057,ivory,F.whitebar,.038)
  for(const sign of [-1,1]){
   const h=(a:number)=>crest(a)
   const back:V=[0,0,sign]
   const S=sign
   segment(S*3.136,-.876,.116,.118,graphite)
   segment(S*1.732,-.854,.186,.156,silver)
   segment(S*1.733,-.941,.039,.026,lamp,F.led)
   segment(S*3.68,-.267,.391,.583,steel)
   panel(S*3.735,-.89,S*4.178,-.413,trim,F.silver,[0,-.711,S*.702])
   panel(S*4.178,-.413,S*4.178,.154,graphite,F.steel,back)
   panel(S*4.18,.154,S*3.634,.182,silver,F.silver,[0,1,0])
   panel(S*4.182,-.368,S*4.182,-.32,lamp,F.led,back)
   panel(S*4.187,-.096,S*4.187,.117,trim,F.silver,back)
   segment(S*1.69,-.075,.119,.071,ivory,F.whitebar,true)
   segment(S*3.756,.153,.304,.57,steel,F.silver,true)
   segment(S*3.847,.396,.363,.264,trim,F.silver,true)
   segment(S*3.906,.012,.136,.049,ivory,F.led,true)
   const Z=S*3.545
   panel(Z,.138,Z,1.253,glass,26,back,false,g)
   segment(Z,1.283,.082,.09,trim)
   if(k!==5){
    g.quad(P(u,Z,1.334),P(v,Z,1.334),P(v,Z,h(v)),P(u,Z,h(u)),glass,k===6?17:8,[0,0,1,1],back)
   }
   b.beam(P(u,Z,.088),P(u,Z,h(u)),.09,steel,F.silver,.084)
   if(k===5||k===6){
    const lo=i%2?4.072:.158,hi=i%2?.158:4.072
    b.beam(P(u,S*3.811,lo>1?h(u)-.017:lo),P(v,S*3.811,hi>1?h(v)-.017:hi),k===5?.286:.153,trim,F.silver,.231)
    if(i%2===0)b.beam(P(u,S*3.939,.19),P(v,S*3.939,h(v)-.069),.042,graphite,F.steel,.068)
   }else{
    // A second set of swept aluminium fins clips to both edge girders.
    const d=(u-.5)*(k===4?1:-1)
    b.beam(P(u,3.839*S,.122),P(u+d*.122,3.858*S,h(u)),i%3===0?.212:.119,trim,F.silver,.219)
   }
   if(k===5||k===7){
    segment(S*3.38,.71,.873,.61,graphite,F.steel,true)
    segment(S*3.823,.716,.104,.581,k===7?brass:steel,F.grate,true)
    const f=i%2===0?3:2
    for(let j=0;j<f;j++){
     const t=u+(j+.364)/(f*n)
     const [x,y,z]=P(t,S*(3.45+rng.range(-.13,.26)),h(t)+.934)
     garden(leaves,x,y,z,rng.range(.643,1.686),rng,rng.pick([4,11,11,12,13]))
     spray(leaves,[x,y+.046,z+S*.153],S*Math.PI*.5,rng.range(.736,1.86),rng.range(-1.47,-.34),.7,11,0x9eaf8d,rng.chance(.5),true)
    }
   }
  }
 }
 // Bearing housings, service slots and transfer struts are visible
 // where each sky court meets the illuminated tower core.
 for(const q of [-1,1]){
  const x=(half-1.56)*q
  for(const side of [-1,1]){
   const z=side*3.962
   b.box(x,1.647,z,2.03,5.97,.957,graphite,F.silver)
   b.box(x,2.56,z,.712,5.14,1.246,trim,F.silver)
   b.box(x-.804*q,1.511,z,.336,5.75,1.106,steel,F.grate)
   b.box(x-.804*q,1.511,z+side*.567,.063,5.531,.046,lamp,F.led)
   b.beam([x,-2.691,z*.792],[x-q*3.063,-.742,z*.792],.385,trim,F.silver,.426)
   b.box(x,-1.891,z*.792,1.641,1.781,.498,steel,F.silver)
  }
 }
 if(k===4||k===6){
  const width=Math.min(11.344,half*.817)
  for(const side of [-1,1]){
   const z=side*(k===4?4.882:4.691),x=(half-width*.5)*.281*side
   const h=k===4?3.598:1.097
   const dir=side===-1?0:Math.PI
   for(const i of [-1,1])b.box(x+i*width*.367,h,z-side*.545,.217,1.057,1.165,steel,F.steel)
   b.box(x,h,z,width,1.438,.322,graphite,F.steel)
   b.panel(x,h,z+side*.166,width-.136,1.34,dir,0x141f29,F.fascia)
   w.name(s,k===4?'SKYWAY':'M C C A L L U M',x,h+.052,z+side*.176,width*.66,.798,dir,ivory)
   b.box(x,h-.662,z+side*.173,width-.114,.052,.034,lamp,F.led)
   for(const e of [-1,1]){
    b.box(x+width*.485*e,h,z+side*.192,.089,1.296,.073,trim,F.silver)
    for(let j=0;j<3;j++){
     const a=x+(width*.44-j*.225)*e
     b.beam([a-.073,h-.216,z+.202*side],[a+.023,h+.221,z+.202*side],.037,lamp,F.led,.058)
    }
   }
  }
 }
}
