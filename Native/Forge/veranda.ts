import {Batch,type V} from '../../src/geometry'
import {RNG,TAU,sin,cos} from '../../src/math'
import {F} from '../../src/sg/fabric'
import type {Studio,Monuments} from '../../src/sg/atelier'
import type {Roadbed} from '../../src/sg/roadbed'

type Cut='coffee'|'tea'|'ware'|'fan'|'dragon'|'flowers'|'teaTin'
// Street index, distance along the surveyed polyline, signed offset and
// height. Each pitch was checked against the cooked solid shop piers,
// door approaches, nearby entrances, ladders and pavement triangles.
export const pitches:[number,number,number,number,Cut][]=[
 // Bussorah Street
 [167823,54.7047,-3.08,0.0335,'tea'],
 [167823,65.654,-3.23,0.0313,'tea'],
 [167823,70.2072,-3.23,0.0313,'tea'],
 [167823,74.4612,-3.23,0.0313,'tea'],
 [167823,78.5026,-3.23,0.0313,'tea'],
 [167823,83.2338,-3.08,0.0313,'tea'],
 [167823,68.8203,3.23,0.0313,'tea'],
 // Pagoda Street
 [185793,74.5241,-3.23,0,'fan'],
 [185793,84.5731,-3.23,0,'ware'],
 [185793,95.5974,-3.23,0,'flowers'],
 [185793,101.1589,-3.23,0,'dragon'],
 [185793,106.7107,-3.23,0,'teaTin'],
 [185793,112.3422,-3.23,0,'fan'],
 [185793,141.3956,-3.08,0,'ware'],
 [185793,16.1129,3.23,0,'flowers'],
 [185793,28.7333,3.23,0,'dragon'],
 [185793,34.841,3.23,0,'teaTin'],
 [185793,52.0777,3.23,0,'fan'],
 [185793,63.5013,3.23,0,'ware'],
 [185793,69.2131,3.23,0,'flowers'],
 [185793,74.9249,3.23,0,'dragon'],
 [185793,91.6642,3.23,0,'teaTin'],
 [185793,98.0377,3.23,0,'fan'],
 [185793,104.7107,3.23,0,'ware'],
 // Pagoda Street
 [185771,16.4414,3.08,0,'teaTin'],
 [185771,26.6925,3.08,0,'fan'],
 // Pagoda Street
 [185772,9.612,-3.23,0,'ware'],
 [185772,19.8329,-3.23,0,'dragon'],
 [185772,24.8599,-3.23,0,'fan'],
 [185772,46.2382,-3.23,0,'teaTin'],
 [185772,5.7402,3.23,0,'flowers'],
 [185772,16.8957,3.23,0,'ware'],
 [185772,27.1975,3.23,0,'dragon'],
 [185772,37.3495,3.08,0,'fan'],
 // Smith Street
 [185737,57.5,-3.23,0,'flowers'],
 [185737,63.0071,-3.23,0,'teaTin'],
 [185737,74.0212,-3.23,0,'ware'],
 [185737,79.5846,-3.23,0,'flowers'],
 [185737,85.0851,-3.23,0,'teaTin'],
 [185737,120.3427,-3.23,0,'ware'],
 [185737,125.2738,-3.23,0,'flowers'],
 // Bussorah Street
 [167823,29.6228,-3.01,0.0531,'coffee'],
 [167823,40.0668,-3.01,0.0449,'coffee'],
 [167823,50.8722,-3.01,0.0365,'coffee'],
 [167823,61.702,-3.01,0.0313,'coffee'],
 [167823,5.5165,2.91,0.0684,'coffee'],
 [167823,18.7012,3.01,0.0581,'coffee'],
 [167823,28.2602,3.01,0.0506,'coffee'],
 [167823,48.4582,2.91,0.0349,'coffee'],
 [167823,52.9406,2.91,0.0314,'coffee'],
 [167823,63.6654,3.01,0.0313,'coffee'],
 [167823,74.113,3.01,0.0313,'coffee'],
 [167823,79.4219,3.01,0.0313,'coffee'],
 [167823,84.9108,3.01,0.0313,'coffee'],
]

