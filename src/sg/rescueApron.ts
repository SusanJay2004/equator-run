import {Batch} from '../geometry'
import {cos,sin,TAU} from '../math'
import {F} from './fabric'
import {L} from './optics'
import {pad} from './life/story'
import type {Monuments} from './atelier'

export function rescueApron(m:Monuments){
 const [x,z,,level]=pad,y=level??.31
 m.site(x,z,678,s=>{
  const {b,w,sign}=s,white=0xeee9db,yellow=0xffba12,grey=0x353b42,glass=0x304d59
  s.place(x,y,z,0,()=>{
   b.cyl(0,-.402,0,17.4,1.006,0x6a706d,F.stone,72,17.221)
   b.cyl(0,.091,0,15.714,.053,0x484b4c,F.stone,72)
   for(let j=0;j<72;j++){
    const a=j*TAU/72
    b.place(0,0,0,a,()=>{
     b.tile(0,.132,-11.038,1.021,.694,yellow,F.paint)
     if(j%2===0)b.tile(0,.136,-14.34,1.007,.286,white,F.paint)
     if(j%4===0){
      b.cyl(0,.191,-16.039,.336,.19,grey,F.silver,8)
      b.cyl(0,.354,-16.039,.195,.221,0x31ff92,F.led,8)
      if(j%12===0)s.light(0,.626,-16.039,5,0x61ff84,.75)
     }
    })
   }
   for(const u of [-1,1]){
    b.tile(u*3.636,.136,0,2.226,12.648,white,F.paint)
    b.tile(u*3.636,.139,0,.153,12.649,0xade6e2,F.led)
   }
   b.tile(0,.136,0,5.666,2.325,white,F.paint)
   b.tile(0,.14,0,7.28,.183,0xade6e2,F.led)
   const v=20.789
   b.box(0,1.558,-v,13.192,3.803,5.463,0x4b5e5c,F.silver)
   b.box(0,2.086,-v+2.761,11.487,1.619,.09,glass,F.darkGlass)
   b.box(0,3.698,-v,14.42,.529,6.862,grey,F.steel)
   b.box(0,3.901,-v+3.45,14.199,.076,.089,yellow,F.led)
   for(let j=-5;j<=5;j++)b.box(j*1.124,2.117,-v+2.847,.104,1.886,.14,grey,F.steel)
   w.name(sign,'STRAITS  RESCUE',0,3.633,-v+3.443,5.496,.36,Math.PI)
   b.cyl(-13.651,4.482,-15.16,.093,9.563,0xbfbdb8,F.steel,9)
   b.cyl(-13.651,9.245,-15.16,.148,.184,0xff5321,F.led,10)
   for(const u of [-1,1]){
    b.cyl(u*6,4.713,-v,.041,2.644,grey,F.steel,7)
    b.cyl(u*6,6.092,-v,.106,.133,0xff320e,F.led,8)
    s.light(u*6,4,-v+3,11,0xe4ffff,.697)
   }
  })
  const flag=new Batch()
  for(let j=0;j<7;j++)flag.tube([0,0,-j*.386],[0,0,-(j+1)*.386],.415-.034*j,j%2?white:0xf55713,F.paint,12,.381-.034*j)
  const windsock=flag.mesh(s.f.standard,true)
  windsock.position.set(x-13.651,y+8.732,z-15.16)
  s.chunk.add(windsock,L.solid,()=>windsock.geometry.dispose())
  s.tick.push(t=>windsock.rotation.set(-.18+.048*cos(4*t)+.095*sin(.977*t),.95+.23*sin(1.03*t)+.77*sin(.17*t),0,'YXZ'))
 })
}
