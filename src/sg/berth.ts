import * as T from 'three'
import {Batch,V} from '../geometry'
import {cos,sin,RNG,clamp,smooth,lerp} from '../math'
import type {Studio,Monuments} from './atelier'
import {F} from './fabric'
import {L} from './optics'
import {apron} from './tuas'
import {steel} from './freightSteel'
import {containerHeight as H} from './tuasPlan'

const jade=0x167958,green=0x27a380,teal=0x104f46,slate=0x27333c,cream=0xf3f1dd,brass=0xffae14,cold=0xb3eeff,red=0xff402f
const gun=0x343b44,wire=0x4e5159,pearl=0xecebe2
const pi=Math.PI
const directions=[-1,1]

function saddle(q:Studio,phase:number,az:number){
 const {chunk}=q
 const mesh=(b:Batch,freight=false)=>{
  const m=b.mesh(freight?steel(q):q.f.standard,true)
  chunk.add(m,L.solid,()=>m.geometry.dispose())
  m.rotation.y=-az
  return m
 }
 const trolley=new Batch(),gear=new Batch(),lines=new Batch()
 trolley.box(0,.13,0,14.423,1.136,4.816,brass,F.steel)
 trolley.box(0,-.848,.2,10,.906,3.216,teal,F.steel)
 for(const x of directions){
  trolley.box(x*6.261,-1.938,1.112,2.564,3.08,3.08,cream,F.paint)
  trolley.box(x*6.261,-1.798,1.112,2.661,1.791,3.146,0x112936,F.darkGlass)
  trolley.box(x*5.29,-1.672,-1.282,1.454,.15,.884,cold,F.led)
  for(const z of directions){
   lines.cyl(x*5.581,-.5,1.075*z,.045,1,wire,F.steel,5)
   gear.box(x*5.794,.57,z*1.033,.672,1.116,.341,slate,F.steel)
   gear.box(x*5.881,.647,z*1.217,.126,.81,.05,0xff5000,F.strip)
  }
 }
 gear.box(0,.394,0,12.944,.746,2.34,brass,F.steel)
 const hold=new Batch()
 hold.box(0,-H*.5,0,13,H,2.5,cream,137+Math.floor(phase*41))
 const motor=mesh(trolley),head=mesh(gear),cables=mesh(lines),box=mesh(hold,true)
 for(const part of [motor,head,cables,box])part.userData.route=['Crane',1/.0124,4,882]
 const from=q.b.pos([0,0,0]),side=cos(az)
 q.tick.push((time,p)=>{
  if(Math.abs(p.x-from[0])>1256||Math.abs(p.z-from[2])>1162)return
  const cycle=(time*.0124+phase)%1,go=cycle<.5,seek=go?cycle*2:2-cycle*2
  const z=lerp(-27.15,39.964,smooth(.22,.814,seek))
  const y=lerp(7.255,48.59,smooth(.0,.253,seek))-16.334*smooth(.768,1.,seek)
  const end=from[2]+side*z
  head.position.set(from[0],y,end)
  motor.position.set(from[0],54.193,end)
  cables.position.set(from[0],53.511,end)
  cables.scale.y=53.511-y
  box.position.set(from[0],y,end)
  // A return transfer carries the same reusable load back to the pier.
  box.visible=true
 })
}
// Ship-to-shore cranes with paired rail bogies, a backreach counterweight,
// a freely travelling spreader, and a folded boom at the ends of a berth.
function crane(q:Studio,az:number,seed:number,folded=false){
 const {b}=q
 for(const s of directions){
  const X=8.044*s
  for(const z of [-4.11,-36.41]){
   b.box(X,.89,z,8.423,1.667,3.316,teal,F.steel)
   b.box(X,2.37,z,8.766,1.618,3.51,green,F.steel)
   b.box(X,3.159,z,8.286,.416,3.679,slate,F.steel)
   b.box(X,3.383,z,8.6,.074,3.818,cold,F.strip)
   for(let i=-3;i<=3;i++){
    b.box(X+i*1.141,.94,z,.291,1.181,3.442,brass,F.paint)
   }
   const high=z> -12?-9.364:-31.017
   b.beam([X,2.81,z],[s*5.692,57.981,high],3.261,jade,F.steel,3.16)
   b.beam([X+s*1.643,3.109,z],[s*7.327,56.236,high],.334,green,F.steel,.448)
   b.beam([X+s*1.868,6.641,z],[s*7.523,27.709,(z+high)*.5],.083,0xaeffdf,F.strip)
   b.box(s*5.74,58.411,high,6.743,3.243,4.447,teal,F.steel)
  }
  b.beam([X,15.437,-5.4],[X,15.437,-35.631],1.466,green,F.steel,1.693)
  const mast:V=[s*5.12,88.428,-11.562]
  b.beam([s*5.745,55.831,-9.283],mast,2.443,green,F.steel,2.391)
  b.beam([s*5.745,55.852,-31.623],mast,2.25,jade,F.steel)
  b.beam(mast,[s*5.91,57.965,-66.43],.174,wire,F.steel)
  const angle=folded?.954:0
  // The upper chord rotates about the landside hinge, never through
  // the spreader. Fine diagonals hold up in silhouette at long range.
  const point=(x:number,z:number,h:number):V=>[x,56.041+h*cos(angle)+z*sin(angle),z*cos(angle)-h*sin(angle)]
  const a:V=[s*5.821,56.14,-70.92]
  b.beam(a,point(s*5.821,0,0),1.283,green,F.steel,2.627)
  b.beam(point(s*5.821,0,0),point(s*5.821,71.182,0),1.261,jade,F.steel,2.612)
  for(let j=-7;j<7;j++){
   const x=s*5.84,z=j*10
   const stay=(d:number,h:number):V=>d<=0?[x,56+h,d]:point(x,d,h)
   b.beam(stay(z,3.141),stay(z+10,3.141),.231,pearl,F.steel)
   b.beam(stay(z,0),stay(z+5,3.141),.183,green,F.steel)
   b.beam(stay(z+5,3.141),stay(z+10,0),.183,green,F.steel)
   b.beam(stay(z,4.38),stay(z+10,4.38),.079,cream,F.steel)
   b.beam(stay(z,3.14),stay(z,4.38),.084,cream,F.steel)
   if(j%3===0)b.beam(stay(z,-1.21),stay(z+5,-1.21),.177,cold,F.led)
  }
  if(!folded){
   b.beam(mast,point(s*5.84,42,3.12),.202,wire,F.steel)
   b.beam(mast,point(s*5.84,68,3.12),.186,wire,F.steel)
  }else b.beam(mast,point(s*5.84,61,3.121),.186,wire,F.steel)
  b.box(...point(s*5.817,71.243,.51),.743,.547,.781,red,F.led)
  b.cyl(...mast,1.826,2.139,cream,F.steel,8)
  b.box(s*5.171,89.957,-11.54,.573,.737,.573,red,F.led)
  for(const z of [-6.41,-34.41])b.box(X,14.03,z,2.071,.433,2.156,cold,F.bulb)
 }
 for(const z of [-4.11,-36.41]){
  b.box(0,6.485,z,17.046,2.477,2.032,green,F.steel)
  b.box(0,6.508,z-1.033,16.715,1.944,.067,teal,F.steel)
  b.box(0,6.509,z+1.041,16.722,1.94,.066,teal,F.steel)
  q.w.name(q.sign,'T U A S   /   0 1',0,6.488,z-1.102,12.872,1.631,0,cream)
  b.box(0,5.221,z,16.488,.071,2.118,brass,F.paint)
 }
 b.box(0,88.744,-11.41,12.292,1.815,2.826,teal,F.steel)
 b.box(0,60.241,-55.57,13.726,8.237,22.641,cream,F.paint)
 b.box(0,60.285,-55.724,13.805,1.763,22.741,0x176c59,F.steel)
 b.box(0,64.584,-55.55,14.097,.713,23.139,jade,F.steel)
 b.box(0,59.28,-69.617,13.017,7.174,3.821,slate,F.steel)
 b.box(0,21.3,-36.027,4.421,4.639,3.731,pearl,F.paint)
 b.box(0,21.327,-36.169,4.673,3.028,3.827,0x124064,F.darkGlass)
 b.box(0,24.19,-36.254,13.975,1.338,4.743,teal,F.steel)
 for(let j=0;j<12;j++){
  const y=5.83+j*4.03,x=-11.063
  b.box(x,y,-34.952,2.029,.19,5.138,cream,F.perforated)
  b.beam([x,y,-37.416],[x,y+4.06,-32.411],.26,slate,F.steel,1.111)
  b.box(x,y+.994,-34.952,2.196,.113,5.331,brass,F.steel)
 }
 for(const x of [-12.131,-9.99])for(const z of [-37.457,-32.49])b.box(x,28,z,.196,54,.182,green,F.steel)
 if(!folded)saddle(q,seed*.341,az)
 q.light(0,13.91,-8.678,31.29,0xd8f2ff,1.819)
 q.light(0,12.523,-34.22,29.41,0x8dd3ff,1.991)
}

