import {type V,sub,unit,between,tone} from '../geometry'
import {TAU,sin,cos,lerp,clamp,smooth,RNG} from '../math'
import {arc,changeY,lathe,pipe,pi,sculpt,smoothChain} from './loft'
import {type Studio,type Monuments} from './atelier'
import {F} from './fabric'
import {merchants} from './wordmarks'
import {coconut,garden,spray} from './trees'
import {planter,bench,bollard} from './fixtures'
import {Fountains} from './fountains'
import {mast,trail,ridges} from './resortPlan'

const aqua=0x6bfff1,pool=0x14789a,gold=0xffb759,cream=0xffecbb,pearl=0xf7e9cf
const ink=0x142032,bronze=0x9f6746,stone=0xab9c88,alloy=0xa2b2b3

function beacon(q:Studio){
 const {b,leaves}=q,r=new RNG(488689),jets=new Fountains()
 const {x,z}=mast
 q.place(x,.143,z,0,()=>{
  const pt=(a:number,r:number,h=0)=>arc([0,h,0],r,a)
  b.cyl(0,-.432,0,mast.r,.854,stone,F.slab,100)
  b.cyl(0,-.573,0,mast.r+.032,.142,0x5fe8ff,F.led,100)
  for(let n=0;n<24;n++){
   const a=TAU*n/24
   b.cyl(...pt(a,23.479,-2.44),1.136,4.314,0x716559,F.stone,10,1.321)
   b.beam(pt(a,13.45,.014),pt(a,26.62,.014),.078,bronze,F.silver,.021)
   if(n>=5&&n<=7)continue
   b.beam(pt(a-.132,27.52,.978),pt(a+.132,27.52,.978),.124,pearl,F.silver)
   b.beam(pt(a-.132,27.52,.253),pt(a+.132,27.52,.253),.042,aqua,F.strip)
   for(let i=0;i<4;i++)b.beam(pt(a-.132+i*.065,27.421),pt(a-.132+i*.065,27.421,1.015),.092,alloy,F.steel)
   if(n%3===0){
    const p=pt(a,25.327)
    planter(b,leaves,...p,a+pi/2,4.27,r)
    coconut(leaves,b,changeY(p,.36),r.range(6.016,9.19),r,true)
   }else if(n%3===1)bench(b,...pt(a,25.537),3.46,a+pi/2)
  }
  // A short continuation of the timber apron spans the original dock.
  b.box(0,-.389,30.147,16.618,.763,25.243,0x9d795d,F.deck)
  for(const v of [-1,1]){
   b.box(8.253*v,.176,28.754,.156,.397,4.822,alloy,F.silver)
   b.box(8.253*v,.427,28.754,.095,.067,4.822,cream,F.led)
   b.box(8.253*v,1.035,28.754,.094,.142,4.822,ink,F.steel)
   for(let j=0;j<=3;j++)b.box(8.253*v,.503,26.351+j*1.601,.098,1.121,.121,ink,F.steel)
   q.guest(5.37*v,.01,32.79+v*2.11,-v*.72,82073-51*v)
   b.box(v*9.428,.981,17.365,7.336,1.98,.776,ink,F.flute,-.377*v)
   q.w.name(q.sign,'TIDE  88',v*9.583,1.156,17.767,5.1,.876,pi-.377*v,cream)
  }
  lathe(b,[0,0,0],[[0,14.377],[.213,14.377],[.257,13.73],[.581,13.73],[.608,13.04],[.257,13.04]],84,0x304455,F.stone)
  b.cyl(0,.213,0,13.16,.294,pool,F.aqua,86)
  for(const w of [14.09,16.86,22.77,27.55])pipe(b,t=>pt(t*TAU,w,.012),104,.033,w>27?aqua:bronze,w>27?F.strip:F.brass,5)
  for(let i=0;i<28;i++){
   const a=TAU*i/28
   const shape=(t:number,v:number=0):V=>{
    const angle=a-.722+t*3.128+.167*sin(4.77*t+.143*i)+v*.86
    const radius=2.31+7.84*Math.exp(-t*10.146)+2.457*t*t*t+.62*sin(t*14.8+a*3)
    return pt(angle,radius,v+1.118+t*(85.985+.719*cos(a*3)))
   }
   const top=shape(0)
   b.cyl(top[0],.619,top[2],.463,1.244,ink,F.steel,10,.302)
   pipe(b,shape,51,t=>.303+.179*clamp(1.-t*4.),i%2?0x52c4bd:pearl,F.beacon,6)
   if(i%2){
    const rib=(u:number,v:number):V=>{
     const [x,y,z]=shape(u),a=Math.atan2(z,x)-.664
     const delta=(.53-v)*(.719+1.337*smooth(.643,1,u))
     return [x+delta*cos(a),y,z+delta*sin(a)]
    }
    sculpt(b,rib,29,1,i%3?0xa5d5dd:0xe9bb8f,F.silver)
   }
   jets.jet(b,pt(a,12.773,.434),pt(a+.083,4.356,.456),.071,18.382+3.65*sin(a*7),q.d.quality===0?16:65)
   if(i%4===0)q.light(...pt(a,9.48,1.862),13.514,i%3?aqua:cream,1.034)
   if(i%4===2)q.guest(...pt(a,19.1),a-pi/2,i+99761)
  }
  for(let i=0;i<13;i++){
   const h=2.226+i*6.314
   b.cyl(0,h,0,2.354,.246,0x3a889c,F.silver,18)
  }
  b.cyl(0,43.316,0,1.451,86.34,pearl,F.beacon,28,1.266)
 })
 jets.finish(q)
}

