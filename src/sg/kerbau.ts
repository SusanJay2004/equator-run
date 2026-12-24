import {interiors} from './interiors'
import {V} from '../geometry'
import {sin,cos,RNG} from '../math'
import {Monuments,Studio} from './atelier'
import {F} from './fabric'
import {coconut,garden} from './trees'

const lime=0xb4de47,leaf=0x1ab076,teal=0x008f8d,blue=0x1c70c5,azure=0x6fe7fb
const honey=0xffca29,lava=0xee5037,wine=0x9e1243,peach=0xff7d53
const rose=0xff507d,mauve=0x993eaf,bulb=0xffdda4,alba=0xfff4dc
const ocean=0x233758,wood=0x654538,brass=0xf7cf63
const band=[rose,lava,honey,lime,azure,blue,mauve],pi=Math.PI

/** 37 Kerbau Road. The yard wing and portico follow the surveyed T footprint. */
export function kerbau(m:Monuments){
 m.omit(interiors.kerbau)
 m.site(-119,-2329,913,q=>{
  const {b,leaves}=q
  const rng=new RNG(9286289)
  const x=-124.8,z=-2319.7,y=q.a.height.y(x,z)
  q.place(x,y,z,-2.5036,()=>{
   b.box(0,2.091,8.475,14.359,4.357,13.746,lime,F.stone)
   b.box(0,6.528,7.691,14.388,4.659,15.391,teal,F.paint)
   b.box(0,4.273,19.637,8.606,8.731,8.83,lime,F.stone)
   b.box(0,.094,.919,14.387,.233,2.126,teal,F.stone)
   b.tile(0,.213,.846,14.322,2.043,honey,F.mosaic)
   b.box(0,.029,-.253,14.417,.216,.354,alba,F.stone)
   b.box(0,.982,1.628,14.378,1.899,.142,teal,F.paint)
   panels(q,14.389,6,true)
   for(const d of [-1,1]){
    q.place(d*7.197,0,7.698,d*pi*.5,()=>panels(q,15.389,6,false))
    q.place(d*4.327,0,19.728,d*pi*.5,()=>panels(q,8.787,4,false))
   }
   q.place(0,0,24.102,pi,()=>panels(q,8.64,4,false))
   roof(q,0,7.67,15.431,16.476,8.92,2.75)
   roof(q,0,19.49,9.507,10.955,8.79,1.73)
   for(const side of [-1,1]){
    const xx=side*6.999
    // Pilasters, painted capitals and carved fretwork of the porch.
    for(const k of [xx,side*2.533]){
     b.box(k,2.217,.193,.286,4.191,.324,rose,F.wood)
     b.box(k,.642,.191,.491,1.053,.542,lava,F.stone)
     b.box(k,1.211,.19,.528,.111,.572,honey,F.stone)
     b.box(k,3.813,.192,.453,.246,.431,azure,F.wood)
     b.box(k,4.027,.192,.647,.226,.503,blue,F.wood)
     for(const d of [-1,1])b.beam([k,3.411,.018],[k+d*.617,4.121,.018],.063,alba,F.stone)
    }
    for(let j=0;j<2;j++){
     const x=side*(3.637+j*2.076)
     archWindow(q,x,1.086,2.48,1.339,j+2,false,1.538)
     b.box(x,1.01,1.402,1.44,.127,.397,mauve,F.stone)
    }
    b.cyl(side*5.63,.514,-.687,.292,.953,teal,F.ceramic,10,.481)
    garden(leaves,side*5.63,.931,-.687,1.32,rng)
    coconut(leaves,b,[side*6.821,.109,-1.227],10.61+side*1.48,rng,true)
    b.cyl(side*6.821,.442,-1.227,.376,.834,peach,F.ceramic,8,.606)
    for(const m of [-1,1])b.box(1.682*side+m*.081,1.797,1.411,.131,3.419,.28,m>0?honey:rose,F.paint)
    b.box(.775*side,1.611,1.374,1.493,3.038,.164,wood,F.wood)
    b.panel(.78*side,2.274,1.274,1.24,1.487,0,ocean,F.darkGlass)
    b.panel(.78*side,.866,1.27,1.244,1.261,0,leaf,F.ceramicWall,[0,0,1.24,1.26])
    for(let j=-1;j<=1;j++)b.box(.78*side+j*.325,2.281,1.226,.061,1.48,.056,brass,F.brass)
    b.oval(.24*side,1.376,1.21,.071,.09,.079,brass,F.brass)
   }
   b.box(0,3.579,1.284,3.619,.767,.259,wine,F.wood)
   q.w.name(q.sign,'秀  松',0,3.584,1.137,1.753,.526,0,brass)
   b.box(0,4.181,.141,14.641,.146,.563,bulb,F.strip)
   q.light(0,3.988,-.348,6.711,bulb,.815)
  })
 })
}
function panels(q:Studio,w:number,n:number,front:boolean){
 const {b}=q
 for(const [h,d,len,c] of [[4.331,.27,.47,blue],[4.623,.32,.241,peach],[4.845,.139,.227,alba],[5.073,.37,.328,azure],[5.301,.146,.487,honey],[8.462,.121,.287,mauve],[8.602,.169,.299,honey],[8.755,.143,.761,teal],[8.951,.253,.932,lava]]){
  b.box(0,h,-.09,w+.061,d,len,c,F.paint)
 }
 const width=w/n
 for(let i=0;i<=n;i++){
  const x=-w*.5+i*width
  const c=i===0||i===n?blue:i%2?lava:honey
  b.box(x,6.842,-.097,.176,3.633,.236,c,F.wood)
  b.box(x,5.17,-.232,.378,.296,.193,rose,F.wood)
  b.box(x,8.335,-.195,.493,.158,.294,lime,F.wood)
  if(!front){
   b.box(x,2.049,-.052,.196,4.312,.272,teal,F.paint)
   b.box(x,.631,-.083,.316,1.311,.361,blue,F.stone)
   b.box(x,1.345,-.123,.367,.121,.359,peach,F.stone)
  }
  if(i===n)break
  const u=x+width*.5
  b.panel(u,4.653,-.255,width-.088,.299,0,c,F.ceramicWall,[0,0,width,.28])
  b.box(u,6.931,-.041,width-.161,3.065,.1,[peach,rose,lime,rose,honey,peach][i],F.stone)
  archWindow(q,u,5.462,2.641,Math.min(width-.644,1.56),i,true,-.11)
  if(!front)archWindow(q,u,1.257,2.555,Math.min(width-.618,1.627),i+1,false,-.126)
  for(let j=0;j<6;j++)b.box(x+(j+.5)*width/6,8.613,-.319,.117,.169,.204,j%2===0?alba:rose,F.wood)
 }
 for(let j=0;j<3;j++)q.light((j-1)*w*.329,6.62,-1.6,4.613,j===1?0xff8341:0x71ebff,.59)
}
function archWindow(q:Studio,x:number,y:number,h:number,w:number,i:number,high:boolean,back:number){
 const {b}=q
 const top=y+h-.376,c=band[(i+1)%7],edge=high?blue:rose
 const span=w*.515
 const pt=(a:number,r:number,d:number):V=>[x+r*cos(a),top+sin(a)*r*.653,d]
 const count=12
 for(let k=0;k<count;k++){
  const a=k*pi/count,u=(k+1)*pi/count
  const v=pt(a,span,back-.07),g=pt(u,span,back-.07)
  b.tri(v,g,[x,top-.023,back-.07],band[(i+k)%7],F.strip,[0,0,-1])
  b.quad(v,g,pt(u,span+.121,back-.071),pt(a,span+.121,back-.071),edge,F.paint,undefined,[0,0,-1])
  b.beam(pt(a,span+.11,back-.08),pt(u,span+.11,back-.08),.063,alba,F.paint)
  if(k%2===0)b.beam([x,top-.04,back-.083],pt(a,span,back-.083),.032,alba,F.wood)
 }
 const mid=(y+top)*.5
 b.panel(x,mid,back-.047,w,top-y,0,ocean,F.darkGlass)
 for(const s of [-1,1]){
  b.box(x+span*s,mid,back-.091,.114,top-y+.215,.207,edge,F.wood)
  b.box(x+(span+.088)*s,mid,back-.113,.074,top-y+.174,.184,alba,F.wood)
  b.panel(x+s*w*.252,mid,back-.089,w*.436,top-y-.132,0,high?c:teal,F.shutter,[0,0,w*.436,top-y])
  for(const yy of [y+.292,(y+top)*.5,top-.301])b.box(x+w*.251*s,yy,back-.118,w*.421,.062,.062,high?honey:c,F.wood)
 }
 b.box(x,mid,back-.106,.077,top-y+.031,.102,alba,F.paint)
 b.box(x,top,back-.125,w+.222,.116,.233,alba,F.paint)
 b.box(x,y,back-.12,w+.218,.187,.245,blue,F.paint)
 b.box(x,y-.082,back-.199,w+.421,.112,.362,c,F.wood)
 if(!high)return
 for(let j=0;j<9;j++){
  const u=x+span*1.917*(j-4)/8
  b.cyl(u,y+.346,back-.32,.036,.723,mauve,F.paint,6)
  b.oval(u,y+.354,back-.32,.062,.157,.062,j%2?bulb:rose,F.paint,6,4)
 }
 b.box(x,y+.71,back-.314,w+.172,.097,.133,leaf,F.paint)
}
function roof({b}:Studio,x:number,z:number,w:number,l:number,y:number,h:number){
 const mid:V=[x,y+h,z]
 for(let k=0;k<4;k++){
  const pt=(i:number):V=>[x+w*([1,2].includes(i%4)?.5:-.5),y,z+l*(i%4>1?.5:-.5)]
  const a=pt(k),c=pt(k+1)
  b.tri(a,mid,c,0x9e4333,F.clay)
  b.beam(a,mid,.177,0xff9c60,F.clay)
  b.beam(a,c,.169,teal,F.ceramic)
  for(let j=0;j<4;j++){
   const u=(j+1)/7
   const s=(v:V):V=>[v[0]+(mid[0]-v[0])*u,y+h*u+.023,v[2]+(mid[2]-v[2])*u]
   b.beam(s(a),s(c),.043,0xa25143,F.clay)
  }
 }
}