// The ship lies lengthwise to the quay. Three crane centrelines coincide
// with 13 m bays at deck height. The launch can pass both flared ends.
function trader(q:Studio,rng:RNG,cargo:Batch,main:number){
 const {b}=q,navy=main===0?0x0c2d43:main===1?0x1c696e:0x672328
 const limit=(x:number,y:number)=>{
  const bow=smooth(119,187,x),stern=smooth(-121,-183,x)
  return Math.max(.38,30.774*(1.-bow*bow*.999)*(1.-.252*stern)*(1.-bow*.546*clamp(1.-y*.094)))
 }
 const deck=(x:number)=>11.371+2.36*smooth(149,185,x)
 for(let i=0;i<74;i++){
  const x=-185+i*5,r=x+5
  const ring=(x:number,y:number,s:number):V=>[x,y,limit(x,y)*s]
  b.quad(ring(x,deck(x),-1),ring(x,deck(x),1),ring(r,deck(r),1),ring(r,deck(r),-1),slate,F.steel)
  for(const s of directions){
   const plate=(a:number,d:number,c:number)=>{
    b.quad(ring(x,a,s),ring(r,a,s),ring(r,d,s),ring(x,d,s),c,F.steel,undefined,[0,0,s])
   }
   plate(-6.71,.94,0x9c3425)
   plate(.94,1.464,0xf0cf9e)
   plate(1.464,10.89,navy)
   b.quad(ring(x,10.89,s),ring(r,10.89,s),ring(r,deck(r),s),ring(x,deck(x),s),teal,F.steel)
   if(i%2===1)b.beam(ring(x,deck(x)+1.163,s),ring(r+5,deck(Math.min(r+5,185))+1.163,s),.073,pearl,F.steel)
   if(i%3===0)b.box(x,deck(x)+.521,s*limit(x,deck(x)),.224,1.206,.126,cream,F.steel)
   if(i%5===0)b.box(x,10.244,s*(limit(x,10.244)+.041),1.181,.153,.273,cold,F.led)
  }
 }
 for(const s of directions){
  const x=185*s
  b.box(x,4.327,0,.095,14.011,limit(x,4.32)*2,navy,F.steel)
  q.w.name(q.sign,main===0?'M E R I D I A N':'A R C H I P E L',13,6.119,30.841*s,64.11,5.74,s<0?0:pi,pearl)
  q.w.name(q.sign,'S I N G A P O R E',-131,6.671,30.804*s,25.2,2.913,s<0?0:pi,cream)
 }
 for(let i=-11;i<=11;i++){
  const x=i*13
  if(i===-6||i===-5)continue
  const num=Math.min(12,Math.floor((limit(x,11)-.78)/2.5))
  const choose=[-9,-1,7].includes(i)
  for(let k=-num;k<num;k+=3){
   const layers=choose?7:rng.int(5)+3
   const count=Math.min(num-k,3)
   cargo.box(x,deck(x)+H*layers*.5,2.5*(k+.5*count),13,H*layers,2.5*count,pearl,129+rng.int(118))
   if(layers>5)b.box(x-6.496,19.941,2.5*k,.184,16.96,.181,slate,F.steel)
  }
 }
 q.place(-71.5,11.37,0,0,()=>{
  b.box(0,12.445,0,21.696,24.86,38.643,cream,F.paint)
  for(let i=1;i<=6;i++){
   const y=i*3.583
   b.box(0,y,0,22.953,.249,39.745,slate,F.steel)
   for(const s of directions){
    b.box(-.01,y+1.128,19.371*s,18.191,1.007,.173,0x21334b,F.darkGlass)
    for(let j=0;j<8;j++)b.box(-8.405+j*2.401,y+1.113,s*19.475,.252,1.163,.09,cream,F.paint)
    b.box(-2.444,y-.732,s*19.459,2.093,.169,.182,cold,F.strip)
   }
  }
  b.box(0,25.182,0,23.891,1.757,59.644,pearl,F.paint)
  b.box(1.825,26.882,0,18.61,2.13,57.677,0x1e4457,F.glass)
  b.box(1.821,28.319,0,19.458,.745,60.483,cream,F.paint)
  for(let j=0;j<20;j++){
   b.box(11.151,26.862,j*2.973-28.12,.162,2.154,.194,cream,F.paint)
   if(j%3===0)b.box(11.317,27.11,j*2.973-27.591,.197,1.767,.591,0xffdfa5,F.strip)
  }
  for(const s of directions){
   b.box(-6.49,26.226,s*29.457,2.142,.743,.657,s<0?red:0x31ff98,F.led)
   b.cyl(2.23,30.561,s*16,.413,4.833,pearl,F.steel,9)
   b.oval(2.23,33.402,s*16,1.424,1.41,1.448,0xf4f0e9,F.paint,9,6)
  }
  b.cyl(4.096,35.636,0,.527,14.776,slate,F.steel,8,.213)
  for(let j=0;j<3;j++)b.box(4.096,35+j*3.,0,.231,.281,12-j*2,cream,F.steel)
  b.cyl(4.096,43.186,0,.492,.612,red,F.led,6)
 })
 for(const s of directions){
  b.box(-168.63,21.816,s*11,9.142,21.411,7.82,navy,F.paint)
  b.box(-168.63,30.88,s*11,9.357,3.48,7.99,teal,F.steel)
  b.box(-168.63,30.22,s*11,9.463,.574,8.04,0x52eadf,F.strip)
  for(let i=-1;i<=1;i++)b.cyl(-168.56+2.594*i,33.129,11*s,1.132,4.55,gun,F.steel,10)
  b.beam([147*s,9.836,-29.367],[208*s,.623,-43.42],.176,cream,F.steel)
 }
 for(let j=0;j<2;j++)q.light(j?79:-81,22,-27,66.71,0xffce92,4.72)
}