export const placeTraders=(road:Roadbed)=>pitches.map(([id,at,across,y,cut],index)=>{
 const street=road.a.streets[id]
 if(!street||street.index!==id||street.kind!==6||at>road.length(street))throw Error('Survey mismatch '+id)
 const {x,z,yaw}=road.at(street,at,across)
 const small=cut==='coffee',cafe=cut==='tea'||small
 const depth=small?.42:.619,half=small?.867:cafe?1.047:1.076
 return {x,z,yaw:yaw-Math.sign(across)*Math.PI*.5,street,at,across,y,cut,cafe,half,depth,index}
})
type Pitch=ReturnType<typeof placeTraders>[number]

const brass=0xe9ae68,cream=0xffefd6,ebony=0x261b21,steel=0x3c414a,sea=0x268580,henna=0x993f2f
const jewel=[0x9f2439,0x1e535d,0xbb6b22,0x203f76,0x765034] as const
const flower=[0xffc450,0xff638f,0xffeda5,0xed313d,0xfa7c23]
const rings=(b:Batch,x:number,z:number,h:number,base:number,r:number,c:number)=>{
 b.cyl(x,base+h*.38,z,r*.87,h*.76,c,F.ceramic,13,r)
 b.cyl(x,base+h*.87,z,r,h*.26,c,F.ceramic,13,r*.72)
 b.cyl(x,base+h*.96,z,r*.807,h*.062,brass,F.brass,13)
 b.cyl(x,base+h*1.058,z,r*.738,h*.126,c,F.ceramic,13)
 b.cyl(x,base+h*1.153,z,r*.186,h*.098,brass,F.brass,8)
}
function lamp(b:Batch,x:number,y:number,z:number,tint:number){
 b.cyl(x,y,z,.119,.243,tint,F.lantern,12,.119)
 for(const side of [-1,1]){
  b.cyl(x,y+side*.126,z,.135,.028,brass,F.brass,12)
  b.cyl(x,y+side*.156,z,side<0?.038:.123,.06,ebony,F.steel,12,side<0?.123:.038)
 }
 for(let j=0;j<6;j++){
  const a=TAU*j/6
  b.cyl(x+.121*cos(a),y,z+.121*sin(a),.0058,.257,brass,F.brass,4)
 }
}


