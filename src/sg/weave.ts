import {type V,sub,unit,between} from '../geometry'
import {RNG,cos,sin} from '../math'
import {type Monuments,type Studio} from './atelier'
import {changeY,pi,pipe,sculpt} from './loft'
import {F} from './fabric'
import {coconut,garden,spray} from './trees'
import {bench,planter} from './fixtures'
import {merchants} from './wordmarks'

const glow=0xa7fff9,pearl=0xfff2cf,terra=0x985949,ash=0x968b79,brass=0xba7c4c
const ink=0x172932,wood=0xa36e41,porcelain=0xdbbe9b,fern=0x2a593d

import {gallery as centre,galleryAxial,wingSpan,wingWidth,wings,shopLots} from './resortPlan'

function atrium(q:Studio){
 const {a,b,g,sign,leaves}=q
 const rng=new RNG(5871139)
 const point=(t:number,w:number,h=0):V=>{
  const [px,,pz]=galleryAxial(t,w)
  return [px,a.height.y(px,pz)+h+.111,pz]
 }
 const row=(t:number,k:number,h:number,depth:number=0):V=>{
  const w=k*(wingSpan(t,k)+depth)
  return point(t,w,h)
 }
 const airy=(t:number,v:number,h=0)=>{
  const x=(v-.5)*21.87
  return point(t,x,15.775+3.024*sin(pi*v)+1.64*cos(17*t-4*v)+h)
 }
 // ETFE bays gather rain along the deeply planted gallery edges.
 for(const [start,end] of [[.031,.337],[.392,.696],[.747,.963]]){
  const at=(t:number,v:number)=>airy(start+t*(end-start),v)
  sculpt(b,at,17,9,0x83aeb7,F.glass)
  for(let i=0;i<=8;i++){
   const t=i/8
   pipe(b,v=>at(t,v),13,i%4?.072:.221,pearl,F.paint)
   if(i%4===2)pipe(b,v=>changeY(at(t,v),-.109),13,.056,glow,F.strip)
  }
  for(let i=0;i<=5;i++)pipe(b,t=>at(t,i/5),18,.093,0xcdbda9,F.silver)
  for(const k of [-1,1]){
   pipe(b,t=>at(t,k<0?0:1),18,.268,brass,F.silver)
   for(let i=0;i<=4;i++){
    const root=at(i/4,k<0?0:1)
    b.beam(changeY(root,-7.12),root,.208,ink,F.silver)
   }
  }
 }
 for(let j=0;j<52;j++){
  const t=j/52,v=(j+1)/52,l=j%7===0
  for(const k of [-1,1]){
   b.quad(point(t,0),point(t,k*11.417),point(v,k*11.417),point(v,0),l?0x94816c:0xbeab97,F.slab,undefined,[0,1,0])
   for(const w of [3.928,4.115])b.beam(point(t,w*k,.008),point(v,w*k,.008),.043,l?pearl:brass,l?F.strip:F.silver,.02)
  }
 }
 for(const k of [-1,1]){
  const base=k<0?0:17,shade=k<0?0x7e664b:0x748991
  const near=(t:number,h:number,w=0)=>row(t,k,h,w)
  for(let j=0;j<32;j++){
   const t=j/32,v=(j+1)/32
   const valley=1.276+.917*cos(t*11+k)
   const wing=wings.find(w=>w.k===k&&j>=w.first&&j<w.end)
   if(!wing)continue
   const alpha=(t+v)*.5
   const dir=unit(sub(near(v,0),near(t,0)))
   const yaw=Math.atan2(dir[2],dir[0])+(k<0?0:pi)
   const normal:V=[-dir[2]*k,0,dir[0]*k]
   const stories=k>0&&j>23?2:3
   const rear=wingWidth
   const box=(w:number,h:number):V=>near(t,h,w)
   const next=(w:number,h:number):V=>near(v,h,w)
   g.quad(box(0,-.27),next(0,-.27),next(0,4.01*stories),box(0,4.01*stories),shade,126,[j*3.453,0,(j+1)*3.453,4.01*stories],normal)
   g.quad(box(rear,-.48),next(rear,-.48),next(rear,4.01*stories),box(rear,4.01*stories),shade,126,[j*3.466,0,(j+1)*3.466,4.01*stories],[-normal[0],0,-normal[2]])
   b.beam(box(-.02,-.119),box(-.02,stories*4.01),.134,brass,F.silver)
   if(k>0&&j===24){
    b.quad(box(0,7.981),box(rear,7.981),box(rear,12.087),box(0,12.087),wood,F.wood)
   }
   if(j===wing.first||j===wing.end-1){
    const side=j===29||j===15?next:box
    const L=side(0,0),R=side(rear,0)
    const dir=unit(sub(R,L))
    const sig=j===29||j===15?1:-1
    const norm:V=[sig*dir[2]*k,0,-sig*dir[0]*k]
    b.quad(side(0,-.553),side(rear,-.553),side(rear,stories*4.01),side(0,stories*4.01),terra,F.wood,undefined,norm)
    const span=(d:number,h:number,off=.091):V=>{
     const v=side(d,h)
     return [v[0]+norm[0]*off,v[1],v[2]+norm[2]*off]
    }
    for(let r=0;r<24;r++){
     const u=(r+.51)*rear/24
     b.beam(span(u,-.17),span(u,stories*4.01),.185,r%4?wood:brass,r%4?F.wood:F.silver)
    }
    for(let r=0;r<=stories;r++){
     b.beam(span(0,r*4.01,.237),span(rear,r*4.01,.237),.297,ink,F.paint)
     b.beam(span(0,r*4.01-.218,.237),span(rear,r*4.01-.218,.237),.119,r===1?glow:pearl,F.strip)
    }
    const p=span(rear*.5,2,.359),angle=Math.atan2(norm[0],-norm[2])
    q.place(...p,angle,()=>{
     b.box(0,.464,0,10.964,1.936,.267,ink,F.paint)
     q.w.name(sign,'W E A V E',0,.466,-.149,8.241,1.252,0,pearl)
     planter(b,leaves,0,-1.957,-.711,0,11.217,rng)
     q.light(0,1.047,-1.535,7.791,pearl,.916)
    })
   }
   for(let floor=1;floor<=stories;floor++){
    const h=4.01*floor,roof=floor===stories
    const depth=(t:number)=>-2.728+1.79*sin(t*10.42+floor*2.07+k*3.263)
    const x=depth(t),y=depth(v)
    b.quad(box(x,h),next(y,h),next(rear,h),box(rear,h),roof?fern:ash,roof?F.lawn:F.stone,undefined,[0,1,0])
    b.quad(box(x,h-.518),next(y,h-.518),next(rear,h-.518),box(rear,h-.518),porcelain,F.wood,undefined,[0,-1,0])
    b.quad(box(x,h-.522),box(x,h+.124),next(y,h+.124),next(y,h-.522),roof?wood:pearl,F.paint,undefined,normal)
    b.beam(box(x-.042,h-.317),next(y-.042,h-.317),.137,floor===1?pearl:glow,F.strip,.083)
    b.beam(box(x,h+.996),next(y,h+.996),.092,ink,F.silver)
    b.beam(box(x,h+.107),box(x,h+1.03),.087,ink,F.silver)
    if(roof||valley+.527*sin(v*21)>1.147){
     b.beam(box(x+.473,h+.271),next(y+.473,h+.271),.871,ink,F.stone,.421)
     for(let i=0;i<3;i++){
      const p=between(box(x+.445,h+.438),next(y+.445,h+.438),(i+.43)/3)
      garden(leaves,...p,rng.range(.72,1.526),rng)
      if(j%4===0)spray(leaves,p,yaw,.839,-1.42,.871,11,0xafd4bd,true)
     }
    }
   }
   if(j%3===1&&j<29){
    const p=near(v,.173,-.341)
    q.place(...p,yaw,()=>{
     b.box(0,2.816,0,4.044,.694,.199,ink,F.paint)
     q.w.name(sign,merchants[(base+j*5)%merchants.length],0,2.831,-.117,3.533,.461,0,pearl)
     if(j%4===0)q.light(0,3.23,-2,8.134,0xffc48a,1.011)
    })
   }
   if(j%7===2){
    const p=point(alpha,k*5.212)
    planter(b,leaves,...p,yaw,3.526,rng)
    if(j%3)coconut(leaves,b,changeY(p,.497),rng.range(6.167,8),rng,true)
    q.guest(...point(alpha,k*2.67),yaw+.633,j*3246+k*71)
   }
   if(j%11===7)bench(b,...point(alpha,k*5.711),3.244,yaw)
  }
 }
 for(const [t,n] of [[.198,0],[.663,1]]){
  const p=point(t,0,10.382),v=unit(sub(centre(t+.001),centre(t-.001)))
  const yaw=Math.atan2(-v[0],v[2])
  q.place(...p,yaw,()=>{
   b.box(0,0,0,18.921,.539,3.844,wood,F.wood)
   b.box(0,1.106,0,18.866,2.019,3.721,ink,F.glass)
   b.box(0,2.217,0,19.062,.181,3.813,brass,F.silver)
   for(const s of [-1,1]){
    b.box(0,.337,s*1.961,11.896,2.479,.336,ink,F.flute)
    b.box(0,-.914,s*2.031,11.963,.098,.344,glow,F.led)
    q.w.name(sign,n===0?'W E A V E':'薇  福',0,.338,s*2.147,n===0?9.828:4.728,1.436,s<0?0:pi,pearl)
   }
   q.light(0,-1.21,0,13.414,0xffe4b4,1.12)
  })
 }
}
export function weave(m:Monuments){
 m.omit([...shopLots],true)
 m.site(-3498,3216,958,atrium)
}