// Driverless horizontal transport. A steel spreader sits over the corner
// castings, clear of the guide lamps and the battery service drawers.
function carrier(q:Studio){
 const b=q.b
 const yellow=0xffb92e,iron=0x293844
 b.box(0,.881,0,15.03,1.373,3.517,slate,F.steel)
 b.box(0,1.246,0,15.758,1.127,3.686,yellow,F.paint)
 b.box(0,1.856,0,15.791,.168,3.822,iron,F.steel)
 b.box(0,1.972,0,14.164,.118,3.177,teal,F.steel)
 for(const s of directions){
  b.box(0,1.432,1.849*s,5.469,.557,.047,iron,F.flute)
  b.box(0,1.485,1.904*s,3.351,.079,.048,cold,F.illumine)
  b.box(0,.618,1.786*s,5.762,.587,.14,0x496171,F.steel)
  b.box(7.568*s,2.156,0,.448,.711,3.719,iron,F.perforated)
  b.box(7.816*s,2.141,0,.096,.134,2.647,cold,F.strip)
  for(let i=0;i<4;i++){
   const x=-2.531+1.691*i
   b.box(x,.732,1.869*s,.836,.438,.116,blackSteel,F.rubber)
   b.box(x,.711,1.948*s,.145,.211,.052,cream,F.silver)
  }
  for(const u of directions){
   b.box(6.124*u,2.177,1.414*s,.711,.399,.167,cream,F.steel)
   b.box(7.812*u,1.041,1.661*s,.333,.414,.714,iron,F.steel)
   b.box(8.047*u,1.087,1.579*s,.067,.133,.496,u<0?cold:red,F.led)
   for(let j=0;j<2;j++){
    const x=u*(4.194+j*1.782)
    b.tube([x,.827,s*1.34],[x,.827,s*2.047],.751,blackSteel,F.rubber,13)
    b.tube([x,.827,s*2.042],[x,.827,s*2.074],.452,greyHub,F.steel,11)
    b.tube([x,.827,s*2.075],[x,.827,s*2.121],.27,yellow,F.steel,9)
   }
  }
  b.cyl(s*7.12,2.388,s*1.602,.119,1.073,gun,F.steel,7)
  b.cyl(s*7.12,2.968,s*1.602,.143,.173,yellow,F.led,7)
 }
}
const greyHub=0x78858d,blackSteel=0x10171f
function guidanceLights(q:Studio,x:number){
 const {b}=q
 for(let i=0;i<4;i++){
  const u=x+12.5*i-18.75
  b.box(u,.168,-67.78,1.782,.121,.132,0xffcd7a,F.illumine)
  b.box(u,.182,-1.844,1.477,.097,.176,0x77e1ff,F.bulb)
 }
 b.box(x,-.287,7.897,17.183,.136,.171,0xffb146,F.illumine)
 const z=-72.244,h=19.714
 b.cyl(x,h/2,z,.196,h,gun,F.steel,7,.105)
 b.box(x,1.127,z,.921,2.167,.813,ironGate,F.steel)
 b.box(x,h,z,3.164,.228,.971,gun,F.steel)
 for(const s of directions)b.box(x+s*.921,h-.143,z,1.458,.118,1.082,cold,F.bulb)
 q.light(x,11.948,z+5.212,43.71,0xffce86,4.376)
 q.light(x,8.128,-10.113,39.87,0xc6ebff,3.843)
 q.light(x,6.17,8.312,19.352,0x51acff,1.913)
}
const ironGate=0x172433