function bistro(q:Studio,p:Pitch,r:RNG){
 const {b,sign:d}=q
 const small=p.cut==='coffee'
 const colour=r.pick(jewel),cloth=r.pick([cream,0xf8d798,0xcdf2ed])
 const R=small?.321:.43,offset=small?.648:.797
 b.cyl(0,.032,0,R*.646,.079,steel,F.steel,13,R*.41)
 b.cyl(0,.347,0,.058,.629,ebony,F.steel,8,.043)
 b.cyl(0,.531,0,.061,.11,brass,F.brass,8)
 b.cyl(0,.698,0,.114,.06,steel,F.steel,10,R*.642)
 b.cyl(0,.736,0,R,.041,colour,F.paint,24)
 b.cyl(0,.764,0,R,.015,brass,F.brass,24)
 b.cyl(0,.777,0,R*.964,.014,cloth,F.mosaic,24)
 const occupied=p.index%6!==3
 for(const side of [-1,1]){
  const seat=offset*side
  b.place(seat,0,0,-side*Math.PI*.5,()=>{
   const size=small?.185:.213
   b.cyl(0,.414,0,size,.056,henna,F.wood,12)
   b.cyl(0,.443,0,size,.038,colour,F.woven,14,size*.96)
   for(const x of [-1,1]){
    for(const z of [-1,1]){
     b.beam([x*.154,-.017,z*.138],[x*.113,.4,z*.113],.029,steel,F.steel)
     b.cyl(x*.149,.031,z*.135,.021,.076,brass,F.brass,6)
    }
    b.beam([x*.151,.408,.144],[x*.187,.867,size],.026,brass,F.brass)
   }
   for(let j=-4;j<=4;j++){
    const t=j/4,z=size+.016-.053*t*t
    b.beam([.179*t,.53,z-.021],[.184*t,.86,z],.021,colour,F.woven)
   }
   for(let i=0;i<2;i++)b.box(0,.86-.337*i,size-.013,.387,.03,.046,henna,F.wood)
  })
  if(occupied&&(side<0||r.chance(.7)))q.guest(seat,0,0,-side*Math.PI*.5,970531+p.index*77+side*17,.46)
  const x=side*R*.527
  d.cyl(x,.79,.036,.097,.013,cream,F.ceramic,16)
  d.cyl(x,.847,.036,.045,.108,side>0?0xde7041:0xb65430,F.glass,12,.054)
  d.cyl(x,.899,.036,.055,.003,0x8e471d,F.paint,12)
  d.cyl(x,.905,.036,.056,.009,cream,F.ceramic,12)
  d.cyl(x,.911,.036,.05,.006,0xdda662,F.paint,12)
  d.beam([x+.035,.862,.028],[x+.077,1.015,.047],.007,brass,F.silver)
 }
 // Raised hammered tray, copper kettle and curved spout.
 d.cyl(0,.792,-.129,.109,.019,brass,F.brass,14)
 rings(d,0,-.129,.118,.805,.068,colour)
 d.beam([.052,.852,-.138],[.091,.86,-.181],.024,brass,F.brass)
 d.beam([.091,.86,-.181],[.137,.919,-.182],.018,brass,F.brass)
 d.ring([-.064,.865,-.129],.041,.009,brass,F.brass,10,true)
 if(small){
  d.cyl(0,.848,.246,.049,.129,brass,F.brass,10)
  d.cyl(0,.958,.246,.043,.132,0xffc269,F.bulb,12,.033)
  d.cyl(0,1.028,.246,.044,.013,colour,F.paint,12)
  q.light(0,1.19,.082,3.31,0xffc181,1.617)
  return
 }
 // Pleated, two-tone sunshade with a rolled hem and individual braces.
 b.cyl(0,1.29,.477,.026,2.614,henna,F.wood,9)
 b.cyl(0,.066,.477,.125,.139,steel,F.steel,10)
 b.beam([0,2.354,.48],[0,2.714,0],.034,brass,F.brass)
 const N=12
 const edge=(j:number,t:number):V=>{
  const a=TAU*j/N
  return [1.043*t*cos(a),2.76-.331*t-.062*t*(1-t)-.042*t*Math.abs(sin(j*Math.PI)),.617*t*sin(a)]
 }
 for(let j=0;j<N;j++){
  const paint=j%2?colour:cloth
  b.beam([0,2.719,0],edge(j,.98),.015,brass,F.brass)
  for(let a=j;a<j+1;a+=.5){
   for(let k=0;k<2;k++){
    const t=k*.445+.11,h=t+.445
    b.quad(edge(a,t),edge(a+.5,t),edge(a+.5,h),edge(a,h),paint,F.woven)
   }
   const A=edge(a,1),B=edge(a+.5,1)
   b.quad(A,B,[B[0],B[1]-.101,B[2]],[A[0],A[1]-.101,A[2]],paint,F.cloth)
   b.beam(A,B,.014,brass,F.brass)
  }
 }
 b.cyl(0,2.755,0,.121,.086,colour,F.paint,12,.053)
 b.oval(0,2.827,0,.039,.056,.039,brass,F.brass,8,4)
 d.cyl(0,2.544,0,.011,.313,brass,F.brass,6)
 lamp(d,0,2.194,0,0xffcb86)
 q.light(0,1.963,-.119,4.632,0xffc176,2.17)
}