function esplanade(q:Studio){
 const {b,leaves}=q
 const rng=new RNG(150617)
 const at=(t:number,w:number,level=0):V=>{
  const p=trail(t)
  const v=unit(sub(trail(Math.min(1,t+.0001)),trail(Math.max(0,t-.0001))))
  const x=p[0]-v[2]*w,z=p[2]+v[0]*w
  const deck=.142-.058*smooth(.89,1,t)
  return [x,q.a.height.y(x,z)+deck+level,z]
 }
 const count=140
 for(let n=0;n<count;n++){
  const a=n/count,e=(n+1)/count
  const strip=(l:number,u:number,h:number,c:number,f:number)=>{
   b.quad(at(a,l,h),at(a,u,h),at(e,u,h),at(e,l,h),c,f,undefined,[0,1,0])
  }
  const cross=n>=56&&n<=68||n>=88&&n<=98
  strip(-4.41,4.41,0,0xb3a693,F.slab)
  for(const k of [-1,1]){
   const w=9.97*k
   strip(w,4.41*k,-.008,0xb38152,F.deck)
   strip(4.11*k,4.163*k,.01,n%14===2?aqua:cream,F.strip)
   strip(3.947*k,4.01*k,.01,bronze,F.silver)
   b.beam(at(a,w,-.137),at(e,w,-.137),.186,0x66533b,F.stone,.239)
   if(!cross&&n%4===1&&n<133&&!(n>32&&n<42&&k===-1)){
    const pp=at((n+.5)/count,w*.924)
    const dir=unit(sub(at(e,w),at(a,w)))
    const normal=Math.atan2(dir[2],dir[0])+(k===1?0:pi)
    if(n%12===5)bench(b,...pp,2.897,normal)
    else{
     planter(b,leaves,...pp,normal,4.14,rng)
     if(n%8===1&&n>8&&!(n===33&&k>0))coconut(leaves,b,changeY(pp,.408),rng.range(6.32,11.82),rng,true)
    }
    if(n%12===9){
     q.light(...changeY(pp,2.02),9.72,0xffcc88,1.32)
     bollard(b,...at(a,7.931*k))
    }
   }
  }
  if(n>6&&n%12===4){
   const p=at(a,rng.range(2.13,4.67)*(n%24===4?1:-1))
   q.guest(...p,n*.823,n*1883)
   if(n%24===4)q.guest(p[0]-.982,p[1],p[2]+.735,n*.823+pi,5446+n)
  }
  if([7,43,96,123].includes(n)){
   const v=unit(sub(at(e,0),at(a,0))),yaw=Math.atan2(v[0],-v[2])
   q.place(...at(a,5.8),yaw,()=>{
    const w=4.729
    b.box(.077,2.054,.04,.31,4.28,.348,ink,F.silver)
    b.box(-1.907,3.527,0,w,1.293,.298,ink,F.paint)
    b.box(-1.907,4.204,0,w,.082,.325,aqua,F.led)
    q.w.name(q.sign,'UNIVERSAL',-2.431,3.719,.159,2.814,.468,pi,cream)
    q.w.name(q.sign,'BOARDWALK',-2.237,3.719,-.159,3.212,.436,0,aqua)
    for(const k of [-1,1]){
     b.beam([-.785+k*.211,3.668,.177],[-.785,3.916,.177],.05,cream,F.led)
     b.beam([-3.974+k*.143,3.686,-.178],[-3.974,3.879,-.178],.056,aqua,F.led)
    }
    q.w.name(q.sign,'环球影城',-2.417,3.142,.161,1.46,.316,pi,aqua)
    q.w.name(q.sign,'跨海步道',-2.24,3.142,-.161,1.46,.316,0,cream)
    b.box(-.59,1.412,0,1.116,2.441,.315,0x31343a,F.silver)
    q.w.billboard(q.sign,n===43?5:n===96?4:3,-.57,1.421,.197,1.052,2.206,pi,false)
    q.w.billboard(q.sign,2,-.57,1.421,-.197,.979,2.111,0)
   })
  }
 }
 // Shaded walkway bifurcating towards the aquarium and WEAVE.
 const side=smoothChain([[-3373,.148,3140],[-3409,.151,3145],[-3441,.188,3158],[-3462,.264,3169],[-3474,.461,3205]] as V[])
 for(let j=0;j<40;j++){
  const p=side(j/40),u=side((j+1)/40)
  p[1]+=.37*q.a.height.y(p[0],p[2])
  u[1]+=.37*q.a.height.y(u[0],u[2])
  b.beam(changeY(p,-.138),changeY(u,-.138),14.8,0xb8aa92,F.slab,.253)
  if(j>3&&j<15&&j%4===1){
   const yaw=Math.atan2(u[0]-p[0],p[2]-u[2])
   q.place(...p,yaw,()=>{
    for(const k of [-1,1]){
     b.cyl(5.926*k,2.829,0,.133,5.647,bronze,F.silver,9,.228)
     b.beam([k*5.926,3.739,0],[k*2.147,6.328,0],.192,pearl,F.paint)
    }
    const hood=(t:number,v:number):V=>[(t-.5)*14.09,5.11+sin(t*pi)*1.383+.49*Math.cos(v*pi*2),(v-.5)*12.81]
    sculpt(b,hood,14,8,0xf4e3be,F.canopy)
    for(const t of [0,1])pipe(b,a=>hood(t,a),8,.092,cream,F.led,5)
    q.light(0,4.333,0,9.04,0xffc773,.777)
   })
  }
 }
}

