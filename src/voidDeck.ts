import {Batch,S,V} from './geometry'
import {at,cos,sin,TAU,RNG} from './math'
import {markUV,numberUV,clubUV} from './marks'
import {rainTree,shrub} from './greenery'
import {deckX,deckRise,slideY,slideZ} from './playground'
import {clubId,serviceBox,neighbourTables,commonCourt,dragon,linkColumns,linkSpan,underTrees} from './residents'
import type {Block,Building} from './world'
import type {LightingMap,StreetBuilder} from './roads'

const steel=0x1e3745,slate=0x395b6a,trim=0x96a1a1,ivory=0xfff6ce,blue=0x23bff8
const orange=0xfa4918,gold=0xffb81f,ruby=0xbc2c24,sea=0x058d8d,paper=0xfbede2
const cream=0xf4e6bd,cement=0xb9aa9e,jade=0x65caae,ceramic=S.mosaic

function cabinet(b:Batch){
 b.box(0,.39,0,.635,.747,.527,steel)
 b.box(0,1.31,0,1.097,1.405,.632,slate)
 b.box(0,.124,0,.885,.258,.696,0x44576a)
 b.box(0,2.054,0,1.149,.109,.689,trim,S.chrome)
 for(const s of [-1,1]){
  b.box(0,1.257,s*.337,.983,1.261,.061,0x1461a5,S.paint)
  b.box(0,1.83,s*.391,.826,.059,.037,blue,S.neon)
  b.box(s*.309,1.234,s*.393,.063,.297,.055,trim,S.chrome)
  for(let i=0;i<4;i++)b.box(-s*.19,.84+i*.065,s*.379,.294,.023,.016,steel)
  b.box(-s*.104,1.45,s*.392,.33,.184,.024,ivory)
  b.box(-s*.127,1.494,s*.412,.168,.026,.012,0xb8210a)
  b.box(-s*.104,1.43,s*.412,.217,.015,.012,steel)
  b.tube([s*.226,.62,0],[s*.226,.18,0],.059,0x4b5657,S.rubber,8)
 }
}

