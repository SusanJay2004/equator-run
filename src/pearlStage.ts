import {Batch,S,tone,V} from './geometry'
import {cos,sin,TAU,RNG} from './math'
import {labelUV} from './eastIndex'
import {lineAt,stageEast} from './townPlan'
import {archEnds,blocks,chairWidth,trussLines} from './pearlPlan'
import {Works,placeWork} from './estates'
import {paperLantern,sweptRoof} from './peonyHouse'
import {flowerPot} from './porcelainRow'
import type {StreetBuilder} from './roads'

const coral=0xf53428,verm=0xb3201c,wine=0x611329,wood=0x50191b,brick=0x963923
const pine=0x00605c,ink=0x151622,silk=0xf7dfbf,cyan=0x28c5b2,jade=0x0b454d
const trim=0xe69234,gold=0xffc34c,milk=0xffefd1,metal=0x85969d,brass=0xab6331,night=0x1a2230

// Panels of folded brocade, drawn back with a cord at the waist. The
// painted canvas hangs two metres behind the path taken by the dragon.
function curtains(t:Works){
 const {base,style,mid,near}=t
 base.box(0,5.38,-2.18,19.94,10.47,3.87,wood)
 base.panel(0,5.291,-4.155,20.04,9.842,0,0xffffff,S.theatre,[.002,.003,.998,.997])
 for(const s of [-1,1]){
  base.box(s*9.755,5.523,-7.376,2.462,9.912,6.559,wine,S.silk)
  for(let r=0;r<2;r++){
   const width=1.856-r*.669,out=9.8-r*.792
   const point=(u:number,v:number):V=>{
    const curl=(v-.368)**2*2.71
    return [s*(out+width*(1-u)*.61-(.553+curl)*u-.178*sin(u*18)),1.53+v*8.84,-9.409-r*.386+sin(u*51+v)*.197+.161*cos(v*6)]
   }
   for(let j=0;j<14;j++){
    const v=j/14,w=(j+1)/14
    for(let k=0;k<24;k++){
     const u=k/24,m=(k+1)/24
     const a=point(u,v),b=point(m,v),c=point(m,w),d=point(u,w)
     style.quad(a,b,c,d,tone(r?verm:wine,.897+.167*sin(k*2.1)),S.silk,[u,v,m,w])
     if(k===23)mid.beam(b,c,.078,gold,S.gilt)
     if(j===5)mid.beam(a,b,.112,gold,S.gilt,.222)
    }
   }
  }
  for(let j=0;j<3;j++){
   const x=s*(8.547+j*.093)
   near.cyl(x,4.391-j*.156,-10.096,.023,.885,gold,S.gilt,6)
   near.cyl(x,3.921-j*.156,-10.096,.042,.346,trim,S.gilt,6,.127)
  }
 }
 for(let j=-3;j<=3;j++){
  const x=j*2.709
  for(let k=0;k<16;k++){
   const p=(u:number):V=>[x+2.763*(u-.5),9.688-.556*sin(Math.PI*u),-10.353-.061*sin(u*TAU*4)]
   const u=k/16,v=(k+1)/16,a=p(u),b=p(v)
   style.quad(b,a,[a[0],10.433,a[2]],[b[0],10.433,b[2]],tone(verm,.926+.092*sin(k*1.57)),S.silk,[u,0,v,1])
   mid.beam(a,b,.071,gold,S.gilt)
   if(k%2===1)near.cyl(a[0],a[1]-.129,a[2],.031,.244,trim,S.gilt,5,.052)
  }
 }
 for(let k=-3;k<=2;k++)paperLantern(t,k*2.709+1.354,9.767,-10.672,.478)
}
function drum(t:Works,x:number,z:number){
 const {mid:b,near:f}=t
 for(const j of [-1,1]){
  b.beam([x+j*.632,.184,z-.51],[x-j*.339,1.078,z+.219],.127,wood,S.teak)
  b.beam([x+j*.632,.184,z+.51],[x-j*.339,1.078,z-.219],.127,wood,S.teak)
 }
 b.cyl(x,.79,z,.78,.237,brick,S.enamel,18)
 b.cyl(x,1.135,z,.671,.562,verm,S.enamel,22,.849)
 b.cyl(x,1.723,z,.849,.614,verm,S.enamel,22,.691)
 b.cyl(x,2.031,z,.691,.038,silk,S.ivory,22)
 for(const h of [.916,1.91,2.008]){
  const r=h>1.993?.716:.744
  b.cyl(x,h,z,r,.081,wood,S.teak,22,r,false)
  if(h<2)for(let k=0;k<19;k++){
   const ang=k*TAU/19
   f.oval(x+r*cos(ang),h,z+r*sin(ang),.032,.035,.032,gold,S.gilt,5,3)
  }
 }
 for(const i of [0,1])f.tube([x-.362,2.083,z-.299+i*.106],[x+.059+i*.105,2.081,z+.451],.031,trim,S.teak,6,.019)
}
function loudspeaker(b:Batch,x:number,z:number,side:number){
 b.place(x,0,z,-side*.052,()=>{
  const yaw=Math.PI/2
  for(let i=0;i<2;i++){
   const y=1.092+i*1.8
   b.box(0,y,0,1.796,1.796,1.091,ink,S.rubber)
   b.panel(0,y,-.551,1.739,1.739,0,night,S.grate)
   b.tube([0,y,-.566],[0,y,-.589],.632,0x0f1217,S.rubber,16,.623)
   b.tube([0,y,-.591],[0,y,-.641],.347,0x2d2d38,S.rubber,14,.219)
   b.ring([0,y,-.612],.59,.045,0x4e504f,S.chrome,16,true)
   for(const s of [-1,1]){
    b.panel(.904*s,y,0,.42,.119,s*yaw,metal,S.chrome)
    b.box(.789*s,y-.794,-.558,.158,.072,.044,metal,S.chrome)
   }
  }
  b.box(0,3.969,0,1.44,.387,.834,ink,S.rubber)
  b.panel(0,3.969,-.422,1.26,.274,0,0x4d4e57,S.grate)
 })
}
function seatRow(t:Works,x:number,z:number,row:number,h:number){
 const {mid,near}=t
 const color=[0xcd241b,0xe93727,0xc52d1e,0xb82323,0xf44025][(row+h)%5]
 for(const s of [-1,1])mid.box(x,.474,z+s*.174,5.224,.041,.039,metal,S.chrome)
 for(let i=-3;i<=3;i++){
  const a=x+i*chairWidth
  mid.box(a,.598,z,.557,.069,.464,color,S.enamel)
  mid.box(a,.96,z-.211,.563,.304,.082,color,S.enamel)
  mid.panel(a,1.011,z-.257,.202,.04,0,wood,S.matte)
  for(const j of [-1,1]){
   near.tube([a+.216*j,.201,z+.234],[a+.216*j,1.109,z-.21],.024,metal,S.chrome,5)
   near.tube([a+.216*j,.197,z-.254],[a+.216*j,.62,z+.209],.024,metal,S.chrome,5)
  }
 }
}
function backstage(t:Works,s:number,r:RNG){
 const {base,style,mid,near}=t
 const x=s*14.293
 base.box(x,5.009,12.737,7.667,9.695,.762,jade,S.stucco)
 style.panel(x,3.573,12.349,6.798,5.079,0,0x78231d,S.blinds,[0,0,1,38])
 style.panel(x,3.422,13.15,5.579,4.16,Math.PI,0x953828,S.silk)
 mid.panel(x,4.5,13.18,4.76,1.532,Math.PI,0xaf0000,S.streetSign,labelUV(29))
 // A rack of robes and embroidered collars in a row, each robe hung by
 // the shoulders. Dressing table lamps sit around the looking glasses.
 for(const j of [-1,1]){
  near.cyl(x+j*2.51,1.237,7.85,.043,2.11,metal,S.chrome,6)
  near.box(x+j*2.51,.232,7.85,.107,.106,1.121,metal,S.chrome)
 }
 mid.tube([x-2.545,2.228,7.85],[x+2.545,2.228,7.85],.041,brass,S.gilt,7)
 for(let k=0;k<8;k++){
  const u=x+(k-3.5)*.575,h=r.range(1.191,1.457),color=[verm,cyan,gold,wine,pine,brick,0x60529e,0xec5970][k]
  near.place(u,0,7.85,.916+.137*sin(k*5),()=>{
   near.tube([0,1.937,0],[0,2.228,0],.024,metal,S.chrome,5)
   for(const j of [-1,1]){
    near.beam([0,2.019,0],[j*.612,1.727,0],.048,brass,S.gilt)
    near.beam([j*.281,1.841,0],[j*.58,1.227,0],.234,color,S.silk,.306)
    near.beam([j*.144,1.94,-.131],[-j*.144,j<0?1.618:1.426,-.14],.043,silk,S.silk)
   }
   near.box(0,1.941-h*.5,0,.627,h,.217,color,S.silk)
   near.box(0,1.967-h,0,.648,.051,.226,gold,S.gilt)
  })
 }
 mid.box(x,.694,3.475,4.85,.996,.951,brick,S.teak)
 mid.box(x,1.149,3.475,4.948,.139,1.025,wood,S.teak)
 for(let i=-1;i<2;i++){
  const u=x+i*1.613
  mid.box(u,1.943,3.837,1.368,1.483,.169,brass,S.gilt)
  mid.panel(u,1.971,3.741,1.17,1.261,0,0x7693ac,S.chrome)
  for(const j of [-1,1])for(let k=0;k<6;k++)near.oval(u+j*.642,1.357+k*.227,3.748,.055,.055,.054,milk,S.strip,6,4)
  for(let k=0;k<6;k++){
   const n=r.range(.067,.268)
   near.cyl(u+r.range(-.59,.59),1.223+n*.5,3.383+r.range(-.236,.299),.067,n,k%2?gold:wine,k%2?S.gilt:S.enamel,8)
  }
 }
 drum(t,x,-4.771)
 loudspeaker(mid,s*11.85,-10.026,s)
 for(const u of archEnds)for(const z of trussLines){
  const vx=u*s
  style.cyl(vx,5.1,z,.236,9.859,brick,S.enamel,10)
  mid.cyl(vx,.738,z,.281,1.074,wood,S.teak,9)
  for(const y of [.263,1.247,4.626,7.37,9.036,9.642])mid.cyl(vx,y,z,.268,.095,gold,S.gilt,10)
  if(z<11)for(const a of [-1,1])mid.beam([vx,7.836,z],[vx-a*1.637,9.881,z],.149,brass,S.teak)
 }
 // Plaited side curtains and lanterns draw a visitor towards the dressing table.
 for(let i=0;i<3;i++){
  const z=(trussLines[i]+trussLines[i+1])*.5
  const w=trussLines[i+1]-trussLines[i]-.521
  style.panel(18.213*s,8.909,z,w,2.196,s*Math.PI/2,verm,S.silk)
  style.panel(18.13*s,8.882,z,w,2.227,-s*Math.PI/2,wine,S.silk)
  mid.box(18.166*s,7.809,z,.177,.134,w+.25,gold,S.gilt)
  for(let j=-1;j<=1;j++){
   const q=z+j*w*.313
   mid.cyl(s*18.272,7.106,q,.018,1.696,brass,0,5)
   paperLantern(t,s*18.272,6.056-.225*(1-Math.abs(j)),q,1.21,j?coral:gold)
  }
 }
}
function entrance(t:Works,x:number,z:number){
 const {mid,near}=t
 mid.box(x,.636,z,2.573,.889,1.063,wine,S.silk)
 mid.box(x,1.113,z,2.685,.087,1.203,wood,S.teak)
 mid.panel(x,.73,z-.542,1.732,.55,0,0xd00000,S.streetSign,labelUV(29))
 for(const j of [-1,1]){
  mid.cyl(x+j*1.076,1.424,z,.044,2.316,gold,S.gilt,7)
  paperLantern(t,x+j*.967,1.831,z-.531,.461)
 }
 mid.box(x,2.58,z,2.905,.172,1.539,pine,S.enamel)
 mid.box(x,2.466,z-.703,2.847,.186,.067,trim,S.gilt)
 for(let i=-2;i<3;i++){
  near.box(x+i*.291,1.227,z,.273,.157,.418,silk,S.ivory)
  near.panel(x+i*.291,1.221,z-.216,.22,.017,0,i%2?coral:pine,S.paint)
 }
}
function plaza(t:Works,sc:Pick<StreetBuilder,'glow'|'shade'>,r:RNG){
 const {base,style,mid,near}=t
 base.tile(0,.186,-6.51,48.3,47.775,0xb59772,S.cobbles)
 base.tile(0,.197,-15.838,36.4,27.651,0x886055,S.cobbles)
 for(const s of [-1,1]){
  style.tile(s*1.427,.217,-18.689,.114,22.156,trim,S.gilt)
  style.tile(s*19.671,.212,-6.51,.278,46.597,brick,S.teak)
  style.tile(s*20.141,.211,-6.51,.127,46.597,wine,S.teak)
  for(const v of [-13.7,-20.37]){
   mid.cyl(s*18.21,3.184,v,.078,6.115,0x374744,S.chrome,7)
   mid.cyl(s*18.21,.721,v,.149,1.045,brick,S.teak,8)
  }
  flowerPot(near,s*14.081,.21,-26.283,1.671,r,coral)
  entrance(t,s*17.591,-25.966)
  sc.glow(lineAt(stageEast,s*16.361,-25.314),7.51,0xffb526,.895)
 }
 for(const z of [-13.7,-20.37]){
  const a=(u:number):V=>[18.21*u,5.351+.831*u*u,z]
  for(let j=0;j<24;j++){
   const u=2*j/24-1
   const p=a(u),q=a(u+1/12)
   if(z> -15){
    if(j===6||j===18)mid.tube(p,[Math.sign(u)*9.564,9.663,-10.297],.024,ink,0,5)
    if(j>=6&&j<18)continue
   }
   mid.tube(p,q,.024,ink,0,5)
   if(j>0&&j!==12){
    near.cyl(p[0],p[1]-.086,z,.038,.113,ink,S.matte,6)
    near.oval(p[0],p[1]-.204,z,.072,.099,.072,j%2?0xffba4d:0xffdd99,S.strip,6,4)
   }
  }
 }
 for(const a of blocks){
  seatRow(t,a.x,a.z,a.row,a.h)
  sc.shade(lineAt(stageEast,a.x,a.z),5.523,.979,.41)
 }
}
function gridiron(t:Works){
 const {base,mid,near}=t
 base.box(0,9.831,1.536,36.284,.189,24.727,0x253039,S.matte)
 for(let j=-5;j<=5;j++){
  const x=j*3.535
  mid.box(x,9.656,1.547,.196,.234,24.411,wood,S.teak)
  mid.box(x,9.536,1.547,.147,.047,24.461,brass,S.gilt)
 }
 for(let j=0;j<9;j++){
  const z=j*2.849-9.349
  mid.box(0,9.502,z,36.136,.122,.188,brick,S.teak)
  mid.box(0,9.429,z,36.16,.067,.199,wood,S.gilt)
  if(j===0||j===1||j===5)for(let k=-4;k<=4;k++){
   const x=k*4.033
   near.cyl(x,9.337,z,.046,.245,metal,S.chrome,6)
   near.tube([x,9.252,z-.19],[x,9.117,z+.151],.144,ink,S.matte,9,.183)
   near.tube([x,9.112,z+.154],[x,9.1,z+.179],.151,k%2?milk:gold,S.strip,9)
  }
 }
}
function cornice(t:Works){
 const {base,style,mid,near}=t
 sweptRoof(t,0,10.651,1.777,39.46,26.64,3.02,0x1c6359)
 // Raised letterboard at the front ridge with a concertina of fans.
 base.box(0,11.571,-10.912,12.618,3.614,1.976,wood,S.teak)
 sweptRoof(t,0,13.894,-11.247,14.317,3.879,1.053,pine)
 style.box(0,11.532,-12.062,9.147,3.004,.291,gold,S.gilt)
 style.panel(0,11.532,-12.217,8.998,2.841,0,0xeb0000,S.streetSign,labelUV(29))
 for(const j of [-1,1]){
  style.box(j*14.382,9.031,-10.186,7.663,1.949,.218,wine,S.silk)
  for(const y of [8.126,9.828])mid.box(j*14.372,y,-10.395,7.951,.114,.142,gold,S.gilt)
  for(let k=-1;k<=1;k++){
   const x=j*14.411+k*2.408
   paperLantern(t,x,7.16-.236*(1-Math.abs(k)),-10.438,1.116,k?coral:0xffb526)
   mid.cyl(x,7.784,-10.438,.022,1.139,brass,S.gilt,6)
  }
  for(const q of [5.377,14.411]){
   const y=q<8?11.59:9.036,x=j*q,z=q<8?-11.967:-10.462
   const r=q<8?.642:.547
   mid.tube([x,y,z],[x,y,z-.109],r,gold,S.gilt,16)
   mid.tube([x,y,z-.111],[x,y,z-.145],r*.893,q<8?jade:brick,S.enamel,16)
   for(let u=0;u<9;u++){
    const a=TAU*u/9
    near.oval(x+cos(a)*r*.57,y+sin(a)*r*.57,z-.161,r*.159,r*.159,.091,u%2?gold:milk,S.gilt,7,4)
   }
   near.oval(x,y,z-.23,.164,.164,.186,coral,S.ricepaper,9,6)
  }
 }
 for(let i=-16;i<=16;i++){
  const y=10.161,z=-10.821,x=i*.593
  mid.oval(x,y,z,.094,.094,.092,i%4?gold:coral,S.strip,6,4)
 }
}
export function pearlStage(t:Works,sc:Pick<StreetBuilder,'glow'|'shade'>){
 placeWork(t,stageEast,()=>{
  const {base,style,mid,near}=t
  const r=new RNG(57914)
  plaza(t,sc,r)
  base.box(0,5.169,6.189,21.055,10.061,13.209,brick,S.teak)
  base.panel(0,5.444,12.799,20.86,8.98,Math.PI,0xb92e16,S.silk)
  style.panel(0,6.919,12.819,8.91,3.121,Math.PI,0x990000,S.streetSign,labelUV(29))
  base.box(0,.883,.834,21.14,1.41,23.18,wood,S.teak)
  style.box(0,1.591,-5.561,21.22,.126,10.54,brick,S.teak)
  style.box(0,1.069,-10.807,18.636,1.762,.311,wine,S.silk)
  for(const j of [-1,1]){
   style.box(0,1.099+j*.806,-10.961,18.821,.126,.165,gold,S.gilt)
   style.box(0,1.099+j*.611,-10.961,18.721,.078,.146,pine,S.enamel)
  }
  for(let j=-12;j<=12;j++){
   const x=j*.731
   mid.cyl(x,2.011,-10.871,.157,.139,brass,S.gilt,7)
   near.oval(x,2.109,-10.871,.112,.068,.112,j%3?0xffad51:milk,S.strip,7,5)
   mid.ring([x,1.086,-11.084],.268,.047,j%2?trim:gold,S.gilt,4,true)
   mid.tube([x,1.086,-11.141],[x,1.086,-11.099],.092,j%2?jade:gold,S.gilt,8)
  }
  curtains(t)
  for(const s of [-1,1]){
   backstage(t,s,r)
   sc.glow(lineAt(stageEast,14.368*s,-10.289),11.616,0xff962b,1.158)
   sc.glow(lineAt(stageEast,14.379*s,3.197),8.546,0xffcf91,.873)
   sc.glow(lineAt(stageEast,5.583*s,-10.63),9.149,0xff8843,.938)
   sc.glow(lineAt(stageEast,10.231*s,-19.13),10.112,0xffac62,.378)
  }
  gridiron(t)
  cornice(t)
  sc.shade(stageEast,38,26.07,.614)
 })
}
