import {Batch,S} from '../../src/geometry'
import {deckArch} from '../../src/deckArch'
import {inlay} from './woodtype'
import {writeProp} from './kitWriter'
import {glyph} from '../../src/xiangqi'
import {carve,cowrie} from '../../src/shellTable'

const mahogany=0x6d321d,maple=0xedc68a,white=0xffe6b2,bronze=0xbd8e41,black=0x391e19
const b=new Batch(),step=.095
b.box(0,1.002,0,.887,.044,.982,mahogany,206)
b.box(0,1.021,0,.873,.022,.968,bronze,S.chrome)
b.box(0,1.031,0,.866,.019,.961,maple,206)
for(let i=0;i<10;i++)b.tile(0,1.041,(i-4.5)*step,step*8+.003,.00267,black)
for(let j=-4;j<=4;j++){
 const x=j*step
 for(const side of [-1,1]){
  const len=(Math.abs(j)===4?4.5:4)*step
  b.tile(x,1.041,side*(4.5*step-len*.5),.00267,len,black)
  if(j===-1||j===1)b.tile(0,1.041,side*3.5*step,step*Math.SQRT2*2,.0031,black,0,j*Math.PI*.25)
  const marked=Math.abs(j)%2===0||Math.abs(j)===3
  if(marked){
   const z=side*(Math.abs(j)===3?2.5:1.5)*step
   for(const turn of [-1,1])for(const d of [-1,1]){
    if(j*turn===4)continue
    b.tile(x+.013*turn,1.041,z+.0061*d,.016,.0022,black)
    b.tile(x+.0061*turn,1.041,z+.013*d,.0022,.016,black)
   }
  }
 }
}
for(const sign of [-1,1]){
 b.tile(.388*sign,1.041,0,.0014,.873,black)
 b.tile(0,1.041,.436*sign,.777,.0014,black)
 for(let i=1;i<=9;i++)b.place((i-5)*step*sign,1.041,.457*sign,sign>0?0:Math.PI,()=>{
  inlay(b,sign>0?'九八七六五四三二一'[i-1]:String(i),0,0,0,.0234,mahogany)
 })
}
inlay(b,'楚河',-.19,1.041,0,.0668,0x35201c,0,false,366)
inlay(b,'漢界',.19,1.041,0,.0668,0x35201c,0,false,366)
writeProp(354,[b])
for(const side of [1,-1]){
 const pigment=side===1?0xb40e0f:0x111e24
 for(let i=1;i<8;i++){
  const q=new Batch()
  q.cyl(0,.005,0,.038,.01,mahogany,206,48,.041)
  q.cyl(0,.014,0,.041,.011,white,206,48)
  q.cyl(0,.022,0,.041,.006,white,206,48,.038)
  q.cyl(0,.0127,0,.04133,.0016,bronze,S.chrome,48)
  q.ring([0,.025,0],.035,.00144,pigment,S.paint,54)
  q.ring([0,.025,0],.0319,.00076,pigment,S.paint,54)
  inlay(q,glyph(side*i),0,.0256,0,.0546,pigment,S.paint)
  writeProp((side<0?361:354)+i,[q])
 }
}
for(const [id,tint] of [0xffb626,0x15ffb3,0xf13432,0xf5fdfd,0x3490ce].entries()){
 const q=new Batch()
 q.ring([0,0,0],.0447,id===0?.0037:.00272,tint,S.neon,40)
 if(id===0)for(let s=-1;s<=1;s+=2)q.tri([-.008,0,s*.058],[.008,0,s*.058],[0,0,s*.047],tint,S.lamp)
 writeProp(369+id,[q])
}
for(let i=0;i<10;i++){
 const q=new Batch()
 inlay(q,String(i),0,0,0,.063,0xffe68e,S.neon)
 writeProp(374+i,[q])
}
const c=carve()
for(const side of [-1,1]){
 c.box(0,1.062,side*.411,1.699,.106,.138,0x4e2519,206)
 c.tile(0,1.116,side*.411,1.696,.12,0x153636,0)
 for(let j=-3;j<=3;j++){
  c.tile(j*.226,1.119,side*.411,.171,.093,0x26504a,S.paint)
  c.box(j*.226,1.099,side*.503,.096,.029,.073,0x532c1b,206)
  inlay(c,String(j+4),j*.226,1.114,side*.503,.064,0xffefde,S.lamp)
 }
}
for(const side of [-1,1]){
 c.box(side*1.187,1.008,0,.199,.168,.293,0x6c3825,206)
 c.tile(side*1.187,1.093,0,.16,.251,0x1f3b3b,S.paint)
 c.box(side*1.187,1.099,side*-.096,.144,.016,.013,side<0?0x45feca:0xe15838,S.neon)
}
writeProp(386,[c]);writeProp(387,[cowrie()])
for(let i=0;i<2;i++){
 const q=new Batch()
 q.ring([0,0,0],.099,.0078,i?0x02df9b:0xffb134,S.neon,42)
 writeProp(388+i,[q])
}
const accents=[0xff7942,0xffbd27,0xc6fa4d,0x2affe1,0xaa75ff]
for(const [i,color] of [...accents,0x65ffdc,0x343348,0xffeeae].entries()){
 const q=new Batch(),k=i===6?S.matte:S.neon
 deckArch(q,0,0,.077,color,k)
 for(const d of [-1,1])for(const y of [.13,.44,1.27])q.cyl(0,y,.824*d,.081,.056,bronze,S.chrome,16)
 writeProp(390+i,[q])
}
for(const [i,color] of accents.entries()){
 const q=new Batch()
 q.box(0,0,0,.046,.005,.091,color,S.paint)
 writeProp(398+i,[q])
}