// A four stool concrete chess set. Glazed tops, scalloped pedestal,
// xiangqi board incised into the concrete, and two mugs of kopi.
function stoneSet(b:Batch,id:number,club:number){
 const color=[ruby,sea,0x3c69a1,0xe27732][id%4]
 b.cyl(0,.506,0,.235,.664,cement,S.sandstone,9,.16)
 b.cyl(0,.832,0,.608,.111,paper,0,12)
 b.cyl(0,.914,0,.617,.073,color,ceramic,12)
 b.tile(0,.954,0,.758,.826,0xf4cf8b)
 for(let i=-4;i<=4;i++){
  b.tile(.079*i,.956,0,.006,.719,0x483833)
  if(i!==-4&&i!==4)b.tile(.079*i,.958,0,.009,.071,0xf4cf8b)
 }
 for(let i=-4.5;i<=4.5;i++)b.tile(0,.957,.079*i,.642,.006,0x483833)
 for(const s of [-1,1]){
  for(const k of [-1,1])b.tile(0,.961,.2765*s,.006,.225,0x483833,k*TAU/8)
  const x=s*.498
  b.cyl(x,1.009,0,.042,.116,ivory,0,8,.053)
  b.cyl(x,1.072,0,.046,.008,0x622f10,0,8)
  for(let j=0;j<7;j++){
   const x=.079*(j-3),z=s*.079*(.5+((j+id+s+16)*7%5))
   b.cyl(x,.971,z,.033,.025,cream,0,8)
   b.tile(x,.984,z,.029,.027,s>0?ruby:steel,S.strip,.561*j)
  }
 }
 if(club>=0){
  // Lacquered clock and a wooden tray for pieces waiting to be put back.
  b.box(.481,1.031,-.172,.098,.146,.23,0x8b3d1f,S.teak)
  for(const s of [-1,1]){
   b.cyl(.481,1.116,-.172+s*.058,.023,s<0?.033:.019,steel,0,8)
   b.panel(.481+s*.051,1.027,-.172,.194,.084,s*Math.PI*.5,paper,S.print,clubUV(3))
  }
  b.box(-.493,.982,.162,.116,.064,.202,0x964e2f,S.teak)
  b.box(-.493,1.014,.162,.101,.014,.188,0x4e3026)
  for(let j=0;j<2;j++){
   b.cyl(-.497,1.05,.122+j*.08,.033,.055,cream,0,12)
   b.tile(-.497,1.079,.122+j*.08,.04,.04,j?ruby:steel,S.strip)
  }
  // Sign at the ceiling keeps the full floor area available for players.
  const c=[ruby,sea,0x2e5571][club]
  const back=club===1?-1.466:1.466
  for(const s of [-1,1]){
   b.cyl(s*.781,3.548,back,.027,.685,steel,0,6)
   b.panel(0,2.911,back+s*.066,1.864,.836,s<0?0:Math.PI,ivory,S.print,clubUV(club))
  }
  b.box(0,2.911,back,1.943,.927,.117,c)
  b.box(0,2.431,back,1.927,.05,.117,gold)
 }
 for(let i=0;i<4;i++){
  const x=.978*cos(TAU*i/4),z=.978*sin(TAU*i/4)
  b.cyl(x,.379,z,.131,.443,cement,0,8,.116)
  b.cyl(x,.557,z,.213,.107,color,ceramic,9)
 }
}
function post(b:Batch,u:number){
 // Twin-sided letter boxes, recycling slot and paper notices
 b.box(0,.256,0,4.179,.24,.923,cement)
 b.box(0,1.276,0,4.054,1.824,.764,slate)
 b.box(0,2.232,0,4.179,.128,.883,steel)
 for(const yaw of [0,Math.PI])b.place(0,0,0,yaw,()=>{
  b.panel(-1.333,1.44,-.403,1.035,.542,0,paper,S.print,markUV(43))
  b.panel(-1.33,1.936,-.403,.76,.404,0,paper,S.print,numberUV(u))
  b.box(-1.33,.916,-.404,.816,.126,.047,steel)
  for(let i=0;i<6;i++)for(let j=0;j<4;j++){
   const x=.698+(i-2.5)*.416,y=1.291+(j-1.5)*.427
   b.panel(x,y,-.406,.399,.407,0,(i+j+u)%8===2?0xcaad80:trim,S.matte)
   b.panel(x,y+.078,-.411,.311,.044,0,steel,S.matte)
   b.panel(x+.122,y-.103,-.413,.033,.046,0,steel,S.matte)
  }
 })
}
export function voidDeck(m:Batch,b:Batch,sc:LightingMap,p:Building,tint:number){
 if(p.z> -635)return
 const {x,z,w}=p,u=p.unit!
 if(u===4)b.place(serviceBox.x,.14,serviceBox.z,0,()=>cabinet(b))
 b.place(x-21.25,0,z,0,()=>post(b,u))
 sc.shade(at(x-21.25,z),6.373,2.6,.87)
 for(const [i,v] of neighbourTables(p).entries()){
  b.place(v.x,0,v.z,v.yaw,()=>stoneSet(b,v.seed,clubId(p,i)))
  sc.shade(v,3.53,3.65,.847)
  sc.glow(v,4.313,0xffdea2,.57)
 }
 // Drain and coloured skirting; tiled porch and wayfinding strip
 m.tile(x,.179,z,w+.218,24.15,0xc5bda6,S.terrazzo)
 for(const s of [-1,1]){
  m.tile(x,.182,z+s*10.55,w,.141,tint)
  m.tile(x,.185,z+s*10.796,w,.288,tint)
  m.box(x,3.667,z+s*5.832,w-.034,.348,.422,0xddd1b9,S.sandstone)
  b.box(x,3.725,z+s*5.469,w-.076,.089,.124,0xc06240)
  b.box(x,3.604,z+s*5.491,w-.06,.089,.121,0x88999b)
  b.box(x,3.48,z+s*11.3,w-.03,.198,.623,tint)
  b.panel(x+.886*s,3.479,z+s*11.665,2.164,.56,s>0?Math.PI:0,paper,S.print,markUV(43))
  for(const i of [-1,1]){
   const x0=x+i*(w*.5-.724)
   b.cyl(x0,1.967,z+s*10.729,.077,3.513,0xbcb89f,S.matte,6)
   for(const y of [1.559,2.841])b.cyl(x0,y,z+s*10.729,.101,.097,steel,0,7)
  }
  // Community noticeboard has a painted reverse face, also visible
  // when approaching the block from under the void deck.
  b.panel(x+3.57,1.596,z+s*8.937,3.22,.903,s>0?0:Math.PI,ivory,S.print,markUV(40))
  b.box(x+3.57,2.737,z+s*9.03,3.48,.132,.264,tint)
 }
 // Hopscotch
 b.place(x-9.64,.184,z,0,()=>{
  for(let i=0;i<7;i++)for(const dx of i%3===2?[-.353,.353]:[0]){
   const zz=(i-3)*.745
   b.tile(dx,0,zz,.692,.72,ivory)
   b.tile(dx,.0018,zz,.642,.68,[tint,sea,0xdc6633][i%3])
   b.tile(dx,.0036,zz,.189,.191,ivory,S.strip,TAU/8)
  }
 })
}