function landform(q:Studio,east:boolean){
 const {b,g,leaves}=q,rng=new RNG(east?38831:71711)
 const {n,t,rings,top,x,z,yaw,ring}=ridges[+east]
 q.place(x,.118,z,yaw,()=>{
  const up:V=[0,1,0]
  const glass=east?0x4e7b82:0x5b8085
  for(let j=0;j<=n;j++){
   let u=0
   const terrace=j%4===0||j===n
   const frame=terrace?2.036:1.277
   for(let i=0;i<rings;i++){
    const a=TAU*i/rings,e=TAU*(i+1)/rings
    const p=(d:number=0,y:number=0)=>ring(a,j,d,y)
    const r=(d:number=0,y:number=0)=>ring(e,j,d,y)
    const l=p(),v=r()
    const dx=v[0]-l[0],dz=v[2]-l[2],width=Math.hypot(dx,dz)
    const normal:V=[dz/width,0,-dx/width]
    const base:V=[(l[0]+v[0])*.5,l[1],(l[2]+v[2])*.5]
    const rad=Math.atan2(dz,dx)
    if(j===n){
     const boss:V=[(east?5:-2),top,20]
     b.tri(boss,l,v,0x9b7447,F.deck,up)
    }else{
     const a1=ring(a,j+1),a2=ring(e,j+1)
     // Keep window modules vertical; the next floor cap closes the ledge.
     g.quad(l,v,changeY(v,t),changeY(l,t),j<4?0x6c7275:glass,j<4?126:133,[u,j*t,u+width,j*t+t],normal)
     b.quad(changeY(l,t-.021),changeY(v,t-.021),a2,a1,pearl,F.stone,undefined,up)
     if(j<5||i%3===0)b.beam(l,changeY(l,t+.031),j<4?.338:.19,j<4?bronze:alloy,F.silver)
     if(!j&&i%2===0){
      const name=merchants[(i*5+7*+east+38)%merchants.length]
      const w=clamp(width*.726,1.983,6.747)
      q.place(...base,rad,()=>{
       b.box(0,3.433,-.777,w+.323,.836,.354,ink,F.flute)
       b.box(0,3.911,-.961,w+.586,.116,1.274,bronze,F.silver)
       q.w.name(q.sign,name,0,3.455,-.969,w,.618,0,cream)
       b.box(0,3.046,-1.166,w+.368,.068,.058,aqua,F.strip)
       if(i%4===0)q.light(0,3.26,-2.108,8.16,0xffae65,1.31)
      })
     }
    }
    const out=p(frame),out2=r(frame)
    b.quad(l,out,out2,v,0xc8b594,F.stone,undefined,up)
    b.quad(out,out2,changeY(out2,-.459),changeY(out,-.459),terrace?pearl:0xdeceb3,F.paint,undefined,normal)
    b.quad(changeY(l,-.459),changeY(v,-.459),changeY(out2,-.459),changeY(out,-.459),stone,F.slab,undefined,[0,-1,0])
    if(j){
     b.beam(p(frame+.042,-.253),r(frame+.042,-.253),.074,terrace&&j%3===0?aqua:cream,terrace?F.led:F.strip,.083)
     if(j>2&&j!==n){
      b.quad(out,out2,r(frame,.781),p(frame,.781),0x395b59,F.darkGlass,undefined,normal)
      b.beam(p(frame,.839),r(frame,.839),.094,pearl,F.silver,.092)
     }
     if(terrace||i%4===j%4){
      const v=between(p(frame-.406),r(frame-.406),.5)
      const size=terrace?2.301:1.4
      if(j===n||j===4||j===12&&i%2===0){
       b.beam(p(frame-.395,.264),r(frame-.395,.264),.73,0x4d4941,F.stone,.521)
       if(i%6===1&&j>1)coconut(leaves,b,changeY(v,.472),rng.range(4.171,6.124),rng,false)
      }
      for(let k=0;k<3;k++){
       const at=between(p(frame-.184),r(frame-.184),.225+.263*k)
       spray(leaves,changeY(at,.343),rad+pi/2+rng.range(-.82,.82),width*.62,rng.range(.993,1.473)*size,rng.range(.342,.957)*size,rng.pick([4,11,12,13]),0xbedaac,rng.chance(.5),true)
      }
     }
    }
    u+=width
   }
  }
  // Pools, canopies and extract housings sit behind the green crown.
  b.box(2.513,top+.162,21.563,16.379,.36,29.25,pearl,F.slab)
  b.box(2.51,top+.372,21.563,15.11,.144,28.143,pool,F.aqua)
  for(let i=0;i<5;i++){
   b.box(13.491,top+1.375,9.62+i*5.16,3.647,2.863,4.733,ink,F.grate)
   b.box(13.491,top+2.867,9.62+i*5.16,4.131,.118,5.133,0x3d5464,F.solar)
  }
  // The garden trail climbs the seaward terraces in switchbacks.
  const climb=(t:number,s:number):V=>{
   const v=clamp(t)
   const a=-pi*.5+.479*cos(v*7*pi)
   const point=ring(a,v*n,7.855-3.46*v+s)
   point[1]+=.241
   return point
  }
  for(let j=0;j<203;j++){
   const l=j/203,r=(j+1)/203
   const p=(v:number,y=0)=>changeY(climb(l,v),y)
   const f=(v:number,y=0)=>changeY(climb(r,v),y)
   b.quad(p(-1.68),p(1.68),f(1.68),f(-1.68),0x9a714c,F.deck,undefined,up)
   b.beam(p(1.68,-.245),f(1.68,-.245),.162,pearl,F.paint,.623)
   b.beam(p(1.722,-.338),f(1.722,-.338),.139,j<91?aqua:cream,F.strip,.117)
   b.beam(p(1.681,1.112),f(1.681,1.112),.091,bronze,F.silver)
   if(j%2===0)b.beam(p(1.681),p(1.681,1.112),.061,alloy,F.silver)
   if(j%4===0)b.beam(p(1.61,-.47),p(-7.48,-1.322),.402,stone,F.silver,.421)
  }
 })
}

