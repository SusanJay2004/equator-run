import {roofH,spans,roofVertex,roofFrame,poolStart,poolEnd,poolA,poolB,serviceKiosks} from './skyPath'
import {V,unit,sub,scale,cross} from '../geometry'
import {RNG,smooth} from '../math'
import {Studio,Monuments} from './atelier'
import {F} from './fabric'
import {up,plus,changeY} from './loft'
import {coconut} from './trees'
import {links,hotels,northWing} from './atria'
import {marinaShops} from './galleria'
const pearl=0xe6e4d9,slate=0x424950,cap=0xc5bca6,warm=0xffdfa9,bronze=0x9e876c
export function terracePalm(q:Studio,p:V,h:number,r:RNG){
 coconut(q.leaves,q.b,p,h,r,h>=9.2)
}
function hotel(q:Studio){
 const {b,w,sign}=q
 hotels(q)
 const n=spans,top=roofH,pt=roofVertex,frame=roofFrame
 for(let i=0;i<n;i++){
  const u=i/n,v=(i+1)/n
  const deckA=pt(u,-1,top),deckB=pt(u,1,top),deckC=pt(v,1,top),deckD=pt(v,-1,top)
  const pool=i>=poolStart&&i<poolEnd
  const va=(t:number,u:number,y=0)=>pt(t,u,top+y,true)
  if(pool){
   const outer=va(u,poolA,-.042),next=va(v,poolA,-.042)
   b.quad(changeY(deckA,-.892),outer,next,changeY(deckD,-.892),0x419594,F.aqua,undefined,up)
   b.quad(va(u,poolB),deckB,deckC,va(v,poolB),0xc5aa89,F.deck,undefined,up)
   for(const a of [poolA-.031,poolB+.128]){
    const outer=a<poolA
    b.beam(va(u,a,outer?-.091:-.037),va(v,a,outer?-.091:-.037),outer?.065:.266,0xb09b7e,F.stone,.071)
    b.beam(va(u,a,outer?-.16:-.104),va(v,a,outer?-.16:-.104),outer?.059:.271,outer?0x458fa4:0x5de5ff,F.strip,.078)
   }
  }else b.quad(deckA,deckB,deckC,deckD,0xbba988,F.deck,undefined,up)
  for(const side of [-1,1]){
   const crossSection=(s:number)=>[
    pt(s,side,top-(side<0&&pool?.89:.04)),pt(s,1.007*side,top-1.182),pt(s,.973*side,top-2.46),
    pt(s,.867*side,top-5.49+2.63*(1-smooth(0,.18,s))),
    pt(s,.62*side,top-10.42+6.39*(1-smooth(0,.181,s))),
    pt(s,0,top-14.41+10.07*(1-smooth(0,.183,s)))
   ]
   const A=crossSection(u),D=crossSection(v)
   for(let j=0;j<A.length-1;j++){
    const n=unit(cross(sub(D[j],A[j]),sub(A[j+1],A[j])))
    const col=[slate,pearl,0xd4cdb3,0x8e8576,0xac9b84][j]
    b.quad(A[j],D[j],D[j+1],A[j+1],col,F.parkSoffit,[i,j,i+1,j+1],scale(n,side))
    if(j===0||j===2)b.beam(A[j],D[j],.247,j===0?0xffe8bb:0xffb366,F.led)
   }
   if(side>0||!pool&&(i<12||i>13)){
    b.beam(pt(u,side*.959,top+1.184),pt(v,side*.959,top+1.184),.086,pearl,F.silver)
    b.beam(pt(u,side*.959,top+.03),pt(u,side*.959,top+1.184),.066,bronze,F.silver)
   }
   if(side>0||!pool)b.beam(pt(u,side*.90,top-.24),pt(v,side*.90,top-.24),.557,pearl,F.silver,.645)
  }
 }
 // Close the entire stepped stern of the SkyPark, including the two
 // lower facets visible when flying up from the hotel driveway.
 const end=frame(1),nx=end.n
 const stern=(side:number,dy:number,out=0):V=>plus(pt(1,side,top-dy),nx,out)
 const heights=[0,1.182,2.46,5.49,10.42,14.41],widths=[1,1.007,.973,.867,.62,0]
 for(let j=0;j<heights.length-1;j++){
  const p=widths[j],q=widths[j+1],y=heights[j],v=heights[j+1]
  const c=[slate,pearl,0x6e726d,0x394555,0xb6a17b][j]
  if(q)b.quad(stern(-p,y),stern(p,y),stern(q,v),stern(-q,v),c,j===2?F.flute:F.silver,[0,0,35,v-y],nx)
  else b.tri(stern(-p,y),stern(p,y),stern(q,v),c,F.silver,nx)
  if(j<4)b.beam(stern(-p,y,.034),stern(p,y,.034),.238,j===1?0xd6b698:warm,j===3?F.strip:F.brass,.146)
  for(const side of [-1,1])b.beam(stern(side*p,y),stern(side*q,v),.273,pearl,F.silver)
 }
 for(let s=-15;s<=15;s++)b.beam(stern(s*.0519,5.56,.094),stern(s*.0394,10.466,.116),.204,0xab9579,F.brass,.171)
 const yaw=Math.atan2(nx[0],-nx[2])
 q.place(...stern(0,4.101,.202),yaw,()=>{
  b.box(0,0,0,18.694,2.757,.622,slate,F.fascia)
  w.name(sign,'S A N D S',0,0,-.362,12.885,1.667,0,pearl)
 })
 for(let i=0;i<=12;i++){
  const t=(i/6-1)*.956
  b.beam(stern(t,0),stern(t,-1.205),.113,cap,F.silver)
 }
 b.beam(stern(-.956,-1.205),stern(.956,-1.205),.119,pearl,F.silver)
 for(const {x,z,yaw} of serviceKiosks)q.place(x,top,z,yaw,()=>{
  b.box(0,2.747,0,8.795,5.524,18.35,0x3b5362,F.glass)
  b.box(0,5.557,0,10.489,.408,20.88,0xd8c6a4,F.silver)
  b.box(0,5.057,0,8.96,.196,18.66,warm,F.led)
  b.box(0,.243,0,8.951,.486,18.489,slate,F.stone)
 })
 w.name(sign,'MARINA  BAY  SANDS',956.4,198.86,228.1,39.4,2.983,-1.207,warm)
}
export function skyResort(m:Monuments){
 m.omit([116800998,116801004,172307472,172307471,northWing,...links])
 marinaShops(m)
 m.site(949,254,4090,hotel,'sands-hotels')
}