const rainbow=[ruby,orange,0xff7724,gold,0xb4cf24,0x15a686,0x00aec9,0x2964ac,0x854683]
export function dragonSlide(b:Batch,n:Batch,label=true){
 const {x,z}=dragon
 b.place(x,.202,z,0,()=>{
  // Sand tray edged in rubber and inset in the red track.
  b.tile(0,0,-1.23,23.52,16.42,sea)
  b.tile(0,.008,-1.23,22.74,15.65,0xffc967,S.sandstone)
  b.tile(0,.015,-1.23,21.97,14.89,0xffdf96,S.sand)
  for(const side of [-1,1]){
   b.cyl(10.03+side*.487,.622,2.078,.039,1.281,sea,0,6)
   if(label)b.panel(10.03,1.225,2.078+side*.043,1.34,.668,side<0?0:Math.PI,paper,S.print,clubUV(4))
  }
  b.box(10.03,1.225,2.078,1.404,.713,.074,sea)
  // Wave tunnel. The height of every hoop follows the tread below it.
  for(let j=0;j<26;j++){
   const x=deckX(j),y=deckRise(x)
   const c=rainbow[Math.floor(j/3)]
   b.box(x,y,0,.49,.126,1.423,cream)
   for(const s of [-1,1]){
    if(s>0||j<=22)b.box(x,y-.03,s*.741,.49,.273,.061,c)
    if(j%6===0)b.cyl(x,y*.5,s*.51,.147,y-.027,slate,S.paint,7)
   }
   if(j<=22&&(j%2===0||j<8)){
    const ring=(a:number):V=>[x,y+.967+.814*sin(a),.824*cos(a)]
    for(let i=0;i<13;i++)b.tube(ring(TAU*i/26),ring(TAU*(i+1)/26),.071,c,S.paint,6,.071,false)
    for(const s of [-1,1])b.cyl(x,y+.473,s*.824,.071,1.073,c,S.paint,6)
   }
  }
  for(let j=0;j<8;j++){
   const x=7.402+j*.331,h=(8-j)*.198
   b.box(x,h*.5,0,.35,h,1.603,orange,ceramic)
   b.box(x,h,0,.373,.075,1.641,ivory)
  }
  for(const s of [-1,1]){
   b.beam([7.31,1.24,s*.851],[9.828,.167,s*.851],.097,orange,0,.248)
   b.tube([7.314,2.43,s*.824],[9.758,.926,s*.824],.065,ruby,S.paint)
   for(let j=0;j<4;j++)b.cyl(7.341+.69*j,1.83-.413*j,s*.824,.044,1.227,ruby,S.paint,6)
  }
  // A level side landing turns around the cheek. The last arch ends a
  // metre before the bend, so both the feet and the shoulders can pass.
  b.box(-4.373,2.547,-1.559,1.62,.13,1.731,cream)
  b.box(-6.478,2.547,-1.593,2.628,.13,1.678,orange,ceramic)
  b.box(-4.878,2.547,-2.487,2.554,.13,.33,cream)
  for(const [x,z] of [[-3.58,-.8],[-3.58,-2.68],[-4.72,-2.68],[-6.08,-2.68]]){
   b.cyl(x,3.143,z,.052,1.128,ruby,0,7)
   b.oval(x,3.743,z,.114,.11,.114,gold,S.paint,8,5)
  }
  b.box(-4.837,2.415,-2.677,2.637,.361,.119,orange,ceramic)
  for(const y of [2.829,3.25,3.661]){
   b.tube([-3.58,y,-.804],[-3.58,y,-2.682],.053,ruby,S.paint)
   b.tube([-3.58,y,-2.682],[-6.08,y,-2.682],.053,ruby,S.paint)
  }
  b.cyl(-4.771,1.315,-1.981,.155,2.475,slate,S.paint,9)
  b.place(-6.72,0,0,0,()=>{
   // Sculpted snout and cheeks with stepped glazed tile borders
   const a=orange
   b.box(-.18,1.248,0,2.68,2.45,2.268,a,ceramic)
   b.box(.321,2.58,0,2.35,.652,2.123,a,ceramic)
   b.box(.537,3.21,0,2.065,1.297,1.692,a,ceramic)
   b.box(-.706,3.013,0,1.049,1.147,1.827,a,ceramic)
   b.box(-1.389,2.969,0,.601,.693,1.72,a,ceramic)
   b.box(-1.81,3.053,0,.726,.567,1.584,a,ceramic)
   b.box(-1.91,3.29,0,.616,.48,1.653,gold,ceramic)
   b.box(-1.184,2.518,0,1.548,.27,1.529,ruby,ceramic)
   b.box(-1.256,2.283,0,1.684,.225,1.887,ivory,ceramic)
   b.box(-1.288,2.108,0,1.605,.238,1.942,a,ceramic)
   for(let i=0;i<5;i++){
    const x=-1.03+i*.591,y=3.453+i*.074
    b.beam([x,y,0],[x+.393,y+.621,0],.691,ruby,ceramic,.424)
    b.beam([x+.393,y+.621,0],[x+.654,y-.088,0],.677,ruby,ceramic,.378)
   }
   for(const s of [-1,1]){
    b.tube([.39,3.729,.439*s],[.866,4.411,.629*s],.143,gold,ceramic,9,.103)
    b.tube([.866,4.411,.629*s],[1.493,4.689,.696*s],.114,gold,ceramic,9,.041)
    b.tube([.745,4.262,.593*s],[.63,4.691,.666*s],.109,gold,ceramic,9,.045)
    b.oval(-1.963,3.406,.814*s,.131,.079,.037,steel,0,9,5)
    const eye=(x:number,y:number,w:number,r:number,c:number)=>b.tube([x,y,s*.765],[x,y,s*w],r,c,ceramic,24)
    eye(-.194,3.302,.954,.53,ruby)
    eye(-.194,3.302,.971,.422,paper)
    eye(-.282,3.326,.988,.229,steel)
    eye(-.352,3.414,1.003,.068,ivory)
    b.beam([-.746,3.741,1.02*s],[.488,3.911,1.02*s],.134,gold,ceramic,.156)
    b.tube([.987,3.172,s*.841],[s>0?1.521:1.179,3.99,s*(s>0?1.616:1.147)],.31,orange,ceramic,6,.041)
    b.tube([-1.745,2.794,s*.644],[-1.811,2.452,s*.636],.112,paper,0,8,.02)
    if(s>0){
     for(const k of [0,1,2]){
      b.ring([-.222,1.076,1.151+k*.002],.294+.182*k,.119,[paper,sea,gold][k],ceramic,18,true)
     }
     for(let i=0;i<6;i++)b.box(.44,1.32+.208*i,1.199,.96,.054,.103,slate,S.chrome)
    }
   }
   const slide=(t:number):V=>[-.26,slideY(t),slideZ(t)]
   for(let i=0;i<14;i++){
    const a=slide(i/14),q=slide((i+1)/14)
    b.beam(a,q,1.303,0xdadae8,S.railSteel,.188)
    for(const s of [-1,1]){
     const shift=(t:V):V=>[t[0]+.744*s,t[1]+.114,t[2]]
     b.beam(shift(a),shift(q),.182,orange,ceramic,.463)
     b.tube(shift(a),shift(q),.046,gold,0,6,.046,false)
    }
    if(i%4===1)b.box(a[0],a[1]*.5-.033,a[2],1.241,a[1]-.063,.292,cement,S.sandstone)
   }
  })
 })
 n.place(x,.24,z,0,()=>{
  for(const [x,z] of [[.55,-4.7],[-3.06,3.76],[7,3.52]]){
   n.cyl(x,.149,z,.138,.297,ruby,0,9,.194)
   n.cyl(x,.296,z,.209,.053,gold,0,9)
   n.cyl(x,.324,z,.167,.014,0xc58c46,0,9)
   n.ring([x,.322,z],.191,.026,gold,0,13,true,0,Math.PI)
  }
 })
}

