import {writeProp} from './kitWriter'
import {Batch,S} from '../../src/geometry'
import {TAU} from '../../src/math'
const mint=0x44ffe2,amber=0xffb52d,ivory=0xfff1bc,carbon=0x141c24
function reel(){
 const b=new Batch()
 b.box(0,0,0,.639,.413,.102,carbon)
 b.box(0,.035,0,.576,.249,.123,amber,S.strip)
 b.box(0,-.15,0,.405,.068,.133,0x54616a)
 b.box(0,.031,0,.38,.084,.144,carbon)
 for(const s of [-1,1]){
  b.tube([s*.143,.031,-.079],[s*.143,.031,.079],.058,ivory,S.lamp,9)
  b.tube([s*.143,.031,-.086],[s*.143,.031,.086],.029,carbon,0,8)
 }
 b.ring([0,0,0],.534,.015,amber,S.guide,24,true,.27,TAU-.27)
 b.ring([0,0,0],.603,.014,ivory,S.strip,16,true,1.23,4.131)
 return b
}
function beacon(finish=false){
 const b=new Batch(),hue=finish?amber:mint
 for(const s of [-1,1]){
  b.beam([s*1.424,-.521,0],[s*1.424,1.726,0],.044,hue,S.guide)
  for(let j=0;j<3;j++)b.box(s*1.424,1.798+j*.122,0,.065,.056,.063,ivory,S.strip)
  b.beam([s*1.427,1.72,0],[s*1.166,1.473,0],.045,hue,S.strip)
  b.beam([s*1.398,.074,0],[s*.85,.074,0],.068,hue,S.strip)
  b.beam([s*.117,1.947,0],[0,1.811,0],.049,hue,S.guide)
 }
 if(finish){
  for(let i=0;i<9;i++)for(let j=0;j<2;j++){
   b.box((i-4)*.312,2.633+j*.292,0,.312,.292,.025,(i+j)%2?carbon:ivory,S.strip)
  }
 }
 return b
}
  const b=new Batch()
  b.box(0,-.011,0,.237,.194,.296,carbon)
  for(const s of [-1,1]){
   b.box(s*.123,-.099,0,.039,.284,.275,amber,S.enamel)
   b.beam([s*.138,-.211,0],[s*.231,-.377,-.102],.049,carbon)
  }
  b.tube([-.278,-.364,-.134],[.278,-.364,-.134],.038,amber,S.chrome,8)

const path=new Batch()
for(const s of [-1,1])path.beam([s*.203,0,.115],[0,0,-.089],.048,mint,S.guide)
let bytes=0
for(const [i,obj] of [reel(),beacon(),beacon(true),b,path].entries())bytes+=writeProp(152+i,[obj])
console.log('Ridge equipment / '+bytes)