function fan(b:Batch,x:number,y:number,z:number,r:number,col:number){
 const pt=(n:number,t:number):V=>{
  const a=(n/8-1)*1.273
  return [x+t*r*sin(a),y+t*r*cos(a),z+t*r*(n%2?.046:-.041)+t*.027]
 }
 for(let j=0;j<16;j++){
  if(!(j%2))b.beam([x,y,z-.007],pt(j,1),.006,brass,F.brass)
  const strip=(a:number,d:number,c:number)=>b.quad(pt(j,a),pt(j,d),pt(j+1,d),pt(j+1,a),c,F.silk)
  strip(.34,.863,j%2?col:((col&0xfefefe)>>1)+0x252119)
  strip(.863,.938,cream)
  strip(.938,1,brass)
 }
 b.oval(x,y,z-.018,.021,.021,.012,brass,F.brass,8,3)
}

function posy(b:Batch,x:number,y:number,z:number,c:number,r:RNG){
 const aqua=r.pick([sea,cream,0x383760,0xb25937])
 b.cyl(x,y+.081,z,.055,.158,aqua,F.porcelain,12,.084)
 b.cyl(x,y+.163,z,.089,.014,brass,F.brass,12)
 b.cyl(x,y+.171,z,.08,.005,0x392c20,F.stone,12)
 // Arching straps with a folded midrib rise below the flowering stem.
 for(let j=0;j<6;j++){
  const a=2.4*j+1,radius=r.range(.095,.142),h=r.range(.05,.122)
  const pt=(t:number,v:number):V=>[x+radius*sin(a)*t+v*.03*cos(a),
   y+.16+h*t*(2.94-2.51*t)-.012*Math.abs(v),z+.84*radius*cos(a)*t-.03*v*sin(a)]
  for(const side of [-1,1]){
   b.tri(pt(0,0),pt(.61,0),pt(.61,side),0x275133,F.woven)
   b.tri(pt(.61,side),pt(.61,0),pt(1,0),j%2?0x578e47:0x367046,F.woven)
  }
 }
 for(const side of [-1,1]){
  const h=r.range(.335,.367),root:V=[x+side*.026,y+.17,z],elbow:V=[x+side*.042,y+h-.06,z+.006]
  const end:V=[x+side*.099,y+h,z+.016]
  b.beam(root,elbow,.006,0x719343,F.paint)
  b.beam(elbow,end,.005,0x678432,F.paint)
  b.oval(...end,.014,.017,.013,0xb7c870,F.woven,5,3)
  for(let n=0;n<3;n++){
   const u=x+side*[.029,.081,.107][n],v=y+h-[.063,.015,.102][n],w=z-.035+(n===1?.018:0)
   b.beam(elbow,[u,v,w],.004,0x5b7941,F.paint)
   b.place(u,v,w,side*.414+.36*sin(2.74*n+13*h),()=>{
    const reach=r.range(.038,.053)
    // Three sepals, two wider petals folding forward and a cupped lip.
    for(const [a,broad] of [[0,.31],[2.11,.37],[-2.11,.37],[1.196,.61],[-1.196,.61]]){
     const px=(t:number,k:number):V=>[reach*(sin(a)*t+cos(a)*k*broad),reach*(cos(a)*t-sin(a)*k*broad),
       reach*(t*(t-.589)*.346-.328*Math.abs(k)-(broad>.5?.173:0))]
     for(const dir of [-1,1]){
      b.tri(px(0,0),px(.592,0),px(.571,dir),c,F.woven)
      b.quad(px(.571,dir),px(.592,0),px(1,0),px(.896,dir*.673),c,F.woven)
     }
    }
    b.tri([-.016,.003,-.012],[0,-.024,-.021],[.017,.003,-.012],0xb52157,F.silk)
    b.oval(0,.003,-.016,.0064,.0079,.007,0xffce54,F.paint,5,2)
   })
  }
 }
}