function linkway(m:Batch,b:Batch,x:number,z:number,sc:StreetBuilder){
 const l=linkSpan
 m.box(x,3.202,z,4.646,.186,l,cream)
 m.tile(x,.181,z,4.685,l,0xd4c5ad,S.terrazzo)
 for(const s of [-1,1]){
  const dx=x+s*1.781
  m.beam([x,3.641,z],[x+s*2.378,3.314,z],l,0x278b92,S.paint,.124)
  m.box(x+s*2.282,3.246,z,.168,.264,l+.163,sea)
  m.box(x+s*1.783,3.051,z,.198,.156,l,jade)
  m.tile(dx,.196,z,.114,l,sea)
  for(const i of linkColumns){
   m.box(dx,1.668,z+i,.19,3.123,.19,sea)
   b.box(dx,.552,z+i,.329,.852,.329,ivory)
   for(const t of [-1,1])b.beam([dx,2.465,z+i],[dx,3.09,z+i+.59*t],.126,sea)
   b.beam([dx,2.403,z+i],[dx-.736*s,3.132,z+i],.126,sea)
  }
 }
 m.box(x,3.692,z,.27,.143,l,paper)
 for(const i of linkColumns){
  b.box(x,3.015,z+i,2.071,.105,.18,slate)
  b.box(x,2.942,z+i,1.968,.044,.125,ivory,S.lamp)
  b.box(x,3.024,z+i+.731,4.22,.195,.179,sea)
  sc.glow(at(x,z+i),7,0xffd194,.89)
  sc.shade(at(x,z+i),5.22,13,.889)
 }
 b.tile(x,.192,z,.51,l,0xd8992b,S.tactile)
}

