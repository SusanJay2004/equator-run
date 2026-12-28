import {interiors} from './interiors'
import * as T from 'three'
import {Batch,V,between} from '../geometry'
import {cos,sin,TAU,RNG} from '../math'
import {Studio,Monuments} from './atelier'
import {F} from './fabric'
import {arc,lathe,pi,pipe,up} from './loft'
import {garden} from './trees'
import {L} from './optics'

// The eight OSM roof faces share an apex. Keep the measured asymmetry
// of the perimeter, even though their lantern is a regular octagon.
const x0=-166.4,z0=595.4
const corners=[[-205.8,589.6],[-191.8,565.8],[-162,559.4],[-137,574.4],[-133.2,601],[-146.2,622.4],[-170.8,632],[-198.2,616.8]]
const iron=0x203631,cream=0xf3ecd9,gold=0xc89556,tile=0x996048,pillar=0x3d6657,brass=0xb88f51
const light=0xffc268,celadon=0x638a81,plum=0x712b21,black=0x202329
const masts=[0x244d49,0x8c331c,0x276065,0x423024]

function lantern(q:Studio){
 const {b,chunk}=q
 const az=.548
 const y=15.61
 b.cyl(0,9.224,0,6.337,.788,iron,F.steel,8)
 b.cyl(0,10.581,0,5.787,2.393,0x7d9e99,F.glass,8)
 b.cyl(0,11.872,0,6.997,.199,cream,F.silver,8)
 b.cyl(0,12.714,0,7.264,1.527,tile,F.clay,8,3.756)
 for(let j=0;j<8;j++){
  const a=TAU*j/8
  const u=arc([0,11.923,0],7.281,a),v=arc([0,13.54,0],3.756,a)
  b.tube(u,v,.099,cream,F.paint,6)
  const p=arc([0,10.748,0],5.832,a)
  b.cyl(p[0],p[1],p[2],.173,2.55,cream,F.silver,7)
  const next=arc([0,10.748,0],5.832,a+pi/4)
  for(let k=1;k<6;k++){
   const x=between(p,next,k/6)
   b.cyl(x[0],x[1],x[2],.056,2.475,cream,F.paint,5)
  }
  b.tube([u[0],11.745,u[2]],[u[0],12.728,u[2]],.103,gold,F.brass,7,.007)
 }
 const arms=[.935,.636].map((l,i)=>{
  const hand=new Batch()
  hand.box(0,l*.396,0,i?.116:.078,l*1.166,.036,black,F.dark)
  hand.tri([-.083,l*.88,0],[.083,l*.88,0],[0,l*1.089,0],black,F.dark,[0,0,-1])
  const g=hand.geometry(true)
  chunk.cleanup(()=>g.dispose())
  return g
 })
 const hands:T.Mesh[]=[]
 b.place(0,0,0,az,()=>{
  for(const [s,h,k,c] of [[13.652,.457,5.38,cream],[y,3.711,4.248,pillar],[17.589,.62,5.166,cream],[17.927,.124,5.4,iron],[19.074,2.21,4.197,cream]]){
   b.box(0,s,0,k,h,k,c,F.paint)
  }
  for(let side=0;side<4;side++){
   const theta=side*pi/2
   b.place(0,0,0,theta,()=>{
    for(const s of [-1,1]){
     b.box(1.893*s,y,-2.123,.356,3.547,.238,cream,F.paint)
     b.box(1.926*s,19.09,-1.831,.255,2.337,.522,iron,F.steel)
     for(const h of [14.444,16.883])b.oval(s*1.566,h,-2.205,.159,.16,.105,brass,F.brass,6,4)
    }
    for(let k=0;k<9;k++)b.box(0,18.321+.192*k,-2.122,3.111,.131,.184,pillar,F.steel)
    for(const [r,z,c,mat] of [[1.557,-2.131,cream,F.paint],[1.339,-2.207,iron,F.steel],[1.213,-2.279,0xffefbe,F.strip],[.112,-2.413,gold,F.brass]])b.tube([0,y,z],[0,y,z-.087],r,c,mat,44)
    for(let j=0;j<60;j++){
     const x=TAU*j/60,r=j%5?1.091:.925
     b.beam([r*sin(x),y+r*cos(x),-2.383],[1.159*sin(x),y+1.159*cos(x),-2.383],r>1?.026:.069,iron,F.paint,.018)
    }
    const m=new T.Group()
    m.position.set(...b.pos([0,y,-2.414]));m.rotation.y=-(theta+az)
    for(const [i,g] of arms.entries()){
     const hand=new T.Mesh(g,q.f.standard)
     hand.userData.route=['MarketClock',i?12:1,24,452,true]
     hand.position.z=i*-.054;m.add(hand);hands.push(hand)
    }
    chunk.add(m,L.solid)
   })
  }
  b.box(0,20.24,0,4.864,.22,4.864,iron,F.steel)
  for(let j=0;j<4;j++){
   const p=arc([0,20.342,0],3.678,pi/4+j*pi/2),v=arc([0,20.342,0],3.678,pi/4+(j+1)*pi/2)
   b.tri(p,[0,23.707,0],v,0x8e4530,F.clay)
   b.tube(p,[0,23.707,0],.084,iron,F.steel,5)
  }
 })
 b.cyl(0,24.11,0,.071,1.867,brass,F.brass,7)
 b.oval(0,23.616,0,.321,.33,.321,gold,F.brass,10,6)
 b.beam([-.96,24.632,0],[.863,24.632,0],.042,brass,F.brass)
 b.tri([.714,24.327,0],[.699,24.911,0],[1.174,24.642,0],gold,F.brass)
 q.tick.push(()=>{
  const hour=q.city.hour
  for(let k=0;k<hands.length;k++){
   hands[k].rotation.z=-TAU*(k%2?hour/12:hour)
  }
 })
}