// A shaded, cantilevered link between the two hotel podiums.
function lanternBridge(q:Studio){
 const {b}=q
 const line=(u:number,a:number,h=0):V=>[-3301+54*u,16.382+2.8*sin(pi*u)+h,3131+9.72*u+a]
 for(let j=0;j<21;j++){
  const u=j/21,v=(j+1)/21
  b.beam(line(u,0),line(v,0),8.127,0xbcb29a,F.stone,1.056)
  for(const s of [-1,1]){
   b.beam(line(u,s*4.083),line(v,s*4.083),.118,aqua,F.led)
   b.beam(line(u,s*3.848,.617),line(u,s*3.987,4.944),.189,pearl,F.paint)
   b.beam(line(u,s*3.952,2.778),line(v,s*3.952,2.778),.136,0x26525e,F.darkGlass,4.169)
  }
  b.beam(line(u,0,4.894),line(v,0,4.894),9.159,ink,F.solar,.452)
  if(j%5===2){
   q.light(...line(u,0,-.826),10.53,0x8ff6ff,1.283)
   b.beam(line(u,-3.716,-.662),line(u,3.716,-.662),.142,cream,F.strip)
  }
 }
}
export function resort(m:Monuments){
 m.omit([165365230],true)
 m.site(mast.x,mast.z,1876,beacon)
 m.site(-3337,3120,912,q=>{esplanade(q);hotelCourt(q)})
 m.site(-3277,3141,2083,q=>{landform(q,false);landform(q,true);lanternBridge(q)})
}

