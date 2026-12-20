import {Batch,S,tone,V} from './geometry'
import {abs,at,clamp,cos,dist,dist2,heading,hypot,lerp,max,min,offset,P,RNG,sin,TAU} from './math'
import {shacks} from './isleLots'
import {starLand} from './star'
import {gazers,perch,shelters,shorePoles,promenade,promenadeZ,westEnd} from './paths'
import {bulb,commit,fit,gardenSeat,makeStrip} from './starMarket'
import {pennant,board,umbrella} from './shorefront'
import {clubUV} from './marks'
import {wordmarkUV} from './wayfinding'
import type {Scenery} from './roads'
import {DETAIL,SMALL,FINE,GROUND} from './render'
import {shrub,type Greenery} from './greenery'

const white=0xfff3d4,stone=0xd2b993,black=0x12242a,slate=0x39474b,timber=0x5e3822
const red=0xe6361b,wood=0x9e6939,sea=0x28e2ed,grass=0x3c7137,leaf=0x6c914e,orange=0xff762c,light=0xffd991
const lagoon=0x0d6260,blue=0x28577f,rose=0xcc588d,yellow=0xffba3a,brass=0xb87639
const halo=0xc8fcf5
const pi=Math.PI
type Strip=ReturnType<typeof makeStrip>

