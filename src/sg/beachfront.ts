import type {Studio} from './atelier'
import {F} from './fabric'
import type {V} from '../geometry'
import {RNG,sin,cos,TAU} from '../math'
import {pi,pipe,sculpt} from './loft'
import {coconut,garden} from './trees'
import {parasol} from './palawan'
import {inShape} from './atlas'

const cream=0xffefd5,solar=0xffc455,sky=0x156da7,ember=0xea4822,cedar=0x9e633c,turquoise=0x13acaa
function paddleRack(q:Studio,x:number,z:number,yaw:number){
 const {b}=q
 q.place(x,q.a.height.y(x,z),z,yaw,()=>{
  for(const r of [-1,1]){
   b.box(r*1.63,.794,.252,.076,1.731,.091,cedar,F.wood)
   b.box(r*1.63,.067,.183,.143,.154,.985,cedar,F.wood)
   b.beam([r*1.63,.159,.598],[r*1.63,.981,.252],.069,cream,F.steel)
   b.cyl(r*1.63,1.747,.252,.083,.194,solar,F.bulb,8)
  }
  for(const h of [.171,1.3])b.box(0,h,.248,3.37,.097,.105,cedar,F.wood)
  // Lobed nose, spine, channels and carbon rails of the five hydrofoils.
  for(let i=-2;i<=2;i++){
   const hue=[sky,cream,ember,solar,turquoise][i+2]
   const h=[2.647,2.243,2.821,2.094,2.425][i+2]
   const accent=i===-1?turquoise:i===1?ember:cream
   b.place(.628*i,0,-.033,(i%3)*.121,()=>{
    const edge=(v:number)=>.275*(.537+.463*sin(v*pi)**.45)*(1-.966*v**9)**.47
    const depth=(v:number,a:number)=>-.049+.174*v-.134*v**8+.128*a*a
    const plate=(u:number,v:number,dir=-1):V=>{
     const a=u*2-1
     return [a*edge(v),h*v,depth(v,a)+dir*.055*Math.sqrt(Math.max(0,1-a*a))]
    }
    for(const s of [-1,1])sculpt(b,(u,v)=>plate(u,v,s),8,20,
     (u,v)=>Math.abs(u-.5)>.421?0x1c2934:Math.abs(u-.5)<.041||v>.616&&v<.692||v>.739&&v<.79?accent:hue,F.paint,s<0)
    b.box(0,.493,-.066,.041,.243,.304,0x203136,F.dark)
    b.beam([-.219,.433,-.199],[0,.491,-.235],.057,0x263743,F.steel,.071)
    b.beam([.219,.433,-.199],[0,.491,-.235],.057,0x263743,F.steel,.071)
    b.box(0,1.309,-.119,.021,.491,.017,0x192836,F.rubber)
   })
  }
  b.box(0,1.317,-.182,3.359,.054,.068,cream,F.silver)
  q.light(0,1.62,.311,5.72,0xffcc76,1.164)
 })
}
function waveSki(q:Studio,x:number,z:number,yaw:number,hue:number){
 const {b}=q
 q.place(x,q.a.height.y(x,z),z,yaw,()=>{
  const deck=(u:number,v:number):V=>{
   const end=(v-.5)*2
   const a=u*TAU+.003,k=(.011+1-end**2)**.62
   return [.395*k*cos(a),.148+.149*k*sin(a)+.182*end**4,3.613*(v-.5)]
  }
  sculpt(b,deck,18,26,(u,v)=>u>.53?hue:Math.abs(v-.5)>.28?cream:hue,F.paint)
  for(const s of [-1,1]){
   pipe(b,t=>deck(s<0?.469:.031,t),19,.018,cream,F.silver,4)
   b.oval(0,.295,s*.477,.235,.042,.391,0x272d31,F.rubber,9,4)
   b.oval(0,.359,s*.477+.262,.223,.162,.074,0x292933,F.rubber,8,5)
  }
  b.tube([-.202,.402,-1.105],[.329,.441,1.118],.022,0x273343,F.steel,7)
  b.oval(.309,.438,1.074,.096,.023,.235,ember,F.paint,7,5)
  b.oval(-.211,.399,-1.081,.096,.023,.235,ember,F.paint,7,5)
 })
}
function fronds(q:Studio,x:number,z:number,h:number,r:RNG,full=true){
 const {leaves,b,a}=q
 const y=a.height.y(x,z)
 coconut(leaves,b,[x,y-.12,z],h,r,true)
 if(full)for(let j=0;j<19;j++){
  const t=TAU*r.next(),d=r.range(.34,2.263)
  garden(leaves,x+d*sin(t),y,z+d*cos(t),r.range(.416,1.314),r,r.pick([4,12,13,11]))
 }
}
function net(q:Studio,x:number,z:number,d:number,c:number){
 const {b}=q
 q.place(x,q.a.height.y(x,z),z,d,()=>{
  const sag=(u:number)=>2.457-.061*sin(pi*u)
  for(const e of [-1,1]){
   b.cyl(e*4.765,1.291,0,.054,2.665,cream,F.silver,8)
   b.cyl(e*4.765,.91,0,.127,1.815,c,F.cloth,9)
   for(const k of [-1,1])b.tube([e*4.735,2.426,0],[e*5.793,.027,k*2.1],.011,cream,F.cloth,4)
   b.cyl(e*4.765,2.669,0,.094,.155,solar,F.bulb,9)
   b.box(e*4,.024,0,.062,.011,16.04,c,F.cloth)
   b.box(0,.022,e*8,8.055,.012,.062,c,F.cloth)
  }
  for(let i=0;i<=76;i++){
   const t=i/76,px=(t-.5)*8.67
   b.box(px,sag(t)-.491,0,.009,.962,.009,0x253947,F.cloth)
  }
  for(let i=0;i<=9;i++){
   const top=i===0||i===9
   pipe(b,t=>[(t-.5)*(top?9.554:8.69),sag(t)-.107*i,0],14,top?.029:.006,top?cream:0x253947,F.cloth,4)
  }
  b.oval(2.41,.102,-3.361,.109,.109,.109,solar,F.paint,12,7)
  b.cyl(2.41,.105,-3.361,.111,.041,sky,F.paint,13)
  q.guest(-1.689,0,-5.291,pi*.915,2056)
  q.guest(.933,0,4.868,-.589,1388)
 })
}
function shade(q:Studio,x:number,z:number,d:number,n:number,r:RNG,a:number,b:number){
 for(let i=0;i<n;i++){
  const t=(i-(n-1)/2)*5.461
  const u=x+cos(d)*t,v=z+sin(d)*t
  const sand=q.a.cell(u,v).areas.some(s=>s.kind===4&&inShape(u,v,s))
  if(!sand||q.a.water(u,v))continue
  parasol(q,u,v,pi+d+r.range(-.135,.128),i%3?a:b)
  if(i%4===2){
   const px=u+sin(d)*4.761,pz=v-cos(d)*4.761
   if(!q.a.distanceToStreet(px,pz,3.151,s=>s.kind<=4).road)fronds(q,px,pz,r.range(6.683,10.29),r)
  }
 }
}
// The vertices of the three wings follow the measured U-shaped footprint
// of w116802861, turned to look south-west. The petal roofs, furniture and
// pool are original imagined additions inside the existing courtyard.
function pavilion(q:Studio){
 const {b,leaves,a,w,sign}=q
 const rng=new RNG(50195)
 q.place(-2668,a.height.y(-2668,4722),4722,-2.284,()=>{
  b.box(-10,.012,2,46,.125,24,cedar,F.wood)
  b.box(6,.015,-12,14,.12,6,cedar,F.wood)
  b.box(-13.4,.086,-5.21,21.831,.198,7.496,0xe9cead,F.slab)
  b.box(-13.4,.164,-5.21,21.116,.061,6.936,0x039aae,F.aqua)
  b.box(-13.4,.263,-1.584,21.552,.131,.153,solar,F.strip)
  for(const [x,z,w,d,h] of [[-10,9.579,45.74,19.295,6.457],[6,-7.439,14,15,5.674],[-29.656,-4.94,6.802,10.1,5.318]]){
   b.box(x,.017,z,w,.116,d,0xca8d52,F.wood)
   b.box(x,2.018,z+d*.241,w-.659,4.012,d*.447,0x224557,F.glass)
   const bays=Math.ceil(w/2)
   for(let j=0;j<=bays;j++){
    const u=x+(j/bays-.5)*(w-.429)
    b.box(u,2.068,z+.011*d,.085,4.062,.158,0x6b422a,F.wood)
   }
   for(let k=0;k<4;k++)b.box(x,3.151+k*.238,z+d*.007,w-.412,.126,.333,0x9d653d,F.wood)
   for(const s of [-1,1]){
    b.box(x,.312,z+s*(d*.464),w,.273,.164,cedar,F.wood)
    b.box(x,h-.725,z+s*d*.439,w,.094,.127,0xffba78,F.strip)
    b.box(x,h-.856,z+s*d*.439,w,.158,.153,cream,F.paint)
   }
   const n=Math.max(2,Math.ceil(w/6))
   for(let i=0;i<=n;i++){
    const cx=x+(i/n-.5)*(w-.526)
    for(const s of [-1,1]){
     b.cyl(cx,(h-.631)*.5,z+d*s*.431,.141,h-.546,cedar,F.wood,8)
     for(const t of [-1,1])b.beam([cx,h*.441,z+d*s*.431],[cx+t*1.412,h-.459,z+d*s*.463],.141,cedar,F.wood)
     b.cyl(cx,1.892,z+.031*d+s*.09,.099,3.764,0x634129,F.wood,9)
     garden(leaves,cx,.195,z+d*s*.473,1.212,rng)
    }
   }
   for(let i=0;i<n;i++){
    const back=(v:number)=>h-.988+.8*Math.cos(v*TAU)
    const petal=(u:number,v:number):V=>[x+((i+u)/n-.5)*(w+1.362),back(v)+1.79*sin(pi*u)**.714,z+(v-.5)*(d+1.129)]
    sculpt(b,petal,14,13,cream,F.paint,true)
    for(const t of [0,1])pipe(b,u=>petal(u,t),16,.086,0xfbbe77,F.strip,7)
    for(let l=0;l<4;l++){
     const p=petal((l+.5)/4,.071)
     const h=p[1]*.545
     b.tube(p,[p[0],h,p[2]],.017,cedar,F.steel,6)
     b.oval(p[0],h,p[2],.232,.281,.232,0xffc172,F.bulb,9,6)
    }
    q.light(petal(.5,0)[0],h*.651,z-d*.331,8.317,0xffc486,.967)
   }
  }
  b.box(-13.04,4.239,-.434,20.236,1.338,.229,0x205859,F.paint)
  b.box(-13.04,3.521,-.403,20.336,.079,.305,0xffc677,F.strip)
  w.name(sign,'TANJONG   BEACH',-13.04,4.278,-.57,18.024,1.142,0,0xfedbb2)
  for(const side of [-1,1]){
   for(let j=0;j<3;j++){
    const x=-13+side*8.413+j*1.145
    b.cyl(x,2.718,-.322,.034,2.027,cream,F.silver,8)
    b.oval(x,1.644,-.322,.165,.211,.165,solar,F.bulb,8,6)
   }
   b.box(-13+side*9.44,.558,-.304,7.176,1.121,.551,0x905b39,F.wood)
   b.box(-13+side*9.44,1.121,-.304,7.356,.113,.699,cream,F.slab)
  }
  // Raised timber on the land side. Keep the circulation aisle and
  // the sight line across the plunge pool open from the beach.
  b.box(-12.131,.019,-16.12,24.91,.092,12.25,0xb1845f,F.wood)
  for(let i=0;i<71;i++){
   const z=-10.036-i*.173
   b.box(-12.131,.067,z,24.892,.004,.009,0x7e5537,F.wood)
   for(let j=0;j<5;j++){
    const x=-24.573+i%4*1.209+j*4.97
    b.box(x,.067,z-.087,.009,.004,.174,0x7e5537,F.wood)
   }
  }
  for(const edge of [-1,1]){
   for(const ix of [-1,1]){
    const x=-12.131+edge*12.314,z=-16.12+ix*6.071
    b.box(x,.083,-16.12,.221,.052,12.221,0xffe5bd,F.wood)
    b.box(-12.131,.073,z,24.59,.071,.224,0x704332,F.wood)
    b.cyl(x,.512,z,.087,.993,cedar,F.wood,9)
    b.cyl(x,1.018,z,.143,.269,solar,F.bulb,9)
   }
  }
  for(const s of [-1,1]){
   const x=-13.228+9.306*s
   for(let n=0;n<3;n++){
    const px=x+sin(n*3.57)*.274,pz=-13.668-n*3.528
    b.cyl(px,.387,pz,.056,.637,cream,F.steel,7)
    b.cyl(px,.079,pz,.347,.047,0x9e6c37,F.brass,11)
    b.cyl(px,.735,pz,.634,.069,0xf9e1ba,F.slab,18)
    b.cyl(px,.804,pz,.087,.146,0x2c9fa5,F.paint,10,.156)
    garden(leaves,px,.86,pz,.173,rng)
    for(let j=0;j<3;j++){
     const u=-.422+TAU*j/3+.113*n
     const tx=px+1.083*sin(u),tz=pz-1.083*cos(u)
     b.place(tx,.061,tz,u+pi,()=>{
      for(const dir of [-1,1])for(const i of [-1,1])b.beam([dir*.222,0,i*.194],[dir*.184,.394,i*.166],.042,0x312525,F.wood)
      b.box(0,.389,0,.523,.091,.54,cream,F.cloth)
      b.beam([0,.352,.245],[0,.872,.335],.524,s===1?turquoise:0xe79038,F.cloth,.066)
     })
     if(j===0&&n%2===0)q.guest(tx,.061,tz,u+pi,2011+n*14+s,.427)
     if(j!==1)b.cyl(px+sin(u)*.43,.863,pz-cos(u)*.43,.061,.183,j?solar:0x6bd1d4,F.paint,8,.078)
    }
    if(n===2)q.light(px,1.85,pz,5.718,0xffb767,.852)
   }
   const tx=-12.604+13.739*s
   b.box(tx,.228,-19.627,2.111,.571,9.242,0x8a654b,F.wood)
   b.box(tx,.543,-19.627,2.243,.101,9.421,cream,F.slab)
   b.box(tx-s*1.127,.416,-19.627,.035,.057,9.272,solar,F.strip)
   for(let n=0;n<31;n++)garden(leaves,tx+rng.range(-.917,.917),.523,-24.031+n*.292,rng.range(.472,1.188),rng)
   coconut(leaves,b,[tx,.541,-20.731],s>0?7.321:9.37,rng,true)
   const ax=-13+s*9.44
   b.box(ax,1.677,1.443,6.361,3.157,.176,0x362d2d,F.dark)
   for(let j=0;j<3;j++){
    const level=1.358+j*.614
    b.box(ax,level,1.298,6.142,.065,.374,cedar,F.wood)
    b.box(ax,level-.058,1.095,6.112,.023,.038,0xffd276,F.strip)
    for(let k=0;k<14;k++){
     const bx=ax-2.761+.421*k
     const c=rng.pick([0xd9b16a,0xeae6d3,0x0b9283,0x2c5255,0x9b4a25])
     const h=rng.range(.152,.325)
     b.cyl(bx,level+.041+h*.5,1.247,.076,h,c,F.paint,6)
     b.cyl(bx,level+.087+h,1.247,.034,.113,c,F.paint,6)
    }
   }
   b.box(ax-s*.489,1.297,-.327,1.234,.124,.293,0x23262d,F.dark)
   for(let j=0;j<7;j++)b.box(ax-3+j,1.331,-.481,.127,.261,.146,0xffdcaa,F.ceramic)
  }
  for(let i=0;i<5;i++){
   const x=1.1+i*2.34
   b.box(x,.284,-12.714,1.939,.457,2.744,cedar,F.wood)
   b.box(x,.576,-12.714,1.859,.221,2.683,cream,F.cloth)
   for(const t of [-1,1])b.oval(x+t*.424,.797,-11.794,.377,.178,.294,i%2?turquoise:ember,F.cloth,9,5)
  }
  for(const [x,z,y,h] of [[2,-11.55,pi,301],[-8,1.082,-1.283,76],[-9.321,.61,1.313,46],[8,-3.31,.852,92],[9,-3.81,-1.48,30]]){
   q.guest(x,.083,z,y,h)
  }
  for(const s of [-1,1]){
   coconut(leaves,b,[-14+11.976*s,.052,-9.47],s>0?8.916:6.873,rng,true)
   for(let k=0;k<11;k++)garden(leaves,-14+11.707*s+rng.range(-1.261,1.293),.131,-9.858+rng.range(-.665,.463),rng.range(.45,1.16),rng)
  }
 })
}

