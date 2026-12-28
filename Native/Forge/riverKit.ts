import './paper'
import {Batch,S} from '../../src/geometry'
import {launchHull} from '../../src/riverBoat'
import {writeProp} from './kitWriter'
import {inlay} from './woodtype'

for(let i=0;i<4;i++){
 const mount=new Batch()
 const gold=0xe2bb76,cream=0xffefd4
 mount.box(0,0,.028,3.605,2.593,.061,0x261e19,S.teak)
 mount.box(0,0,-.006,3.572,2.561,.014,gold,S.gilt)
 mount.box(0,0,-.026,3.543,2.533,.036,cream,206)
 mount.panel(0,.061,-.046,3.226,3.226/1.5,0,0xffffff,223+i,[0,0,1,1])
 inlay(mount,'S O U T H    W I N D      /      S I N G A P O R E    R I V E R',0,-1.134,-.046,.052,0x5f4130,0,true)
 for(const a of [-1,1])for(const b of [-1,1]){
  mount.oval(1.752*a,1.244*b,-.044,.013,.013,.006,0x8b5529,S.gilt,10,5)
 }
 writeProp(437+i,[mount])
 const home=new Batch()
 home.panel(-10.381,1.838,5.367,2.919,1.604,Math.PI/2,0xffffff,227+i,[0,0,1,1])
 writeProp(441+i,[home])
}
class Hull extends Batch{override label(){}}
for(let i=0;i<2;i++){
 const b=new Hull(),parts=new Hull()
 launchHull(b,parts,i)
 for(const side of [-1,1]){
  b.place(0,2.614,side===1?4.522:-4.217,side===1?Math.PI:0,()=>{
   b.box(0,0,.004,2.567,.394,.015,0x1a3035,S.enamel)
   inlay(b,'南 风 号',0,0,-.011,.327,0xffd990,S.neon,true,429)
  })
  b.place(side*1.903,2.55,.163,side*Math.PI*.5,()=>{
   b.box(0,0,.004,2.847,.323,.013,0x183b37,S.enamel)
   inlay(b,'SOUTH WIND',0,0,-.014,.242,0xffe7c3,S.lamp,true,229)
  })
  parts.box(side*1.865,2.745,.089,.041,.03,7.838,i?0xffb335:0x6eefff,13)
 }
 b.place(0,.927,6.249,Math.PI,()=>inlay(b,'SOUTH WIND',0,0,-.01,.267,0xffdda9,S.neon,true))
 console.log(i,writeProp(445+i,[b,parts]))
}
const desk=new Batch()
desk.box(0,0,.532,15,10,.44,0x153a38,206)
for(let i=-40;i<=40;i++)desk.box(i*.154,0,.265,.069,8.4,.105,0x62371e,S.teak)
desk.box(0,0,.155,3.859,2.814,.29,0x221c19,S.teak)
for(const k of [-1,1]){
 desk.box(k*2.135,0,.14,.014,4.271,.032,0xffc97c,S.neon)
 desk.box(k*2.197,0,.14,.022,4.271,.041,0xc29663,S.gilt)
 desk.box(0,k*1.366,.067,3.767,.026,.04,0xd1a161,S.gilt)
}
desk.box(0,0,-5.77,13,8,.28,0x194448,S.matte)
for(const k of [-1,1])desk.box(0,k*3.76,-2.63,15,.24,6.387,0x29262a,S.matte)
writeProp(447,[desk])
// Dedicated strips are tessellated along the wake to preserve the waterline at oblique angles.
const w=new Batch()
for(const k of [-1,1]){
 const v=(f:number,i:number):[number,number,number]=>[k*(1.69+f*3.14+(i-.5)*(.74+f*1.372)),.044+.056*Math.sin(f*32+i)*(1-f),4.72+f*16.43]
 for(let j=0;j<32;j++){
  const a=j/32,b=(j+1)/32
  w.quad(v(a,0),v(a,1),v(b,1),v(b,0),0x84d5e2,199,[0,a,1,b],[0,1,0])
 }
}
writeProp(448,[],[w])