function gallery(f:Strip,x:number,z:number,w:number,d:number,y:number){
 const {b,m,c}=f
 b.box(x,y-.148,z,w,.306,d,wood,S.teak)
 const u=w*.5,v=d*.5
 for(const s of [-1,1]){
  m.box(x+s*(u-.172),y+.011,z,.31,.036,d,timber,S.teak)
  m.box(x,y+.01,z+s*(v-.172),w,.042,.311,timber,S.teak)
  for(let j=-1;j<=1;j+=.2){
   c.cyl(x+s*(u-.172),y+.037,z+j*(v-.166),.033,.019,black,0,5)
   c.cyl(x+j*(u-.166),y+.041,z+s*(v-.172),.034,.019,black,0,5)
  }
 }
}
function scope(f:Strip){
 const {b,m,d,c}=f
 m.cyl(0,.139,0,.317,.159,black,S.railSteel,14,.212)
 m.cyl(0,.692,0,.106,1.145,blue,S.enamel,12,.072)
 m.cyl(0,1.274,0,.156,.234,brass,S.railSteel,12)
 for(const s of [-1,1]){
  m.box(s*.138,1.416,0,.064,.269,.114,white,S.enamel)
  m.tube([s*.105,1.51,.147],[s*.105,1.57,-.251],.073,lagoon,S.enamel,10,.13)
  d.tube([s*.105,1.57,-.257],[s*.105,1.58,-.304],.136,white,S.railSteel,12)
  d.tube([s*.105,1.58,-.307],[s*.105,1.59,-.324],.097,0x18264e,S.glass,12)
  d.tube([s*.092,1.507,.114],[s*.092,1.481,.218],.058,slate,S.rubber,10)
  c.tube([s*.145,1.452,.078],[s*.284,1.411,.139],.038,black,S.railSteel)
  c.tube([s*.284,1.429,.139],[s*.284,1.286,.139],.04,black,S.rubber)
 }
 m.box(0,1.392,.197,.257,.133,.062,brass,S.gilt)
 c.box(0,1.44,.229,.109,.016,.016,black)
}
function rail(f:Strip,start:V,end:V){
 const {b,m,d,c}=f
 const n=Math.ceil(hypot(start[0]-end[0],start[2]-end[2])/2.484)
 const point=(t:number,y:number):V=>[lerp(start[0],end[0],t),lerp(start[1],end[1],t)+y,lerp(start[2],end[2],t)]
 for(let j=0;j<=n;j++){
  const t=j/n,p=point(t,.51)
  m.box(...p,.122,1.246,.129,lagoon,S.railSteel)
  m.box(...point(t,1.237),.175,.077,.167,brass,S.gilt)
  if(j%3===0)d.box(...point(t,.653),.159,.295,.152,light,S.strip)
 }
 b.beam(point(0,1.112),point(1,1.112),.137,timber,S.teak)
 m.beam(point(0,.143),point(1,.143),.086,slate)
 for(let j=0;j<3;j++)d.beam(point(0,.328+.263*j),point(1,.328+.263*j),.036,white,S.railSteel)
}
function shelter(f:Strip,color:number){
 const {b,m,d,c}=f,h=3.517,w=4.273
 for(const s of [-1,1]){
  for(const k of [-1,1]){
   const x=s*3.06,z=k*2.83
   b.box(x,1.6,z,.326,3.918,.326,color,S.flute)
   m.box(x,.369,z,.544,.799,.548,white,S.granite)
   m.box(x,.813,z,.594,.162,.592,brass,S.gilt)
   m.box(x,3.174,z,.486,.365,.488,white,S.ivory)
   m.beam([x,2.53,z],[x-s*.832,h,z],.123,color)
   m.beam([x,2.53,z],[x,h,z-k*.832],.123,color)
   m.box(x,k===1?1.483:1.571,z+.179*k,.169,.46,.112,light,S.strip)
   m.beam([s*w,h,w*k],[0,5.68,0],.143,brass,S.gilt)
  }
  b.box(0,h,3.09*s,6.92,.331,.304,timber)
  b.box(3.32*s,h,0,.299,.312,6.5,timber)
  b.tri([-w,h,w*s],[w,h,w*s],[0,5.691,0],color)
  b.tri([w*s,h,-w],[w*s,h,w],[0,5.691,0],tone(color,.764))
  d.box(0,h-.173,s*3.011,6.327,.068,.077,light,S.lamp)
  m.box(0,h,s*w,8.7,.193,.148,white)
  m.box(w*s,h,0,.143,.197,8.687,white)
 }
 b.cyl(0,5.607,0,.332,.25,lagoon,S.railSteel,8,.204)
 b.oval(0,5.907,0,.202,.284,.202,brass,S.gilt,8,5)
 for(let j=-4;j<=4;j++)m.box(j*.711,3.653,0,.182,.16,8.34,color,S.teak)
 m.cyl(0,3.377,0,.067,.771,black)
 bulb(m,d,0,2.788,0,yellow,1.52)
 for(const s of [-1,1])for(let j=-2;j<=2;j++)c.beam([3.106*s,h-.061,-2.447+j*.21],[3.106*s,h-.577,-2.244+j*.21],.055,wood)
}
function lamp(f:Strip,high=false){
 const {b,m,d}=f
 const h=high?4.36:2.721
 m.cyl(0,h*.479,0,.099,h*1.079,black,S.railSteel,8,.071)
 m.cyl(0,.221,0,.184,.542,lagoon,S.enamel,8,.113)
 m.cyl(0,h-.124,0,.137,.203,brass,S.gilt,6,.271)
 m.cyl(0,h+.198,0,.202,.467,light,S.lamp,6,.264)
 m.cyl(0,h+.536,0,.393,.184,black,S.railSteel,6,.103)
 m.oval(0,h+.696,0,.085,.136,.084,brass,S.gilt,6,4)
 for(let j=0;j<6;j++){
  const a=TAU*j/6
  d.beam([.207*sin(a),h-.064,.207*cos(a)],[.274*sin(a),h+.437,.274*cos(a)],.04,lagoon)
 }
}
function lookouts(sc:Scenery,green:Greenery,high:boolean){
 const f=makeStrip(),{b,m,d,c}=f,plants=new Batch()
 const r=new RNG(high?44751:78373)
 const p=high?at(-397,1331):at(895,1531)
 const y=high?55.564:.173
 if(high){
  // Four walkable strips, with the western and eastern paths joining both
  // scenic balconies. The station and both cable turns sit in the centre.
  gallery(f,-397,1313.14,80.38,10.972,y)
  gallery(f,-397,1349.188,80.38,10.376,y+.002)
  gallery(f,-368.54,1331.318,23.48,25.644,y+.013)
  gallery(f,-425.56,1331.318,23.14,25.645,y+.012)
  for(const t of [-1,1]){
   rail(f,[-397+t*10.04,y,1307.864],[-397+t*39.81,y,1307.864])
   for(const x of [-436.05,-356.848])rail(f,[x,y,1331+t*3.398],[x,y,1331+t*23.081])
   for(const x of [-432,-418,-378,-361]){
    const z=t<0?1315.76:1346.481
    if(x===-378&&t>0||x===-361&&t>0)continue
    fit(f,x,z,0,()=>lamp(f,true),y)
    sc.glow({x,z},15,light,.571)
   }
  }
  rail(f,[-435.742,y,1354.1],[-411.938,y,1354.1])
  rail(f,[-375.54,y,1354.1],[-367.244,y,1354.1])
  fit(f,-375.9,1326.244,pi,()=>{
   for(const s of [-1,1])m.box(s*1.931,1.52,0,.177,3.294,.195,lagoon,S.enamel)
   b.box(0,2.21,0,4.43,2.25,.156,timber,S.teak)
   for(const s of [0,1])m.panel(0,2.21,s?.099:-.099,4.242,2.095,s*pi,0xffffff,S.signLight,clubUV(31))
   m.box(0,3.437,0,4.713,.263,.678,lagoon,S.enamel)
   d.box(0,3.262,-.226,4.301,.071,.076,light,S.lamp)
  },y)
  // A hanging bronze bell with alternating petals.
  fit(f,-423.38,1350.1,0,()=>{
   for(const s of [-1,1]){
    b.box(2.19*s,2.83,0,.34,5.76,.371,red,S.enamel)
    m.box(2.19*s,.461,0,.73,.932,.811,slate,S.granite)
    m.box(2.19*s,5.616,0,.544,.333,.612,brass,S.gilt)
   }
   b.box(0,5.296,0,5.847,.47,.641,timber,S.teak)
   b.box(0,5.708,0,6.367,.426,1.637,lagoon,S.tileRoof)
  },y)
 }else{
  // A branching path from the inner pavement to the lighthouse, the
  // pavilion and the small helipad. Inlaid mosaics frame the main axis.
  b.tile(873.082,.159,1532,64.154,9.6,0xd4bc9f,S.sandstone)
  b.tile(900,.162,1562,6.863,55.83,0xe2cdb1,S.cobbles)
  b.tile(857.1,.163,1532,34,9.55,0xd7b485,S.cobbles)
  b.tile(884.754,.162,1523.6,6.413,11.42,0xd5c3a7,S.cobbles)
  for(const s of [-1,1]){
   b.tile(871,.178,1532+s*4.31,61.542,.53,lagoon,S.mosaic)
   b.tile(871,.18,1532+s*3.944,61.64,.099,brass,S.gilt)
   b.tile(900+3.15*s,.174,1563.388,.449,53.7,lagoon,S.mosaic)
  }
  for(const j of [0,1,2]){
   const x=911,z=1532,r=16.08-j*.415
   b.cyl(x,y-.269+.015*j,z,r,.526,[stone,lagoon,0xe7d3af][j],j!==1?S.cobbles:S.mosaic,56)
  }
  for(let j=0;j<16;j++){
   const a=TAU*j/16
   m.place(911,.221,1532,a,()=>{
    const k=j%4===0?1.6:1
    m.tri([-.457,0,-10.91],[.457,0,-10.91],[0,0,-10.91-k*2.185],j%2===0?lagoon:timber)
    d.tri([-.457,.002,-10.91],[0,.002,-10.91],[0,.002,-10.91-k*2.185],j%2===0?blue:brass)
   })
  }
  for(const t of [-1,1]){
   for(const x of [856,866,877,892,899]){
    const z=1532+5.52*t
    fit(f,x,z,0,()=>lamp(f,true),y)
    sc.glow({x,z},19,light,.75)
   }
   for(const z of [1551,1562,1575,1587])fit(f,900+t*3.924,z,0,()=>lamp(f),y)
   for(const [i,z] of [1523.4,1540.537].entries()){
    for(const x of [859,868.4,892.271]){
     m.box(x,.368,z,7.61,.561,2.456,0xa5886a,S.granite)
     m.box(x,.644,z,7.717,.104,2.56,white)
     d.box(x,.711,z,7.283,.047,2.287,timber)
     for(let n=-3;n<4;n++){
      shrub(plants,x+n,z+t*.388,r,r.pick([4,5,6,7]),r.range(.928,1.512),.739)
     }
    }
   }
  }
  for(const [x,z,w,d] of [[875,1516.7,16.412,11.458],[887,1566.43,17.421,11.17]])gallery(f,x,z,w,d,y)
  b.tile(876,.166,1524.6,5.176,7.116,stone,S.cobbles)
  b.tile(896.364,.161,1566.43,4.249,3.841,stone,S.cobbles)
  fit(f,858,1525,-pi*.5,()=>{
   for(const s of [-1,1])b.box(s*2.707,1.641,0,.231,3.61,.223,blue)
   b.box(0,2.572,0,6.419,1.849,.197,black)
   for(const s of [0,1])b.panel(0,2.57,s?.122:-.122,6.229,1.593,pi*s,0xffffff,S.lit,wordmarkUV(115))
   m.box(0,3.588,0,6.517,.213,.661,red,S.enamel)
  },y)
  for(let i=-1;i<=1;i++)rail(f,[925.72-i*1.364,y,1531+4.487*i],[924.356-i*1.364,y,1535.49+4.487*i])
 }
 for(const q of perch){
  if(q.z>1750||q.x<0!==high)continue
  fit(f,q.x,q.z,q.yaw,()=>gardenSeat(f),y-.11)
 }
 for(const q of gazers)if((q.x<0)===high)fit(f,q.x,q.z,q.yaw,()=>scope(f),y)
 for(const [i,q] of shelters.entries()){
  if((q.x<0)!==high)continue
  fit(f,q.x,q.z,0,()=>shelter(f,[lagoon,0x933722,0x21647a,0x994531][i]),y)
  sc.glow(q,19,0xffcc6a,.92)
 }
 const trees=sc.attach(plants,DETAIL,310,p.x,p.z)
 if(trees)trees.material=green.material
 commit(sc,f,p)
}
function beachWalk(sc:Scenery,green:Greenery){
 const r=new RNG(38784)
 for(let j=0;j<10;j++){
  const left=westEnd+j*120,x=left+60,z=promenadeZ(x),f=makeStrip(),{b,m,d,c}=f,greenery=new Batch()
  const point=(u:number,s:number,rise=0):V=>{
   const p=promenade(u,s)
   return [u,p.y+rise,p.z]
  }
  for(let i=0;i<40;i++){
   const u=left+i*3
   const part=(v:number,floor:number,layer:Batch,color:number,mat:number,high=0)=>{
    layer.quad(point(u,v,high),point(u+3,v,high),point(u+3,floor,high),point(u,floor,high),color,mat,[u,0,u+3,floor-v],[0,1,0])
   }
   part(-3.625,3.625,b,0xae7b4e,S.teak)
   for(const side of [-1,1]){
    const edge=side*3.61
    b.quad(point(u,edge),point(u+3,edge),point(u+3,edge,-.224),point(u,edge,-.224),timber)
    part(edge,edge-.216*side,m,timber,S.teak,.012)
    part(edge-.331*side,edge-.389*side,d,i%3===1?light:0xbdb085,i%3===1?S.strip:S.enamel,.019)
    for(const t of [.182,1.67])c.cyl(...point(u+t,edge-.119*side,.023),.032,.018,black,S.railSteel,6)
   }
   if(!(i%8)){
    for(const s of [-1,1]){
     const q=promenade(u,s*4.914)
     if(abs(u-194)>7&&abs(u+383)>5&&abs(u-124)>5)for(let k=0;k<4;k++){
      const h=q.x+r.range(-1.53,1.53),v=q.z+r.range(-.91,.91)
      shrub(greenery,h,v,r,r.pick([4,5,6,7]),r.range(.632,1.376),starLand(h,v)-.074)
     }
    }
   }
  }
  for(const q of shorePoles){
   if(q.x<left||q.x>=left+120)continue
   const y=starLand(q.x,q.z)+.062
   fit(f,q.x,q.z,0,()=>{
    lamp(f)
    if((q.x-westEnd)%40===6){
     m.box(.54,2.418,0,1.353,.047,.052,black)
     m.place(.114,2.391,0,0,()=>pennant(m,1.164,.691,j%2===0?red:lagoon,yellow))
    }
   },y)
   sc.glow(q,13,light,.429)
  }
  for(const q of perch){
   if(q.z<1750||q.x<left||q.x>=left+120)continue
   fit(f,q.x,q.z,pi+Math.atan((promenadeZ(q.x+1)-promenadeZ(q.x-1))*.5),()=>gardenSeat(f),starLand(q.x,q.z)-.083)
  }
  const greenBed=sc.attach(greenery,DETAIL,223,x,z)
  if(greenBed)greenBed.material=green.material
  commit(sc,f,{x,z})
 }
 for(const [i,q] of shacks.entries()){
  const [x,z,w,depth,h,id]=q,f=makeStrip(),{b,m,d,c}=f
  const yp=starLand(x,z)
  const north=z<1600
  const start=z+depth*.5+.091
  const limit=north?z<1450?1421:start+5.9:promenadeZ(x)-3.53
  const n=Math.ceil((limit-start)/2.27)
  const point=(j:number,s:number):V=>{
   const u=x+s*2.173,k=lerp(start,north?limit:promenadeZ(u)-3.565,j/n)
   return [u,starLand(u,k)+.043,k]
  }
  for(let j=0;j<n;j++){
   b.quad(point(j,-1),point(j,1),point(j+1,1),point(j+1,-1),0xc5a480,S.teak,[0,j*2,4.727,j*2+2],[0,1,0])
  }
  if(!north&&x!==697){
   const u=z-depth*.5
   b.tile(x,.171,(u+1748)*.5,4.613,u-1748,0xb59271,S.sandstone)
  }
  // Surfboards, coolers and brightly striped cafe parasols flank the
  // shop fronts. The centre path stays open to the beach.
  for(const s of [-1,1]){
   const u=x+s*w*.34,v=start+3.517
   const y=starLand(u,v)
   fit(f,u,v,0,()=>{
    if(id===116||id===122||id===123){
     m.box(0,.572,0,3.967,.093,.089,timber)
     m.box(0,.272,-.34,3.821,.473,.841,wood,S.teak)
     for(const k of [-1,1])m.box(1.83*k,.451,0,.094,1.097,.116,timber)
     for(let k=-2;k<=2;k++)fit(f,.657*k,-.473,.146,()=>board(m,d,[sea,red,orange,lagoon,yellow][k+2]),.556)
    }else{
     umbrella(m,d,c,i%2===1?lagoon:red,.842)
     m.cyl(0,.727,0,.971,.072,stone,S.tiles,16)
     m.cyl(0,.774,0,.998,.069,timber,S.teak,16)
     for(const k of [-1,1]){
      const u=k*1.237
      m.cyl(u,.469,0,.397,.126,wood,S.teak)
      d.cyl(u,.228,0,.127,.469,black)
      d.cyl(u,.054,0,.363,.085,slate)
      d.cyl(k*.432,.966,.016,.087,.264,k===1?red:lagoon,S.enamel)
      d.cyl(k*.432,1.113,.016,.092,.058,white)
     }
    }
   },y)
  }
  commit(sc,f,{x,z})
 }
 // The eastern doors of the cable terminus face both Post No.03
 // and the end of the long promenade.
 const f=makeStrip(),{b,m,d,c}=f
 for(let i=0;i<22;i++){
  const z=1748+i*2.065
  const point=(s:number,k:number):V=>[-384.75+s*2.523,starLand(-384.75+s*2.523,k)+.041,k]
  b.quad(point(-1,z),point(1,z),point(1,z+2.065),point(-1,z+2.065),wood,S.teak,[0,0,5,2.065])
 }
 for(const s of [-1,1]){
  fit(f,-384.75+s*3.92,1784,0,()=>lamp(f,true),.151)
  m.cyl(-384.75+s*3.357,2.19,1788,.134,4.581,timber,S.teak)
 }
 m.box(-384.75,4.315,1788,7.921,1.898,.179,lagoon)
 for(const s of [-1,1])m.panel(-384.75,4.31,1788+.113*s,7.639,1.723,s===1?pi:0,0xffffff,S.lit,wordmarkUV(112))
 m.box(-384.75,5.384,1788,8.346,.336,.967,red,S.tileRoof)
 sc.glow(at(-384.75,1788),21,light,.621)
 commit(sc,f,{x:-384.75,z:1773})
}

export function strandParks(sc:Scenery,green:Greenery){
 lookouts(sc,green,true)
 lookouts(sc,green,false)
 beachWalk(sc,green)
}