function stock(b:Batch,x:number,y:number,z:number,cut:Cut,j:number,r:RNG){
 const colours=[0x9b2528,0x245a58,0xffae47,0x96c7ba,0xe0766a,0x344885]
 const tint=colours[(j+r.int(3))%6]
 if(cut==='fan'){
  b.box(x,y+.017,z+.022,.178,.038,.109,ebony,F.wood)
  fan(b,x,y+.042,z-.036,.207,tint)
 }else if(cut==='flowers')posy(b,x,y,z,r.pick(flower),r)
 else if(cut==='dragon'){
  const hue=j%4===3?0xe79b54:j%3===1?0xd0711a:0xdf1f10
  b.oval(x,y+.167,z,.154,.142,.154,hue,F.lantern,12,6)
  for(let k of [0,1])b.cyl(x,y+.029+.28*k,z,.083,.034,brass,F.brass,10)
  for(const a of [-.923,0,.923]){
   const h=x+.153*sin(a),t=z-.153*cos(a)
   b.beam([x,y+.291,z-.046],[h,y+.168,t],.005,brass,F.brass)
   b.beam([h,y+.168,t],[x,y+.041,z-.046],.005,brass,F.brass)
  }
  b.cyl(x,y+.364,z,.006,.083,ebony,F.steel,6)
  b.box(x,y+.417,z,.033,.016,.036,brass,F.brass)
  b.oval(x,y+.016,z,.027,.031,.027,brass,F.brass,6,3)
  b.cyl(x,y-.057,z,.023,.113,0xca301a,F.silk,6,.013)
 }else if(cut==='ware'){
  if(j%3)rings(b,x,z,r.range(.202,.286),y,.119,tint)
  else for(let k=0;k<4;k++){
   b.cyl(x,y+.041+k*.036,z,.064,.081,k%2?cream:sea,F.ceramic,14,.133)
   b.cyl(x,y+.081+k*.036,z,.132,.007,brass,F.brass,14)
  }
 }else for(const side of [-1,1]){
  const X=x+.091*side,h=.167+.071*((j+side+2)%3)
  b.cyl(X,y+h*.5,z,.079,h,tint,F.paint,10)
  b.cyl(X,y+h*.48,z,.081,.089,cream,F.woven,10)
  b.box(X,y+h*.49,z-.082,.052,.058,.005,henna,F.paint)
  b.cyl(X,y+h,z,.081,.019,brass,F.brass,10)
 }
}


