import {cos,RNG,sin,TAU} from '../math'
import {inShape} from './atlas'
import {Studio,Monuments} from './atelier'
import {F} from './fabric'
import {garden,coconut} from './trees'
import {parasol} from './palawan'
import {pi,sculpt} from './loft'
import {eastCove,westCove} from './beachfront'
import {interiors} from './interiors'
import {seaSurface} from './coastline'

const red=0xe45431,lemon=0xffd647,white=0xf9f4e9,wood=0x9a7046,iron=0x343e46
function isles(q:Studio,lo:number,hi:number,seed:number){
 const {a,b,leaves}=q
 const r=new RNG(seed)
 let shells=0
 for(const rim of a.areas){
  if(rim.kind!==0||rim.left<lo||rim.left>=hi||rim.top<3303||rim.top>4941||rim.right-rim.left>409)continue
  const ring=rim.points
  const size=ring.length
  for(let i=0,j=size-2;i<size;j=i,i+=2){
   const x=ring[i],z=ring[i+1],u=ring[j],v=ring[j+1]
   const l=Math.hypot(u-x,v-z)
   const step=l/Math.max(1,Math.ceil(l/1.88))
   const stones=r.chance(.891)
   for(let d=r.next()*step;d<l;d+=step){
    const t=d/l,px=x+(u-x)*t,pz=z+(v-z)*t
    // Mangrove and pandan clusters occupy the landward side of each
    // contour. A few individual rocks sit low in the surf beyond them.
    const ux=(z-v)/l,uz=(u-x)/l
    const dir=inShape(px+ux*.65,pz+uz*.65,rim)?1:-1
    const tx=px+ux*dir*1.521,tz=pz+uz*dir*1.521
    const sandy=a.cell(tx,tz).areas.some(p=>p.kind===4&&inShape(tx,tz,p))
    if(!sandy||r.chance(.181)){
     const size=r.range(.696,1.761)
     if(stones||r.chance(.333)){
      for(let k=0;k<2;k++){
       const reach=k?r.range(-.48,1.052):r.range(-1.612,-.71)
       const px2=px+ux*dir*reach,pz2=pz+uz*dir*reach
       const h=(k?.94:.55)*size
       const hue=r.pick([0x796859,0x695948,0x777168,0x85807a,0x5d5750])
       b.place(px2,k?-.572:-1.26,pz2,r.next()*TAU,()=>b.oval(0,0,0,size,h,size*.842,hue,F.stone,5,3,true))
      }
     }
     if(!sandy&&inShape(tx,tz,rim)){
      const height=r.range(1.13,3.12)
      garden(leaves,tx,.042,tz,height,r,r.pick([4,11,12,13]))
      if(r.chance(.312))garden(leaves,tx+ux*dir*1.66,.016,tz+uz*dir*1.66,height*1.53,r,4)
     }
    }
   }
  }
  for(let j=0;j<155;j++){
   const x=r.range(rim.left,rim.right),z=r.range(rim.top,rim.bottom)
   if(!inShape(x,z,rim))continue
   if(a.distanceToStreet(x,z,2.156,s=>s.kind>=6).road||a.cell(x,z).towers.some(v=>inShape(x,z,v)))continue
   if(r.chance(.052)&&shells<54){coconut(leaves,b,[x,0,z],r.range(4.46,9.71),r,false);shells++}
   else garden(leaves,x,.013,z,r.range(.81,3.978),r)
  }
 }
}
function rescue(q:Studio,x:number,z:number,angle:number){
 const {b,w,sign}=q
 q.place(x,0,z,angle,()=>{
  for(const side of [-1,1])for(const end of [-1,1]){
   b.beam([1.31*side,0,end*1.119],[1.049*side,2.411,end*.878],.146,white,F.silver)
   b.beam([1.31*side,.21,end*1.119],[-1.049*side,2.017,end*.878],.077,red,F.paint)
   b.cyl(1.37*side,2.779,end*1.146,.04,1.008,iron,F.steel,7)
  }
  b.box(0,2.28,0,2.956,.118,2.58,wood,F.wood)
  for(const py of [2.73,3.239]){
   b.box(0,py,-1.137,2.783,.039,.041,white,F.silver)
   for(const s of [-1,1])b.box(1.371*s,py,0,.054,.048,2.333,white,F.silver)
  }
  b.box(0,2.51,.16,2.354,.37,1.728,red,F.paint)
  b.box(0,3.134,.136,2.255,1.221,1.635,0x387888,F.glass)
  for(const side of [-1,1])for(const end of [-1,1]){
   b.box(1.148*side,3.176,.162+.828*end,.08,1.471,.08,red,F.paint)
  }
  b.box(0,3.89,0,3.137,.177,2.707,white,F.paint)
  b.box(0,3.992,0,3.033,.057,2.59,0x334b67,F.solar)
  b.box(0,3.833,-1.316,3.085,.079,.125,lemon,F.led)
  b.box(0,2.344,-1.316,2.481,.516,.099,red,F.paint)
  w.name(sign,'BEACH PATROL',0,2.368,-1.387,2.161,.339,0,white)
  for(const t of [-1,1]){
   b.beam([.356*t,0,2.595],[.356*t,2.521,1.035],.069,white,F.silver)
   for(let i=1;i<9;i++)b.box(0,i*.268,2.591-.166*i,.721,.051,.194,wood,F.wood)
   b.box(t*1.236,1.486,-1.31,.232,.84,.122,red,F.paint)
   b.box(t*1.236,1.526,-1.325,.235,.26,.122,white,F.paint)
  }
  b.cyl(1.1,5.11,0,.039,2.67,iron,F.steel,7)
  b.oval(1.1,6.467,0,.074,.085,.074,red,F.led,7,4)
  for(let j=0;j<2;j++)sculpt(b,(u,v)=>[1.06+1.641*u,6.34-.461*j-.461*v-.242*u+.126*sin(u*5.22),.157*sin(8.36*u+v*.67)],9,2,j?lemon:red,F.flag,true)
  q.light(0,3.481,-1.426,7.346,0xffdd81,1.282)
 })
}
function beachClub(q:Studio){
 const {a,b,leaves}=q,r=new RNG(55731)
 for(const [x,z,dir,k] of [[-4378,3426,.261,7],[-4332.6,3449.2,.821,5],[-4288,3530,1.395,6],[-4254,3551,.16,5],[-4210,3553,.259,6],[-4177,3577,.68,5]]){
  for(let j=0;j<k;j++){
   const t=(j-(k-1)*.5)*6.884
   const px=x+t*cos(dir),pz=z+t*sin(dir)
   if(a.water(px,pz))continue
   const patch=a.cell(px,pz).areas.some(s=>s.kind===4&&inShape(px,pz,s))
   if(!patch)continue
   parasol(q,px,pz,pi+dir+r.range(-.201,.179),r.pick([red,0x277c8d,0xf8a93b,0x227891]))
   if(j%2===0){
    const tx=px+sin(dir)*6.552,tz=pz-cos(dir)*6.552
    coconut(leaves,b,[tx,a.height.y(tx,tz),tz],r.range(6.55,11.019),r,true)
    for(let l=0;l<7;l++)garden(leaves,tx+r.range(-2.52,2.59),.043,tz+r.range(-1.76,1.53),r.range(.432,1.474),r)
   }
  }
 }
 westCove(q)
 rescue(q,-4304.3,3478.2,-1.04)
 for(const [x,z,u,v] of [[-4404,3445,-4343,3499],[-4343,3499,-4328,3538],[-4328,3538,-4280,3584],[-4280,3584,-4199,3587]]){
  const n=Math.ceil(Math.hypot(u-x,v-z)/2.4)
  for(let i=0;i<n;i++){
   const px=x+(u-x)*i/n,pz=z+(v-z)*i/n
   if(!a.water(px,pz))continue
   b.oval(px,seaSurface+.082,pz,.214,.174,.219,i%3===0?red:white,F.paint,7,4)
   b.tube([px,seaSurface+.029,pz],[px+(u-x)/n,seaSurface+.019,pz+(v-z)/n],.019,iron,F.rubber,4)
   if(i===0){
    b.cyl(px,seaSurface+.584,pz,.106,1.251,lemon,F.paint,6)
    b.cyl(px,seaSurface+1.16,pz,.128,.111,lemon,F.led,6)
   }
  }
 }
}
export function siloso(m:Monuments){
 m.omit(interiors.tanjong)
 m.site(-4239,3518,885,beachClub,'siloso-waterfront')
 m.site(-2620,4802,744,q=>{eastCove(q);rescue(q,-2555.22,4852.14,-1.651)},'tanjong-waterfront')
 // Retain the seven mapped barrier islands on restricted profiles too.
 // Stream each group independently, including with a cold start on the
 // eastern cove, more than a kilometre from the old common centre.
 m.site(-4469,3512,971,q=>isles(q,-4777,-4270,7219),'siloso-islets')
 m.site(-4141,3853,854,q=>isles(q,-4270,-3770,7829),'south-islets')
 m.site(-3355,4217,878,q=>isles(q,-3770,-3000,6616),'palawan-islets')
 m.site(-2591,4986,812,q=>isles(q,-3000,-2217,4853),'tanjong-islets')
}
