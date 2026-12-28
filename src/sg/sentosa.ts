import {interiors} from './interiors'
import * as T from 'three'
import {Batch,V,unit,sub,add,scale,between,cross,tone} from '../geometry'
import {TAU,cos,sin,clamp,lerp,RNG,smooth} from '../math'
import {L} from './optics'
import {F} from './fabric'
import {Monuments,Studio} from './atelier'
import {Fountains} from './fountains'
import {pi,pipe,arc,xyz,up,lathe,stroke,sculpt,bezier,changeY,plus} from './loft'
import {bench,planter} from './fixtures'
import {garden} from './trees'
import {terracePalm} from './sands'
import {mesh} from './continents'

const pearl=0xffecd3,iron=0x383340,zinc=0x92a5aa,brass=0xc79145,bronze=0x96623b,ink=0x143045,cyan=0x6df6ff,gold=0xffc364,warm=0xffecba
const GX=-3427.16,GZ=3246.31,az=-.731
function origin(q:Studio){return q.a.height.y(GX,GZ)+.052}
function relief(b:Batch){
 const p=(u:number,v:number,r:number=4.626):V=>[-r*sin(u)*cos(v),r*sin(v),-r*cos(u)*cos(v)]
 sculpt(b,(u,v)=>p(u*TAU,(v-.5)*pi),86,48,(u,v)=>tone(0x0865a8,.882+v*.128+.238*sin(v*pi)),F.paint)
 for(let i=-5;i<=5;i++)pipe(b,t=>p(t*TAU,i*pi/12,4.635),74,.011,0x58bee3,F.silver,3)
 for(let i=0;i<18;i++)pipe(b,t=>p(i*TAU/18,(t-.5)*pi,4.635),38,.009,0x58bee3,F.silver,3)
 const buf=Uint8Array.from(atob(mesh),s=>s.charCodeAt(0)).buffer
 const raw=new DataView(buf)
 const word=(n:number)=>raw.getUint16(2*n,true)
 const count=word(0),indices=word(1),length=word(2)
 const points:V[]=[],ns:V[]=[]
 for(let j=0;j<count;j++){
  const a=raw.getInt16(6+4*j,true)*pi/18000,v=raw.getInt16(8+4*j,true)*pi/18000
  const e=p(a,v,4.756)
  points.push(e);ns.push(unit(e))
 }
 const first=3+count*2
 for(let i=first;i<first+indices;i+=3){
  const a=word(i),c=word(i+1),d=word(i+2)
  b.tri(points[a],points[c],points[d],0xffbd50,F.silver,unit(add(add(ns[a],ns[c]),ns[d])))
 }
 for(let j=first+indices;j<first+indices+length;j+=2){
  const a=word(j),d=word(j+1)
  b.quad(points[a],points[d],scale(ns[d],4.599),scale(ns[a],4.599),brass,F.steel)
 }
}
// A local alphabet for the freestanding curved brass lettering.
// Vertices are given in a 1 × 1 grid starting at the lower left.
const shapes:Record<string,number[][]>={
 U:[[.04,1,.04,.23,.16,.068,.39,0,.625,0,.851,.078,.958,.23,.958,1]],
 N:[[.06,0,.06,1,.145,1,.857,0,.94,0,.94,1]],
 I:[[.5,0,.5,1],[.25,0,.75,0],[.25,1,.75,1]],
 V:[[.018,1,.417,.015,.577,.015,.979,1]],
 E:[[.962,1,.072,1,.072,.014,.989,.014],[.077,.51,.84,.51]],
 R:[[.063,0,.063,1,.785,1,.946,.859,.946,.661,.799,.506,.066,.506],[.549,.509,.979,.005]],
 S:[[.957,.847,.813,.998,.234,.998,.056,.839,.069,.663,.223,.554,.779,.444,.956,.341,.947,.142,.77,.014,.182,.014,.04,.175]],
 A:[[.017,0,.412,.99,.585,.99,.992,0],[.195,.321,.836,.321]],
 L:[[.057,1,.057,.014,.994,.014]],
 T:[[.5,0,.5,1],[.015,1,.983,1]],
 O:[[.26,0,.749,0,.932,.164,.944,.816,.773,1,.235,1,.054,.837,.054,.159,.26,0]],
 G:[[.933,.743,.902,.859,.768,1,.24,1,.058,.82,.058,.169,.226,0,.729,0,.946,.14,.946,.47,.54,.47]],
 P:[[.06,0,.06,1,.777,1,.946,.86,.946,.61,.774,.473,.06,.473]],
 D:[[.061,0,.061,1,.708,1,.942,.783,.942,.223,.716,0,.061,0]],
 F:[[.074,0,.074,1,.978,1],[.073,.513,.859,.513]],
 B:[[.06,.501,.791,.501,.951,.361,.951,.158,.793,0,.06,0,.06,1,.75,1,.906,.836,.906,.637,.779,.501]],
 H:[[.07,0,.07,1],[.92,0,.92,1],[.07,.514,.92,.514]],
 C:[[.966,.747,.956,.847,.782,1,.231,1,.064,.809,.064,.177,.32,0,.796,0,.949,.192,.949,.245]],
 M:[[.06,0,.06,1,.169,1,.491,.427,.82,1,.949,1,.949,0]],
 Y:[[.052,1,.501,.526,.95,1],[.501,.526,.501,0]]
}
export function raisedType(b:Batch,title:string,span:number,h:number,c:number,m:number,depth=.21,radius=0,arcHeight=0){
 const step=span/title.length
 for(let i=0;i<title.length;i++){
  const a=i+.5-title.length*.5
  const ox=-a*step,dir=radius?ox/radius:0
  const baseHeight=arcHeight*(1-(a*2/title.length)**2)
  b.place(radius*sin(dir)||(ox),baseHeight,radius*(1-cos(dir)),dir,()=>{
   const pos=(u:number,v:number,z:number):V=>[(.5-u)*step*.779,(v-.5)*h,z]
   for(const stroke of shapes[title[i]]||[]){
    for(let j=2;j<stroke.length;j+=2){
     for(let s=0;s<2;s++){
      const p=s===0?depth*.16:-.534*depth
      const a=pos(stroke[j-2],stroke[j-1],p),f=pos(stroke[j],stroke[j+1],p)
      const thick=(s===0?.191:.149)*Math.min(step,h)
      const across=Math.abs(f[1]-a[1])>.99*Math.hypot(f[0]-a[0],f[1]-a[1]),extrude=s?.466*depth:depth
      b.beam(a,f,across?thick:extrude,s?c:0x57391e,s?m:F.silver,across?extrude:thick)
      if(s)b.oval(...a,thick*.51,thick*.51,depth*.213,c,m,6,4)
     }
    }
   }
  })
 }
}
function earth(q:Studio){
 const {b,sign,leaves}=q
 const y=origin(q)
 const pool=new Fountains()
 const orb=new Batch()
 relief(orb)
 const rotor=q.chunk.static(orb,q.f.standard,L.solid)!
 rotor.name='Pier.Globe'
 rotor.position.set(GX,y+5.944,GZ);rotor.matrixAutoUpdate=true
 q.tick.push(t=>rotor.rotation.set(0,-az+-1.781+t*TAU/109,-.143,'YXZ'))
 const rng=new RNG(83313)
 q.place(GX,y,GZ,az,()=>{
  const p=(r:number,angle:number,h:number)=>arc([0,h,0],r,angle)
  b.cyl(0,-.527,0,29.27,1.136,0xbdaca1,F.slab,69)
  for(let i=0;i<36;i++){
   const a=i*TAU/36
   b.beam(p(10.57,a,.038),p(23.181,a,.038),.061,0x8c6e57,F.stone,.017)
   if(i%4===0){
    const g=p(26.191,a,.052)
    if(Math.abs(g[0])>10)terracePalm(q,g,rng.range(8.12,12.02),rng)
   }
  }
  for(const r of [10.67,11.27,15.717,23.2,23.417]){
   pipe(b,t=>p(r,TAU*t,.047),71,.041,brass,F.silver,5)
  }
  lathe(b,[0,0,0],[[.043,10.09],[.225,10.09],[.269,9.237],[.469,9.237],[.512,8.62],[.914,8.62],[.939,8.214],[.72,8.214]],66,0x777375,F.stone)
  b.cyl(0,.643,0,8.306,.291,0x0d6478,F.aqua,66)
  pipe(b,t=>p(8.647,t*TAU,.526),75,.036,cyan,F.led,5)
  for(let i=0;i<28;i++){
   const a=i*TAU/28
   const pos=p(7.645,a,.851)
   b.cyl(...pos,.141,.166,brass,F.silver,10)
   const arch=i%2===0?5.617:3.066
   pool.jet(b,pos,p(4.072,a+.139,.807),.025,arch,61,i%2===0)
   if(i%4===0){
    const loc=p(5.946,a,1.446)
    q.light(...loc,6.627,i%3?0x6fc9ff:0xffd17b,2.463)
   }
  }
  for(let i=0;i<1554;i++){
   const a=TAU*i/1554
   pool.add(b.pos(p(3.73,a,.647)),b.pos(p(7.337,a+.086,.837)),rng.range(2.,8.6),rng.range(1.23,2.41),rng.range(18,72))
  }
  for(const j of [0,1]){
   b.place(0,6.207,0,j*pi,()=>{
    b.place(0,0,-5.114,0,()=>raisedType(b,'UNIVERSAL',12.007,1.219,0xffd386,F.silver,.285,5.114,.23))
    pipe(b,t=>p(5.092,.161+t*2.831+pi,-.909),34,.058,0xffdf91,F.led,6)
    pipe(b,t=>p(5.09,.161+t*2.831+pi,.994),34,.039,0xffdf91,F.silver,6)
    q.light(0,1.52,-7.14,9.11,0xffce83,2.333)
   })
  }
  for(const i of [-1,1]){
   for(let j=-2;j<=2;j++){
    if(i>0&&(j===-1||j===0))continue
    const g=p(22.836,.346*j+(i<0?pi:0),.066)
    const dir=(i<0?pi:0)+j*.346-pi/2
    bench(b,...g,3.721,dir)
    planter(b,leaves,...p(24.182,.346*j+(i<0?pi:0),.06),dir,6.615,rng,true)
   }
  }
 })
 pool.finish(q)
}

