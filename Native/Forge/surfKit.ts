import {writeProp} from './kitWriter'
import {Batch,S,type V} from '../../src/geometry'
import {allFloats} from '../../src/sg/sportsWater'
import {kickerDeck,regattaPost,streamArrow,routeDiamond} from '../../src/floatCourse'
import {handle,racerHull,bars,kitColors} from '../../src/racer'
let bytes=0
for(let j=0;j<4;j++){
 bytes+=writeProp(130+j,[racerHull(j)])
 const helm=handle(j),[,stripe,accent]=kitColors[j]
 // Laminated instrument pod. The speed display lives on the moving
 // handlebars instead of the HUD, with the same glyphs as the race ID.
 helm.box(0,.023,.06,.184,.081,.021,0x101521,S.rubber)
 helm.box(0,.023,.072,.157,.067,.004,0x051523,S.window)
 for(let i=0;i<23;i++){
  const x=-.071+.00645*i
  helm.box(x,.047,.075,.004,i%5===0?.011:.0067,.002,i<17?accent:stripe,S.led)
 }
 for(const s of [-1,1]){
  for(const x of [.081,.177,.254]){
   const y=x<.1?.041:.036,z=x<.1?.068:x>.21?.129:.067
   helm.tube([s*x,y,z],[s*x,y,z+.007],.0047,0xabbac8,S.chrome,8)
  }
  for(let m=0;m<12;m++){
   const t=m/12,x=s*(.266+.124*t),z=.091+.034*t
   helm.tube([x,.042,z],[x+s*.004,.042,z+.001],.0305,0x21252a,S.rubber,16)
  }
  for(let m=0;m<3;m++){
   const x=s*(.239-.024*m)
   helm.tube([x,.052,.04],[x,.066,.04],.0082,m?0x21232b:accent,S.rubber,12)
  }
  helm.tube([s*.195,.028,.068],[s*.179,.012,.096],.01,0x181924,S.rubber,10)
  helm.tube([s*.179,.012,.096],[s*.118,-.046,.091],.009,0x181924,S.rubber,10)
  helm.tube([s*.118,-.046,.091],[s*.055,-.093,-.046],.008,0x181924,S.rubber,10)
 }
 bytes+=writeProp(134+j,[helm])
}
for(let j=0;j<8;j++)bytes+=writeProp(138+j,[regattaPost(!!(j&2),!!(j&4),j&1?1:-1)])
bytes+=writeProp(146,[kickerDeck(allFloats.find(t=>t.launch>9)!)])
bytes+=writeProp(147,[kickerDeck(allFloats.find(t=>t.launch<=9)!)])
bytes+=writeProp(148,[routeDiamond()])
bytes+=writeProp(149,[streamArrow()])
// The plume is a pair of hollow sheets. V is travel time from the
// nozzle, U interpolates between streaks and an aerated bow wave.
const mist=new Batch()
for(const s of [-1,1])for(let j=0;j<2;j++){
 const point=(u:number,t:number):V=>{
  const y=.12+t*(1-t)*(j?.187:1.55)*u
  return [s*((j?.312:.46)+.082*u+t*(j?.679+u*2.72:.477+u*1.601)),y+.054*Math.sin(8*u+2*t),
   (j?.956:-.633)+t*(j?15:4.997)]
 }
 for(let i=0;i<15;i++)for(let k=0;k<8;k++){
  const a=k/8,b=(k+1)/8,c=i/15,d=(i+1)/15
  mist.quad(point(a,c),point(b,c),point(b,d),point(a,d),j?0x6cbbb7:0xdbfaf4,S.paint,[a,c,b,d])
 }
}
bytes+=writeProp(150,[],[mist],199)
const jet=new Batch()
for(let j=0;j<183;j++){
 const t=j/183,p=.5+.5*Math.sin(j*77.03),s=j%2?1:-1
 const scale=.0034+.0094*p
 jet.oval(s*(.474+t*(.77+1.4*p)),.169+t*(1-t)*(1.03+2.49*p),-.62+t*4.691,scale*.79,scale,scale*1.364,0xc1ebec,S.paint,4,3)
}
bytes+=writeProp(151,[jet])
for(const [i,glyph] of bars.entries()){
 const b=new Batch()
 for(const c of glyph){
  const k='abcdefg'.indexOf(c),x=[0,.279,.279,0,-.279,-.279,0][k],y=[.49,.25,-.25,-.49,-.25,.25,0][k]
  b.box((x+.137*y)*.034,y*.034,0,x?.0042:.019,x?.016:.0039,.0017,0xbbffe3,S.neon)
 }
 bytes+=writeProp(157+i,[b])
}
console.log('Hydroplanes and regatta equipment / '+bytes)
