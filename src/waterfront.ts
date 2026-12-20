import {add,Batch,between,Ink,S,V} from './geometry'
import {abs,at,clamp,cos,dist,dist2,floor,lerp,max,min,offset,P,RNG,sin,TAU} from './math'
import {DETAIL,FINE,SMALL} from './render'
import type {StreetBuilder} from './roads'
import {plantStreet,shrub} from './greenery'
import type {palm} from './architecture'
import {markUV} from './marks'
import {trees,kiosks,cafes,seats,westEnd,eastEnd,quayEdge,marquee,sentinel,showSpot} from './quay'
import {kirin} from './kirin'
import {mealTable} from './market'
import {booths} from './quay'
const brass=0xce9855,bronze=0x794036,ink=0x192e31,iron=0x2e484b,ivory=0xf3d9ad,pale=0xffefd9,wood=0x975237,teal=0x127478
const pi=Math.PI,side=[-1,1]
function slab(sc:StreetBuilder,b:Batch,f:Batch){
 b.tile(-156.426,.158,0,16.747,150,0xc7bdab,S.quay)
 b.tile(-156.426,.158,160,16.747,112,0xd7c8b7,S.quay)
 const left=-164.79
 for(const [z0,z1] of [[-75,75],[104,216]])for(const x of [left+1.32,left+5.87]){
  b.tile(x,.168,(z0+z1)/2,.276,z1-z0,iron,S.ivory)
  b.tile(x,.172,(z0+z1)/2,.05,z1-z0,brass,S.celadon)
 }
 const n=232
 const step=(eastEnd-westEnd)/n
 for(let i=0;i<n;i++){
  const z=westEnd+step*i,v=z+step
  const x=quayEdge(z),a=quayEdge(v)
  const p:V=[x,.168,z],q:V=[a,.168,v]
  b.quad([-148.066,.168,z],[-148.066,.168,v],q,p,0xd0c1a8,S.quay)
  b.quad(p,q,[a,-2.64,v],[x,-2.64,z],0x737e82,S.concrete)
  for(const y of [-.526,.087])b.beam([x,y,z],[a,y,v],y<0?.125:.343,y<0?0x41f4cf:ivory,y<0?S.strip:S.ivory)
  b.beam([x,.24,z],[a,.24,v],.17,teal,S.ivory)
  b.beam([x,.965,z],[a,.965,v],.073,brass,S.celadon)
  b.beam([x,.892,z],[a,.892,v],.026,0xffca67,S.strip)
  for(let j=0;j<3;j++)f.beam([x,.4+j*.15,z],[a,.4+j*.15,v],.026,iron,S.chrome)
  if(i%3===0)b.cyl(x,.54,z,.055,.936,iron,S.paint,6)
  if(i%12===1){
   b.cyl(x,.613,z,.116,1.264,ink,S.paint,9)
   b.oval(x,1.207,z,.133,.098,.133,ivory,S.lamp,9)
   sc.glow(at(x,z),6.45,0xffb45d,.463)
  }
 }
 for(const [q,size] of [[sentinel,6.738],[showSpot,3.184]] as const){
  for(const r of [size,size+.43,size+.57])b.ring([q.x,.178,q.z],r,.062,brass,S.celadon,72)
  for(let j=0;j<36;j++){
   const t=j*TAU/36
   const v=(d:number,a:number):V=>[q.x+(size+d)*cos(a),.189,q.z+(size+d)*sin(a)]
   b.tri(v(.738,t-.057),v(1.024+(j%3?.018:.346),t),v(.738,t+.057),teal,S.ivory)
  }
 }
}
function refreshments(b:Batch,f:Batch,flowers:Batch,sc:StreetBuilder,rng:RNG){
 const span=3.41
 for(const [i,q] of kiosks.entries()){
  const c=booths[i].accent,yaw=-pi/2
  b.place(q.x,.158,q.z,yaw,()=>f.place(q.x,.158,q.z,yaw,()=>{
   b.box(0,.123,0,6.94,.248,3.141,ink,S.paint)
   b.box(0,.516,0,6.781,.876,3.05,c,S.paint)
   b.box(0,.93,-1.138,7.071,.144,1.165,ivory,S.ivory)
   b.box(0,.801,-1.57,6.741,.047,.021,ivory,S.lamp)
   b.box(0,.249,-1.543,6.727,.058,.041,ivory,S.strip)
   for(let k=-14;k<=14;k++)f.box(k*.219,.486,-1.541,.024,.413,.033,ivory,S.matte)
   b.box(0,1.847,1.368,6.719,2.864,.28,wood,S.teak)
   b.box(0,1.783,1.166,6.626,1.687,.16,ink,S.rubber)
   for(const s of side){
    b.box(span*s,1.537,0,.147,3.096,3.041,c,S.paint)
    b.panel((span+.087)*s,1.719,0,2.839,.711,pi*.5*s,ivory,S.signLight,markUV(116+i))
    b.box(s*3.215,1.88,-1.459,.128,2.567,.119,brass,S.celadon)
    b.box(s*3.256,.554,-1.557,.164,.799,.084,brass,S.celadon)
    b.box(s*3.261,3.187,0,.102,.478,3.162,teal,S.paint)
   }
   b.box(0,3.171,-.156,7.086,.27,3.723,c,S.paint)
   b.box(0,3.289,-.146,7.105,.049,3.76,ivory,S.ivory)
   b.box(0,3.881,-1.876,5.324,1.284,.141,ink,S.paint)
   b.panel(0,3.891,-1.957,5.272,1.238,0,pale,S.signLight,markUV(116+i))
   b.panel(0,2.144,1.061,2.76,.69,0,0xb7bdb1,S.signLight,markUV(121+i))
   b.panel(0,2.167,1.517,5.44,1.296,pi,pale,S.signLight,markUV(116+i))
   // Striped, scalloped canvas awning and a recessed warm light strip.
   for(let j=0;j<22;j++){
    const x=(j/22-.5)*7.092,u=x+7.092/22,h=j%2?c:pale
    b.quad([x,3.04,-1.51],[u,3.04,-1.51],[u,2.82,-2.323],[x,2.82,-2.323],h,S.cloth)
    b.quad([x,2.698,-2.323],[u,2.698,-2.323],[u,2.829,-2.323],[x,2.829,-2.323],h,S.cloth)
    b.oval((u+x)*.5,2.711,-2.323,.164,.105,.016,h,S.cloth,8,4)
   }
   b.box(0,2.919,-1.658,6.725,.062,.088,0xffe8a2,S.lamp)
   for(const s of side){
    const left=s<0
    for(const a of [0,1,2])f.box(2.435*s,1.179+.451*a,.756,1.605,.071,.461,ivory,S.ivory)
    for(let k=0;k<3;k++)for(let j=0;j<7;j++){
     const base=1.217+k*.451,x=(1.779+j*.214)*s,h=rng.range(.15,.354)
     const tint=rng.pick([0x76c292,0xefb847,0xca5133,0x6195b2,0xbaa36b])
     f.cyl(x,base+.5*h,.682,.063,h,tint,S.celadon,7,.081)
     f.cyl(x,base+h,.682,.04,.073,ivory,0,6)
     f.cyl(x,base+.42*h,.682,.078,.041,pale)
    }
    for(let j=0;j<3;j++){
     const x=s*(2.388+.249*j)
     const h=left?.923:.63
     f.cyl(x,1+h*.5,-.985,.104,h,iron,S.chrome,9)
     f.cyl(x,1.11+h*.5,-.986,.121,h*.81,rng.pick([0xffb33e,0xde5323,0x95a758]),S.celadon,10)
     f.cyl(x,1.093+h,-.985,.122,.04,ink,S.paint,10)
    }
    f.cyl(2.704*s,1.002,-1.011,.39,.082,iron,S.chrome,12)
   }
   const fruit=[[0x47752b,0xfba229,0xacc72a],[0x75452c,0xd68d44],[0xb3313f,0xe68d66],[0x99c13f,0xe1d959],[0xe3d4a6,0xb38247]][i]
   for(let j=0;j<3;j++){
    const x=-1.757+j*.63
    b.box(x,1.126,-1.19,.608,.232,.696,wood,S.teak)
    for(let n=0;n<9;n++)f.oval(x+(n%3-1)*.17,1.257+.06*rng.next(),-1.19+(floor(n/3)-1)*.173,.101,.116,.11,rng.pick(fruit),S.ivory,8,5)
    f.oval(x-.067,1.381,-1.193,.113,.120,.111,rng.pick(fruit),S.ivory,8,5)
   }
   b.box(1.168,1.158,-1.221,1.433,.373,.093,ink,S.paint)
   b.panel(1.168,1.167,-1.271,1.371,.327,0,0xbcb9bd,S.signLight,markUV(121+i))
   for(let j=0;j<5;j++){
    const x=1.37+j*.147
    f.cyl(x,1.108,-1.474,.053,.18,ivory,S.ivory,11,.067)
    f.cyl(x,1.146,-1.474,.066,.057,c,S.celadon,11)
    f.cyl(x,1.207,-1.474,.076,.018,pale,S.matte,11)
    f.tube([x,1.203,-1.47],[x+.086,1.364,-1.452],.008,c,S.paint,6)
   }
   for(let j=-2;j<=2;j++){
    const x=j*1.145
    b.cyl(x,2.78,-.36,.012,.576,ink,0,5)
    b.cyl(x,2.49,-.36,.197,.207,c,S.celadon,12,.108)
    b.oval(x,2.388,-.36,.105,.097,.105,0xffcd78,S.lamp,9,5)
   }
  }))
  for(let j=-4;j<=4;j++)shrub(flowers,q.x+1.61,q.z+j*.802,rng,4+j*j%3,rng.range(.84,1.372))
  sc.glow(at(q.x-1.94,q.z),8.3,0xffb861,.746)
  sc.shade(q,7.42,12.6,.743)
 }
 for(const [j,a] of cafes.entries())mealTable(b,a.x,a.z,true,j%2?teal:0xca4b32)
}
function signs(b:Batch,f:Batch,sc:StreetBuilder){
 b.place(marquee.x,.17,marquee.z,pi/2,()=>{
  b.box(0,.154,0,3.681,.307,1.014,ivory,S.ivory)
  b.box(0,1.754,0,3.572,2.917,.842,ink,S.paint)
  for(const s of side){
   b.box(s*1.731,1.763,0,.069,2.943,.871,brass,S.celadon)
   b.box(s*1.636,1.794,-.421,.036,2.6,.025,teal,S.neon)
   b.panel(0,2.476,.429*s,3.129,.793,s<0?0:pi,pale,S.signLight,markUV(126))
   b.panel(0,1.211,.429*s,2.974,.738,s<0?0:pi,pale,S.signLight,markUV(127))
  }
  b.cyl(0,3.261,0,.078,.21,teal,S.chrome,8)
  b.oval(0,3.534,0,.283,.283,.283,0xffb54b,S.lamp,13,9)
 })
 sc.glow(marquee,8.54,0x73ddee,.66)
 // Fairy lights run from post to post and stay off the unobstructed sightline.
 for(const [z1,z2,x,zstep] of [[-69,-28,-155.684,2],[108,189,-159.78,4],[25,69,-151.931,2]]){
  for(let k=0;k<=zstep;k++){
   const z=lerp(z1,z2,k/zstep)
   b.cyl(x,2.191,z,.064,4.072,iron,S.paint,8)
   b.cyl(x,.437,z,.135,.738,ink,S.paint,8)
   b.cyl(x,4.116,z,.116,.256,brass,S.celadon,9)
   if(k===zstep)continue
   const p=(u:number):V=>[x,4.183-.703*4*u*(1-u),z+(z2-z1)*u/zstep]
   for(let i=0;i<18;i++){
    const a=p(i/18),d=p((i+1)/18)
    b.beam(a,d,.017,iron,S.rubber)
    b.oval(a[0],a[1]-.093,a[2],.054,.079,.056,i%6===2?0x39dce2:0xffba53,S.neon,6,4)
    f.cyl(a[0],a[1]-.018,a[2],.032,.06,ink,S.rubber,6)
    if(i%5===2)sc.glow(at(a[0],a[2]),7.758,0xffba69,.214)
   }
  }
 }
}
function streetscape(b:Batch,f:Batch){
 for(const a of seats)b.place(a.x,.153,a.z,pi*.5,()=>{
  for(const s of side){
   b.box(1.06*s,.22,0,.108,.442,.634,ink,S.paint)
   b.box(1.06*s,.629,.258,.08,.78,.112,iron,S.paint)
   b.box(1.06*s,.669,-.058,.092,.084,.684,brass,S.chrome)
  }
  for(let j=0;j<5;j++)b.box(0,.414,-.278+j*.131,2.55,.094,.114,wood,S.teak)
  for(let j=0;j<3;j++)b.box(0,.627+j*.156,.292,2.51,.136,.085,wood,S.teak)
 })
}
export function waterfront(sc:StreetBuilder,palmTree:typeof palm){
 const base=new Batch(),mid=new Batch(),f=new Batch(),bot=new Batch()
 const rng=new RNG(67139)
 slab(sc,base,f)
 streetscape(mid,f)
 refreshments(mid,f,bot,sc,rng)
 signs(mid,f,sc)
 kirin(sc)
 for(const q of trees){
  base.cyl(q.x,.32,q.z,.874,.407,ivory,S.ivory,16,1.083)
  base.cyl(q.x,.5,q.z,.954,.099,iron,S.rubber,15)
  palmTree(base,q.x,q.z,rng.range(8.7,12.43),rng,.35)
  for(let j=0;j<5;j++)shrub(bot,q.x+.547*cos(j*TAU/5),q.z+.547*sin(j*TAU/5),rng,j%2?4:7,rng.range(.883,1.25),.491)
  sc.shade(q,4.319,4.38,.7);sc.glow(q,7.77,0xfabaa1,.653)
 }
 sc.attach(base,0,833,-148,67)
 sc.attach(mid,SMALL,381,-148,65)
 sc.attach(f,DETAIL,335,-148,65)
 plantStreet(sc,new Batch(),bot,new Batch(),-149,64)
}
