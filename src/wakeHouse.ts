import {Batch,S} from './geometry'
import {atHouse,clubFacing,tavern,tablePods,anchorSeats,boothU,riverMark} from './riverPlan'
import {shell,album} from './clubShell'
import {RNG,cos,sin,TAU} from './math'
import type {StreetBuilder} from './roads'

const PI=Math.PI,blue=0x0d2542,iron=0x272331,black=0x0d0c19,tar=0x171727,gun=0x434556,glass=0x24434a
const pink=0xff3369,cyan=0x37f7e8,violet=0x994bfc,lemon=0xffb543,red=0xac302f,denim=0x154085
const gold=0xd9954c,bronze=0xb57340,velvet=0x831735,white=0xe8e0d0,grass=0x16986a
const teak=0x592524,walnut=0x4d3126
const tones=[pink,cyan,violet,lemon]

function stage(b:Batch,m:Batch,f:Batch){
 b.box(0,.643,10.151,15.128,.839,5.425,iron,S.railSteel)
 b.box(0,.334,7.389,15.139,.078,.171,violet,S.volt)
 m.box(0,1.001,7.378,15.139,.091,.169,pink,S.volt)
 m.box(0,3.611,12.294,13.16,4.967,.689,black,S.enamel)
 m.panel(0,3.624,11.919,12.646,4.336,0,pink,S.musicWall)
 for(const x of [-1,1]){
  m.box(x*6.36,3.623,11.892,.048,4.422,.114,cyan,S.volt)
  m.box(0,3.622+x*2.199,11.884,12.763,.048,.114,cyan,S.volt)
  for(const k of [0,1,2,3]){
   const u=x*(7.017+k*.731)
   b.box(u,3.116,12.312,.585,5.463,.576,k%2?blue:velvet,S.stucco)
   m.box(u,3.116,11.977,.117,4.638-k*.447,.131,tones[k],S.volt)
  }
  // Folded-horn bass bins and a separate line array on either side.
  const u=x*6.237
  b.box(u,1.856,7.427,1.936,3.212,1.613,black,S.enamel)
  m.box(u,3.833,7.349,1.52,.753,1.482,iron,S.grate)
  for(const v of [1.132,2.681]){
   m.tube([u,v,6.634],[u,v,6.538],.671,gun,S.railSteel,16)
   m.tube([u,v,6.539],[u,v,6.521],.57,black,S.rubber,14)
   f.oval(u,v,6.51,.255,.255,.099,iron,S.enamel,12,6)
   m.ring([u,v,6.487],.601,.042,x>0?cyan:pink,S.volt,20,true)
   for(const s of [-1,1])for(const t of [-1,1])f.tube([u+s*.801,v+t*.581,6.628],[u+s*.801,v+t*.581,6.548],.042,gold,S.gilt,6)
  }
  m.box(u,3.83,6.578,1.417,.427,.155,black,S.grate)
  for(const r of [-1,1])m.box(u+r*.848,1.847,6.601,.047,2.944,.074,gun,S.enamel)
  m.cyl(x*4.484,1.715,9.496,.08,1.32,gun,S.railSteel)
  m.oval(x*4.484,2.486,9.496,.214,.21,.251,x>0?cyan:pink,S.volt,8,4)
 }
 // DJ worktop. The player can take over both platters and the central mixer.
 b.box(0,1.431,7.656,5.932,.806,1.361,tar,S.grate)
 b.box(0,1.893,7.656,6.012,.159,1.417,blue,S.enamel)
 m.box(0,1.887,6.912,5.978,.096,.086,cyan,S.volt)
 m.panel(0,1.493,6.943,5.719,.67,0,pink,S.musicWall)
 for(const s of [-1,1]){
  const x=s*.617
  m.box(x,2.004,8.045,.668,.066,.613,black,S.enamel)
  m.cyl(x,2.05,8.049,.278,.038,gun,S.railSteel,24)
  m.cyl(x,2.073,8.049,.247,.023,black,S.enamel,32)
  for(const r of [.149,.183,.212])f.ring([x,2.086,8.049],r,.005,gun,S.railSteel,32)
  m.cyl(x,2.089,8.049,.093,.014,s>0?cyan:pink,S.strip,18)
  f.cyl(x,2.111,8.049,.012,.026,gold,S.gilt,8)
  f.cyl(x+s*.307,2.077,7.861,.028,.062,gun,S.railSteel,8)
  m.beam([x+s*.303,2.115,7.861],[x+s*.189,2.107,8.047],.021,gold,S.gilt)
  f.box(x+s*.184,2.098,8.048,.037,.044,.053,white)
  for(let i=0;i<4;i++)f.box(x-s*.302,2.048,7.852+i*.102,.034,.018,.075,i===1?pink:iron,S.strip)
  m.box(s*1.366,2.02,8.009,.56,.111,.562,gun,S.railSteel)
  for(let j=0;j<4;j++)for(let k=0;k<4;k++){
   f.box(s*(1.366+(k-1.5)*.129),2.097,8.009+(j-1.5)*.127,.104,.042,.102,tones[(j*3+k)%4],(k+j)%2?S.volt:S.strip)
  }
  const a=s*2.434
  b.box(a,2.434,7.711,.803,.906,.814,black,S.rubber)
  for(const end of [-1,1]){
   m.tube([a,2.39,7.711+end*.403],[a,2.39,7.711+end*.454],.343,gun,S.enamel,16)
   m.tube([a,2.39,7.711+end*.454],[a,2.39,7.711+end*.471],.271,tar,S.rubber,16)
   f.ring([a,2.39,7.711+end*.472],.289,.027,s>0?pink:cyan,S.volt,18,true)
   f.oval(a,2.39,7.711+end*.474,.146,.146,.041,gun,S.enamel,10,5)
  }
 }
 m.box(0,2.011,8.038,.548,.112,.621,gun,S.railSteel)
 for(let j=-3;j<=3;j++){
  const x=j*.076,z=8.176+.068*sin(j*3.723)
  m.box(x,2.073,8.164,.019,.018,.281,black)
  f.box(x,2.097,z,.062,.032,.033,white,S.enamel)
  for(let k=0;k<3;k++)f.cyl(x,2.096,7.783+k*.079,.022,.061,k?iron:j%2?cyan:lemon,S.enamel,6)
 }
 // Two screens on hinged stands show the live waveform and deck levels.
 for(const x of [-1.414,1.414]){
  m.box(x,2.045,7.426,.073,.127,.097,iron)
  m.box(x,2.183,7.426,.742,.321,.084,black)
  f.panel(x,2.183,7.473,.681,.271,PI,cyan,S.musicWall)
  f.box(x,2.179,7.361,.212,.052,.03,bronze,S.gilt)
 }
}
function ceiling(b:Batch,m:Batch,f:Batch){
 b.box(0,6.315,0,26.532,.177,25.764,black,S.stucco)
 for(let i=-2;i<=2;i++){
  const z=i*4.921
  b.box(0,6.17,z,26.415,.17,.317,iron,S.railSteel)
  const u=11.875
  for(const dir of [-1,1]){
   const d=z+.162*dir
   m.beam([-u,5.567,d],[u,5.567,d],.081,gun,S.railSteel)
   for(let k=0;k<19;k++){
    const x=-u+k*1.25
    m.beam([x,k%2?6.15:5.602,d],[x+1.25,k%2?5.602:6.15,d],.053,gun,S.railSteel)
   }
  }
  for(const v of [-1,1]){
   const x=v*(i%2?6.52:8.916)
   m.box(x,5.421,z,3.779,.049,.09,v===1?pink:cyan,S.volt)
  }
 }
 b.cyl(0,5.699,-.282,.052,1.046,iron,S.railSteel)
 m.oval(0,4.969,-.282,.814,.814,.814,0xaabddd,S.railSteel,18,13,true)
 for(let j=-4;j<=4;j++){
  const y=j*.145,r=Math.sqrt(.827**2-y*y)
  f.ring([0,4.969+y,-.282],r,.019,tar,S.railSteel,28)
 }
 for(let j=0;j<97;j++){
  const angle=j*2.401,h=1.56*(j/97-.5),r=Math.sqrt(.818**2-h*h)
  f.box(r*sin(angle),4.968+h,-.282-r*cos(angle),.117,.106,.058,j%3?tones[j%4]:0xeef7ff,S.volt,angle)
 }
 for(let i=0;i<4;i++){
  const z=3.676+i*.313
  m.box(0,5.741,z,11.571,.061,.067,tones[i],S.volt)
 }
}
function bottle(f:Batch,x:number,y:number,z:number,col:number,h:number,r:number){
 f.cyl(x,y+h*.341,z,r,h*.678,col,S.enamel,7)
 f.cyl(x,y+h*.802,z,r,h*.278,col,S.enamel,7,r*.38)
 f.cyl(x,y+h*.995,z,r*.388,h*.193,col,S.enamel,7)
 f.cyl(x,y+h*.342,z,r+.004,h*.267,white,S.stucco,7)
 f.cyl(x,y+h*1.123,z,r*.434,.038,bronze,S.gilt,6)
}
function counter(b:Batch,m:Batch,f:Batch){
 const x=9.911,z=1.394
 b.box(x, .83,z,1.16,1.193,11.536,teak,S.teak)
 b.box(x,1.452,z,1.397,.117,11.645,0x553333,S.onyx)
 m.box(x-.682,1.353,z,.063,.062,11.504,lemon,S.strip)
 m.box(x-.668,.321,z,.037,.086,11.504,pink,S.volt)
 const shelf=12.31,ink=[0x22917b,0xaf612e,0x209094,0xe4c57d,0xc87542,0x764339]
 b.box(shelf,.851,z,1.202,1.276,10.388,teak,S.teak)
 m.box(shelf+.456,2.738,z,.161,2.934,10.472,glass,S.enamel)
 const r=new RNG(7435)
 for(let j=0;j<4;j++){
  const y=1.53+j*.665
  m.box(shelf,y,z,1.107,.112,10.466,walnut,S.teak)
  m.box(shelf-.486,y-.053,z,.123,.059,10.328,j%2?cyan:pink,S.volt)
  for(let n=0;n<25;n++){
   if(n%7===0&&j%2===0)continue
   const v=z+(n-12)*.392,h=r.range(.294,.449),c=ink[r.int(6)]
   bottle(f,shelf+r.range(-.218,.059),y+.058,v,c,h,r.range(.072,.119))
  }
 }
 for(const s of [-1,0,1])m.box(shelf+.033,2.742,z+s*5.237,1.214,2.896,.116,teak,S.teak)
 m.box(shelf,4.207,z,1.327,.147,10.841,blue,S.enamel)
 b.box(shelf-.146,4.709,z,1.091,1.044,8.036,tar,S.enamel)
 m.label(shelf-.707,4.71,z,7.933,.884,-PI*.5,riverMark+42)
 for(let j=0;j<7;j++){
  const v=z+(j-3)*1.617
  m.cyl(x,5.217,v,.029,1.865,black,S.railSteel,6)
  m.cyl(x,4.192,v,.439,.537,bronze,S.gilt,8,.061)
  m.cyl(x,3.897,v,.399,.052,0xffd49d,S.strip,8)
  for(let k=0;k<2;k++){
   const q=v+.454*k-.21
   f.cyl(x-.203,1.535,q,.172,.043,red,S.cloth,8)
   f.cyl(x-.203,1.661,q,.066,.233,0xeab269,S.enamel,9,.094)
   f.cyl(x-.203,1.778,q,.086,.012,k?pine:lemon,S.enamel,8)
  }
  f.box(x-.627,.824,v,.077,.831,.077,gold,S.gilt)
 }
 m.box(x+.018,1.755,z-1.386,.173,.501,.959,iron,S.enamel)
 m.box(x-.083,1.752,z-1.386,.043,.41,.824,cyan,S.strip)
}
const pine=0x267878
function seats(b:Batch,m:Batch,f:Batch){
 for(const [i,d] of tablePods.entries()){
  const x=boothU,u=x+2.37
  b.box(x,.421,d,1.253,.391,3.762,walnut,S.teak)
  for(const j of [-1,0,1]){
   m.box(x,.703,d+j*1.21,1.38,.239,1.184,velvet,S.cloth)
   m.box(x-.598,1.162,d+j*1.21,.287,.878,1.186,velvet,S.cloth)
   for(const k of [-1,1])f.oval(x-.414,1.21,d+j*1.21+.27*k,.053,.053,.053,bronze,S.gilt,6,3)
  }
  for(const s of [-1,1])m.box(x,.894,d+s*1.801,1.334,.556,.217,red,S.cloth)
  b.box(u,.524,d,.571,.643,1.173,gun,S.enamel)
  b.box(u,.892,d,1.458,.126,2.122,teak,S.teak)
  m.box(u,.778,d,1.339,.077,2.02,i%2?cyan:pink,S.volt)
  m.cyl(u,1.122,d,.123,.327,lemon,S.strip)
  m.cyl(u,1.318,d,.172,.117,bronze,S.gilt,8,.083)
  for(const s of [-1,1]){
   bottle(f,u+.244*s,.964,d+.586*s,s>0?pine:gold,.388,.116)
   f.cyl(u-.319*s,1.064,d+.52*s,.083,.223,cream,S.enamel,8,.099)
  }
  const v=-12.671
  m.box(v,2.762,d,.231,4.755,4.037,iron,S.enamel)
  m.panel(v+.123,3.168,d,3.514,3.113,PI*.5,0x661223,S.musicWall)
  m.box(v+.169,1.372,d,.211,.071,3.95,violet,S.volt)
 }
 for(const [x,z] of anchorSeats){
  b.cyl(x,.664,z,.677,.866,walnut,S.teak,10,.87)
  m.cyl(x,1.182,z,1.317,.124,teak,S.teak,12)
  m.cyl(x,1.083,z,1.232,.079,x>0?cyan:pink,S.volt,12)
  b.cyl(x,1.453,z,.101,.421,lemon,S.strip,8)
  for(const s of [-1,1])bottle(f,x+s*.583,1.24,z-.427,teak,.341,.102)
 }
}
function listening(b:Batch,m:Batch,f:Batch){
 const u=-9.313,d=-10.702
 b.box(u,.713,d,7.633,1.017,1.089,teak,S.teak)
 b.box(u,1.246,d,7.677,.095,1.21,tar,S.enamel)
 m.box(u-.016,1.163,d+.597,7.645,.053,.061,cyan,S.volt)
 b.box(u,3.005,-12.356,7.226,4.684,.33,tar,S.enamel)
 for(let i=0;i<9;i++){
  const x=u+(i%3-1)*1.286,y=3.43-Math.floor(i/3)*1.197
  m.box(x,y+.373,-12.081,1.176,1.149,.193,gold,S.gilt)
  album(m,x,y+.373,-11.978,1.122,1.122,i,PI)
  f.box(x,y-.23,-12.036,1.27,.057,.47,blue,S.enamel)
 }
 m.label(u,4.816,-12.114,4.712,.58,PI,riverMark+8)
 for(const s of [-1,1]){
  const x=u+s*2.871
  m.box(x,2.724,-11.936,1.168,2.701,.546,black,S.enamel)
  for(const y of [2.166,3.357]){
   m.tube([x,y,-11.691],[x,y,-11.516],.473,gun,S.railSteel,14)
   m.tube([x,y,-11.509],[x,y,-11.442],.315,tar,S.enamel,14)
   m.ring([x,y,-11.431],.398,.051,s>0?lemon:violet,S.volt,16,true)
  }
  m.box(u+s*.913,1.299,d,1.364,.127,.908,blue,S.enamel)
  m.cyl(u+s*.913,1.393,d,.441,.067,black,S.enamel,24)
  m.cyl(u+s*.913,1.444,d,.133,.047,s>0?pink:cyan,S.strip)
  for(let i=0;i<6;i++)f.box(u+s*(1.74+i*.053),1.343,d-.082,.031,.119,.622,tones[i%4],S.enamel)
 }
}
const cream=0xf9d69d
export function clubRoom(sc:Pick<StreetBuilder,'glow'>,b:Batch,m:Batch,f:Batch){
 m.tile(0,.231,0,26.299,25.425,0x17131f,S.onyx)
 m.tile(0,.24,-.223,13.552,13.115,0xff3388,S.danceFloor,0,[0,0,1,1])
 m.tile(0,.232,-10.807,5.14,6.415,0x59102e,S.cloth)
 for(const s of [-1,1]){
  const x=s*13.055
  b.box(x,3.123,0,.136,5.821,25.604,blue,S.stucco)
  if(s===1)b.box(0,3.126,12.566,26.243,5.821,.116,tar,S.stucco)
  m.box(s*6.882,.246,-.217,.084,.022,13.419,s>0?pink:cyan,S.volt)
  m.box(0,.244,-.217+s*6.609,13.621,.027,.073,s>0?cyan:pink,S.volt)
  b.box(s*4.732,2.774,-12.384,.771,5.321,.722,tar,S.enamel)
  m.box(s*4.732,3.013,-11.957,.312,3.611,.134,cyan,S.volt)
  for(let i=-5;i<=5;i++){
   const d=i*2.267
   m.box(x-s*.13,5.107,d,.237,.799,1.864,black,S.enamel)
   m.box(x-s*.255,5.109,d,.087,.119,1.734,tones[(i+6)%4],S.volt)
  }
  sc.glow(atHouse(s*9.743,1.431),10.491,s>0?0xd06221:0xf91d5c,.559)
  sc.glow(atHouse(5.424*s,-4.873),11.537,s>0?0x931dfd:0x185beb,.639)
  sc.glow(atHouse(3.667*s,7.26),8.61,s<0?0xec276a:0x1cc2fe,.593)
 }
 sc.glow(atHouse(-8.716,-10.491),7.212,0xff9939,.581)
 stage(b,m,f);ceiling(b,m,f);counter(b,m,f);seats(b,m,f);listening(b,m,f)
}
export function wakeHouse(sc:StreetBuilder,b:Batch,m:Batch,f:Batch){
 const {x,z}=tavern
 b.place(x,0,z,clubFacing,()=>m.place(x,0,z,clubFacing,()=>f.place(x,0,z,clubFacing,()=>{
  shell(sc,b,m,f)
  clubRoom(sc,b,m,f)
 })))
}