// Queen-post trusses, fluted column bases, curved brackets, louvres,
// cast screen and roundels are separate relief in the street silhouette.
function columns(q:Studio,width:number,n:number){
 const {b}=q
 const inset=width/n
 for(let j=0;j<=n;j++){
  const center=-width/2+inset*j
  b.place(center,0,.188,0,()=>{
   lathe(b,[0,0,0],[[0,.311],[.295,.311],[.364,.255],[.504,.249],[.663,.191],[1.374,.19],[1.489,.115],[4.154,.109],[4.31,.242],[4.446,.258]],8,pillar,F.paint)
   for(const y of [.436,1.383,3.92,4.26])b.cyl(0,y,0,y>3&&y<4?.155:.226,.076,cream,F.paint,7)
   if(j===n)return
   const h=inset/2
   b.box(h,4.677,0,inset,.527,.167,iron,F.steel)
   for(const level of [4.405,4.98])b.box(h,level,0,inset,.079,.26,cream,F.paint)
   for(const dir of [1,-1]){
    const from=dir>0?0:inset
    const arch=(v:number):V=>[from+dir*h*(1-cos(v*pi/2)),3.114+1.238*sin(v*pi/2),-.06]
    pipe(b,arch,10,.077,cream,F.paint,5)
    for(let k=1;k<=4;k++){
     const x=from+dir*k*.131
     b.beam([x,3.311+.207*k,.0],[x,4.465,0],.051,pillar,F.steel)
    }
   }
   for(let k=0;k<6;k++){
    const d=(k+.5)*inset/6
    b.tube([d-.21,4.446,-.103],[d+.21,4.923,-.103],.026,cream,F.steel,4,.026,false)
    b.tube([d+.21,4.446,-.103],[d-.21,4.923,-.103],.026,cream,F.steel,4,.026,false)
   }
   b.tube([h,4.604,-.105],[h,4.604,-.216],.216,brass,F.brass,9)
   b.box(h,4.14,.66,inset-.246,.041,.074,light,F.strip)
  })
 }
}
function chimney(q:Studio,w:number,id:number){
 const {b,sign}=q
 columns(q,w,6)
 const h=w*.219
 for(const dir of [-1,1]){
  const outside:V=[dir*h,6.03,-.544],peak:V=[0,8.657,-.544]
  b.quad(outside,peak,[0,9.986,23.195],[dir*h*.523,8.443,23.195],tile,F.clay,undefined,up)
  b.beam(outside,peak,.214,cream,F.paint)
  b.beam([0,7.996,-.384],[dir*h*.965,5.792,-.384],.112,gold,F.paint)
  for(let j=0;j<11;j++){
   const pt=between(outside,peak,j/11)
   b.beam(pt,between([dir*h*.523,8.443,23.195],[0,9.986,23.195],j/11),.05,0x7d412e,F.steel)
  }
  for(let j=0;j<=16;j++){
   const x=dir*j*h/16
   b.beam([x,5.602,-.3],[x,8.491-j*.155,-.3],.072,pillar,F.paint)
  }
  for(const x of [h-.28,h,h+.28]){
   b.cyl(dir*x,5.614,-.354,.065,1.81,cream,F.paint,6)
  }
  b.beam([dir*h*.461,5.665,-.534],[dir*h*.731,6.49,-.534],.081,cream,F.paint)
  b.beam([dir*h*.731,6.49,-.534],[dir*h*.984,5.665,-.534],.081,cream,F.paint)
  b.beam(outside,[dir*h*.523,8.443,23.195],.193,pillar,F.paint)
 }
 b.box(0,5.696,-.484,2*h+.69,.225,.311,cream,F.paint)
 b.box(0,5.26,-.268,2*h, .599,.108,iron,F.steel)
 b.box(0,5.161,-.401,2*h,.064,.072,light,F.led)
 b.cyl(0,8.748,-.46,.088,1.633,gold,F.brass,7,.043)
 b.oval(0,9.262,-.45,.147,.247,.147,brass,F.brass,8,5)
 b.tube([0,7.167,-.481],[0,7.167,-.544],.814,cream,F.paint,24)
 b.tube([0,7.167,-.542],[0,7.167,-.559],.716,pillar,F.paint,20)
 for(let j=0;j<12;j++){
  const a=j*TAU/12
  b.tube([0,7.167,-.579],[.671*sin(a),7.167+.671*cos(a),-.579],.026,cream,F.paint,5)
 }
 b.box(0,5.939,-.558,7.826,1.234,.162,plum,F.paint)
 for(const y of [5.331,6.529])b.box(0,y,-.649,7.946,.094,.096,gold,F.brass)
 q.w.name(sign,id===0||id===6?'老 巴 刹':'LAU PA SAT',0,5.943,-.651,6.756,.966,0,0xffdda5)
 q.light(0,6.82,-1.474,7.89,light,.872)
}
const stalls=['SATAY','沙爹','LAKSA','ROTI PRATA','海南鸡饭','NASI LEMAK','KOPI','福建面','FISHBALL','冰豆花','KAYA TOAST','香叶茶室']
const prices=['$ 2.50','$ 3.50','$ 4.80','$ 5.00','$ 6.50','$ 7.80']
function stand(q:Studio,j:number,r:RNG){
 const {b,w,sign}=q
 const colour=masts[j%4]
 b.box(0,1.824,0,4.912,3.682,3.626,colour,F.steel)
 if(r.chance(.671))q.guest(.634,0,-2.965,pi+.231,r.seed>>>0,undefined)
 b.box(0,1.956,-1.846,4.627,2.136,.06,0x2c2223,F.darkGlass)
 b.box(0,1.095,-2.016,4.762,.159,.708,cream,F.stone)
 for(const k of [-1,1]){
  b.box(k*2.279,1.68,-2.035,.117,3.345,.38,brass,F.brass)
  b.box(k*1.911,2.171,-1.973,.651,1.536,.132,colour,F.paint)
  w.billboard(sign,(j+(k+1)/2)%8,k*1.919,2.262,-2.05,.554,.981,0,false)
 }
 b.box(0,3.237,-2.052,4.64,.817,.243,plum,F.paint)
 b.box(0,2.823,-2.216,4.784,.083,.129,light,F.strip)
 w.name(sign,stalls[j%stalls.length],0,3.24,-2.199,4.054,.567,0,cream)
 b.box(-.926,2.427,-2.052,1.14,.566,.102,0x20161c,F.silver)
 w.name(sign,prices[(j+2)%prices.length],-.926,2.417,-2.126,.928,.319,0,0xffc170)
 for(let k=-2;k<=2;k++){
  const x=k*.57
  b.cyl(x,1.282,-2.072,.198,.262,r.pick([cream,0x908778,plum]),F.silver,7)
  b.oval(x,1.441,-2.07,.174,.085,.174,0xd89f58,F.paint,8,3)
 }
 // The services alley between counters has shuttered lower panels,
 // an illuminated menu, slatted cooling vents and ceramic wares.
 q.place(0,0,1.825,pi,()=>{
  b.box(0,.617,-.028,4.844,1.164,.083,0x795440,F.flute)
  b.box(0,1.744,-.077,4.748,1.116,.061,0x5b4638,F.wood)
  for(const k of [-1,1]){
   b.box(k*1.813,1.86,-.128,.942,1.192,.116,brass,F.brass)
   w.billboard(sign,(j+5+k)%8,k*1.813,1.86,-.206,.866,1.102,0,false)
   b.box(0,1.821+k*.447,-.241,2.563,.094,.458,0xac7852,F.wood)
  }
  b.box(0,2.916,-.096,4.717,.857,.112,0x37423c,F.grate)
  b.box(0,2.906,-.251,2.9,.621,.129,plum,F.paint)
  w.name(sign,stalls[j%stalls.length],0,2.916,-.328,2.752,.424,0,light)
  for(let k=-3;k<=3;k++){
   const h=.27+.085*((k+3*j+13)%3)
   b.cyl(k*.317,1.411+h*.5,-.264,.087,h,k%2===0?0x718573:cream,F.paint,6,.11)
  }
  b.box(0,2.192,-.351,2.44,.057,.118,light,F.strip)
 })
 for(const dir of [-1,1])q.place(dir*2.481,0,0,dir*pi/2,()=>{
  b.box(0,1.926,-.058,3.61,2.867,.13,0x714a34,F.flute)
  w.billboard(sign,(j+dir+8)%8,.642,1.96,-.14,1.326,2.255,0,false)
  b.box(-.845,1.973,-.154,1.125,2.227,.107,0x242b32,F.grate)
  for(let l=0;l<3;l++){
   w.name(sign,stalls[(j+l)%stalls.length],-.845,2.788-l*.627,-.243,.994,.184,0,light)
   w.name(sign,prices[(j+l+2)%prices.length],-.845,2.52-l*.627,-.243,.697,.238,0,cream)
   b.box(-.845,2.354-l*.627,-.234,1.039,.014,.035,brass,F.paint)
  }
  b.box(0,3.291,-.248,2.971,.057,.069,light,F.strip)
 })
 // Shade over the hawker and the LED order counter.
 b.box(0,3.71,-1.491,5.326,.141,2.893,0x48645c,F.steel)
 for(let k=-1;k<=1;k++)b.cyl(k*1.91,3.581,-2.565,.116,.08,light,F.strip,6)
}
function cafe(q:Studio,j:number,r:RNG){
 const {b}=q
 const chair=()=>r.pick([0x9e4534,0x693529,0xe0b985,0x2d635b])
 const c=chair()
 b.cyl(0,.422,0,.068,.782,iron,F.steel,6)
 b.cyl(0,.826,0,.72,.078,0xb09978,F.wood,12)
 for(let k=0;k<4;k++){
  const p=arc([0,0,0],1.066,k*pi/2+.131)
  b.cyl(p[0],.225,p[2],.066,.433,iron,F.silver,6)
  b.cyl(p[0],.481,p[2],.264,.077,c,F.paint,9)
  if(r.chance(.341))q.guest(p[0],0,p[2],Math.atan2(-p[0],p[2]),r.seed>>>0,.511)
 }
 if(r.chance(.643))for(let i=0;i<3;i++){
  const p=arc([0,.899,0],.336,i*TAU/3)
  b.cyl(...p,.091,.064,cream,F.paint,10,.134)
  b.oval(p[0],.937,p[2],.114,.041,.111,r.pick([0xecbe72,0x863923,0xf1e2b3]),F.cloth,8,4)
  b.cyl(p[0]+.152,.973,p[2]+.073,.036,.174,0xb9804c,F.silver,7,.044)
  b.beam([p[0]-.09,.961,p[2]+.114],[p[0]+.124,.969,p[2]+.139],.009,0xb9906c,F.wood)
 }
}
function rafters(q:Studio){
 const {b}=q
 b.cyl(0,.242,0,3.347,.377,0x413833,F.tiles,20)
 b.cyl(0,1.009,0,3.038,1.121,0x39473f,F.flute,20)
 b.cyl(0,1.611,0,3.487,.146,cream,F.stone,20)
 b.cyl(0,1.695,0,3.448,.049,light,F.strip,20)
 const faces=new Batch()
 for(let j=0;j<6;j++){
  const a=TAU*j/6
  faces.place(0,0,0,a,()=>{
   faces.beam([.155,0,0],[2.713,.089,.121],.228,0x887361,F.steel,.044)
   faces.beam([2.644,.089,.12],[2.946,.245,.134],.204,cream,F.paint,.045)
  })
 }
 const geometry=faces.geometry(true)
 q.chunk.cleanup(()=>geometry.dispose())
 for(let j=0;j<8;j++){
  const angle=TAU*j/8-.322
  const x=3.846*cos(angle),z=3.846*sin(angle)
  b.cyl(x,5.494,z,.263,10.853,pillar,F.paint,8)
  for(const h of [1.124,6.68,7.426,10.278])b.cyl(x,h,z,.411,.202,cream,F.paint,8)
  b.beam([x,7.224,z],arc([0,10.218,0],3.846,angle+pi/4),.181,iron,F.steel)
  b.beam([x,7.224,z],arc([0,7.224,0],3.846,angle+pi/4),.227,cream,F.paint)
  b.beam([x,6.684,z],arc([0,6.684,0],3.846,angle+pi/4),.11,light,F.strip)
  const at=arc([0,5.47,0],10.863,angle+.32)
  b.cyl(at[0],6.741,at[2],.062,2.712,iron,F.steel,8)
  b.cyl(at[0],5.477,at[2],.31,.233,cream,F.silver,12)
  const fan=q.chunk.add(new T.Mesh(geometry,q.f.standard),L.small)
  fan.position.set(...b.pos(at))
  fan.userData.route=['Fan',TAU/(1.786+.056*j),18,157]
  q.tick.push(t=>{fan.rotation.y=t*(1.786+.056*j)+j*.363})
 }
 b.cyl(0,7.14,0,1.12,3.61,0x4d5e51,F.perforated,12)
 b.cyl(0,5.307,0,2.169,.164,brass,F.brass,18)
 for(let k=0;k<24;k++){
  const a=k*TAU/24
  const h=2.36+.581*cos(3*a)+.312*sin(5*a)
  const p=arc([0,5.241,0],k%2===0?1.36:1.944,a)
  b.cyl(p[0],5.24-h*.5,p[2],.027,h,iron,F.steel,5)
  b.cyl(p[0],5.24-h,p[2],.105,1.141,light,F.strip,8)
 }
 q.light(0,3.252,0,13.834,light,1.387)
}
function market(q:Studio,outer=false){
 const {b,a,leaves}=q,seed=new RNG(819)
 const y=a.height.y(x0,z0)+.063
 const hub:V=[x0,y,z0]
 for(let i=0;i<8;i++){
  const [x,z]=corners[i],[u,v]=corners[(i+1)%8]
  const span=Math.hypot(u-x,v-z)
  const dir=Math.atan2(v-z,u-x)
  const from:V=[x,y,z],to:V=[u,y,v]
  b.tri(from,hub,to,0xceba99,F.mosaic,up)
  const point=(a:V,k:number,h:number)=>{
   const p=between(a,hub,k)
   p[1]=y+h
   return p
  }
  b.quad(point(from,-.021,5.016),point(from,.851,9.452),point(to,.851,9.452),point(to,-.021,5.016),tile,F.clay,undefined,up)
  b.beam(point(from,-.021,5.092),point(from,.92,9.746),.239,cream,F.paint)
  b.beam(point(from,-.021,5.028),point(to,-.021,5.028),.217,cream,F.paint)
  const middle=between(from,to,.5)
  for(let j=0;j<6;j++){
   const truss=between(from,to,j/6)
   const f=point(truss,0,4.646),g=point(truss,.839,8.614)
   b.beam(f,g,.141,pillar,F.steel)
   if(j%2===1)b.beam(point(truss,.691,0),point(truss,.691,8.615),.217,iron,F.steel)
  }
  q.place(...middle,dir,()=>{
   if(outer){
    // Keep all eight gables and the lit fascia in the skyline. At this
    // distance tables, kitchens and diners are behind the street posts.
    const h=span*.219
    for(let j=0;j<=6;j++)b.box((j/6-.5)*span,2.53,.199,.236,5.072,.236,pillar,F.paint)
    for(const s of [-1,1]){
     const peak:V=[0,8.657,-.544],u:V=[s*h,6.03,-.544]
     b.quad(u,peak,[0,9.986,23.195],[s*h*.523,8.443,23.195],tile,F.clay,undefined,up)
     b.tri(u,peak,[0,5.782,-.544],pillar,F.flute)
     b.beam(u,peak,.214,cream,F.paint)
     b.box(s*span*.276,1.83,7.512,5.267,3.654,5.657,masts[i%4],F.steel)
     b.box(s*span*.276,2.97,4.577,5.183,.126,.113,light,F.strip)
    }
    b.box(0,5.269,-.326,span,.536,.241,iron,F.steel)
    b.box(0,4.891,-.329,span,.109,.222,light,F.led)
    b.box(0,5.939,-.558,7.826,1.234,.162,plum,F.paint)
    q.w.name(q.sign,i===0||i===6?'老 巴 刹':'LAU PA SAT',0,5.943,-.651,6.756,.966,0,0xffdda5)
    return
   }
   chimney(q,span,i)
   for(const s of [-1,1]){
    q.place(s*(span*.277),0,6.429,s*.556,()=>stand(q,2*i+(s===1?1:0),seed))
    q.place(s*(span*.281),0,12.226,pi-s*.17,()=>stand(q,2*i+(s===1?4:7),seed))
    for(let j=0;j<3;j++)q.place(s*(4.015+j*3.133),0,1.967,0,()=>cafe(q,i,seed))
    for(let j=0;j<2;j++)q.place(s*4.73,0,17.37+j*3.589,.21,()=>cafe(q,i,seed))
    b.box(s*span*.436,.315,-.344,2.213,.608,.711,iron,F.steel)
    for(let k=-1;k<=1;k++)garden(leaves,s*span*.436+k*.617,.634,-.344,.815,seed)
    q.light(6.342*s,4.431,.625,9.399,0xffc776,1.124)
   }
   q.light(0,5.281,15.472,12.625,light,1.365)
   for(let j=0;j<5;j++){
    const gap=1.375+j*5.544
    b.box(0,4.35+gap*.147,gap,3.231,.054,.066,light,F.led)
   }
  })
 }
}
export function laupasat(m:Monuments){
 m.omit(interiors.laupasat)
 const local=(q:Studio,draw:(q:Studio)=>void)=>q.place(x0,q.a.height.y(x0,z0)+.063,z0,0,()=>draw(q))
 m.site(x0,z0,1088,q=>local(q,lantern))
 m.site(x0,z0,266,q=>local(q,rafters))
 m.site(x0,z0,1088,market,'lau-pa-sat',{swapAt:192,draw:q=>market(q,true)})
}
