import {Batch,S,V,tone} from './geometry'
import {RNG,sin,cos,TAU} from './math'
import {Works,placeWork} from './estates'
import {lineAt,pasar} from './townPlan'
import {marketRows,tablePlaces} from './nightOut'
import {columns,truss,plates,plateArt,plateName} from './nightMenu'
import {mealTable} from './market'
import {letters} from './rivoliHall'
import {paperLantern} from './peonyHouse'
import {labelUV,addressUV} from './eastIndex'
import {flowerPot} from './porcelainRow'
import type {StreetBuilder} from './roads'

const steel=0x204342,jade=0x4d9180,red=0xbd3621,gold=0xfbb744,snow=0xffe5b7
const zinc=0x93a594,black=0x26292d,wood=0x8a4922,amber=0xffaf41,peach=0xff603a
const tray=0xd6cec0,ink=0x262224,white=0xfff2d6
// Independent roof bays admit daylight between the taller upper hall and
// lower flanks. Wrap both ends with open iron lattice and a scalloped edge.
function roof(x:number){
 const s=Math.abs(x)
 return s<22.453?15.44-3.383*s/22.453:10.717-3.378*(s-22.453)/25.94
}
function hall(t:Works){
 const {base:b,style:a,mid,near}=t
 b.tile(0,.166,0,97,83,0xddc7aa,S.terrazzo)
 for(const sign of [-1,1]){
  for(const [x,u,k] of [[0,22.451,0],[22.451,48.5,1]]){
   const start=roof(x+.014),end=roof(u-.014),z=41.798
   const steps=k?10:8
   for(let j=0;j<steps;j++){
    const l=-z+2*z*j/steps,h=-z+2*z*(j+1)/steps
    const top=k?0xa74b37:0x45857a
    b.quad([x*sign,start,l],[u*sign,end,l],[u*sign,end,h],[x*sign,start,h],top,S.tileRoof,[0,l,u-x,h])
    a.quad([x*sign,start-.19,l],[u*sign,end-.19,l],[u*sign,end-.19,h],[x*sign,start-.19,h],j%2?0x925138:0xb5744f,S.stucco)
   }
   for(let j=0;j<7;j++){
    const p=sign*(x+(u-x)*(j+.5)/7)
    mid.box(p,roof(p)-.392,0,.164,.22,83.034,steel)
   }
   a.box(sign*u,end-.131,0,.342,.429,z*2,steel)
   a.box(sign*u,end-.382,0,.154,.061,z*2,0xffd586,S.strip)
  }
  b.box(0,15.463,0,.633,.389,84.037,steel)
  for(const j of [-1,1]){
   const z=j*41.452
   b.beam([0,15.449,z],[22.452*sign,12.046,z],.393,steel,S.enamel,.699)
   b.beam([22.452*sign,10.733,z],[48.53*sign,7.338,z],.385,steel,S.enamel,.651)
   a.beam([0,15.229,z+j*.224],[22.452*sign,11.826,z+j*.224],.113,amber,S.neon)
   a.beam([22.452*sign,10.464,z+j*.224],[48.53*sign,7.05,z+j*.224],.113,amber,S.neon)
   a.box(sign*35.44,8.49,z,26.4,2.791,.285,jade,S.blinds)
  }
  b.tile(sign*8.71,.172,0,.381,82.768,red,S.stucco)
  b.tile(sign*9.169,.172,0,.117,82.81,jade)
  b.tile(sign*21,.172,0,.523,82.437,steel,S.stucco)
  b.tile(sign*27.5,.184,0,9.334,82.511,0xb6896c,S.cobbles)
  mid.box(sign*22.451,10.839,0,.23,.358,83.151,steel)
  mid.box(sign*22.451,11.766,0,.23,.358,83.151,steel)
 }
 for(const v of truss){
  for(const x of columns){
   const y=roof(x)-.277
   b.box(x,y*.5,v,.384,y,.397,steel,S.enamel)
   a.box(x,.97,v,.542,1.598,.571,red,S.brick)
   mid.box(x,1.782,v,.619,.122,.612,snow,S.stucco)
   mid.box(x,6.618,v,.69,.185,.64,zinc,S.enamel)
   near.box(x,2.234,v,.476,.298,.448,0xc89757)
   for(const s of [-1,1]){
    a.beam([x,5.314,v],[x+s*2.442,7.213,v],.189,steel)
    mid.beam([x,5.271,v],[x,7.198,v+2.144*s],.169,steel)
   }
  }
  b.box(0,7.312,v,96.734,.396,.252,steel)
  a.box(0,7.129,v,96.52,.061,.261,0xffdaa1,S.lamp)
  for(const sign of [-1,1]){
   for(let j=0;j<10;j++){
    const x0=j*sign*4.49,x1=(j+1)*sign*4.49
    const y0=roof(x0)-.295,y1=roof(x1)-.295
    a.beam([x0,y0,v],[x1,y1,v],.277,steel)
    mid.beam([x0,j%2?7.351:y0,v],[x1,j%2?y1:7.351,v],.201,steel)
    if(j%2===0)mid.box(x0,(y0+7.3)/2,v,.087,y0-7.1,.114,red)
   }
  }
 }
 for(const j of [-1,1]){
  const z=41.436*j,yaw=j<0?0:Math.PI
  b.box(0,10.42,z,23.739,5.087,.92,red,S.enamel)
  a.box(0,10.432,z+.468*j,22.834,4.72,.23,steel,S.enamel)
  a.panel(0,10.478,z+.593*j,15.998,4.505,yaw,0xa20000,S.streetSign,labelUV(30))
  for(const i of [-1,1]){
   a.box(0,10.42+i*2.49,z+.577*j,23.92,.15,.169,gold,S.neon)
   for(let k=0;k<8;k++)mid.box(i*10.77,8.304+k*.583,z+.661*j,.235,.234,.255,amber,S.lamp)
   paperLantern(t,i*11.128,6.056,z,.926)
  }
 }
}
function showDish(b:Batch,x:number,y:number,z:number,i:number,r:RNG){
 const knife=0x296e42,cream=0xfff9da
 b.cyl(x,y+.023,z,.213,.044,cream,S.enamel,9,.273)
 if(i===0){
  for(let k=0;k<6;k++)b.box(x,y+.064+.039*k,z,.28,.042,.27,[peach,0xffc72d,0x81d86a,0xfeb8d3,0x49cbc9,red][k],S.enamel)
 }else if(i===1){
  for(let k=-1;k<=1;k++){
   b.box(x,y+.084,z+k*.119,.374,.077,.104,knife,S.stucco)
   b.box(x,y+.128,z+k*.119,.314,.029,.084,0xfe6b29,S.enamel)
  }
 }else if(i===2){
  b.cyl(x,y+.218,z,.099,.357,0xcfda68,S.enamel,10,.128)
  b.cyl(x,y+.404,z,.126,.021,cream,S.enamel,10)
  b.beam([x,y+.404,z],[x+.09,y+.574,z],.018,red)
  b.oval(x-.095,y+.432,z,.058,.045,.062,0x5fa231,S.enamel,6,3)
 }else if(i===3){
  b.oval(x,y+.12,z,.15,.134,.157,cream,S.stucco,8,4)
  b.oval(x+.143,y+.133,z-.086,.082,.094,.162,0xc68229,S.enamel,6,3)
  for(const s of [-1,1])b.cyl(x-.138,y+.128,z+s*.087,.077,.054,s>0?red:0x76b342,S.enamel,7)
 }else if(i===4){
  for(let k=0;k<5;k++){
   const u=x+.131*sin(TAU*k/5),v=z+.131*cos(TAU*k/5)
   b.cyl(u,y+.104,v,.051,.109,cream,S.enamel,7,.079)
   b.cyl(u,y+.161,v,.053,.017,r.pick([0xb17533,0x8c4723]),S.stucco,6)
  }
 }else{
  b.oval(x,y+.132,z,.149,.113,.137,0xe74622,S.enamel,7,4)
  for(const s of [-1,1]){
   b.oval(x+.169*s,y+.132,z-.082,.079,.062,.108,0xed5621,S.enamel,6,3)
   for(let k=0;k<3;k++)b.beam([x+s*.082,y+.154,z+.044*k],[x+s*.236,y+.076,z+.061*k],.032,0xd13311)
  }
 }
}
function hawker(t:Works,dish:number,i:number,r:RNG){
 const {base:b,style:a,mid,near}=t
 const ink=plates[dish][3],width=7.633
 b.box(0,2.041,.779,width,3.845,2.951,ink,S.stucco)
 b.box(0,3.683,-1.483,width,1.501,2.292,ink,S.stucco)
 b.box(0,4.396,-.24,width+.226,.139,5.569,steel,S.enamel)
 a.box(0,4.416,-2.989,width+.279,.117,.159,gold,S.gilt)
 a.box(0,2.892,-2.683,width+.039,.166,.296,snow,S.stucco)
 mid.box(0,2.771,-2.334,6.826,.079,.203,0xffecca,S.lamp)
 for(const s of [-1,1]){
  b.box(3.648*s,1.474,-1.922,.235,2.853,1.821,snow,S.stucco)
  mid.box(3.643*s,2.114,-2.749,.282,1.517,.143,ink,S.stucco)
  mid.box(3.546*s,1.917,-2.608,.057,1.413,.072,0xffcd86,S.lamp)
  a.panel(2.877*s,3.64,-2.641,1.246,1.252,0,white,S.food,plateArt(dish))
 }
 a.box(0,3.628,-2.637,4.31,1.49,.066,gold,S.gilt)
 a.panel(0,3.628,-2.676,4.211,1.413,0,white,S.food,plateName(dish))
 a.panel(0,1.904,-.72,6.982,2.151,0,(i%3===1?4:5)<<16,S.parlour)
 a.panel(-3.323,2.477,-2.833,.426,.38,0,0x700000,S.streetSign,addressUV(i+1))
 b.box(0,.759,-1.992,7.611,1.185,.871,ink,S.stucco)
 a.box(0,1.324,-2.057,7.651,.121,1.004,zinc,S.railSteel)
 a.box(0,.329,-2.456,7.614,.302,.084,black)
 mid.box(0,1.218,-2.495,7.521,.043,.106,gold,S.gilt)
 mid.panel(-2.402,.868,-2.451,1.768,.767,0,white,S.food,plateName(dish))
 mid.panel(2.539,.858,-2.449,1.577,.729,0,0xb90000,S.streetSign,labelUV(30))
 for(let j=0;j<3;j++){
  const x=1.491-j*.807
  near.cyl(x,1.439,-2.308,.196,.106,silverInk,S.chrome,9)
  near.oval(x,1.502,-2.308,.179,.059,.168,tray,S.enamel,7,3)
  showDish(near,x,1.566,-2.315,dish,r)
 }
 for(const k of [-1,1]){
  const x=-2.959+.247*k
  mid.cyl(x,1.768,-2.062,.234,.761,k===1?gold:jade,S.enamel,9)
  near.cyl(x,2.176,-2.062,.249,.057,snow,S.enamel,8)
  near.box(x,1.509,-2.33,.059,.044,.17,silverInk,S.chrome)
  near.cyl(x,1.493,-2.409,.033,.091,black,0,6)
 }
 mid.box(2.756,1.585,-1.988,.69,.442,.467,black)
 near.panel(2.756,1.66,-2.228,.526,.173,0,0x80ffb6,S.lamp)
 for(let j=0;j<5;j++){
  const x=-2.314+j*1.216
  near.tube([x,2.89,-1.102],[x,2.48,-1.102],.016,ink,0,5)
  near.tube([x,2.321,-1.007],[x,2.321,-1.122],.182,j%2?steel:wood,j%2?S.railSteel:S.stucco,9,.238)
 }
 if(i%3!==2)paperLantern(t,3.262,2.536,-3.038,.644,0xff6a2c)
}
const silverInk=0x9caaa8
function bazaar(t:Works,x:number,z:number,r:RNG,i:number){
 const {base:b,mid,near,style:a}=t
 const paint=[0xe36f38,0xc13d49,0xe8aa39,0x146960][i%4]
 b.box(x,1.068,z,5.511,1.866,8.732,wood,S.stucco)
 b.box(x,2.907,z,4.941,1.986,8.57,0x72331f,S.wall)
 for(const side of [-1,1]){
  const angle=side*Math.PI*.5
  a.panel(x+side*2.481,2.843,z,8.36,1.821,angle,(i%2?7:3)<<16,S.parlour)
  a.panel(x+2.758*side,1.14,z,8.632,1.512,angle,0xffdaa3,S.batik,[.023,.689,.216,.919])
  mid.panel(x+2.531*side,3.736,z,4.336,1.066,angle,0xbc0000,S.streetSign,labelUV([7,6,11,3,15,12][i%6]))
  for(let j=0;j<3;j++){
   const l=x+side*2.784,u=z+(j-1)*2.531
   near.box(l,1.829,u,.616,.124,1.707,r.pick([red,jade,wood]),S.stucco)
   near.panel(l+side*.326,1.352,u,1.476,.912,angle,r.pick([0xc38662,0x74b88c,0xef8975]),S.batik,[.012,.704,.19,.904])
  }
  for(let j=0;j<12;j++){
   const u=z-4.63+j*.774
   a.quad([x,5.518,u],[x+side*3.286,4.346,u],[x+side*3.286,4.346,u+.774],[x,5.518,u+.774],j%2===0?paint:snow,S.stucco)
   mid.box(x+side*3.278,4.15,u+.387,.036,.377,.773,j%2===0?paint:snow,S.stucco)
  }
 }
}
function canopy(t:Works){
 const {base,mid,near,style}=t
 for(const s of [-1,1]){
  const signs=38.78*s
  style.box(0,8.628,signs,15.588,2.615,.416,steel,S.enamel)
  style.place(0,8.626,signs,s===1?Math.PI:0,()=>letters(style,'PASAR MALAM',0,0,-.234,1.438,gold,false,true,.933))
  for(let k=0;k<4;k++){
   const z=(k+.5)*9.467*s
   const pos=(j:number):V=>[(j-8)*2.719,5.416+(j%8-4)**2*.085,z]
   for(let j=0;j<16;j++){
    const a=pos(j),b=pos(j+1)
    mid.beam(a,b,.032,steel)
    if(j%2===0)paperLantern(t,a[0],a[1]-.621,a[2],1.051,(j+k)%4===0?0xffc243:0xff5336)
    else mid.oval(...a,.174,.216,.181,0xffdb7f,S.lamp,7,4)
   }
  }
  for(const x of [-46,46]){
   base.box(x,3.432,35.367*s,.376,6.872,.319,steel)
   style.box(x,5.463,37.341*s,.409,1.137,5.7,red,S.enamel)
   for(const j of [-1,1])mid.panel(x+.23*j,5.484,37.341*s,5.678,.986,Math.PI*.5*j,0xa50000,S.streetSign,labelUV(30))
  }
  for(let i=0;i<11;i++){
   const a=i*7.521-37.6
   near.tile(1.621*s,.193,a,.117,7.379,gold,S.stucco)
   near.tile(1.828*s,.193,a,.071,7.371,red,S.stucco)
  }
 }
}
export function nightMarket(sc:StreetBuilder,t:Works){
 const r=new RNG(4137142)
 placeWork(t,pasar,()=>{
  hall(t);canopy(t)
  for(const side of [-1,1])for(const [id,z] of [-27.62,-16.413,-5.107,5.107,16.413,27.62].entries()){
   bazaar(t,side*36.112,z,r,id+Number(side>0)*3)
  }
  for(const u of columns)for(const s of [-1,1])flowerPot(t.near,u,.149,s*39.27,1.292,r)
 })
 for(const q of marketRows){
  placeWork(t,{...q.mid,yaw:q.yaw},()=>hawker(t,q.dish,q.i,r))
  sc.glow(q.receipt,8.16,q.i%2?0xffb55d:0xf9cf96,.719)
  sc.shade(q.mid,8.144,13.69,.725)
 }
 for(const q of tablePlaces){
  mealTable(t.mid,q.x,q.z,false,q.id%3===1?0x139b83:red)
  sc.shade(q,4.411,4.27,.57)
 }
 for(let j=-4;j<=4;j++){
  sc.glow(lineAt(pasar,0,j*9.53),12.579,j%2?0xffb756:0xff6932,.819)
  for(const s of [-1,1]){
   sc.glow(lineAt(pasar,s*27.094,j*9.378),16.87,0xff9265,.631)
   sc.shade(lineAt(pasar,s*35.129,j*9.438),18.48,9.85,.531)
  }
 }
}