function kiosk(q:Studio,p:Pitch,r:RNG){
 const {b,sign:d,w}=q
 const {index:i,cut}=p,colour=r.pick(jewel),trim=r.pick([brass,cream,0xddddc4]),canvas=r.pick([0xf5ca7f,cream])
 // Enamel cart body, continuous counter, two raised display tiers.
 b.box(0,.447,-.231,1.892,.714,.604,colour,F.paint)
 b.box(0,.786,-.231,1.98,.071,.688,henna,F.wood)
 b.box(0,.834,-.241,1.939,.032,.658,cream,F.ceramic)
 b.box(0,.153,-.251,1.914,.059,.637,brass,F.brass)
 d.panel(0,.437,-.536,1.761,.438,0,trim,F.mosaic,[0,0,1.751,.432])
 b.box(0,.444,-.548,.984,.361,.024,ebony,F.wood)
 w.name(d,'$ '+(i%3===0?'3.50':i%3===1?'5.00':'7.80'),0,.457,-.563,.724,.188,0,cream)
 for(let side of [-1,1]){
  for(let t of [-1,1]){
   const x=side*.919,z=t<0?-.481:.473
   b.cyl(x,1.179,z,.029,2.391,steel,F.steel,7)
   b.cyl(x,.102,z,.043,.212,brass,F.brass,8)
   b.cyl(x,2.074,z,.048,.217,trim,F.brass,8)
   b.beam([x,1.827,z],[x-side*.31,2.196,z],.022,brass,F.brass)
  }
  b.box(.906*side,2.181,0,.057,.082,1.137,ebony,F.wood)
 }
 for(let j=0;j<5;j++){
  const x=(j-2)*.36
  const raised=cut==='dragon'
  if(raised)b.box(x,1.276,-.278,.364,.032,.031,brass,F.brass)
  const till=j===2&&i%5!==0&&!raised
  if(till){
   b.box(x,.884,-.091,.28,.081,.223,ebony,F.paint)
   d.box(x,.931,-.091,.246,.021,.197,steel,F.silver)
   d.box(x,.946,-.091,.227,.012,.176,0x152938,F.darkGlass)
   d.ring([x,.956,-.091],.056,.006,0x8cffe1,F.led,12)
  }else{
   if(!raised)b.box(x,.953,-.091,.366,.208,.246,colour,F.woven)
   stock(d,x,raised?.874:1.059,raised?-.278:-.091,cut,i+j,r)
  }
  if(!raised)stock(d,x,.854,-.401,cut,i+j+1,r)
 }
 // Back display leaves the merchant in the central opening.
 if(cut==='dragon'){
  b.box(0,1.948,.397,1.815,.039,.051,henna,F.wood)
  for(let j=0;j<4;j++)stock(d,(j-1.5)*.417,1.526,.4,cut,i+j+4,r)
 }else for(const side of [-1,1])for(let k=0;k<3;k++){
  const y=.85+.417*k
  b.box(side*.708,y,.381,.433,.04,.28,henna,F.wood)
  stock(d,side*.708,y+.021,.387,cut,k+i,r)
 }
 // The shop-facing pitch is square to the local tangent of its street.
 const N=10
 for(let j=0;j<N;j++){
  const a=-1.065+2.13*j/N,z=-.602,x=a+2.13/N
  const pigment=j%2?colour:canvas
  for(const side of [-1,1]){
   b.quad([a,2.532,0],[a,2.302,z*side],[x,2.302,z*side],[x,2.532,0],pigment,F.woven)
   b.quad([a,2.302,z*side],[a,2.175,z*side],[x,2.175,z*side],[x,2.302,z*side],pigment,F.woven)
   b.tri([a,2.175,z*side],[(x+a)*.5,2.126,z*side],[x,2.175,z*side],pigment,F.woven)
  }
 }
 const label=cut==='fan'?'牛 车 水':cut==='ware'?'CERAMICS':cut==='dragon'?'瑞丰行':cut==='flowers'?'LOTUS':'同兴茶庄'
 b.box(0,1.983,-.521,1.161,.312,.068,trim,F.brass)
 b.box(0,1.983,-.564,1.109,.271,.03,colour,F.wood)
 w.name(d,label,0,1.986,-.585,label==='CERAMICS'?1.011:.784,.176,0,cream)
 for(const side of [-1,1]){
  d.cyl(side*.744,2.13,-.44,.006,.262,ebony,F.steel,5)
  lamp(d,side*.744,1.871,-.44,side>0?0xffbe75:0xff9336)
 }
 d.box(0,2.16,-.282,1.26,.017,.086,0xffe8c4,F.bulb)
 q.light(0,1.897,-.471,4.956,i%4?0xffbf88:0xffdfbe,2.29)
 if(i%5!==0)q.guest(.053,.002,.348,r.range(-.087,.083),271267+i*41,undefined,'clerk')
}

export function veranda(m:Monuments){
 for(const p of placeTraders(m.r)){
  m.site(p.x,p.z,103,q=>{
   const r=new RNG(Math.round(p.at*1000)+p.index*7013)
   q.place(p.x,p.y,p.z,p.yaw,()=>{
    if(p.cafe)bistro(q,p,r)
    else kiosk(q,p,r)
   })
  })
 }
}
