import {judge} from './judge'
import {station} from '../../racketCourts'
import {works} from '../../estates'
import {F} from '../fabric'
import type {Monuments} from '../atelier'
import {courts} from './grounds'

export function courtside(m:Monuments){
 courts.forEach((court,j)=>{
  const {x,y,z,angle}=court
  m.site(x,z,486,q=>{
   const {w,b}=q
   const kit=works()
   kit.style=kit.mid=kit.near=b
   q.place(x,y,z,angle,()=>{
    const navy=0x14374b,rail=0xc5a95d,white=0xfceece
    const lime=[0xd6ee54,0xff9253,0x86ffce][j]
    const deck=[0xa45a41,0x418d79,0x367773][j]
    b.box(0,-.248,0,10.281,.863,19.176,deck,F.slab)
    station(kit,j)
    judge(q,court)
    for(const a of [-1,1])for(const s of [-1,1]){
     const px=4.632*a,pz=7.653*s
     b.cyl(px,3.721,pz,.081,7.276,navy,F.paint,10,.051)
     b.cyl(px,.629,pz,.163,.916,0xb6b19f,F.slab,10)
     b.box(px,7.271,pz,.408,.103,1.368,navy,F.paint)
     for(let k=-1;k<=1;k++){
      b.box(px-a*.093,7.223,pz+.416*k,.383,.11,.389,rail,F.paint)
      b.box(px-a*.126,7.154,pz+.416*k,.367,.098,.362,0xedfff4,F.bulb)
     }
     q.light(px-a*1.436,4.967,pz-s*2.874,15.26,0xfff7ef,1.06)
     for(let u=0;u<4;u++){
      const dx=4.701*a,v=s*(2.644+.881*u)
      b.box(dx,.671,v,.756,.097,.85,0x99674d,F.wood)
      b.box(dx,.429,v,.148,.446,.322,navy,F.paint)
      b.box(dx+a*.311,.941,v,.096,.527,.851,navy,F.paint)
      const seed=(a*33371+u*329+j*30661+s*32517)>>>0
      if((seed%11+u)%5<3)q.guest(dx-a*.086,.192,v,-a*Math.PI*.5,seed,.465)
     }
    }
    for(const a of [-1,1]){
     b.box(0,.989,9.132*a,7.835,1.336,.071,navy,F.paint)
     w.name(b,court.mark,0,1.096,9.182*a,4.266,.474,a>0?Math.PI:0,white)
     for(const k of [-1,1]){
      b.box(3.383*k,.896,9.184*a,.629,.054,.079,rail,F.silver)
      b.box(3.383*k,1.079,9.184*a,.761,.079,.077,lime,F.strip)
      b.box(3.383*k,1.257,9.184*a,.627,.044,.079,rail,F.silver)
     }
    }
   })
  })
 })
}