function planter(m:Batch,b:Batch,x:number,z:number,r:RNG,sc:StreetBuilder,trunk:Batch,crown:Batch,trees:Batch){
 m.box(x,.375,z,9.125,.479,8.12,ivory)
 m.tile(x,.621,z,8.903,7.883,0x407135,S.grass)
 sc.shade(at(x,z),19.6,17,.913)
 rainTree(trunk,trees,x,z,r.range(6.67,10.726),r)
 for(const i of [-1,1]){
  const dx=x+i*4.45
  m.box(dx,.647,z,.457,.122,8.262,0x8f4b22,S.teak)
  m.box(x,.647,z+i*4.046,8.959,.109,.42,0x8f4b22,S.teak)
  const yaw=i>0?TAU/4:-TAU/4
  sc.placeBench?.({x:dx,z:z+1.193,yaw,seed:r.int(1e6)+1046,cover:false})
  for(let j=-3;j<=3;j++){
   shrub(crown,dx-i*r.range(.91,1.33),z+j,r,j%3?7:6,r.range(.919,1.751),.626)
   if(j%2)b.box(x+j*1.28,.365,z+i*4.06,.198,.365,.059,cement,S.sandstone)
  }
 }
}
function lightPole(m:Batch,x:number,z:number,sc:StreetBuilder,strength=.82){
 m.cyl(x,2.27,z,.092,4.254,slate,S.matte,6,.061)
 m.cyl(x,.623,z,.166,.914,steel,0,8)
 m.cyl(x,4.359,z,.102,.399,slate,0,8,.297)
 m.cyl(x,4.57,z,.434,.095,paper,S.lamp,9,.298)
 m.cyl(x,4.696,z,.622,.185,sea,0,9,.132)
 sc.glow(at(x,z),11.4,0xffca88,strength)
}
function gym(b:Batch,x:number,z:number){
 b.place(x,.191,z,0,()=>{
  b.tile(0,0,0,10,8.3,0xb75840)
  b.tile(0,.006,0,9.557,7.879,0x5e8883)
  for(const s of [-1,0,1]){
   const x=s*1.983
   b.cyl(x,.856,0,.083,1.774,steel,S.paint,9)
   b.cyl(x,1.713,0,.146,.126,gold,0,8)
   b.box(x,.487,0,.186,.88,.174,orange)
   for(const t of [-1,1]){
    const z=t*.477
    b.tube([x,1.415,0],[x,1.402,z],.054,orange,S.paint,7)
    if(s<0)b.ring([x,1.388,z],.427,.042,gold,S.paint,18,true)
    else{
     b.tube([x-.412,1.395,z],[x+.412,1.395,z],.051,gold,S.paint,7)
     b.cyl(x,.133,z,.319,.279,slate,0,10)
     b.cyl(x,.286,z,.443,.083,orange,0,14)
    }
   }
  }
 })
}
export function courtyards(block:Block,m:Batch,b:Batch,sc:StreetBuilder,trunk:Batch,crown:Batch,trees:Batch){
 const c=commonCourt(block)
 if(!c)return
 const {link,garden,west,dragonPark}=c,r=new RNG(block.seed+3237)
 const {x,z}=block
 for(const s of [-1,1]){
  const q=x+s*block.w*.28
  const x0=q-4.76
  b.tile(x0,.175,z,5.917,block.d,0xc7b399,S.terrazzo)
  for(const t of [-1,1]){
   b.tile(x0+2.91*t,.177,z,.164,block.d,0xb85536)
   m.tile(q,.171,z+t*18.364,block.w*.425,18.457,0x74955e,S.grass)
   b.tile(x0+5.057,.178,z+t*17.854,4.127,20.124,0xe5c797,S.concrete)
  }
  b.tile(x0,.184,z,1.021,block.d,0xae8552,S.cobbles)
 }
 linkway(m,b,link,z,sc)
 // Cross-street access to the gym & court
 m.tile(x,.174,z,block.w,6.427,0xbfb09c,S.concrete)
 m.tile(x,.179,z-2.736,block.w,.186,paper)
 m.tile(x,.179,z+2.736,block.w,.186,paper)
 for(const x of [garden,west]){
  for(const i of dragonPark&&x===west?[16.8]:[-15.7,15.7]){
   planter(m,b,x,z+i,r,sc,trunk,crown,trees)
  }
 }
 for(const s of [-1,1]){
  const dx=x-18.81,dz=z+s*14.271
  gym(b,dx,dz)
  sc.shade(at(dx,dz),6.09,1.67,.717)
  lightPole(m,dx-4.482,dz+s*3.718,sc)
  lightPole(m,garden-8.381,dz,sc)
 }
 if(dragonPark){
  dragonSlide(m,b)
  sc.glow(dragon,14.67,0xffbd84,.239)
  sc.shade(dragon,18.1,4.1,.932)
  sc.shade(at(dragon.x-6.72,dragon.z-2.53),5.1,8.67,.891)
  for(const [i,q] of underTrees.entries()){
   const {x,z}=q
   m.box(x,.37,z,5.53,.399,2.29,ivory)
   m.tile(x,.574,z,5.303,2.06,0x695f34,S.grass)
   rainTree(trunk,trees,x,z,8.127+i*.871,r)
   sc.shade(q,15.471,13.96,.94)
   for(let j=0;j<23;j++){
    const k=j%9
    shrub(crown,x+r.range(-2.55,2.55),z+r.range(-.93,.92),r,k<3?6:k<7?7:5,r.range(.7,1.39),.567)
   }
   const side=i<2?-1:1
   b.box(x,.627,z+side*1.062,5.517,.111,.488,0xe38d38,S.teak)
   sc.placeBench?.({x,z:z+side*1.131,yaw:i<2?0:Math.PI,seed:i*719+21511,cover:false})
  }
  for(const s of [-1,1]){
   lightPole(m,dragon.x+s*11.52,dragon.z-9.14,sc,.49)
   lightPole(m,dragon.x+s*11.52,dragon.z+6.79,sc,.43)
  }
 }
}
