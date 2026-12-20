import {Batch,S,V} from './geometry'
import {abs,at,cos,floor,lerp,max,RNG,sin,TAU} from './math'
import {DETAIL,FINE,SMALL} from './render'
import type {StreetBuilder} from './roads'
import {beachHuts,parasols} from './isleLots'
import {south,starLand} from './star'
import {wordmarkUV} from './wayfinding'

const white=0xfff7da,lime=0xcded61,red=0xe23d23,sun=0xffad29,ink=0x17323e,sky=0x00a1bd,teak=0x995329,orange=0xff6135
const colors=[0xf94825,0x0052af,0xf9a92f,0x009c8a,0xf76d95,0xf55932,0x64b5da]
type Row={x:number,z:number,far:Batch,mid:Batch,near:Batch}
type Parasol=typeof parasols[number]
const beachTiles=new Map<number,Row>()
function row(x:number,z:number){
 const u=floor(x/88)*88+44,v=floor(z/88)*88+44,id=u*2048+v
 if(!beachTiles.has(id))beachTiles.set(id,{x:u,z:v,far:new Batch(),mid:new Batch(),near:new Batch()})
 return beachTiles.get(id)!
}
export function umbrella(b:Batch,m:Batch,d:Batch,fabric:number,k=1){
 const h=2.18+.813*k,r=2.007*k,tip=h-.703*k
 b.cyl(0,h*.5-.27,0,.047,h+.542,teak,S.teak,7)
 b.cyl(0,h+.041,0,.084,.167,white,S.enamel,9,.071)
 const flap=(j:number,v:number,dy=0):V=>{
  const a=TAU*j/16
  const d=r*v*(1-.02*sin(Math.PI*j%Math.PI))
  return [cos(a)*d,h-.703*k*(v*.42+v*v*.58)+dy,sin(a)*d]
 }
 for(let i=0;i<16;i++){
  const c=i%2?fabric:white
  b.tri([0,h,0],flap(i+1,.59),flap(i,.59),c,S.cloth)
  b.quad(flap(i,.59),flap(i+1,.59),flap(i+1,1),flap(i,1),c,S.cloth)
  b.quad(flap(i,1),flap(i+1,1),flap(i+1,1,-.106),flap(i,1,-.106),c,S.cloth)
  if(i%2===0)d.beam([0,h-.129,0],flap(i,1,-.044),.021,white,S.teak)
  for(let j=0;j<5;j++){
   const hem=(t:number)=>flap(i+t,1,-.119-.087*sin(t*Math.PI))
   const a=j/5,u=(j+1)/5
   m.quad(flap(i+a,1,-.1),flap(i+u,1,-.1),hem(u),hem(a),c,S.cloth)
   d.beam(hem(a),hem(u),.025,white)
  }
 }
 d.cyl(0,tip+.15,0,.089,.191,white,S.enamel,8)
 for(let i=0;i<8;i++)d.beam([0,tip+.227,0],flap(i*2,.63,-.075),.029,white)
}
export function chair(m:Batch,d:Batch,c:number,cloth:boolean){
 m.box(0,.373,0,.795,.132,1.596,0xd5964e,S.teak)
 const cs=cloth?white:c
 m.box(0,.454,-.136,.792,.079,1.397,cs,S.cloth)
 for(const s of [-1,1]){
  m.beam([s*.402,.39,.513],[s*.402,.965,1.013],.056,teak,S.teak,.076)
  for(const u of [-1,1])m.box(s*.331,.17,u*.688,.078,.478,.097,teak,S.teak)
  d.beam([s*.381,.373,.794],[s*.381,.791,.826],.054,teak,S.teak)
 }
 m.quad([-.38,.438,.563],[.38,.438,.563],[.38,.981,1.02],[-.38,.981,1.02],cs,S.cloth)
 for(let j=-2;j<=2;j++){
  const x=j*.153-.046,y=x+.089
  d.quad([x,.446,.561],[y,.446,.561],[y,.982,1.015],[x,.982,1.015],cloth?c:white,S.cloth)
 }
 if(cloth){
  d.tile(.074,.501,.034,.48,1.08,c,S.cloth)
  for(const z of [-.469,-.404,.469,.532])d.tile(.074,.505,z,.48,.031,white,S.cloth)
  d.oval(0,.928,.854,.293,.109,.112,c,S.cloth,8,5)
 }
}
function jug(b:Batch,x:number,z:number,c:number){
 b.cyl(x,.833,z,.062,.214,c,S.enamel,9,.094)
 b.cyl(x,.94,z,.097,.019,white,S.enamel,9)
 b.tube([x,.938,z],[x+.066,1.1,z-.047],.01,red,S.enamel,4)
 b.cyl(x-.05,1.021,z+.072,.131,.058,sun,S.cloth,7,.01)
 b.cyl(x-.05,.968,z+.072,.008,.093,teak,S.matte,4)
}
export function board(m:Batch,d:Batch,c:number){
 const pos=(i:number,s:number,f:number):V=>{
  const t=i/12
  return [.333*t+.278*s*Math.pow(max(.001,sin(t*2.68+.456)),.729),2.31*t-.16,.28*t+f*.079*sin(t*2.719)]
 }
 for(let j=0;j<12;j++){
  for(const s of [-1,1])m.quad(pos(j,-1,s),pos(j,1,s),pos(j+1,1,s),pos(j+1,-1,s),j===7||j===9?white:c,S.enamel)
  for(const s of [-1,1])m.quad(pos(j,s,-1),pos(j,s,1),pos(j+1,s,1),pos(j+1,s,-1),white,S.enamel)
  for(const s of [-1,1])d.beam(pos(j,0,1.046*s),pos(j+1,0,1.046*s),.024,white)
 }
 d.tri([-.06,.344,-.031],[.023,.178,-.276],[.034,.711,-.028],ink)
}
function lounger(sc:StreetBuilder,p:Parasol){
 const {far:b,mid:m,near:d}=row(p.x,p.z)
 const c=colors[p.style],night=p.id%3===0
 b.place(p.x,p.y,p.z,p.yaw,()=>m.place(p.x,p.y,p.z,p.yaw,()=>d.place(p.x,p.y,p.z,p.yaw,()=>{
  umbrella(b,m,d,c,p.size)
  for(const s of [-1,1]){
   m.place(1.07*s,0,-.503,s*.172,()=>d.place(1.07*s,0,-.503,s*.172,()=>chair(m,d,c,(p.id+s)%3!==0)))
  }
  m.cyl(0,.317,-.442,.066,.83,teak,S.teak,6)
  m.cyl(0,.696,-.442,.343,.066,white,S.teak,10)
  if(night){
   d.cyl(0,.891,-.441,.118,.318,0xffbc64,S.lamp,8)
   d.cyl(0,1.071,-.441,.155,.046,ink,S.matte,8,.1)
  }else{
   jug(d,.134,-.336,sun);jug(d,-.126,-.528,c)
  }
  if(p.id%4===2||p.id===15)m.place(1.41,0,1.619,-.754,()=>d.place(1.41,0,1.619,-.754,()=>board(m,d,colors[(p.style+4)%7])))
  if(p.id%4!==2){
   d.box(-.749,.159,.988,.512,.418,.287,0xdbc298,S.batik,.152)
   d.box(-.749,.37,.988,.516,.053,.294,c,S.cloth,.152)
   for(const z of [.904,1.08])d.ring([-.749,.397,z],.148,.028,teak,0,10,true,-.121,Math.PI+.121)
  }
  if(p.id%2){
   for(const x of [.336,.572])d.place(x,.018,-1.244,x,()=>{
    d.oval(0,0,0,.072,.035,.161,ink,S.rubber,7,4)
    d.beam([-.058,.02,.022],[0,.068,-.092],.023,c);d.beam([.058,.02,.022],[0,.068,-.092],.023,c)
   })
  }
 })))
 sc.shade(p,5.51,5.29,.467)
 if(night)sc.glow(p,9.7,0xffbd72,.664)
}
export function pennant(b:Batch,length:number,height:number,c:number,other:number){
 for(let i=0;i<12;i++){
  const u=i/12,v=(i+1)/12
  const corner=(u:number,h:number):V=>[length*u,height*(h-.5)-.188*u*u,.229*u*sin(u*6.28)]
  for(const j of [0,.5])b.quad(corner(u,j),corner(v,j),corner(v,j+.5),corner(u,j+.5),j?c:other,S.flag,[u,j,v,j+.5])
 }
}
function watch(sc:StreetBuilder,x:number,i:number){
 const z=south(x)-54,y=starLand(x,z)
 const {far:b,mid:m,near:d}=row(x,z)
 b.place(x,y,z,Math.PI,()=>m.place(x,y,z,Math.PI,()=>d.place(x,y,z,Math.PI,()=>{
  watchTower(b,m,d,i)
 })))
 sc.shade(at(x,z),7.4,8,.631);sc.glow(at(x,z-2),17,0xffbd6f,.709)
}
export function watchTower(b:Batch,m:Batch,d:Batch,i:number){
  for(const s of [-1,1])for(const v of [-1,1])b.box(1.714*s,.87,v*1.563,.189,2.84,.189,white,S.teak)
  for(const s of [-1,1]){
   m.beam([1.714*s,.188,1.563],[1.714*s,2.146,-1.563],.172,white,S.teak)
   m.beam([1.714*s,.188,-1.563],[1.714*s,2.146,1.563],.172,white,S.teak)
  }
  b.box(0,2.21,0,4.285,.227,4.85,white,S.teak)
  b.box(0,2.941,.53,3.606,1.296,2.559,red,S.shutter)
  b.box(0,4.053,.55,3.481,1.198,2.382,ink,S.glass)
  b.box(0,4.748,.513,3.691,.34,2.65,white,S.wall)
  b.box(0,4.934,.289,4.329,.171,3.569,red,S.enamel)
  b.box(0,5.067,.317,3.981,.088,3.237,white,S.enamel)
  m.box(0,3.563,.52,3.819,.142,2.75,white)
  for(const x of [-1.745,-.615,.615,1.745])for(const f of [-1,1])m.box(x,4.11,.548+1.199*f,.093,1.195,.13,white)
  for(const s of [-1,1]){
   b.box(s*.98,4.79,-1.412,.842,.104,.293,white,S.lamp)
   m.box(s*1.833,3,.451,.122,.877,1.762,white)
   m.box(s*1.927,3.003,.451,.077,.641,.223,red)
   m.box(s*1.935,3.002,.451,.066,.24,.688,red)
   m.beam([2*s,2.91,-2.361],[2*s,2.91,2.36],.064,red)
   for(const z of [-2.34,-.721,1.743,2.32])m.box(2*s,2.654,z,.074,.793,.074,white)
  }
  b.panel(0,2.907,-.777,3.467,1.041,0,0xffffff,S.lit,wordmarkUV(123))
  b.panel(0,3.017,1.824,3.112,.936,Math.PI,0xffffff,S.lit,wordmarkUV(123))
  b.cyl(-1.46,6.452,.672,.049,2.921,white,S.enamel,6)
  b.place(-1.46,7.057,.672,-.26,()=>pennant(b,2.042,1.134,red,sun))
  b.cyl(1.512,5.33,.514,.195,.474,sun,S.neon,9,.165)
  for(const s of [-1,1]){
   m.beam([s*.512,-.13,-3.714],[s*.512,2.452,-2.175],.102,white,S.teak)
   m.beam([s*.512,.86,-3.247],[s*.512,3.076,-2.109],.088,red,S.teak)
  }
  for(let j=0;j<8;j++)m.box(0,.18+j*.286,-3.48+j*.161,1.117,.085,.301,j%2?red:white,S.teak)
  for(let j=0;j<8;j++)d.ring([1.289,1.26,-1.771],.515,.193,j%2?red:white,S.enamel,4,true,j*TAU/8,(j+1)*TAU/8)
  m.box(-1.036,.829,-1.242,.392,1.893,.31,sun,S.enamel,.23)
  m.box(-.742,.841,-1.341,.231,1.918,.321,red,S.enamel,.23)
  m.cyl(.14,.343,-1.249,.38,.792,sky,S.enamel,10,.328)
  m.cyl(.14,.772,-1.249,.343,.114,white,S.enamel,10)
  m.place(2.591,-.124,.624,1.497,()=>d.place(2.591,-.124,.624,1.497,()=>board(m,d,i%2?red:sun)))
  for(let i=0;i<3;i++)d.tube([-1.222+i*.041,4.46,-.724],[-1.05+i*.041,4.173,-.724],.03,sky,S.strip,5)
}
function floats(){
 let id=0
 for(const [from,to] of [[-433,187],[201,784]]){
  const n=Math.ceil((to-from)/6.36)
  for(let i=0;i<=n;i++){
   const x=lerp(from,to,i/n),z=south(x)+110.23
   if(z>=2140)continue
   const b=row(x,z).mid
   const mark=(id++)%4===1
   b.cyl(x,-1.74,z,.349,.617,mark?orange:white,S.buoy,7,.253)
   if(mark){
    b.cyl(x,-1.26,z,.072,.61,ink,S.buoy,6)
    b.cyl(x,-.947,z,.15,.222,sun,S.strip,7)
   }
  }
  for(const x of [from,to])for(let j=0;j<15;j++){
   const z=south(x)+5.41+j*6.938
   row(x,z).mid.cyl(x,-1.713,z,.366,.6,j%3?white:orange,S.buoy,7,.24)
  }
 }
}
function shells(){
 const r=new RNG(29418)
 for(let j=0;j<894;j++){
  const x=r.range(-406,806),z=south(x)-r.range(4,29)
  if(z<1801||abs(x-194)<6)continue
  const d=row(x,z).near,light=r.chance(.7)
  d.place(x,starLand(x,z)+.014,z,r.range(0,TAU),()=>{
   const c=r.pick(light?[0xfbf0cf,0xf8cda2,0xdcaa92,0xd4cac2]:[0x795a48,0xb57e52,0xac866d])
   if(j%5===0){
    for(let k=0;k<5;k++)d.tri([0,.026,0],[.037+cos(k*TAU/5)*.145,.003,sin(k*TAU/5)*.145],[.042*cos((k+.4)*TAU/5),0,.042*sin((k+.4)*TAU/5)],0xfb7443)
   }else d.oval(0,.004,0,r.range(.046,.105),.034,r.range(.037,.072),c,S.porcelain,5,3,true)
  })
 }
}
export function shorefront(sc:StreetBuilder){
 for(const p of parasols)lounger(sc,p)
 for(const [i,x] of beachHuts.entries())watch(sc,x,i)
 floats()
 shells()
 for(const {x,z,far,mid,near} of beachTiles.values()){
  sc.attach(far,SMALL,825,x,z)
  sc.attach(mid,DETAIL,342,x,z)
  sc.attach(near,FINE,128,x,z)
 }
 beachTiles.clear()
}