function portico(q:Studio){
 const {b,g,sign,w}=q
 const y=origin(q)
 const rng=new RNG(1163)
 q.place(GX,y,GZ,az,()=>{
  const front=29.76
  b.box(0,-.408,44.26,65.7,1.01,51.32,0xb9a694,F.slab)
  // Brass gateway below a repeated vaulted roof; weathering and vertical
  // planting face the resort plaza. A separate track passes along its rear.
  const arch=(t:number,d:number,h=0):V=>[cos(t*pi)*11.991,6.447+h+sin(t*pi)*5.316,front+d]
  for(const j of [0,6.325,14.386]){
   pipe(b,t=>arch(t,j),32,.441,pearl,F.stone,9)
   pipe(b,t=>arch(t,j-.416),34,.087,gold,F.led,5)
   for(const s of [-1,1]){
    b.cyl(11.991*s,3.313,front+j,.622,6.324,pearl,F.stone,12,.436)
    b.cyl(11.991*s,.732,front+j,.772,1.517,0x7e5646,F.stone,13)
   }
  }
  sculpt(b,(t,u)=>arch(t,u*14.361),29,6,0x3f686a,F.darkGlass,true)
  for(const s of [-1,1]){
   const d=s*15.086
   for(let i=0;i<2;i++){
    const x=s*(15.086+i*15.831)
    b.box(x,5.693,34.62,5.763,11.733,7.719,0xc5996e,F.stone)
    b.box(x,11.712,34.62,6.014,.539,8.42,pearl,F.stone)
    b.box(x,12.448,34.51,4.93,1.492,6.717,0x9c4f37,F.stone)
    for(let j=0;j<5;j++){
     b.box(x,13.03+.323*j,34.58,6.1-1.01*j,.376,7.83-1.34*j,0xa85c43,F.stone)
    }
    b.box(x,8.797,30.615,3.843,4.541,.527,ink,F.steel)
    w.billboard(sign,4+i,x,8.767,30.321,3.306,4.214,0,false)
    b.box(x,3.122,30.731,3.469,5.173,.226,0x686d77,F.glass)
    for(const k of [-1,1]){
     b.cyl(x+2.377*k,5.576,30.716,.271,11.299,pearl,F.stone,8)
     b.cyl(x+2.377*k,5.922,30.397,.053,10.121,warm,F.strip,6)
    }
    q.light(x,7.794,27.811,17.32,0xffca78,2.42)
   }
   b.box(s*23.141,3.124,34.862,11.779,6.263,4.051,0x21415c,F.glass)
   b.box(s*23.141,6.49,34.524,12.733,.61,7.439,pearl,F.stone)
   b.box(s*23.141,7.742,34.786,12.174,2.324,5.761,bronze,F.fascia)
   w.name(sign,s>0?'TICKETS':'WATERFRONT',s*23.141,7.784,31.541,s>0?4.954:7.373,1.171,0,warm)
   for(let i=0;i<4;i++){
    const px=s*(18.681+i*3.02)
    b.cyl(px,3.183,31.227,.174,6.206,pearl,F.stone,9)
   }
   terracePalm(q,[s*21.491,.043,24.123],12.409,rng)
   terracePalm(q,[s*30.327,.034,22.721],14.292,rng)
   for(let j=0;j<3;j++){
    if(s===1&&j===2)continue
    planter(b,q.leaves,s*28.56,.053,16.146-j*10.416,pi*.5,9.174,rng)
    const p:V=[s*29.814,.037,12.604-j*10.416]
    terracePalm(q,p,rng.range(9.1,12.584),rng)
   }
  }
  b.box(0,11.337,29.11,23.871,3.011,1.154,ink,F.darkGlass)
  b.box(0,12.981,29.862,25.217,.593,3.218,pearl,F.stone)
  b.box(0,9.692,29.072,23.991,.261,1.47,gold,F.strip)
  w.name(sign,'STUDIOS   SINGAPORE',0,11.396,28.472,20.509,1.636,0,warm)
  // Slanted glass canopy on the main concourse.
  for(let i=0;i<14;i++){
   const space=4.876,v=66+i*space
   for(const s of [-1,1]){
    const stage=[0x9c6251,0xd7b590,0xb69668,0xe1ba9d,0x998879][i%5]
    const h=8.94+1.827*(i%3)
    b.box(s*14.883,h*.5,v,6.531,h,space-.062,stage,F.stone)
    b.box(s*11.5,2.267,v,.241,4.871,4.521,0x425563,F.darkGlass)
    b.box(s*10.935,5.479,v,2.03,.482,4.885,i%2?bronze:pearl,F.silver)
    b.box(s*11.484,7.64,v,.338,2.632,3.962,0x475970,F.darkGlass)
    b.box(s*14.814,h+.218,v,7.587,.625,5,pearl,F.stone)
    b.cyl(s*10.243,6.111,v,.174,12.076,brass,F.silver,9)
    if(i%2===0)q.light(s*7.911,3.974,v,10.98,0xffc375,1.412)
   }
  }
  const vault=(u:number,v:number):V=>[10.272*cos(pi*u),12.164+5.136*sin(pi*u),63.53+v*66.81]
  sculpt(b,vault,25,12,0x46687c,F.glass)
  for(let i=0;i<=14;i++){
   pipe(b,t=>vault(t,i/14),21,.151,pearl,F.silver,5)
   pipe(b,t=>changeY(vault(t,i/14),-.163),21,.049,cyan,F.strip,4)
  }
  for(let i=0;i<=12;i++)b.beam(vault(i/12,0),vault(i/12,1),.123,zinc,F.silver)
 })
}
export function sentosa(m:Monuments){
 m.omit(interiors.sentosa)
 m.site(GX,GZ,723,earth)
 m.site(GX+35,GZ+43,999,portico)
}
