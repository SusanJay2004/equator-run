import {Batch} from '../geometry'
import {dist2,smooth} from '../math'
import {F} from './fabric'
import {L} from './optics'
import {pits,projection,type Pit} from './servicePads'
import type {Monuments,Studio} from './atelier'

const gun=0x182329,black=0x090f12,steel=0x5e6972,brushed=0xbaced7,hot=0xfe6d13,day=0xe0ffff,yellow=0xfda913
const sides=[-1,1]
function build(s:Studio,p:Pit,index:number){
 const {b,w,sign}=s,lamp=p.lamp
 const accent=index===0?'A U T O':index===1?'DRIVE':index===2?'E V':'PIT   04'
 s.place(p.x,p.y,p.z,p.yaw,()=>{
  // Register the slab and dropped kerb as a driving surface, separate
  // from the stationary steelwork. The grade varies at each entrance.
  const ramp=new Batch()
  ramp.place(p.x,p.y,p.z,p.yaw,()=>{
   // The road contact index only accepts its base surface palette (0-19).
   ramp.box(0,-.192,0,12.06,.595,12.326,0x676967,F.stone)
   const end=(x:number)=>{
    const [u,,v]=ramp.pos([x,0,-9.663])
    return s.a.height.y(u,v)+.115-p.y
   }
   ramp.quad([-4.702,.105,-6.152],[4.702,.105,-6.152],[4.702,end(4.702),-9.663],[-4.702,end(-4.702),-9.663],0x929498,F.stone)
  })
  s.chunk.static(ramp,s.f.standard,L.road)
  b.box(0,5.387,0,12.73,.369,12.64,0x232930,F.silver)
  b.box(0,5.606,0,12.24,.114,12.016,0x111a2a,F.solar)
  b.box(0,2.48,5.88,12.26,5.61,.334,gun,F.flute)
  b.box(0,4.979,-6.28,12.657,1.122,.3,gun,F.steel)
  b.box(0,5.562,-6.421,12.801,.079,.143,lamp,F.led)
  b.box(0,4.41,-6.352,12.776,.079,.212,0xe7f5ec,F.led)
  b.box(0,4.974,-6.446,12.342,.934,.092,black,F.grate)
  w.name(sign,'S E R V I C E',0,5.01,-6.504,5.74,.672)
  w.name(sign,accent,-4.711,5,-6.506,1.915,.56,0,lamp)
  w.name(sign,'24 HRS',4.711,5,-6.506,1.792,.498,0,lamp)
  b.box(0,2.764,5.59,8.029,3.471,.131,black,F.silver)
  b.box(0,3.862,5.479,7.924,.066,.104,lamp,F.led)
  b.box(0,1.373,5.484,7.936,.055,.101,steel,F.steel)
  w.name(sign,'EQUATOR   RUN',0,3.06,5.509,5.376,.661,0,lamp)
  w.name(sign,'S I N G A P O R E',0,2.341,5.508,2.163,.261,0,day)
  for(const side of sides){
   b.box(side*5.819,2.562,0,.264,5.437,11.926,gun,F.flute)
   b.box(side*5.392,2.256,-5.752,1.082,4.483,.52,gun,F.silver)
   b.box(side*5.713,2.259,-6.037,.276,4.573,.093,lamp,F.paint)
   b.box(side*5.488,2.305,-6.037,.045,4.103,.063,lamp,F.bulb)
   b.box(side*4.872,2.284,-5.858,.186,4.241,.219,brushed,F.steel)
   for(const j of [-3,-2,-1,0,1,2,3]){
    const z=j*1.561
    b.box(side*5.663,2.52,z,.233,5.415,.269,steel,F.steel)
    b.box(side*5.534,2.444,z,.037,4.106,.164,gun,F.dark)
    b.box(side*5.507,3.423,z,.058,1.108,.062,lamp,F.led)
    b.box(side*5.436,.737,z,.497,1.327,.448,hot,F.paint)
    b.box(side*5.434,.523,z,.52,.101,.463,gun,F.dark)
    b.beam([side*5.532,4.055,z],[side*4.261,5.191,z],.191,brushed,F.silver)
    b.box(side*2.476,5.082,z,4.799,.161,.135,steel,F.silver)
    b.box(side*2.572,4.964,z,3.681,.097,.118,j%2===0?day:lamp,F.bulb)
   }
   for(let j=0;j<3;j++)b.tube([side*(3.6+j*.22),4.684,-5.96],[side*(3.6+j*.22),4.684,5.68],.072,j?steel:hot,F.steel,8)
   // Diagnostic ramp with raised checker plate and amber reflectors.
   b.box(side*1.003,.119,-.058,.68,.031,6.796,0x283038,F.grate)
   b.box(side*1.426,.124,-.061,.092,.026,6.797,lamp,F.led)
   for(let j=0;j<12;j++)b.box(side*1.619,.118,3.135-j*.607,.143,.018,.279,yellow,F.paint)
   for(const z of [-3.835,3.831]){
    const x=side*3.736
    b.box(x,.177,z,.754,.141,.759,gun,F.steel)
    b.box(x,1.883,z,.435,3.58,.437,hot,F.paint)
    b.box(x,2.99,z,.441,1.274,.44,steel,F.silver)
    b.box(x-side*.235,2.99,z,.07,1.139,.16,lamp,F.led)
    b.box(x,.79,z,.461,.95,.461,gun,F.dark)
    b.box(x,.656,z-.273,.188,.324,.105,yellow,F.paint)
    b.cyl(x,3.693,z,.29,.139,brushed,F.steel,9)
    b.box(x-side*.587,.339,z,1.104,.16,.21,black,F.silver)
    b.cyl(x-side*1.071,.443,z,.162,.072,black,F.rubber,10)
   }
   // Wall-mounted packs, service cables, bench drawers and stacked wheels.
   for(const z of [-1.36,1.36]){
    const x=side*5.036
    b.box(x,.775,z,.739,1.269,1.823,steel,F.silver)
    b.box(x,1.423,z,.834,.094,1.927,brushed,F.steel)
    for(let j=0;j<5;j++){
     b.box(x-side*.39,.336+j*.213,z,.065,.191,1.77,side>0?0x1e4661:0xad3215,F.paint)
     b.box(x-side*.44,.393+j*.213,z,.067,.028,.733,brushed,F.silver)
    }
    b.box(x+side*.124,2.034,z,.171,.824,1.246,black,F.steel)
    b.box(x+side*.023,2.056,z,.072,.719,1.154,0x12393e,F.darkGlass)
    for(let j=0;j<6;j++)b.box(x-side*.024,2.311-j*.1,z-.098,.032,.026,.42+.27*Math.cos(5*j+z),j%4?lamp:hot,F.led)
   }
   for(let j=0;j<4;j++){
    const y=.289+j*.298
    b.cyl(side*4.322,y,4.928,.408,.283,black,F.rubber,17)
    for(const k of [-1,1])b.cyl(side*4.322,y+k*.047,4.928,.412,.028,gun,F.grate,17)
   }
   b.cyl(side*4.322,1.334,4.928,.291,.058,brushed,F.silver,15)
   b.cyl(side*4.322,1.368,4.928,.17,.033,black,F.dark,12)
   w.billboard(sign,(index*2+(side>0?1:0))%8,side*5.966,2.712,-3.361,3.899,3.26,side*Math.PI*.5)
  }
  // Kerb-side service totem and bench lights.
  b.cyl(-5.01,3.78,-8.69,.101,7.416,steel,F.silver,12)
  b.box(-5.01,6.202,-8.69,.415,3.23,1.94,gun,F.steel)
  b.box(-5.01,7.862,-8.69,.437,.12,2.019,lamp,F.led)
  for(const signSide of sides){
   const facing=signSide*Math.PI/2,x=-5.01+signSide*.228
   w.name(sign,'E V',x,7.234,-8.69,1.157,.579,facing,lamp)
   w.name(sign,'TYRES',x,6.254,-8.69,1.409,.434,facing,day)
   w.name(sign,'24 HRS',x,5.367,-8.69,1.377,.413,facing,day)
  }
  for(const x of [-2.59,2.59]){
   s.light(x,4.118,-3.898,8,0xe6fcff,1.88)
   s.light(x,3.581,3.07,7,lamp,1.43)
  }
  s.light(-4.021,4.54,-7.036,9,lamp,1.824)
  s.guest(-4.04,.11,1.643,1.357,2651+index*28,undefined,'delivery')
 })
 // Roll-up shutters travel in the door frame. Moving geometry is separate
 // from the facade to keep its collision mesh open for the player.
 const slats=new Batch()
 for(let j=0;j<21;j++){
  const h=4.092-.198*j
  slats.box(0,h,0,9.597,.189,.131,steel,F.silver)
  slats.box(0,h-.066,-.078,9.531,.023,.043,black,F.dark)
  if(j>17||j<3)slats.box(0,h+.011,-.079,9.557,.114,.055,j===20?lamp:gun,j===20?F.led:F.silver)
  if(j===7||j===13)for(const side of sides)slats.box(3.674*side,h,-.068,1.448,.165,.046,lamp,F.strip)
 }
 const door=slats.mesh(s.f.standard,true)
 s.chunk.add(door,L.small,()=>door.geometry.dispose())
 door.rotation.y=-p.yaw
 door.position.set(p.x+Math.sin(p.yaw)*5.719,p.y+.127,p.z-Math.cos(p.yaw)*5.719)
 s.tick.push((t,eye)=>{
  const u=projection(p,eye)
  const open=dist2(p,eye)<50||Math.abs(u.lateral)<8&&u.approach>-7&&u.approach<=10
  const y=open?1:smooth(18,10,u.approach)*smooth(16.71,7.48,Math.abs(u.lateral))*smooth(-9,-5,u.approach)
  door.scale.y=1-y*.995;door.position.y=p.y+.127+y*4.229;door.visible=y<.999
 })
}
export function autoService(m:Monuments){
 pits.forEach((p,k)=>m.site(p.x,p.z,233,s=>build(s,p,k)))
}
