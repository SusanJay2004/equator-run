import './paper'
import {createRequire} from 'node:module'
import {resolve} from 'node:path'
const {createCanvas}=createRequire(resolve('Native/package.json'))('@napi-rs/canvas') as typeof import('@napi-rs/canvas')
import {writeFileSync} from 'node:fs'
import {join} from 'node:path'
import {Batch,S} from '../../src/geometry'
import {F} from '../../src/sg/fabric'
import {calls} from '../../src/alarms'
import {incidents} from '../../src/sg/incidentSites'
import {facadeType,details,cordon} from '../../src/fireFront'
import {writeProp} from './kitWriter'
const sheet=createCanvas(3072,2304),pen=sheet.getContext('2d')
for(const call of calls){
 const i=call.id,t=incidents[i],c={...call,wall:t.wall,truck:t.truck}
 const b=new Batch(),text=new Batch()
 const {map,marks}=facadeType(i,{renderer:{capabilities:{getMaxAnisotropy:()=>1}},uniforms:{}} as never,
  {material:{vertexShader:'',fragmentShader:''}} as never)
 pen.drawImage(map.image as never,i%2*1536,Math.floor(i/2)*768)
   const h=c.top,w=c.width
   const swatch=[0x446466,0xbc815e,0x384454,0xa4beb9,0x7a7e7c][c.id]
   b.box(0,h*.5-1.242,1.079,w,h+2.38,1.866,swatch,c.id===1?F.brick:c.id===2?F.perforated:F.stone)
   for(const k of [-1,1]){
    b.box(k*(w*.5-.091),h*.5,-.049,.363,h,.477,swatch,F.paint)
    b.box(k*(w*.5-.091),h*.5,-.294,.069,h,.112,c.id%2?0xffdb9d:0x8dddfd,F.strip)
   }
   b.box(0,h,1.416,w+.69,.311,3.377,swatch,F.paint)
   b.box(0,4.317,-.052,w+.68,.453,1.218,swatch,F.paint)
   const n=Math.ceil(w/3.723),d=w/n
   for(let j=0;j<n;j++){
    const x=d*(j+.5)-w/2
    b.box(x,1.908,.173,d-.281,4.326,.295,0x455566,F.darkGlass)
    b.box(x,3.922,-.13,d-.323,.079,.137,0xffd598,F.strip)
    b.box(x,1.984,-.046,.097,3.766,.147,0x434054,F.silver)
   }
   // The receiving platform stays at the truck's altitude. It bridges
   // the kerb and the camber when the last passenger steps down.
   const stand=Math.hypot(c.truck.x-c.wall.x,c.truck.z-c.wall.z)-6.151
   b.box(0,-.379,-stand,16.43,1.093,9.242,0x696f77,F.parking)
   for(const k of [-1,1])b.box(k*7.812,.189,-stand,.124,.043,8.413,0xffca43,F.strip)
 details(c,b,text,marks);cordon(c,b,text,marks)
 const signs=text.pack()
 for(let n=3,j=3;n<signs.tags.length;n+=4,j+=5){
  signs.tags[n]=219
  signs.coords[j]=(signs.coords[j]+i%2)/2
  signs.coords[j+1]=1-(1-signs.coords[j+1]+Math.floor(i/2))/3
 }
 const size=writeProp(407+i,[b,signs])
 console.log(i,c.building,size)
}
writeFileSync(join(process.env.EQUATOR_WORK!,'Art','T_Watch.png'),sheet.toBuffer('image/png'))
for(const [j,k] of [215,216,217,218].entries()){
 const b=new Batch()
 b.panel(0,0,0,1,1,0,0xffffff,k,[0,0,1,1])
 writeProp(412+j,[],[b])
}
const jet=new Batch()
jet.tube([0,0,0],[0,0,-1],.064,0xabe5ff,0,10,.094,false)
writeProp(416,[],[jet],220)
for(const [j,tint] of [0xff852d,0x36ffcf,0xe7fdff,0xff2634].entries()){
 const b=new Batch()
 b.ring([0,0,0],.548,.041,tint,S.neon,46,true)
 for(const a of [-1,1]){
  b.box(0,.641*a,0,.041,.24,.036,tint,S.neon)
  b.box(.641*a,0,0,.24,.041,.036,tint,S.neon)
  if(j===1)b.ring([0,0,0],.647,.019,tint,S.lamp,39,true)
 }
 b.cyl(0,0,0,.037,.072,tint,S.lamp,9)
 writeProp(417+j,[b])
}
const spark=new Batch()
spark.oval(0,0,0,.022,.119,.022,0xff741c,S.lamp,5,4)
writeProp(421,[spark])