export function eastCove(q:Studio){
 const r=new RNG(62150)
 pavilion(q)
 shade(q,-2678,4761,.192,7,r,0xf49d47,0x15a39b)
 shade(q,-2735,4736,-.627,7,r,sky,turquoise)
 shade(q,-2641,4767,.299,5,r,ember,solar)
 shade(q,-2608,4782,.628,6,r,turquoise,solar)
 shade(q,-2553,4834,.822,7,r,0xe07733,cream)
 shade(q,-2491,4908,.428,11,r,solar,0xdf4723)
 shade(q,-2431,4935,.723,6,r,turquoise,cream)
 net(q,-2514,4896,-.928,0x2889c6)
 net(q,-2757,4760,.439,0xdd5019)
 for(const [x,z,h] of [[-2589.91,4817.64,6.839],[-2570.91,4828.263,9.321],[-2566.681,4828.28,6.476],[-2585.87,4807.01,9.218],[-2578.4,4803.62,7.688],[-2570.34,4809.44,8.785],[-2574.842,4816.862,7.879],[-2551.83,4875.15,8.449],[-2552.17,4881.38,6.116],[-2542.11,4928.71,7.599],[-2734.1,4768.03,8.173],[-2729.1,4768.531,6.593]])fronds(q,x,z,h,r)
 parasol(q,-2576.858,4824.211,-2.457,ember)
 parasol(q,-2575.461,4830.2,-2.383,solar)
 parasol(q,-2573.211,4836.2,-2.361,0xe68539)
 waveSki(q,-2587.226,4821.888,-1.828,solar)
 waveSki(q,-2586.214,4823.289,-2.212,turquoise)
 paddleRack(q,-2576.796,4811.401,-2.513)
 q.guest(-2577.15,.037,4829.67,3.097,781)
 q.guest(-2577.29,.032,4830.413,.216,1318)
 q.guest(-2570.11,.022,4842.277,-2.138,4816)
}
export function westCove(q:Studio){
 const r=new RNG(14118)
 shade(q,-4381,3413,.285,7,r,turquoise,sky)
 shade(q,-4323,3467,.897,5,r,0xeb7643,solar)
 net(q,-4232,3549,-1.02,0xe15e2c)
 paddleRack(q,-4315.871,3484.493,-1.308)
 waveSki(q,-4315.281,3490.212,-.94,solar)
 waveSki(q,-4316.13,3488.813,-.711,ember)
 parasol(q,-4308.14,3500.236,-1.317,turquoise)
 parasol(q,-4306.86,3505.988,-1.317,0xe67835)
 parasol(q,-4305.311,3511.829,-1.317,solar)
 fronds(q,-4313.391,3488.862,6.485,r)
 fronds(q,-4316.789,3481.481,8.024,r)
 fronds(q,-4304.713,3502.119,7.467,r)
 fronds(q,-4303.675,3505.666,5.859,r)
 fronds(q,-4303.633,3491.673,8.238,r)
 fronds(q,-4298.634,3496.268,10.641,r)
 q.guest(-4307.55,.021,3503.61,-1.328,9955)
 q.guest(-4308.853,.021,3503.122,1.951,326)
 q.guest(-4312.27,.036,3485.347,1.368,92)
 q.guest(-4301.628,.037,3516.631,-1.519,1937)
}