function hotelCourt(q:Studio){
 const {b,leaves}=q,rng=new RNG(34163),pool=new Fountains()
 // Avoid grass, stretched shadows and bare shop thresholds between
 // the two stepping towers. Keep the slight rise towards the island.
 const stoneAt=(x:number,z:number,h=0):V=>[x,q.a.height.y(x,z)+.064+h,z]
 for(let i=0;i<19;i++){
  const edge=(t:number)=>-3349.48-25.46*Math.sin(t*1.934)
  for(let j=0;j<22;j++){
   const point=(t:number,w:number)=>stoneAt(lerp(edge(t),-3189.63,w),lerp(3073.2,3223.2,t))
   const a=i/19,e=(i+1)/19,l=j/22,u=(j+1)/22
   b.quad(point(a,l),point(a,u),point(e,u),point(e,l),tone(0xac9c88,.937+.084*rng.next()),F.slab,undefined,[0,1,0])
  }
 }
 const sun=(x:number,z:number,n:number,h:number,s:number)=>{
  const y=stoneAt(x,z)[1]
  q.place(x,y,z,n*.62,()=>{
   b.cyl(0,.169,0,s*.493,.396,0x9c7d61,F.flute,24)
   b.cyl(0,.317,0,s*.497,.077,cream,F.led,24)
   b.cyl(0,.43,0,s*.536,.164,0xba9369,F.wood,24)
   for(let j=0;j<13;j++){
    const v=j*TAU/13
    garden(leaves,s*.273*sin(v),.461,s*.273*cos(v),rng.range(.67,1.243),rng,j%2?11:13)
   }
   const profile=(a:number,v:number):V=>[cos(a)*s*v,.687+h*(.79+.144*v)+.611*sin(a*9)*v,sin(a)*s*v]
   for(let j=0;j<9;j++){
    const a=j*TAU/9
    const leaf=(t:number,v:number)=>profile(a+.695*t,v)
    b.beam([0,.087,0],leaf(.497,.471),.177,bronze,F.silver,.194)
    sculpt(b,leaf,5,2,j%2?0xd6c5a2:0xece5d1,F.canopy)
    pipe(b,t=>changeY(leaf(t,1),-.044),5,.073,j%2?cream:aqua,F.strip,6)
    b.beam(leaf(0,.06),leaf(0,1),.122,ink,F.steel,.131)
   }
   b.cyl(0,h*.426,0,.243,h*.889,pearl,F.flute,10,.499)
   q.light(0,h*.789,0,s*2,0xffb868,.865)
  })
 }
 const rotunda=(x:number,z:number)=>{
  const p=stoneAt(x,z,.022)
  q.place(...p,.253,()=>{
   b.cyl(0,-.041,0,7.23,.098,0xa9957c,F.slab,48)
   for(const r of [4.218,4.617,6.967])pipe(b,t=>arc([0,.027,0],r,t*TAU),58,.029,bronze,F.brass,6)
   b.cyl(0,.277,0,3.841,.565,ink,F.silver,48)
   b.cyl(0,.487,0,3.961,.069,aqua,F.strip,48)
   b.cyl(0,.638,0,3.791,.087,0x146475,F.aqua,48)
   for(let i=0;i<12;i++){
    const angle=i*TAU/12
    pool.jet(b,arc([0,.716,0],3.574,angle),arc([0,.688,0],1.649,angle+.62),.046,8.84,24)
    const curve=(u:number):V=>arc([0,.522+u*6.138,0],1.471-.96*sin(u*pi)+.68*u,angle+u*3.61)
    pipe(b,curve,16,.095,i%2?bronze:cream,i%2?F.silver:F.led)
   }
   q.light(0,3.044,0,8.83,0x4adbdc,1.318)
   for(let j=0;j<4;j++)q.guest(...arc([0,.029,0],5.426,j*1.38),j*1.38-pi*.5,j*82463+488)
  })
 }
 rotunda(-3276.23,3099.4)
 for(let i=0;i<7;i++){
  const z=3114.812+i*12.618
  for(const k of [-1,1]){
   const x=-3273.74+k*(i<4?5.181:7.641)
   const p=stoneAt(x,z)
   if(i%2===1){
    bench(b,...p,3.281,k*pi/2)
    planter(b,leaves,p[0]+.944*k,p[1],p[2],k*pi/2,6.444,rng)
   }else{
    planter(b,leaves,...p,k*pi/2,4.526,rng)
    coconut(leaves,b,changeY(p,.371),rng.range(6.78,10.682),rng,true)
    if(i%4===0)q.guest(x-1.33*k,p[1],z-.734,k*1.472,886718+k*97+i)
   }
  }
 }
 for(const [i,[x,z,s]] of [[-3291,3087,5.07],[-3259.23,3086.62,5.82],[-3271,3189,4.11],[-3361.7,3159.77,4.238],[-3353,3191,5.25],[-3317.34,3210.67,4.78]].entries())sun(x,z,i,5.44,s)
 q.place(-3275.3,17.416,3130.722,.179,()=>{
  for(const k of [-1,1])b.box(6.212*k,2.883,1.134,.61,1.92,2.41,bronze,F.silver)
  b.box(0,2.957,0,17.08,3.131,.658,ink,F.flute)
  b.box(0,1.273,0,17.608,.148,.856,cream,F.led)
  q.w.name(q.sign,'WATERFRONT',0,3.04,-.347,14.68,1.829,0,cream)
 })
 pool.finish(q)
}