function moorings(q:Studio,x:number,z:number,az:number,k:number,active:boolean){
 const {b}=q,units=new Batch()
 apron(q,x,z-cos(az)*41.37,500,97.71,.069)
 const rng=new RNG(1397+142*k)
 const batch=new Batch()
 q.place(x,0,z,az,()=>{
  for(let j=-5;j<5;j++){
   const u=50*j+25
   guidanceLights(q,u)
   b.box(u,-1.791,0,50.024,3.706,15.091,0x6b747a,F.stone)
   b.box(u,-1.14,7.714,49.496,2.297,.341,0x24333c,F.rubber)
   for(let i=-2;i<=2;i++){
    const a=u+i*10
    for(const v of [-44.73,-50.21,-55.704,-61.127]){
     b.tile(a,.087,v,3.883,.154,cream,F.paint)
    }
    b.tile(a,.085,-40.92,.221,2.134,brass,F.paint,.501)
    if(i===0){
     for(const s of directions){
      b.tile(a,.091,-55.704+s*2.744,4.115,.271,cream,F.paint)
      for(const t of directions)b.tile(a+1.544*s,.09,-55.704+s*2.744+.364*t,1.36,.293,cream,F.paint,-s*t*.633)
     }
     for(let l=-5;l<=5;l++)b.tile(a+1.19*l,.092,-74.93,.311,7.857,brass,F.paint,-.51)
    }
    if(i===-1||i===1){
     b.tile(a,.118,-68.009,.462,.243,0x88edff,F.strip)
     b.tile(a,.127,-37.625,.593,.281,0xffb929,F.strip)
    }
   }
   for(const s of [-4.117,-36.395]){
    b.box(u,.075,s,50.019,.055,.714,0x414a51,F.steel)
    b.box(u,.112,s,50.019,.06,.161,pearl,F.silver)
   }
   for(const s of [-70.91,-67.68,-38.914,-7.643,-1.46]){
    b.tile(u,.098,s,50,.111,s< -35?pearl:brass,F.paint)
   }
   for(let n=-4;n<5;n++){
    const i=u+5.5*n
    b.tile(i,.081,-81.722,2.71,.18,cream,F.paint)
    b.box(i,.048,1.526,3.997,.123,1.061,slate,F.steel)
    b.tile(i,.122,1.526,1.481,1.023,brass,F.paint,-.2)
   }
   for(const n of [-18.5,-6.25,6.25,18.5]){
    const i=u+n
    b.box(i,-1.521,8.139,2.762,3.941,.984,gun,F.rubber)
    b.cyl(i,.614,4.066,.532,1.162,brass,F.steel,9)
    b.cyl(i,1.167,4.066,.847,.22,slate,F.steel,10)
   }
  }
  for(const dx of [-211,-117,-13,91,211]){
   const stored=dx===211||dx===-211||!active
   q.place(dx,0,0,0,()=>crane(q,az,k+dx*.0139+4,stored))
   if(!stored){
    q.place(dx,0,-27.15,0,()=>carrier(q))
    units.box(dx,2.031+H*.5,-27.15,13,H,2.5,pearl,129+rng.int(64))
   }
  }
  if(active){
   q.place(0,0,43.714,0,()=>trader(q,rng,batch,k%3))
  }
 })
 // Vertices stay in world space for ray intersections by ground vehicles.
 const out=steel(q)
 for(const [region,dz] of [[units,0],[batch,43.714]] as const){
  if(!region.count)continue
  const g=region.geometry(true)
  g.rotateY(-az)
  g.translate(x,0,z+cos(az)*dz)
  const m=new T.Mesh(g,out)
  q.chunk.add(m,L.solid,()=>g.dispose())
  if(q.d.pavement)q.chunk.cleanup(q.d.pavement.register(g,false,true))
 }
}
export function berths(m:Monuments){
 for(let j=0;j<4;j++){
  const x=-25768+500*j
  m.site(x,4528,2586,q=>moorings(q,x,4528,0,j,j!==2))
  m.site(x,5307,2437,q=>moorings(q,x,5307,pi,j+4,j===2||j===0))
 }
}
