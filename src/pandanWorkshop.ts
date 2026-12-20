import {Batch,S} from './geometry'
import {RNG,sin} from './math'
import {type Works,placeWork} from './estates'
import {garageBays,garageEast,lineAt,scooterStands} from './townPlan'
import {labelUV} from './eastIndex'
import {parkedChair,limePaint} from './rattan'
import {flowerPot,floorMosaic} from './porcelainRow'
import {letters} from './rivoliHall'
import type {StreetBuilder} from './roads'

const red=0xbb3823,cream=0xffe8af,fern=0x0b6755,turmeric=0xffb022
const light=0xffe0ad,mint=0x68ffbc,coal=0x263438,tin=0xb0bcb0
const timber=0x924320,indigo=0x274964

function squares(b:Batch,x:number,y:number,z:number,count:number,layers=2,step=.283){
 for(let i=0;i<count;i++)for(let j=0;j<layers;j++){
  b.panel(x+(i-(count-1)*.5)*step,y+(j-(layers-1)*.5)*step,z,step,step,0,(i+j)%2?coal:cream,S.enamel)
 }
}
function facade(t:Works){
 const {base:b,mid:a,style:m,near:f}=t
 b.box(0,4.253,8.235,44,8.326,16.519,0xe4ca9d,S.brick)
 b.box(0,6.399,-7.98,44,2.364,16.14,0xdcb68b,S.stucco)
 b.box(0,5.379,-9.224,45.12,.303,18.704,0xebc690,S.concrete)
 b.box(0,5.549,-18.491,45.298,.671,.467,red,S.enamel)
 m.box(0,5.817,-18.806,45.327,.123,.194,cream,S.ivory)
 a.box(0,5.334,-18.751,45.43,.096,.112,0xffb941,S.neon)
 // Raised parapet and a folded metal roof, light through the ridge strip.
 for(const i of [-1,1]){
  b.box(0,7.609,i*16.133,44.644,.85,.698,cream,S.stucco)
  b.box(0,7.992,i*16.133,44.76,.252,.882,fern,S.celadon)
  b.box(i*21.83,7.74,0,.735,.573,32.49,cream,S.stucco)
  b.box(i*21.83,8.03,0,.837,.21,32.579,fern,S.celadon)
  b.quad([-21.81,7.848,i*15.987],[21.81,7.848,i*15.987],[21.81,9.53,0],[-21.81,9.53,0],0x547b77,S.shutter,[0,0,18,9])
  a.box(i*22.217,4.649,8.54,.235,1.572,9.044,fern,S.enamel)
  a.place(i*22.35,0,8.54,Math.PI*.5*i,()=>{
   letters(a,'PANDAN',0,4.69,-.042,.904,cream,false,false)
  })
  for(const side of [-1,1]){
   const x=i*21.81,z=side*15.88
   b.box(x,2.693,z,.59,5.277,.757,fern,S.celadon)
   a.cyl(x*1.022,2.756,z,.101,5.23,0x867968,S.railSteel,7)
  }
  for(let j=0;j<3;j++){
   const z=-12.5+j*10.425
   m.box(22.064*i,3.74,z,.144,2.55,7.129,0xf3d5ac,S.ivory)
   m.panel(22.146*i,3.74,z,6.998,2.317,i*Math.PI*.5,0x40534d,S.casement,[0,0,3.6,1])
  }
  // Side shutters and chamfered rolling-door surrounds.
  const x=i*18.588
  b.box(x,2.737,-7.93,6.826,5.287,15.876,0xeacb91,S.stucco)
  m.box(x,2.234,-15.92,5.238,4.152,.16,fern,S.enamel)
  m.panel(x,2.186,-16.018,4.95,4.021,0,0xe2cfad,S.shutter,[0,0,3,3])
  m.panel(x,2.188,-16.024,3.84,1.193,0,0x930000,S.streetSign,labelUV(i>0?18:10))
  for(const s of [-1,1])m.box(x+s*2.55,2.112,-16.064,.12,4.02,.104,tin,S.machined)
  squares(a,x,4.733,-16.062,18)
  const q=i*20.074
  a.box(q,.631,-16.863,2.16,1.056,1.906,fern,S.celadon)
  a.box(q,1.176,-16.863,2.22,.182,1.932,cream,S.sandstone)
  flowerPot(a,q,1.267,-16.86,1.84,new RNG(i+649),red)
 }
 for(const x of garageBays){
  m.box(x,2.713,-15.582,.572,5.15,.64,0xfff1bc,S.stucco)
  for(const y of [1.41,4.626]){
   m.box(x,y,-15.582,.654,.232,.718,red,S.enamel)
   m.box(x,y-.171,-15.582,.656,.074,.713,turmeric,S.enamel)
  }
  a.box(x,.738,-15.582,.717,1.278,.746,fern,S.celadon)
  a.box(x,.65,-15.977,.492,.811,.055,0xeaa83a,S.paint)
  for(let i=0;i<3;i++)f.beam([x-.221,.399+i*.233,-16.013],[x+.221,.632+i*.233,-16.013],.089,coal,S.rubber,.026)
 }
 for(let i=0;i<11;i++){
  const x=(i-5)*3.817
  m.box(x,6.794,-16.13,3.238,1.17,.143,fern,S.enamel)
  a.panel(x,6.832,-16.221,2.957,.968,0,0xbac899,S.grille,[0,0,1.5,.73])
  m.beam([x,5.596,-18.237],[x,7.19,-16.195],.068,coal,S.railSteel)
 }
 // An enamel wing with three stepped fins, flanked by raised chequer bands.
 for(const i of [-1,1]){
  for(let j=0;j<3;j++){
   const x=i*(10.83-j*.51)
   m.box(x,6.173+j*.522,-18.727,11.034-j*1.051,.423,.324,fern,S.enamel)
   a.box(x,6.213+j*.522,-18.901,10.621-j*1.051,.139,.068,mint,S.neon)
  }
  squares(a,i*15.715,5.54,-18.735,43)
 }
 b.box(0,7.383,-18.874,15.81,3.738,.59,fern,S.enamel)
 b.box(0,8.83,-18.779,14.171,1.665,.605,fern,S.enamel)
 b.box(0,9.263,-18.757,11.748,1.589,.566,fern,S.enamel)
 m.box(0,7.791,-19.196,12.334,.265,.109,cream,S.ivory)
 letters(m,'PANDAN',0,8.673,-19.234,1.331,cream,false,true,1.265)
 letters(m,'SIDECARS',0,7.187,-19.26,.695,turmeric,false,true,1.46)
 for(const i of [-1,1]){
  m.box(i*7.452,7.583,-19.226,.12,2.476,.091,cream,S.neon)
  a.box(i*6.943,7.899,-19.233,.12,2.746,.078,mint,S.neon)
  a.box(i*6.46,8.183,-19.234,.12,2.45,.081,mint,S.neon)
 }
 a.panel(0,6.069,-19.183,3.481,.928,0,0xe30000,S.streetSign,labelUV(27))
 for(let k=0;k<12;k++){
  const x=(k-5.5)*3.453
  a.box(x,5.234,-17.43,1.733,.094,.271,coal,S.railSteel)
  f.box(x,5.184,-17.43,1.642,.053,.188,light,S.neon)
 }
}
function workBench(t:Works,x:number,z:number){
 const {mid:a,near:f}=t
 a.box(x,.714,z,8.516,1.096,1.224,red,S.enamel)
 a.box(x,1.318,z,8.638,.124,1.304,tin,S.machined)
 a.box(x,2.643,z+.536,8.59,2.562,.152,0xc39c64,S.teak)
 f.panel(x,2.627,z+.449,8.42,2.49,0,0x766d57,S.grate,[0,0,31,11])
 for(let i=0;i<6;i++){
  const u=x+(i-2.5)*1.386
  f.box(u,.69,z-.636,1.34,.964,.045,coal,S.rubber)
  for(let j=0;j<5;j++){
   f.box(u,.305+j*.186,z-.668,1.318,.158,.035,red,S.enamel)
   f.box(u,.36+j*.186,z-.706,1.272,.032,.029,tin,S.machined)
  }
 }
 const r=new RNG(11485)
 for(let i=0;i<24;i++){
  const u=x+(i-11.5)*.312,y=3.463-.234*(i%3)
  const d=.453+i%8*.129
  if(i<8||i>17){
   f.beam([u,y,z+.342],[u+.027,y-d,z+.342],.049,tin,S.machined)
   f.cyl(u,y+.012,z+.342,.071,.244,i>12?fern:red,S.enamel,7)
  }else{
   f.tube([u,y,z+.35],[u,y,z+.274],.089,tin,S.machined,7)
   f.tube([u,y,z+.237],[u,y,z+.271],.052,coal,S.rubber,7)
   f.beam([u,y,z+.32],[u,y-d,z+.32],.083,tin,S.machined,.061)
   for(const s of [-1,1])f.beam([u,y-d,z+.32],[u+s*.088,y-d-.117,z+.32],.055,tin,S.machined)
  }
 }
 for(let j=0;j<15;j++){
  const u=x+(r.next()-.5)*7.84,v=z-.44+r.next()*.596
  const ink=r.pick([turmeric,red,fern,mint,indigo])
  f.cyl(u,1.528,v,.095,.29,ink,S.enamel,10)
  f.cyl(u,1.651,v,.099,.044,cream,S.ivory,10)
  f.cyl(u,1.708,v,.041,.09,ink,S.enamel,8)
 }
 for(const i of [-1,1]){
  a.box(x+i*2.032,3.97,z+.091,4,.119,.837,fern,S.enamel)
  f.box(x+i*2.032,3.89,z-.226,3.721,.038,.119,light,S.neon)
 }
}
function receipt(t:Works){
 const {mid:a,near:f}=t
 a.box(0,.758,-4.266,6.143,1.229,1.268,fern,S.enamel)
 a.box(0,1.392,-4.266,6.317,.127,1.369,0x86411c,S.teak)
 a.box(0,.232,-4.26,6.201,.143,1.361,turmeric,S.gilt)
 squares(f,0,1.124,-4.901,32,2,.189)
 letters(a,'EAST COAST',0,.64,-4.919,.309,cream,false,true,1.469)
 // Photo books, a roll of film, the old till and a rangefinder camera.
 for(let j=0;j<7;j++)f.box(.796,1.473+j*.036,-4.502,.483,.034,.373,j%3?cream:fern,S.ivory,.093*sin(j*.87))
 f.box(-1.613,1.619,-4.285,.743,.326,.61,tin,S.machined)
 f.box(-1.613,1.86,-4.177,.689,.247,.37,0xfff6d5,S.ivory)
 f.box(-1.613,1.87,-4.368,.37,.118,.026,coal,S.onyx)
 for(let j=0;j<3;j++)f.box(-1.631+.134*(j-1),1.874,-4.385,.061,.061,.022,0x98df94,S.neon)
 for(let j=0;j<4;j++){
  f.cyl(-.219+j*.089,1.507,-4.586,.03,.089,turmeric,S.paint,10)
  f.cyl(-.219+j*.089,1.556,-4.586,.034,.022,coal,S.rubber,10)
 }
 f.box(.276,1.551,-4.412,.301,.187,.137,coal,S.onyx)
 f.box(.276,1.673,-4.412,.306,.06,.147,tin,S.machined)
 f.tube([.276,1.554,-4.526],[.276,1.554,-4.729],.102,coal,S.rubber,15)
 f.tube([.276,1.554,-4.727],[.276,1.554,-4.746],.086,indigo,S.window,15)
 flowerPot(f,2.384,1.471,-4.263,.714,new RNG(38681))
 a.box(0,2.524,-.272,9.217,4.693,.398,0xbb4431,S.enamel)
 a.box(0,3.114,-.473,8.89,2.895,.18,cream,S.enamel)
 letters(a,'PHOTOGRAPHIC',0,3.727,-.593,.549,fern,false,false,1.107)
 letters(a,'CLUB',0,2.69,-.595,.738,red,false,false,1.383)
 for(const i of [-1,1]){
  f.box(i*3.266,2.77,-.619,1.65,.089,.05,red,S.paint)
  f.box(i*3.266,2.61,-.619,1.65,.067,.05,red,S.paint)
  a.box(i*3.849,2.133,-.728,.393,4.143,.42,timber,S.teak)
 }
}
function stand(t:Works,item:typeof scooterStands[number]){
 const {mid:a,near:f}=t,{x,z,lift,angle,color}=item
 if(lift<.2){
  a.cyl(x,.252,z,1.499,.176,fern,S.enamel,23)
  a.cyl(x,.336,z,1.476,.061,cream,S.ivory,23)
  a.cyl(x,.358,z,1.416,.072,fern,S.enamel,23)
  f.cyl(x,.393,z,1.364,.015,tin,S.tread,28)
 }else{
  a.box(x,lift/2+.168,z,2.374,lift-.06,2.942,coal,S.railSteel)
  a.box(x,lift+.144,z,2.482,.096,3.041,red,S.enamel)
  a.tile(x,lift+.198,z,2.306,2.857,0x776657,S.tread)
  for(let i=0;i<8;i++)f.box(x+(i-3.5)*.282,lift+.146,z-1.528,.137,.096,.019,turmeric,S.mark)
  for(const side of [-1,1])f.beam([x+side*1.104,.168,z-1.299],[x-side*1.104,lift+.077,z-1.299],.095,turmeric,S.paint)
 }
 const h=lift<.2?.408:lift+.199
 a.place(x,h,z,angle,()=>parkedChair(color,true,a))
 a.tile(x,h+.003,z,1.532,1.94,0x3f4945,S.shade,angle)
 const v=z-1.287
 f.box(x,h+.14,v,.872,.272,.066,cream,S.ivory)
 f.box(x,h+.138,v-.037,.789,.176,.033,limePaint[color],S.enamel)
 f.box(x,h+.244,v-.036,.763,.023,.026,turmeric,S.gilt)
}
export function pandanWorkshop(t:Works,sc:StreetBuilder){
 const {style:m,mid:a,near:f}=t
 placeWork(t,garageEast,()=>{
  facade(t);receipt(t)
  m.tile(0,.169,-8.041,43.911,16.451,0xb3aba1,S.workfloor,0,[0,0,9,4])
  floorMosaic(a,0,.183,-8.964,8.619,15.287,2,.33)
  for(const i of [-1,1]){
   workBench(t,i*10.064,-.721)
   m.panel(i*15.136,2.572,-8.213,14.832,4.936,-i*Math.PI/2,0xefcca8,S.brick)
   m.box(i*15.003,.874,-8.118,.29,1.392,14.771,fern,S.celadon)
   for(let j=0;j<3;j++){
    const z=-3.951-j*4.425,x=i*10.191
    m.box(x,5.145,z,9.354,.163,.153,fern,S.railSteel)
    a.box(x,4.93,z,3.463,.179,.406,tin,S.machined)
    a.box(x,4.831,z,3.378,.115,.28,light,S.neon)
    for(const s of [-1,1])f.panel(i*14.981,2.863,z+s*.884,1.451,1.812,-i*Math.PI/2,0xb10000,S.streetSign,labelUV([2,10,18][j]))
   }
   m.tile(i*4.388,.188,-9.279,.124,16.548,turmeric,S.mark)
   m.tile(i*15.147,.177,-17.597,8.945,.191,turmeric,S.mark)
   const x=i*9.926
   a.box(x,4.644,-15.783,8.989,.982,.242,fern,S.enamel)
   letters(a,i<0?'SERVICE':'RENTALS',x,4.661,-15.933,.504,cream,false,true,1.229)
   const line=i*5.227
   for(let j=0;j<7;j++){
    a.tile(line,.183,-14.349+j*1.94,.289,1.179,cream,S.mark)
   }
  }
  for(let i=0;i<4;i++){
   const z=-5.76-i*3.08
   m.box(0,5.07,z,10.23,.214,.153,coal,S.railSteel)
   for(const s of [-1,1]){
    const x=3.047*s
    f.cyl(x,4.771,z,.017,.639,0x100d09,0,5)
    f.cyl(x,4.461,z,.186,.247,red,S.enamel,12,.047)
    f.cyl(x,4.314,z,.157,.057,light,S.neon,12)
   }
  }
  for(const q of scooterStands)stand(t,q)
  for(let i=0;i<11;i++){
   const x=(i-5)*2.589
   for(const v of [-1,1]){
    const z=-19.276+v*2.514
    m.tile(x,.173,z,1.723,.099,turmeric,S.mark)
   }
  }
 })
 for(const i of [-1,0,1]){
  sc.glow(lineAt(garageEast,i*12,-15.775),7.563,0xff9647,.928)
  sc.glow(lineAt(garageEast,i*11,-5.314),7.263,0xffdfa6,.964)
  sc.shade(lineAt(garageEast,i*11,-7.493),19,17,.681)
 }
 sc.glow(lineAt(garageEast,0,-19.374),9.417,0x80ffc9,.664)
}
