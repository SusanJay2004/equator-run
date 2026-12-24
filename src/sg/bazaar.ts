import {Batch,tone,type V} from '../geometry'
import {cos,RNG,sin,TAU} from '../math'
import type {Monuments,Studio} from './atelier'
import {F} from './fabric'
import {Fountains} from './fountains'
import {arc,lathe,pi,sculpt,pipe} from './loft'
import {coconut,garden} from './trees'
import {planter,bench,bollard} from './fixtures'
import {bazaar,bazaarMenus,postcards} from './islandGuide'
import {signs,table} from './venues/foodHall'
import {showDish} from '../counterFood'

const ivory=0xfff1d7,straw=0xffce79,hot=0xff532b,teal=0x55f4dd,ink=0x102027
const bronze=0xbb7335,oak=0x89482d,ceramic=0xdddac1,sea=0x106b73,silver=0xb9c6c5
function mailbox(q:Studio,j:number){
 const {b,w,sign,leaves}=q
 const p=postcards[j],{x,z}=p.point
 const y=q.a.height.y(x,z)
 const c=0xd92722
 q.place(x,y,z,p.spot.yaw!,()=>{
  b.cyl(0,-.111,0,1.141,.362,0x716956,F.slab,32)
  b.cyl(0,.08,0,.917,.042,bronze,F.brass,32)
  b.cyl(0,.11,0,.818,.039,0x372b2a,F.steel,32)
  lathe(b,[0,0,0],[[.099,.521],[.21,.479],[.238,.412],[.372,.376],[1.294,.38],[1.341,.421],[1.627,.423],[1.686,.49],[1.77,.486],[1.786,.381],[1.868,.256],[1.891,.117],[1.903,.001]],32,c,F.paint)
  for(const [h,r,metal] of [[.176,.524,0],[.39,.389,1],[1.287,.394,0],[1.663,.477,1],[1.776,.489,0]]){
   b.cyl(0,h,0,r,.046,metal?bronze:straw,metal?F.brass:F.strip,32)
  }
  b.box(0,1.493,.415,.697,.236,.141,ink,F.steel)
  b.box(0,1.588,.493,.759,.057,.265,bronze,F.brass)
  b.box(0,1.477,.497,.528,.066,.023,teal,F.strip)
  b.box(0,.88,.346,.482,.668,.133,c,F.paint)
  b.box(0,.871,.419,.412,.561,.049,ivory,F.paint)
  for(const s of [-1,1]){
   b.beam([0,.861,.468],[s*.169,1.025,.468],.026,c,F.paint)
   b.beam([0,.936,.469],[s*.162,1.105,.469],.021,bronze,F.brass)
  }
  b.box(0,.664,.459,.391,.132,.031,ink,F.steel)
  w.name(sign,'AIR MAIL',0,.672,.481,.349,.098,pi,ivory)
  b.cyl(-.924,.994,-.22,.056,2.331,bronze,F.brass,9)
  b.box(-.924,2.18,-.218,1.896,.803,.174,ink,F.fascia)
  b.box(-.924,1.79,-.218,1.97,.045,.192,hot,F.strip)
  b.box(-.924,2.601,-.218,1.97,.046,.192,bronze,F.silver)
  for(const s of [-1,1]){
   const u=s>0?pi:0
   w.name(sign,'SENTOSA POST',-.924,2.378,-.218+s*.104,1.683,.198,u,straw)
   w.name(sign,p.name,-.924,2.071,-.218+s*.104,Math.min(1.688,.327*p.name.length),.277,u,ivory)
  }
  const r=new RNG(j+8962)
  if(j!==7){
   b.cyl(1.046,.121,-.308,.362,.811,ink,F.stone,12,.511)
   b.cyl(1.046,.518,-.308,.529,.047,bronze,F.brass,12)
   for(let n=-1;n<=1;n++)garden(leaves,1.046+n*.199,.514,-.308,r.range(.739,1.08),r)
  }
  q.light(-.192,2.089,.587,3.051,straw,1.041)
 })
}
function special(b:Batch,id:number,x:number,y:number,z:number,r:RNG){
 if(id===3||id===6){showDish(b,x,y,z,3,r);return}
 b.place(x,y,z,0,()=>{
  const rice=0xf8e9d1,leaf=0x679c38
  b.cyl(0,.036,0,.17,.06,rice,F.ceramic,14,.221)
  if(id===0){
   b.cyl(0,.125,0,.134,.148,sea,F.ceramic,18,.23)
   b.cyl(0,.205,0,.222,.021,0xe65b23,F.paint,18)
   for(let j=0;j<9;j++){
    const v=j*2.399
    b.oval(.103*cos(v),.229,.103*sin(v),.051,.038,.029,j%3?0xff8b33:leaf,F.woven,7,4)
   }
  }else if(id===1||id===2){
   for(let j=0;j<3;j++)b.box(0,.084+.04*j,0,.24,.043,.221,j===1?0xefd076:0xd69745,F.woven,j*.077)
   b.cyl(.13,.137,-.113,.067,.121,ink,F.ceramic,9,.087)
   b.cyl(.13,.198,-.113,.072,.014,id===1?0xaf5927:0x47261d,F.stone,10)
  }else if(id===4){
   b.cyl(0,.189,0,.106,.289,0xdfe2ab,F.glass,10,.165)
   b.oval(0,.343,0,.149,.09,.138,ivory,F.stone,9,5)
   for(let j=0;j<7;j++)b.oval(.083*cos(j),.406,.083*sin(j),.027,.033,.061,j%3?leaf:oak,F.paint,6,3)
   b.beam([.097,.318,0],[.19,.56,.04],.019,teal)
  }else if(id===5){
   for(let j=-2;j<=2;j++){
    const x=j*.068
    b.box(x,.106,0,.013,.013,.43,bronze,F.wood)
    for(let k=-1;k<=1;k++)b.oval(x,.11,k*.081,.036,.037,.058,r.pick([0xe37c31,0xb86120,0xe99732]),F.woven,7,4)
   }
  }else for(const s of [-1,1]){
   b.oval(.09*s,.123,0,.096,.097,.116,0xc76922,F.woven,11,5)
   for(let j=0;j<7;j++)b.oval(.09*s+r.range(-.051,.051),.209,r.range(-.061,.061),.007,.004,.008,ivory,F.stone,5,3)
  }
 })
}
function traders(q:Studio,seed:RNG){
 const {b,w,sign}=q,photos=new Batch()
 for(const stall of bazaarMenus){
  const {x,z,yaw,hue:c,index:i}=stall
  q.place(x,.143,z,yaw,()=>{
   b.box(0,.947,.585,7.253,3.927,2.631,c,F.flute)
   b.box(0,2.986,.281,7.438,.857,3.471,oak,F.wood)
   b.box(0,2.013,-.771,7.139,1.816,.181,0xeed6b6,F.tiles)
   b.box(0,.4,-2.551,7.048,1.13,.98,oak,F.wood)
   b.box(0,.467,-3.046,6.982,.729,.103,c,F.flute)
   b.box(0,.934,-2.587,7.176,.147,1.207,ceramic,F.stone)
   b.box(0,.81,-3.089,7.008,.05,.094,straw,F.strip)
   b.box(0,.082,-3.095,7.04,.164,.059,bronze,F.brass)
   b.box(0,3.658,-2.445,7.489,1.129,2.756,c,F.paint)
   b.box(0,3.014,-2.463,7.522,.091,2.964,ivory,F.steel)
   b.box(0,2.943,-2.618,6.77,.06,.224,straw,F.strip)
   b.box(0,3.637,-3.811,4.576,1.062,.146,ink,F.fascia)
   w.name(sign,stall.name,0,3.817,-3.912,Math.min(3.974,stall.name.length*.589),.543,0,ivory)
   w.name(sign,stall.english,0,3.313,-3.912,Math.min(4.021,.262*stall.english.length),.277,0,straw)
   b.box(0,4.19,-2.361,7.494,.12,2.911,bronze,F.brass)
   b.box(0,4.222,-3.845,7.451,.044,.074,tone(c,2),F.strip)
   b.box(0,4.287,-1.032,7.476,.152,5.685,ink,F.steel)
   for(let j=0;j<5;j++)b.box(0,4.465,j*.684-1.567,7.116,.142,.612,0x164452,F.solar)
   b.box(0,1.072,-1.15,6.851,.213,.712,silver,F.silver)
   const u=i%4/4,v=i<4?.5:0
   for(const side of [-1,1]){
    b.box(side*3.511,1.571,-1.705,.214,3.177,2.846,0x673c23,F.wood)
    b.box(side*3.526,2.149,-3.129,.247,1.624,.074,silver,F.flute)
    b.box(side*3.516,1.419,-3.191,.21,2.653,.043,tone(c,1.36),F.strip)
    b.box(side*2.897,3.541,-3.866,1.251,1.36,.229,ink,F.steel)
    const [x,y,z]=b.pos([side*2.897,3.565,-4.002])
    photos.panel(x,y,z,1.139,1.14,yaw,0xffffff,0,[u+.003,v+.006,u+.247,v+.494])
    b.box(side*2.626,2.529,-2.553,.038,1.001,.039,ink,F.steel)
    b.cyl(side*2.626,2.199,-2.553,.194,.146,bronze,F.brass,12,.272)
    b.oval(side*2.626,2.121,-2.553,.16,.137,.16,ivory,F.bulb,12,6)
    for(let j=0;j<4;j++){
     const y=1.234+.162*j,x=side*2.32
     b.cyl(x,y,-1.171,.278,.142,i%2?bronze:silver,i%2?F.wood:F.silver,11,.301)
    }
   }
   b.box(1.44,.469,-3.11,1.251,.512,.064,ink,F.steel)
   w.name(sign,'S$ '+stall.price,1.44,.471,-3.161,.873,.34,0,ivory)
   b.box(-1.542,1.272,-2.575,.586,.537,.389,ink,F.steel)
   b.panel(-1.541,1.309,-2.779,.416,.201,0,0x40828c,F.glass)
   b.box(-1.541,1.137,-2.788,.449,.019,.044,teal,F.strip)
   for(let j=0;j<4;j++)special(b,i,.279+j*.543,1.011,-2.757,seed)
   for(let j=0;j<5;j++){
    const x=-1.61+j*.679
    b.beam([x,2.884,-1.134],[x,2.467,-1.136],.033,ink)
    b.tube([x,2.319,-1.082],[x,2.319,-1.212],.18,j%2?bronze:silver,F.silver,8,.212)
   }
   b.cyl(-2.748,1.482,-2.63,.283,.918,seed.pick([0xb87936,0x3a5558,silver]),F.silver,13)
   b.cyl(-2.748,1.945,-2.63,.318,.073,bronze,F.brass,13)
   q.guest(-.716,0,-1.693,.076,53870+i*27,undefined,'clerk')
   q.guest(2.66,.012,-4.413,pi+.121,24775+i*333)
   q.light(-.401,2.615,-3.558,5.87,ivory,1.149)
  })
 }
 signs(q,photos,'sg/taste.webp')
}
function pool(q:Studio){
 const {b}=q,jet=new Fountains()
 const water=0x1a8c99
 b.cyl(0,.413,0,4.416,.886,0xa65834,F.flute,56)
 b.cyl(0,.536,0,4.51,.237,bronze,F.brass,56)
 b.cyl(0,.648,0,4.53,.054,teal,F.strip,56)
 b.cyl(0,.933,0,4.652,.179,ceramic,F.stone,56)
 b.cyl(0,1.008,0,4.116,.06,water,F.aqua,56)
 b.cyl(0,1.111,0,1.207,.182,ink,F.silver,30,.844)
 b.cyl(0,1.683,0,.562,1.14,bronze,F.brass,18,.42)
 b.cyl(0,2.184,0,.931,.106,ivory,F.strip,24)
 const p=(u:number,v:number):V=>{
  const a=u*TAU+pi*.2,r=v*(1.318+1.67*Math.pow(.5+.5*cos(a*5),3.157))
  return [r*cos(a),3.662-.591*r+.12*r*sin(a*5),r*sin(a)]
 }
 sculpt(b,p,140,8,(u,v)=>v>.832?straw:cos(u*TAU*10)>.896?ivory:0xf4752a,F.brass)
 sculpt(b,(u,v)=>{const [x,y,z]=p(u,v);return [x,y-.113,z]},110,4,0xf98e48,F.silver,true)
 pipe(b,t=>p(t,1),145,.064,straw,F.strip,6)
 for(let i=0;i<5;i++){
  const a=TAU*i/5
  const u=arc([0,1.132,0],3.873,a+.448),v=arc([0,.989,0],3.436,a+.272)
  jet.jet(b,u,v,.065,9.639,107)
  jet.jet(b,arc([0,1.22,0],3.96,a+.693),arc([0,1.032,0],3.301,a+1.181),.031,4.387,62)
  const spout=p((i+.5)/5,.963)
  jet.jet(b,spout,arc([0,1.021,0],3.685,a+1.255),.052,2.944,89)
  q.light(spout[0],spout[1]+.33,spout[2],3.251,i%2?0x66ecfc:straw,1.487)
 }
 jet.finish(q)
}
function arcade(q:Studio){
 const {b,w,leaves,sign}=q
 const r=new RNG(590898)
 q.place(bazaar.x,0,bazaar.z,0,()=>{
  b.box(0,-.357,0,35.61,.994,34.03,0xb1987c,F.slab)
  b.box(0,-.156,0,36.51,.462,34.76,0xc7c1a7,F.stone)
  for(const s of [-1,1]){
   for(let j=-3;j<=3;j++){
    if(!j)continue
    const z=Math.sign(j)*[0,7.534,14.112,14.112][Math.abs(j)]
    const x=s*(Math.abs(j)===3?2.507:5.731)
    q.place(x,.142,z,0,()=>table(q,0,0,r,r.chance(.802)))
   }
   for(let j=-2;j<=2;j++){
    const z=j*7.515
    const x=7.537*s
    b.cyl(x,2.597,z,.082,5.217,ink,F.steel,9,.064)
    b.cyl(x,1.106,z,.154,2.045,bronze,F.brass,10)
    b.cyl(x,2.016,z,.172,.243,straw,F.strip,10)
    b.beam([x*.997,4.203,z],[x*1.227,5.282,z],.052,bronze,F.silver)
    b.box(x*1.559,5.212,z,8.696,.115,.106,ink,F.steel)
    if(!j)planter(b,leaves,x,.144,z,pi/2,3.219,r)
   }
   for(let j=0;j<4;j++){
    const z=(j-2)*7.521
    const sheet=(u:number,v:number):V=>[s*(7.551+u*8.221),5.169-.567*sin(pi*v)+.676*sin(pi*u)+.384*v,z+v*7.152]
    sculpt(b,sheet,10,12,j%2?0xfcaa55:0xbbdad8,F.silk,s>0)
    pipe(b,t=>sheet(.04,t),18,.05,j%2?straw:teal,F.strip,6)
    const line=(t:number):V=>[s*7.538,4.706-.617*sin(t*pi),z+7.48*t]
    pipe(b,line,14,.023,ink,F.steel,5)
    for(let k=0;k<5;k++){
     const [x,y,z]=line((k+.5)/5)
     b.oval(x,y-.252,z,.214,.279,.211,[0xfb6c33,0xffb62c,0xec461b,0x1ccaba][(j+k*3)%4],F.lantern,11,7)
     b.cyl(x,y-.542,z,.113,.066,bronze,F.brass,9)
     b.cyl(x,y-.646,z,.041,.141,straw,F.strip,8)
    }
   }
   for(const end of [-1,1]){
    const z=end*16.11
    b.cyl(s*6.468,3,z,.223,6.338,bronze,F.flute,10)
    b.cyl(s*6.468,3,z,.231,4.621,ink,F.steel,10)
    b.cyl(s*6.468,2.91,z,.238,3.966,teal,F.strip,10)
    coconut(leaves,b,[s*10.944,.144,z],r.range(7.763,10.34),r,true)
    planter(b,leaves,s*10.944,.139,z,0,6.924,r)
    q.light(s*6.549,4.24,z,9.474,straw,.902)
   }
   const end=s*16.11
   b.box(0,5.285,end,14.711,1.906,.598,ink,F.fascia)
   b.box(0,6.259,end,14.82,.143,.697,bronze,F.silver)
   b.box(0,6.338,end,14.815,.073,.743,hot,F.strip)
   b.box(0,4.329,end,14.812,.081,.757,straw,F.strip)
   for(const k of [-1,1]){
    w.name(sign,'CENTRAL BEACH BAZAAR',0,5.691,end+k*.322,11.263,.869,k===1?pi:0,ivory)
    w.name(sign,'海 星 街 市',0,4.813,end+k*.332,4.513,.583,k===1?pi:0,straw)
   }
   for(let i=-2;i<=2;i++){
    if(i===0)continue
    const x=i*1.988
    bollard(b,x,.143,end)
    b.ring([x,.154,end],.293,.021,straw,F.strip,11)
   }
   b.box(0,.16,s*7.211,5.197,.047,.036,bronze,F.silver)
   for(let j=0;j<7;j++)b.tile(s*9.257,.154,j*4.149-12.45,.112,2.544,0xffdba2,F.paint)
   bench(b,s*4.631,.157,0,2.231,s*pi/2)
  }
  pool(q)
 })
 traders(q,r)
}

export function islandShops(m:Monuments){
 m.site(bazaar.x,bazaar.z,613,arcade)
 for(const [i,p] of postcards.entries())m.site(p.point.x,p.point.z,319,q=>mailbox(q,i))
}
