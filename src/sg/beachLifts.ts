import {instruments} from './instruments'
import {hotel,skyPool} from './highTide'
import {tank} from './venues/aquatic'
import {timberRig} from '../sails'
import {junks} from './roadstead'
import {type Batch,type V} from '../geometry'
import {cos,RNG,sin,TAU} from '../math'
import {vane,wingColors} from '../wingCloth'
import type {Monuments,Studio} from './atelier'
import {monsoon,launchPads} from './airspace'
import {F} from './fabric'
import {L} from './optics'
import {arc,lathe,pi,pipe} from './loft'
import {bench,planter} from './fixtures'
import {coconut,garden} from './trees'

const red=0xf9512f,ice=0x6eeae2,gold=0xffc166,ivory=0xffead2
const ceramic=0xccd1cb,alum=0x9da9ae,bronze=0xb6854d,cedar=0xa46a43,graphite=0x1a242e,azur=0x21536d
const names=['IMBIAH RIDGE','VILLAGE SKY COURT','SOUTHERN LOOKOUT']
function railing(b:Batch,x:number,y:number,z:number,w:number,hue:number,yaw:number){
 b.place(x,y,z,yaw,()=>{
  b.box(0,1.132,0,w,.074,.068,alum,F.silver)
  b.box(0,1.072,0,w,.024,.045,hue,F.strip)
  const n=Math.ceil(w/.827)
  for(let j=0;j<=n;j++)b.cyl(w*(j/n-.5),.523,0,.027,1.12,graphite,F.steel,6)
  for(let j=1;j<=3;j++)b.box(0,j*.269,0,w,.016,.016,alum,F.silver)
 })
}
function cliff(q:Studio,id:number,base:number,h:number){
 const {b}=q
 const hue=wingColors[id]
 const hotel=id===1
 b.place(0,0,base,0,()=>{
  const r=id===0?8.55:hotel?7.455:7.82
  lathe(b,[0,0,0],[[-4.773,r*.346],[-2.542,r*.683],[-1.953,r*.712],[-.683,r],[-.451,r]],36,alum,F.silver)
  lathe(b,[0,0,0],[[-3.668,r*.491],[-1.834,r*.805],[-.835,r]],36,azur,F.glass)
  b.cyl(0,-.298,0,r,.556,graphite,F.fascia,40)
  b.cyl(0,-.29,0,r+.061,.096,hue,F.strip,40)
  b.cyl(0,-.037,0,r+.049,.05,id===2?cedar:0xabaaa5,id===2?F.wood:F.slab,40)
  for(let j=0;j<24;j++){
   const u=(j+.5)*TAU/24
   if(hotel||sin(u)<-.635)continue
   const p=arc([0,0,0],r-.287,u)
   railing(b,p[0],p[1],p[2],(r-.264)*.266,hue,u+pi/2)
   if(j%2)continue
   b.beam(arc([0,-5.016,0],r*.291,u),arc([0,-.549,0],r-.38,u),.246,bronze,F.silver,.391)
  }
  if(hotel)return
  b.cyl(0,-(h+3.32)*.5,0,1.694,h-3.289,azur,F.glass,16,1.351)
  const n=id===0?6:4
  for(let j=0;j<n;j++){
   const a=j*TAU/n
   const spine=(t:number,r:number):V=>arc([0,-h+(h-2.861)*t,0],r+.212*cos(t*TAU),a+(id?0:TAU*t*.86))
   pipe(b,t=>spine(t,1.886),25,.273,id===2?cedar:ceramic,id===2?F.wood:F.silver,7)
   pipe(b,t=>spine(t,2.122),25,.061,j%2?hue:ivory,F.strip,5)
   if(id===2)for(let k=0;k<5;k++){
    const pt=spine((k+1)/5,1.886),goal:V=[pt[2],pt[1],-pt[0]]
    b.beam(spine(k/5,1.886),goal,.15,bronze,F.brass)
   }
  }
  for(let i=0;i<h-4.25;i+=5.41){
   b.cyl(0,-h+i,0,2.241,.224,graphite,F.steel,18)
   b.cyl(0,-h+i+.131,0,2.271,.061,hue,F.strip,18)
  }
  b.cyl(0,-h+.658,0,2.539,2.216,alum,F.flute,20)
 })
}
function suite(q:Studio){
 const {b,w,sign}=q
 // The hotel follows the oblique axis of its existing roof, with
 // planted setbacks at the pool and sky lobby.
 const rng=new RNG(2308)
 q.place(hotel.x,hotel.y,hotel.z,hotel.yaw,()=>{
  const l=35.22
  b.box(0,-19.876,0,l,35.938,19.9,0x285464,F.glass)
  for(let i=0;i<9;i++){
   const y=-i*4.062-.453
   const pink=i%3===0
   for(const side of [-1,1]){
    const z=side*10.62
    b.box(0,y,z,l+1.346,.496,2.019,ceramic,F.stone)
    b.box(0,y-.211,z+side*1.027,l+1.427,.072,.094,pink?ice:ivory,F.strip)
    b.box(side*18.037,y,0,1.531,.492,21.328,ceramic,F.stone)
    for(let j=0;j<9;j++){
     const x=(j-4)*3.79
     b.box(x,y-2.059,z-side*.693,3.44,2.943,.135,rng.chance(.411)?0x997455:0x14323f,F.window)
     b.box(x-1.785,y-2.066,z-side*.133,.183,3.748,1.389,bronze,F.silver)
     b.box(x,y-3.268,z+side*.891,3.66,1.012,.101,0x384f59,F.glass)
     b.box(x,y-2.734,z+side*.891,3.641,.062,.115,ceramic,F.silver)
     if(pink&&j%2===0){
      b.box(x,y-3.387,z+side*1.123,3.217,.472,.779,cedar,F.wood)
      for(let m=-1;m<=1;m++)garden(q.leaves,x+m*.893,y-3.189,z+side*1.186,rng.range(.946,1.751),rng)
     }
    }
   }
  }
  for(const k of [-1,1]){
   b.box(17.489*k,-1.21,0,.23,1.89,19.9,0x285464,F.glass)
   b.box(0,-1.21,9.814*k,35.139,1.89,.219,0x285464,F.glass)
  }
  for(const k of [-1,1]){
   railing(b,k*18.529,0,0,23.27,ice,pi/2)
   b.box(k*18.682,-7.444,0,.397,2.949,20.454,graphite,F.fascia)
   w.name(sign,names[1],k*18.926,-7.516,0,16.913,1.227,k*pi/2,ivory)
   for(let i=-1;i<=1;i++){
    const x=k*15.734,z=i*6.48
    planter(b,q.leaves,x,0,z,pi/2,5.302,rng)
    if(i)coconut(q.leaves,b,[x,.24,z],rng.range(5.97,7.163),rng,true)
    bench(b,x-k*2.335,0,z,3,-k*pi/2)
    q.guest(x-k*2.306,.013,z,-k*pi/2,59333+i+k*1082,.453)
   }
  }
  // Trim four slabs around the basin so submerged arms and pool
  // tiles stay visible at grazing camera angles.
  const x=-5.833,z=-4.31,span=skyPool.width*.5,size=skyPool.length*.5
  for(const side of [-1,1]){
   const xEdge=x+side*span,zEdge=z+side*size
   b.box((side*18.76+xEdge)*.5,-.278,0,18.76-side*xEdge,.507,23.744,0xe3d8c4,F.slab)
   b.box(x,-.278,(side*11.872+zEdge)*.5,span*2,.507,11.872-side*zEdge,0xe3d8c4,F.slab)
   const coping=0x496164
   b.box(xEdge+side*.163,-.049,z,.324,.118,2*size+.655,coping,F.stone)
   b.box(x,-.049,zEdge+side*.163,2*span,.118,.324,coping,F.stone)
   b.box(xEdge+side*.281,.014,z,.024,.008,2*size+.593,ice,F.strip)
   b.box(x,.014,zEdge+side*.281,2*span,.008,.024,ice,F.strip)
   b.box(xEdge,-.135,z,.011,.039,2*size-.051,ice,F.strip)
   for(let i=0;i<3;i++){
    const u=x+3.56*(i-1)
    b.box(u,-.141,zEdge,.661,.069,.039,ivory,F.strip)
    q.light(u,.043,zEdge,3.56,ice,.736)
   }
  }
  tank(q)
  for(let i=0;i<2;i++){
   const u=x+span+.09,r=z+1.93+i*.562
   b.cyl(u+.147,.285,r,.026,.632,alum,F.silver,9)
   b.cyl(u-.317,-.23,r,.026,1.66,alum,F.silver,9)
   b.beam([u-.317,.595,r],[u+.147,.595,r],.047,alum,F.silver,.053)
   b.box(u+.147,.01,r,.123,.022,.123,bronze,F.silver)
   if(i===0)for(let k=0;k<4;k++)b.box(u-.317,-.213-k*.27,r+.285,.136,.042,.564,alum,F.silver)
  }
  for(let j=0;j<6;j++){
   const u=x-4.815+j*1.934,r=-9.822
   b.box(u,.179,r,1.061,.292,2.031,cedar,F.wood)
   b.box(u,.354,r,1.132,.159,2.103,0xf7f2eb,F.woven)
   b.box(u,.471,r-.759,1.015,.136,.539,0xeee8dd,F.woven)
   if(j%3!==1){
    b.box(u,.441,r+.162,.733,.029,.757,j%2?0xd4e9eb:0xdd7548,F.cloth)
    for(const s of [-1,1])b.box(u,.46,r+.162+s*.291,.72,.003,.041,ivory,F.cloth)
   }
   if(j%2)continue
   b.cyl(u+.952,.174,r-.663,.316,.352,0x504039,F.wood,12,.17)
   b.cyl(u+.952,.364,r-.663,.379,.05,ceramic,F.stone,16)
   b.cyl(u+.892,.485,r-.663,.065,.199,0xf2af50,F.glass,9,.052)
  }
  // Banana-leaf shade pavilion and the express lift core.
  for(let j=-9;j<=9;j++){
   b.box(7.196+j*.433,3.832,-4.288,.167,.259,10.795,cedar,F.wood,.087)
   if(j%5===0)b.box(7.165+j*.433,3.693,-4.288,.059,.036,8.748,ivory,F.strip)
  }
  for(const s of [-1,1]){
   b.box(7.196,3.548,-4.383+s*4.672,8.531,.247,.231,graphite,F.steel)
   for(const k of [-1,1])b.cyl(7.196+k*3.86,1.67,-4.383+s*4.672,.13,3.564,bronze,F.brass,10)
  }
  b.box(7.186,1.728,-6.52,5.034,3.717,4.449,0x2a3941,F.flute)
  w.name(sign,'VILLAGE SKY COURT',7.18,2.898,-4.254,4.186,.328,pi,ivory)
  for(const s of [-1,1]){
   b.box(7.186+s*.554,1.196,-4.252,1.079,2.491,.137,alum,F.silver)
   b.box(7.186+s*1.146,1.214,-4.211,.047,2.446,.06,gold,F.strip)
   planter(b,q.leaves,7.18+s*1.935,.031,-3.389,0,1.368,rng)
   for(let j=-1;j<=1;j++)garden(q.leaves,7.18+s*1.937+j*.39,.227,-3.387,1.371,rng)
  }
  b.box(7.19,2.484,-4.21,2.321,.061,.06,gold,F.strip)
  q.light(7.186,3.188,-2.762,6.734,gold,.877)
  q.guest(9.09,.01,-1.816,-2.559,277866)
  railing(b,0,0,-11.648,36.876,ice,0)
  railing(b,7.36,0,11.648,22.416,ice,0)
  railing(b,-17.016,0,11.648,2.837,ice,0)
 })
}
function platform(q:Studio,id:number){
 const {b,w,sign,leaves}=q
 const t=launchPads[id],c=wingColors[id],r=new RNG(33015+id)
 if(id===1)suite(q)
 else instruments(q,id)
 q.place(t.x,t.y,t.z,t.yaw,()=>{
  const rear=id===1?6.153:5.933
  const pos=b.pos([0,0,rear])
  cliff(q,id,rear,t.y-(id===2?17.82:q.a.height.y(pos[0],pos[2]))+1.295)
  b.box(0,-.251,1.806,12.977,.5,9.616,graphite,F.steel)
  b.box(0,-.079,1.806,13.083,.087,9.823,c,F.strip)
  b.box(0,-.021,1.806,13.155,.041,9.617,0x646e72,F.perforated)
  b.box(0,-.027,-2.916,12.981,.122,.135,alum,F.silver)
  for(let j=0;j<16;j++)b.tile((j-7.5)*.803,.012,-2.656,.541,.183,j%2?gold:ivory,F.paint,.216)
  b.cyl(0,.018,0,2.341,.038,0x18243a,F.rubber,48)
  b.cyl(0,.04,0,2.23,.019,c,F.cloth,48)
  b.cyl(0,.05,0,1.929,.018,graphite,F.perforated,48)
  for(let j=0;j<36;j++)b.ring([0,.065,0],2.026,.056,j%3?c:ivory,F.strip,4,false,j*TAU/36,j*TAU/36+.121)
  for(const s of [-1,1]){
   for(let j=0;j<3;j++){
    const z=-1.354+j*.483
    b.beam([0,.072,z],[s*.661,.072,z+.451],.138,ivory,F.strip,.015)
   }
   b.beam([s*2.676,-3.712,rear],[s*6.297,-.366,-2.767],.272,ceramic,F.steel,.37)
   b.beam([s*1.742,-3.163,rear],[s*4.934,-.386,-2.463],.12,bronze,F.brass,.189)
   b.tile(s*3.087,.009,1.419,.139,8.437,ivory,F.paint)
   railing(b,s*6.423,.04,1.456,8.732,c,pi/2)
   b.cyl(s*5.997,1.936,-1.486,.042,4.02,alum,F.silver,8)
   b.cyl(s*5.997,3.898,-1.486,.069,.263,ivory,F.strip,8)
   b.cyl(s*5.997,.578,-1.486,.114,1.297,graphite,F.steel,8)
   if(s>0){
    const sock=vane().mesh(q.f.standard,true)
    sock.position.set(...b.pos([s*5.997,3.641,-1.486]))
    q.chunk.add(sock,L.solid,()=>sock.geometry.dispose())
    q.tick.push(v=>sock.rotation.set(0,-.58+.297*sin(v*1.43+id),.131*sin(v*3.8),'YXZ'))
   }
   planter(b,leaves,s*6.177,.01,6.652,pi/2,5.927,r)
   bench(b,s*4.921,.01,7.119,2.446,-s*pi/2)
   q.guest(s*4.735,.02,7.092,-s*pi/2,15070+132*id+s,.427)
   if(id===1||id===2&&s>0||id===0&&s<0)q.guest(s*5.146,.02,2.422,.272*s,15078+144*id+s)
   b.box(s*4.941,.961,5.192,.197,2.643,.162,bronze,F.steel)
   b.box(s*4.941,2.121,5.192,.938,.536,.232,graphite,F.fascia)
   w.name(sign,'SG   2070',s*4.941,2.128,5.059,.862,.229,0,ivory)
   b.box(s*4.941,1.878,5.191,1.019,.048,.244,c,F.strip)
   q.light(s*4.941,2.276,4.737,6.361,c,1.495)
  }
  b.box(0,.54,10.816,5.499,1.201,.776,graphite,F.flute)
  b.box(0,1.164,10.816,5.553,.049,.811,gold,F.strip)
  w.name(sign,names[id],0,.597,10.411,4.838,.526,0,ivory)
  for(let k=-1;k<=1;k++)b.tile(k*.401,.066,1.093,.112,.395,k<=id-1?c:ivory,F.strip)
 })
 const d=monsoon[id],y=q.a.height.y(d.x,d.z),yaw=d.heading*pi/180
 q.place(d.x,y,d.z,yaw,()=>{
  const floor=id===2?0x82603f:0xb7aa94
  const wall=id===0?0x22342b:id===1?graphite:0x754327
  const accent=id===0?0x9e593e:id===1?alum:bronze
  b.box(0,-.405,-2.061,6.068,1.027,5.287,floor,id===2?F.wood:F.slab)
  b.box(0,-.302,.826,6.169,.677,.519,floor,id===2?F.wood:F.stone)
  b.box(0,1.452,-4.021,5.921,4.843,1.927,wall,F.flute)
  b.box(0,3.279,-2.548,6.497,.846,2.862,graphite,F.fascia)
  b.box(0,3.746,-2.556,6.564,.11,2.956,c,F.strip)
  b.box(0,2.83,-2.548,6.193,.039,2.944,ivory,F.strip)
  w.name(sign,names[id],0,3.304,-1.101,3.974,.451,pi,ivory)
  for(let j=-9;j<=9;j++)b.box(j*.303,2.783,-2.555,.256,.064,2.753,id===1?0x9abfc1:0x98714c,id===1?F.steel:F.wood)
  if(id===0){
   planter(b,leaves,0,3.765,-1.677,0,6.119,r,true)
   for(let j=-2;j<=2;j++)garden(leaves,j*1.227,3.993,-1.743,1.156,r,12)
  }else if(id===2){
   for(const side of [-1,1])for(let j=0;j<5;j++){
    const hv=(5-j)*.226
    b.box((j+.5)*.671*side,3.84+hv,-2.391,.762,.29,3.59,0x9d452e,F.wood)
    b.box((j+.5)*.671*side,3.844+hv,-.584,.763,.113,.042,bronze,F.brass)
   }
  }else{
   b.box(0,3.86,-2.317,6.763,.133,3.191,alum,F.silver)
   b.box(0,4.213,-2.338,6.786,.541,3.097,0x22515c,F.glass)
   b.box(0,4.547,-2.317,6.872,.105,3.197,ceramic,F.silver)
  }
  w.name(sign,'MONSOON',0,2.538,-3.038,1.787,.25,pi,ice)
  for(const s of [-1,1]){
   b.box(s*.637,1.23,-2.989,1.232,2.265,.229,id===1?0x4e8388:bronze,F.silver)
   b.box(s*.616,1.611,-2.854,1.213,.643,.072,azur,F.glass)
   b.box(s*.063,1.098,-2.78,.024,1.854,.057,ice,F.led)
   b.box(s*1.327,1.211,-2.877,.13,2.317,.307,graphite,F.steel)
   b.box(s*1.372,1.211,-2.705,.025,2.297,.029,gold,F.strip)
   b.cyl(s*2.572,1.366,-1.604,.154,3.019,accent,F.silver,8)
   b.cyl(s*2.572,1.21,-1.604,.158,1.884,c,F.strip,8)
   for(let j=0;j<4;j++)b.cyl(s*2.572,2.301+j*.093,-1.604,.177,.049,graphite,F.steel,8)
   b.box(s*2.007,1.703,-2.91,.964,1.611,.303,graphite,F.steel)
   w.billboard(sign,(id*2+(s<0?0:1))%8,s*2.007,1.711,-2.731,.789,1.434,pi,false)
   planter(b,leaves,s*2.296,.116,-1.183,0,1.194,r,true)
   garden(leaves,s*2.281,.449,-1.181,.969,r,10)
   b.box(s*1.255,.115,-1.154,.055,.011,3.177,ivory,F.paint)
   for(let k=0;k<3;k++)b.beam([s*.238,1.289+.201*k,-2.787],[0,1.404+.201*k,-2.787],.048,ivory,F.strip)
  }
  q.light(0,2.71,-1.681,5.812,ivory,1.37)
 })
}

export function islandAir(m:Monuments){
 for(const [i,t] of junks.entries())m.site(t.x,t.z,2356,q=>{
  for(const b of Object.values(timberRig(t))){
   const mesh=b.mesh(q.f.standard,true)
   mesh.scale.setScalar(t.k)
   q.chunk.add(mesh,L.solid,()=>mesh.geometry.dispose())
   q.tick.push(time=>{
    mesh.rotation.set(.016*sin(time*.847+i*1.83),-t.yaw+.097*sin(time*.158),.039*cos(time*.751+i*5.76),'YXZ')
    mesh.position.set(t.x,-1.338+.088*sin(time*1.254+i),t.z)
   })
  }
  q.light(t.x,6.631*t.k,t.z,17.62,gold,.774)
 })
 for(const [i,v] of launchPads.entries())m.site(v.x,v.z,1481,q=>platform(q,i))
}
