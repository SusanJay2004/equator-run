import './paper'
import {createRequire} from 'node:module'
import {signs} from '../../src/parkingLight'
import {amberInk} from '../../src/amberInk'
import {resolve} from 'node:path'
import {join} from 'node:path'
import {writeFileSync} from 'node:fs'
import {Batch,S} from '../../src/geometry'
import {housing,mechanism,flipper} from '../../src/pinMachine'
import {pinPrint} from '../../src/pinPrint'
import {radius} from '../../src/pins'
import {writeProp} from './kitWriter'

const {createCanvas}=createRequire(resolve('Native/package.json'))('@napi-rs/canvas')
const sheet=createCanvas(4096,4096),pen=sheet.getContext('2d')
pen.save();pen.translate(0,-2816);amberInk(pen);pen.restore()
pen.drawImage(signs().image,0,2048)
writeFileSync(join(process.env.EQUATOR_WORK!,'Art','T_Podium.png'),sheet.toBuffer('image/png'))
const picture=pinPrint()
writeFileSync(join(process.env.EQUATOR_WORK!,'Art','T_Tilt.png'),picture.image.toBuffer('image/png'))

// Millimetric table units. Keep the player controls on the same axis as the rails.
function table(n:number,...objects:Batch[]){
 const qty=writeProp(n,objects.map(b=>{
  const data=b.pack()
  for(let i=3;i<data.tags.length;i+=4)if(data.tags[i]===S.sign)data.tags[i]=231
  for(let j=0;j<data.coords.length;j+=5)for(let k=0;k<3;k++)data.coords[j+k]*=.001524*.906
  return data
 }))
 console.log(n,qty)
}
const felt=new Batch()
felt.tile(0,.011,0,600,1000,0xffffff,221,0,[0,0,1,1])
table(422,housing(),mechanism(),felt)
table(423,flipper(1))
table(424,flipper(-1))
const spinner=new Batch()
spinner.box(0,0,0,43,14,3,0xff692c,S.neon)
spinner.box(0,0,0,42,5,5,0xffb14e,S.railSteel)
table(425,spinner)
const lever=new Batch()
lever.tube([0,0,0],[0,0,162],6,0xbac7d0,S.railSteel,16)
lever.tube([0,0,-8],[0,0,14],14.74,0xd53723,S.enamel,20)
lever.oval(0,0,169,23,23,21,0xffb14e,S.railSteel,22,13)
table(426,lever)
const ball=new Batch()
ball.oval(0,0,0,radius,radius,radius,0xc5e5ff,222,36,24)
table(427,ball)
for(const [i,tint] of [0xff7745,0x3effdb,0xffcb36,0xf74c9c].entries()){
 const light=new Batch()
 light.ring([0,0,0],14.5,1.83,tint,S.lamp,24)
 light.cyl(0,0,0,7.3,2,tint,S.neon,24)
 table(428+i,light)
}
const lane=new Batch()
lane.tile(0,.002,0,.146,1,0x2eeab1,S.neon)
lane.tile(0,.003,0,.043,.925,0xcaf7ec,S.lamp)
writeProp(432,[lane])
const stripe=new Batch()
stripe.tile(0,.002,0,.125,1,0xffae33,S.neon)
writeProp(433,[stripe])
const pointer=new Batch()
for(const j of [-1,1])pointer.tile(.261*j,.014,0,.161,.783,0xffca33,S.lamp,-j*.835)
writeProp(434,[pointer])
for(const [i,c] of [0x36ddce,0xffbd52].entries()){
 const t=new Batch()
 for(const d of [-1,1]){
  t.box(d*3.876,1.701,0,.098,3.412,.112,c,S.neon)
  t.box(d*3.876,.473,0,.211,.946,.218,0x294256,S.chrome)
  t.box(d*3.876,.663,0,.23,.091,.227,0xffd271,S.lamp)
  t.box(d*3.876,.479,0,.23,.091,.227,0xffd271,S.lamp)
 }
 t.box(0,3.372,0,7.822,.091,.14,c,S.neon)
 for(let n=0;n<32;n++)t.tile((n-15.5)*.247,0,n%2?.073:-.073,.247,.146,c,S.strip)
 writeProp(435+i,[t])
}
