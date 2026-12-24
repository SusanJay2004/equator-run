import * as T from 'three'
import {Batch} from '../../geometry'
import {RNG} from '../../math'
import {plates} from '../../nightMenu'
import {showDish} from '../../counterFood'
import {garden} from '../trees'
import {F} from '../fabric'
import {L,value} from '../optics'
import {merchants} from '../wordmarks'
import {resource} from '../media'
import {interiors} from '../interiors'
import type {Monuments,Studio} from '../atelier'
import {hawkerDoor,hallStalls,standNumber} from './stalls'

const white=0xefe9d6,ink=0x202628,zinc=0x919c95,red=0xc03223,yellow=0xf7b912
const pi=Math.PI,mint=0x93ffdf,cream=0xffd79b
const colour=[0x5caba2,0xfb8b2f,0xb42e22,0x36538b,0xe9b73f,0x147363]
export function table(q:Studio,x:number,z:number,r:RNG,occupied:boolean){
 const {b}=q
 b.cyl(x,.354,z,.124,.684,zinc,F.steel,6)
 b.cyl(x,.733,z,.743,.084,0xded8ae,F.ceramicWall,16)
 b.cyl(x,.698,z,.755,.052,ink,F.rubber,16)
 const seat=r.pick([0xb05033,0x3d8b79,0xbcb569,0x829956,0xc8b39d])
 for(let j=0;j<4;j++){
  const a=pi*(j*.5+.25),c=Math.cos(a),s=Math.sin(a)
  const px=x-s*1.132,pz=z+c*1.132
  b.cyl(px,.22,pz,.094,.407,zinc,F.silver,7)
  b.cyl(px,.423,pz,.221,.071,seat,F.paint,10,.238)
  if(occupied&&r.chance(.581))q.guest(px,0,pz,a,r.int(9458)+517,.462)
 }
 if(occupied){
  b.box(x,.793,z,.837,.029,.426,0x9b3929,F.paint)
  b.cyl(x+.067,.821,z,.189,.045,white,F.ceramic,11,.207)
  b.oval(x+.037,.862,z,.117,.085,.111,white,F.stone,6,2)
  b.cyl(x-.244,.926,z,.071,.264,0xc9782e,F.glass,8,.093)
  b.beam([x-.244,.913,z],[x-.302,1.138,z+.043],.018,red)
 }
}
export function signs(q:Studio,photos:Batch,file='pasarmalam.webp'){
 const tex=new T.TextureLoader().load(resource(file))
 tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=6
 const mat=new T.ShaderMaterial({
  uniforms:{food:value(tex),weather:q.d.u.weather},
  vertexShader:`varying vec2 plate;
   void main(){
    plate=uv;
    gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
   }`,
  fragmentShader:`uniform sampler2D food; uniform vec4 weather;
   varying vec2 plate;
   void main(){
    vec3 ink=texture2D(food,plate).rgb;
    gl_FragColor=vec4(ink*(.714+.167*weather.x),1.);
   }`
 })
 const frame=photos.mesh(mat,true)
 q.chunk.add(frame,L.glass,()=>{mat.dispose();frame.geometry.dispose();tex.dispose()})
}
function counters(q:Studio,r:RNG,photos:Batch){
 const {b,w}=q
 for(const t of hallStalls){
  const {u,v,dir,dish,i}=t
  const [cn,en,,color]=plates[dish]
  q.place(u,0,v,dir,()=>{
   b.box(0,2.133,.526,7.756,4.237,3.107,zinc,F.shutter)
   b.box(0,3.694,-1.839,7.785,1.312,2.913,color,F.paint)
   b.box(0,2.979,-2.031,7.889,.091,2.684,white,F.silver)
   b.box(0,2.871,-2.296,6.811,.075,.263,0xffefc5,F.led)
   b.box(0,1.972,-1.114,7.467,1.965,.16,0xeae3c2,F.stone)
   b.box(0,.536,-2.631,7.686,1.051,.802,color,F.flute)
   b.box(0,1.083,-2.58,7.76,.101,1.064,zinc,F.silver)
   b.box(0,.16,-3.02,7.69,.246,.084,ink,F.wood)
   b.box(0,1.011,-3.066,7.594,.033,.066,cream,F.led)
   b.box(0,.976,-1.524,7.714,.247,.713,ink,F.steel)
   b.box(0,3.674,-3.316,4.918,1.151,.092,ink,F.paint)
   w.name(b,cn,0,3.896,-3.381,Math.min(3.91,.664*cn.length),.616,0,cream)
   w.name(b,en,0,3.343,-3.389,Math.min(4.29,.271*en.length),.36,0,white)
   b.box(2.387,.683,-3.073,1.469,.424,.103,0x183165,F.paint)
   w.name(b,standNumber(i),2.387,.683,-3.136,1.384,.331,0,white)
   const x=dish%3/3,y=dish<3?.5:0
   for(const a of [-1,1]){
    b.box(a*3.774,1.564,-2.108,.21,2.924,2.356,white,F.stone)
    b.box(a*3.774,1.615,-3.319,.021,2.685,.084,mint,F.led)
    b.box(a*3.097,3.666,-3.315,1.249,1.214,.092,ink,F.paint)
    const [px,py,pz]=b.pos([3.097*a,3.666,-3.38])
    photos.panel(px,py,pz,1.171,1.166,dir+hawkerDoor.angle,0xffffff,0,[x+.005,y+.008,x+.328,y+.492])
   }
   for(let j=-2;j<=2;j++){
    const x=j*.967
    b.beam([x,2.963,-1.567],[x,2.523,-1.567],.042,ink)
    b.tube([x,2.423,-1.454],[x,2.423,-1.659],.198,j%2?0xa6703b:zinc,F.silver,10,.24)
    if(j>=0)showDish(b,x-.412,1.134,-2.689,dish,r)
   }
   b.cyl(-2.742,1.511,-2.465,.235,.694,r.pick([0xac6c32,0x237e74]),F.paint,9)
   b.cyl(-2.742,1.89,-2.465,.257,.062,white,F.ceramic,9)
   b.box(2.856,1.343,-2.649,.617,.39,.34,ink)
   b.panel(2.856,1.37,-2.831,.421,.107,0,mint,F.led)
   q.guest(-1.223,0,-1.878,.031,91481+i*79)
   if(i%3!==1)q.guest(2.398,0,-3.861,pi+.16,64521+i*431)
   q.light(0,2.725,-2.903,4.616,0xffcc82,.964)
   for(const s of [-1,1]){
    const x=s*3.292
    b.beam([x,3.031,-3.513],[x,2.355,-3.513],.028,ink)
    b.oval(x,2.489,-3.513,.219,.318,.207,0xff5627,F.lantern,9,5)
    b.cyl(x,2.138,-3.513,.069,.19,0xe19726,F.brass)
   }
  })
 }
}
function wings(q:Studio,lo:number,hi:number,depth:number,n:number){
 const {b,w}=q
 const width=hi-lo,c=(lo+hi)*.5
 b.box(c,-.181,depth/2,width,.357,depth,white,F.slab)
 b.tile(c,.001,depth/2,width,depth,0xab9787,F.slab)
 b.box(c,4.593,depth/2,width,.457,depth,0xd1cbbb,F.stone)
 b.box(c,6.582,depth*.492,width-1.67,3.625,depth-6.08,0x728078,F.flute)
 b.box(c,8.702,depth/2,width+.47,.476,depth+.81,0xc4cabb,F.slab)
 b.box(c,8.966,depth/2,width-.63,.133,depth-.85,0x344557,F.solar)
 b.box(c,7.093,depth+.324,width,.064,.086,ink,F.steel)
 const bay=width/n
 for(let j=0;j<n;j++){
  const x=lo+bay*(j+.5)
  const face=colour[(j+(lo?3:1))%6]
  b.box(x,4.899,depth+.086,bay-.044,.382,.311,face,F.paint)
  b.box(x,4.21,depth+.416,bay-.183,.062,.109,cream,F.led)
  b.box(x,6.307,depth-2.735,bay-.184,2.974,.45,ink,F.darkGlass)
  b.panel(x,6.278,depth-2.47,bay-.361,2.835,pi,white,F.store,[j%2*.5,(j%4)*.25,(j%2+1)*.5,(j%4+1)*.25])
  const name=merchants[(j+(lo?19:5))%merchants.length]
  w.name(b,name,x,8.077,depth-2.31,Math.min(.459*name.length,bay-.614),.537,pi,cream)
  for(let k=0;k<3;k++){
   const u=bay/3,base=x-bay*.5+k*u
   const y=5.132,z=depth-.144
   b.quad([base,y,z],[base+u-.057,y,z],[base+u-.057,5.959,z],[base,5.959,z],0x33605b,F.darkGlass)
   b.tri([base,y,z+.023],[base+u-.057,y,z+.023],[base,5.959,z+.023],colour[(k+j*3)%6],F.paint)
   b.box(base,5.498,z,.063,1.01,.061,zinc,F.silver)
  }
  b.box(x,6.049,depth-.154,bay,.111,.122,ink,F.steel)
  b.box(x,8.603,depth+.431,bay-.05,.461,.086,face,F.paint)
  b.box(x,8.307,depth+.386,bay-.117,.035,.121,mint,F.led)
  for(const v of [.83,depth-.946]){
   // The main west aisle aligns with an entrance bay on both faces.
   // Span the lower storey instead of dropping a post through the path.
   if(lo===0&&j===6){
    const u=x-bay*.5+.238
    b.box(u,6.432,v,.474,3.925,.433,white,F.stone)
    b.box(u,4.123,v,bay*2.072,.511,.651,ink,F.silver)
    b.box(u,3.862,v,bay*1.968,.047,.142,cream,F.led)
    continue
   }
   b.box(x-bay*.5+.238,4.143,v,.425,8.425,.405,white,F.stone)
   b.box(x-bay*.5+.238,.56,v,.507,1.119,.497,face,F.stone)
   b.box(x-bay*.5+.238,3.192,v,.468,.071,.433,cream,F.led)
  }
  b.box(x,4.194,depth*.5,.202,.211,depth-.27,zinc,F.shutter)
  for(let k=0;k<4;k++){
   const z=3.45+k*(depth-6.9)/3
   b.box(x+.651,4.176,z,.343,.147,4.713,ink,F.rubber)
   b.box(x+.651,4.098,z,.193,.048,4.648,white,F.bulb)
  }
 }
}
function streetBoard(q:Studio){
 const {b,w}=q
 q.place(29.4,0,45.86,0,()=>{
  for(let i=-8;i<=8;i++){
   const a=i*.042
   const x=17.371*Math.sin(a),z=17.371*Math.cos(a)-17.371
   b.box(x,.987,z,.754,1.982,.443,yellow,F.paint,-a)
   b.box(x,2.045,z,.781,.141,.54,0xfdd454,F.paint,-a)
   b.box(x,.105,z,.781,.19,.572,0x483b25,F.stone,-a)
  }
  b.box(0,1.038,-.031,9.817,1.733,.548,yellow,F.paint)
  w.name(b,'51',-3.584,1.069,.267,1.93,1.563,pi,ink)
  w.name(b,'旧机场路熟食中心',1.126,1.535,.264,5.582,.578,pi,0x962618)
  w.name(b,'OLD AIRPORT ROAD',1.126,.988,.264,6.567,.446,pi,ink)
  w.name(b,'FOOD CENTRE & SHOPPING MALL',1.126,.557,.264,6.633,.362,pi,ink)
  for(const x of [-4.71,4.71]){
   b.cyl(x,.298,.826,.074,.611,ink,F.steel)
   b.tube([x,.587,.837],[x,.678,.685],.182,zinc,F.steel)
   b.tube([x,.678,.685],[x,.708,.636],.159,cream,F.bulb)
  }
 })
 b.box(37.682,6.312,40.26,11.697,2.165,.491,0x133a66,F.ceramic)
 w.name(b,'51',33.202,6.309,40.528,1.797,1.627,pi,white)
 w.name(b,'OLD AIRPORT ROAD',38.653,6.295,40.528,8.351,1.112,pi,white)
 b.box(37.682,5.281,40.529,11.611,.067,.125,mint,F.led)
}
function fans(q:Studio){
 const b=new Batch()
 for(let j=0;j<5;j++)b.place(0,0,0,j*2*pi/5,()=>{
  b.box(.973,0,0,1.957,.061,.18,0x6c8a83,F.steel)
  b.box(1.919,0,0,.144,.071,.209,0xf8d86a,F.paint)
 })
 b.cyl(0,0,0,.238,.215,0x343430,F.steel)
 const matrix=new T.Object3D()
 const mesh=new T.InstancedMesh(b.geometry(true),q.f.standard,8)
 q.chunk.add(mesh,L.small,()=>{mesh.geometry.dispose();mesh.dispose()})
 mesh.frustumCulled=false
 const sites=[14,25,38,51,63,83,106,128].map(x=>{
  const v=x<75?21.6:15.42
  q.b.cyl(x,3.923,v,.061,.933,ink,F.steel,8)
  return q.b.pos([x,3.46,v])
 })
 const tick=(time:number)=>{
  for(let i=0;i<sites.length;i++){
   matrix.position.set(...sites[i]);matrix.rotation.y=(1.1+.071*i)*time
   matrix.updateMatrix();mesh.setMatrixAt(i,matrix.matrix)
  }
  mesh.instanceMatrix.needsUpdate=true
 }
 tick(0);q.tick.push(tick)
}
function outside(q:Studio,r:RNG){
 const {b,w}=q
 for(const t of hallStalls){
  if(t.i%2===0)continue
  const u=t.u,v=t.v+2.42,j=t.i>>1
  q.place(u,0,v,pi,()=>{
   const label=['KOPI','沙爹','LAKSA','海南鸡饭','ROTI PRATA','冰豆花','福建面','鱼尾咖啡'][j]
   b.box(0,2.063,-.133,7.85,4.12,1.091,ink,F.shutter)
   b.box(0,3.513,-.817,7.78,1.364,.451,colour[j%6],F.paint)
   w.name(b,label,0,3.513,-1.067,Math.min(4.67,label.length*.96),.897,0,cream)
   b.panel(0,1.8,-.71,7.617,2.174,0,white,F.store,[.5*(j%2),.25*(j%4),.5*(j%2+1),.25*(j%4+1)])
   b.box(0,2.867,-1.201,7.416,.055,.316,cream,F.bulb)
   b.box(0,.524,-1.236,7.736,1.012,.865,0x689279,F.ceramicWall)
   b.box(0,1.06,-1.251,7.748,.081,1.213,ink,F.steel)
   b.box(0,.389,-1.711,7.766,.057,.076,colour[(j+3)%6],F.led)
   for(const s of [-1,1]){
    const x=s*3.637
    b.box(x,1.708,-1.179,.125,3.372,.833,zinc,F.silver)
    b.box(x,2.445,-1.661,.056,1.555,.067,mint,F.led)
    b.beam([x*.761,3.873,-2.078],[x*.761,2.642,-2.078],.019,ink)
    b.oval(x*.761,2.663,-2.078,.312,.358,.312,0xff4815,F.lantern,12,8)
    for(const a of [-1,1])b.cyl(x*.761,2.664+a*.323,-2.078,.113,.086,0x996733,F.brass,7)
    b.cyl(x*.761,2.212,-2.078,.052,.244,red,F.silk,6)
    showDish(b,s*1.577,1.1,-1.454,(t.dish+2)%6,r)
   }
   q.light(0,2.714,-1.987,5.221,0xffb264,.868)
   if(j%3!==1)q.guest(-1.398,0,-2.345,pi-.07,5262+291*j)
   if(j>2)q.guest(.547,0,-2.286,pi+.327,2912-147*j)
  })
 }
 for(let j=0;j<2;j++){
  const u=34.81+6.561*j,a=(j?.5:-.5)*pi
  b.place(u,0,31.57,a,()=>{
   b.panel(0,2.135,-.035,3.738,2.156,0,white,F.store,[.5*j,.5,(j+1)*.5,.75])
   b.box(0,1.071,-.061,3.57,.112,.236,ink,F.steel)
   b.box(0,3.254,-.031,4.15,.337,.153,red,F.paint)
   w.name(b,'M A R K E T',0,3.25,-.127,2.424,.251,0,white)
  })
 }
 for(const [x,wid] of [[20.7,5.24],[28.1,7.7],[47.4,11.19],[61.5,8.27]]){
  const z=43.461
  b.box(x,.216,z,wid,.561,1.224,0x715832,F.wood)
  b.box(x,.521,z,wid+.068,.096,1.272,zinc,F.silver)
  for(let j=0;j<Math.ceil(wid*1.79);j++){
   const u=x-wid*.443+j*.509
   garden(q.leaves,u,.544,z,r.range(.638,1.034),r,j%3?11:12)
   for(const a of [-1,1])b.oval(u+a*.263,r.range(.887,1.212),z+r.range(-.477,.477),.066,.038,.073,a>0?red:0xff7197,F.silk,5,2)
  }
 }
}
function court(q:Studio,r:RNG){
 const {b,w}=q
 for(let i=0;i<16;i++){
  const x=80.831+(i%8)*8.354,v=i<8?4.368:26.754,dir=i<8?pi:0
  const tint=colour[(i+3)%colour.length]
  q.place(x,0,v,dir,()=>{
   b.box(0,2.098,0,8.154,4.286,5.614,ink,F.shutter)
   b.box(0,3.655,-2.917,8.161,1.312,.471,tint,F.flute)
   b.panel(0,1.437,-2.83,7.649,2.742,0,white,F.store,[(i%2)*.5,(i%4)*.25,(i%2+1)*.5,(1+i%4)*.25])
   b.box(0,.628,-3.33,7.537,1.146,1.121,white,F.stone)
   b.box(0,1.217,-3.33,7.633,.107,1.257,ink,F.steel)
   w.name(b,['KOPI','香叶茶室','沙爹','ROTI PRATA','海南鸡饭','福建面','FISHBALL','冰豆花'][i%8],0,3.65,-3.186,4.256,.827,0,white)
   b.box(0,3.075,-3.213,7.986,.065,.056,cream,F.led)
   b.box(-3.918,1.63,-3.155,.15,3.23,.183,zinc,F.steel)
   if(i%3===0)q.guest(-1.591,0,-4.487,pi,988+i*15)
  })
 }
 for(let i=0;i<15;i++)for(const a of [-1,1])table(q,80.631+i*4.246,15.61+a*1.47,r,i%3===0)
 for(const g of [1,-1])for(let j=0;j<16;j++){
  const u=4.373+j*4.223+(j>=8?4.083:0)
  table(q,u,21.684+g*1.543,r,r.chance(.675))
  if(j%2===1)table(q,u,g<0?4.862:37.413,r,false)
 }
 for(let j=0;j<20;j++){
  const u=4.868+j*7.195
  q.light(u,3.464,u<76?21.681:15.511,7.741,j%3?0xffcca4:0xffab69,.749)
 }
 for(const z of [8.977,34.131,14.144,29.131])b.tile(38,.013,z,6.808,.126,0xe8b660,F.ceramic)
 for(const x of [35.161,40.839]){
  b.tile(x,.016,19.943,.063,39.778,0x664428,F.ceramic)
  b.box(x,2.09,37.15,.307,4.31,.593,ink,F.silver)
  b.box(x,2.149,37.533,.049,4.161,.142,mint,F.led)
 }
}
export function airportMarket(m:Monuments){
 const {x,y,z,angle}=hawkerDoor
 m.omit(interiors.airportMarket,true)
 m.site(3765,-2461,955,q=>{
  q.place(x,y,z,angle,()=>{
   wings(q,0,76.19,40.024,12);wings(q,76.19,144.95,31.212,11)
   streetBoard(q)
  })
 })
 m.site(3765,-2461,348,q=>{
  const r=new RNG(708),photos=new Batch()
  q.place(x,y,z,angle,()=>{
   outside(q,r)
   court(q,r)
   counters(q,r,photos)
   fans(q)
  })
  signs(q,photos)
 })
}
