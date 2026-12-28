import {Batch,S} from '../../src/geometry'
import {moonFace,moonEyes,lowerJaw,whisker,scaledRing,tailSilk} from '../../src/dragonMask'
import {clubRoom} from '../../src/wakeHouse'
import {writeProp} from './kitWriter'

const b=new Batch(),m=new Batch(),f=new Batch()
clubRoom({glow(){}},b,m,f)
b.box(0,3.312,-12.591,26.116,6.469,.171,0x1a1229,S.stucco)
b.box(0,.137,0,26.416,.18,25.625,0x110e12,S.matte)
b.box(0,6.302,0,26.416,.526,25.625,0x170b1d,S.railSteel)
for(let i=-12;i<=12;i++){
 b.box(i,3.241,-12.391,.169,6.081,.281,0x393349,70)
 b.box(i,3.181,-12.221,.058,3.16+1.246*Math.cos(i*.928),.061,i%2?0x429dff:0xff2972,S.strip)
}
b.box(0,1.681,-12.049,4.864,3.223,.24,0x171e32,S.railSteel)
m.box(0,2.85,-11.885,1.69,.344,.039,0x348663,S.neon)
let size=0
const pages=[b,m,f].map(b=>{
 const pack=b.pack()
 for(let i=3;i<pack.tags.length;i+=4){
  const k=pack.tags[i]
  if(k===S.volt)pack.tags[i]=S.strip
  if(k===S.musicWall||k===S.danceFloor){
   pack.tags[i]=k===S.musicWall?S.onyx:S.machined
   pack.tags[i-3]=9;pack.tags[i-2]=10;pack.tags[i-1]=19
  }
 }
 return pack
})
size=writeProp(449,pages)
const pole=new Batch()
pole.cyl(0,0,0,.014,1,0x663622,S.matte,8)
const props=[moonFace(),moonEyes(),lowerJaw(),whisker(-1),whisker(1),scaledRing(),tailSilk(),pole]
for(const [j,q] of props.entries())size+=writeProp(450+j,[q])
console.log('Quay and silk dragon',size,'bytes')
