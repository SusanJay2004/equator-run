import {S,Batch,V} from './geometry'
import {at,cos,sin,RNG,TAU} from './math'
import {palm} from './architecture'
import {baths} from './townPlan'
import {bathScroll,deckPalms,depth,laneWidth,ladderAt,length,shadeRow,signalZ,startBlock,surface,swimmers,terraceSeats,width} from './bathPlan'
import {letters} from './rivoliHall'
import {flowerPot,floorMosaic} from './porcelainRow'
import type {StreetBuilder} from './roads'
import {Works,placeWork} from './estates'

const water=0x1d9faa,cream=0xfff0d4,deep=0x133d53,light=0x91f7e1
const frame=0xffecd4,stone=0xe9dfd0,blue=0x2964b5,orange=0xed582a,red=0xdf3325
const brass=0xd29353,mint=0x248b83,teak=0xb57742,lemon=0xffcc3d,slate=0x4e686a
const both=[-1,1]
const digits=['bc','abged','abgcd','fgbc','afgcd','afgecd']
function number(b:Batch,x:number,y:number,z:number,k:number,ink:number){
 const edges:Record<string,[number,number,number,number]>={
  a:[0,1,1,0],b:[.52,.5,0,1],c:[.52,-.5,0,1],d:[0,-1,1,0],e:[-.52,-.5,0,1],f:[-.52,.5,0,1],g:[0,0,1,0]
 }
 for(const l of digits[k]){
  const [u,v,dx,dy]=edges[l]
  b.panel(x+u*.134,y+v*.134,z,(dx+.203)*.134,(dy+.182)*.134,Math.PI,ink,S.mark)
 }
}
function hoop(b:Batch,x:number,y:number,z:number,r:number,w:number,ink:number,wall=false){
 const point=(a:number):V=>[x+r*sin(a),y+r*cos(a),z]
 for(let i=0;i<24;i++)b.tube(point(i*TAU/24),point((i+1)*TAU/24),w,wall&&i%6<2?cream:ink,S.enamel,7,w,false)
}
function pool(t:Works,drawWater:boolean){
 const {base:b,style:s,mid:m,near:n}=t
 if(drawWater){
  b.box(0,.183,0,43,.067,51,stone,S.concrete,0,false)
  b.tile(0,surface,0,width,length,water,S.pool,0,[50,0,50+width,length])
 }
 // Unglazed slip-resistant stone gutter and lane ropes.
 for(const i of both){
  const half=width*.5
  b.box(i*(half+.617),.227,0,1.237,.056,length+2.46,cream,S.terrazzo)
  b.box(0,.227,i*(depth+.617),width,.056,1.237,cream,S.terrazzo)
  s.tile((half+.243)*i,.259,0,.251,25.706,slate,S.grate)
  s.tile(0,.259,(depth+.243)*i,15.464,.251,slate,S.grate,0,[0,0,15.464,.251])
  s.tile((half+.534)*i,.259,0,.082,length+.86,blue,S.mark)
  s.tile(0,.259,(depth+.534)*i,16.191,.082,blue,S.mark)
  s.tile((half+.851)*i,.259,0,.161,length+1.648,water,S.mark)
  s.tile(0,.259,(depth+.851)*i,16.541,.161,water,S.mark)
  for(const x of swimmers){
   m.box(x,.286,depth*i,.667,.057,.045,lemon,S.rubber)
   m.tile(x,.259,i*(depth+.077),.071,.124,deep,S.mark)
  }
  for(let j=-4;j<=4;j++)m.tile((half+.064)*i,.258,j*2.5,.12,.135,mint,S.mark)
 }
 if(drawWater)for(let j=-2;j<=2;j++){
  const x=j*laneWidth
  s.box(x,.251,0,.063,.067,length,blue,S.enamel)
  for(let i=0;i<125;i++){
   const col=i<18||i>=107?red:i%13===1?cream:j===0?lemon:j%2===0?blue:mint
   const z=i*.2+.1-depth,h=.259+.013*cos(i*.56+4.14*j)
   m.tube([x,h,z-.086],[x,h,z+.086],.058,col,S.enamel,5,.058,false)
   if(i%3===0)n.tube([x,h,z-.039],[x,h,z+.039],.061,cream,S.mark,6,.061,false)
  }
 }
 for(const j of both)for(const z of ladderAt){
  const x=(width*.5+.024)*j
  for(const k of both){
   const p=(a:number):V=>[x+.286*j+.34*cos(a),.813+.36*sin(a),z+k*.36]
   for(let i=0;i<8;i++)m.tube(p(i*Math.PI/8),p((i+1)*Math.PI/8),.029,cream,S.chrome,7)
   for(const a of [0,Math.PI]){
    const q=p(a)
    m.cyl(q[0],.533,q[2],.029,.609,cream,S.chrome,7)
   }
  }
  m.box(x,.27,z,.113,.042,.743,deep,S.rubber)
 }
 swimmers.forEach((x,i)=>{
  b.box(x,.58,startBlock,.398,.637,.476,cream,S.stucco)
  s.box(x,.504,startBlock,.427,.513,.523,deep,S.enamel)
  n.box(x,.621,startBlock+.269,.277,.34,.036,blue,S.enamel)
  number(n,x,.62,startBlock+.291,i,cream)
  s.box(x,.875,startBlock,.665,.113,.701,cream,S.enamel)
  s.box(x,.94,startBlock,.638,.061,.693,i===2?orange:blue,S.tread)
  m.box(x,.993,startBlock+.243,.625,.123,.142,deep,S.rubber)
  for(const sign of both){
   m.cyl(x+.254*sign,.647,startBlock-.308,.022,.379,cream,S.chrome,7)
   m.beam([x+.254*sign,.413,startBlock-.274],[x+.254*sign,.584,startBlock-.304],.045,cream,S.enamel)
  }
  m.tube([x-.26,.573,startBlock-.298],[x+.26,.573,startBlock-.298],.023,cream,S.chrome)
 })
 for(const z of signalZ){
  const at=(x:number):V=>[x,3.184+.48*(x/8.12)**2,z]
  for(const j of both){
   const x=j*8.119
   s.cyl(x,1.962,z,.051,3.566,cream,S.railSteel,8)
   m.cyl(x,.479,z,.067,.483,blue,S.enamel,8)
  }
  for(let j=0;j<36;j++){
   const x=(j-18)*.451
   const a=at(x),d=at(x+.451)
   const p=at(x+.222)
   p[1]-=.419;p[2]+=.072*cos(j*.827)
   m.tri(a,at(x+.424),p,j%3===1?cream:j%3===2?blue:orange,S.cloth)
   m.beam(a,d,.012,cream,S.mark)
  }
 }
 for(const j of both)for(const u of both){
  const x=j*9.119,z=u*13.09
  b.cyl(x,2.423,z,.102,4.452,slate,S.enamel,9,.077)
  s.box(x,4.518,z,1.52,.122,.139,slate,S.railSteel)
  for(const k of [-1,0,1]){
   m.box(x+k*.44,4.57,z,.364,.253,.254,deep,S.enamel)
   m.box(x+k*.44,4.469,z-u*.118,.321,.108,.162,light,S.lamp)
  }
 }
}
// A pastel swim club with a curved roof parapet, a ticket gallery and
// changing room doors. All of the outer deck remains open for a free swim.
function gallery(t:Works){
 const {base:b,style:s,mid:m,near:n}=t
 const z=-18.711,f=z+.045
 b.box(0,2.593,z-3.407,33.684,5.184,6.814,0x79baaa,S.stucco,0,false)
 b.box(0,3.699,z-.258,34.746,.472,7.156,cream,S.stucco)
 s.box(0,3.998,z-.236,34.757,.162,7.162,deep,S.enamel)
 s.box(0,4.173,z-.236,34.781,.213,7.135,cream,S.stucco)
 for(const x of bathScroll){
  s.cyl(x,1.818,-15.828,.226,3.594,cream,S.flute,13,.212)
  for(const y of [.473,3.349])m.cyl(x,y,-15.828,.286,.325,deep,S.enamel,10,.287)
  for(const y of [.669,3.167])m.cyl(x,y,-15.828,.274,.061,brass,S.gilt,10)
 }
 for(const j of both){
  for(let k=0;k<6;k++){
   const x=(4.933+k*1.996)*j
   s.box(x,1.539,z+.013,1.728,2.714,.122,cream,S.stucco)
   m.box(x,1.481,z+.085,1.482,2.533,.065,k===1||k===4?0xe5784c:mint,S.enamel)
   m.box(x,2.356,z+.13,1.266,.297,.059,deep,S.grille)
   n.box(x,1.553,z+.123,.475,.545,.032,deep,S.enamel)
   number(n,x,1.545,z+.144,k,stone)
   n.tube([x+.552,1.197,z+.213],[x+.552,1.459,z+.213],.022,cream,S.chrome)
  }
  m.box(9.941*j,3.402,z+2.882,8.79,.047,.197,0xffe9bb,S.lamp)
  b.cyl(j*13.194,4.773,-20.153,2.871,1.413,cream,S.stucco,24)
  b.cyl(j*13.194,5.417,-20.153,2.907,.414,mint,S.enamel,24)
  s.cyl(j*13.194,5.698,-20.153,2.911,.177,stone,S.stucco,24)
  s.cyl(j*13.194,5.256,-20.153,2.918,.097,0x9eefe3,S.lamp,24)
  for(let a=0;a<3;a++)s.box(j*9.839,4.657+a*.352,z,5.749,.137,.431,cream,S.stucco)
  hoop(m,j*3.829,1.997,f+.072,.462,.116,red,true)
 }
 s.box(0,1.893,f,6.87,3.289,.11,deep,S.enamel)
 for(let j=0;j<8;j++){
  const x=(j-3.5)*.819
  m.window(x,2.192,f+.063,.773,1.783,Math.PI,3+j%4)
  s.box(x,1.209,f+.083,.113,1.976,.15,brass,S.gilt)
 }
 b.box(0,.691,-16.738,6.158,.941,1.363,0xee7655,S.teak)
 m.box(0,1.173,-16.738,6.292,.132,1.453,cream,S.stucco)
 for(const j of both){
  n.box(j,1.348,-16.472,.474,.223,.324,deep,S.enamel)
  n.box(j,1.385,-16.307,.398,.11,.014,light,S.lamp)
  n.box(j-.693,1.371,-16.494,.468,.266,.384,slate,S.enamel)
  for(let i=0;i<7;i++)n.cyl(j-.693,1.511+i*.017,-16.494,.155,.014,cream,S.stucco,9)
 }
 for(let j=0;j<3;j++){
  const r=7.053-j*.309,h=4.596+1.867-.187*j
  const ink=j===2?deep:j===1?brass:cream
  b.box(0,5.208,-19.558,2*r,2.663,7.79+.172*j,ink,S.stucco)
  s.box(0,h,-15.633-.085*j,r*2,.097,.224,j===0?cream:brass,S.enamel)
 }
 // Main tower with a stepped accent rail.
 b.cyl(0,5.693,-18.91,3.144,2.373,deep,S.stucco,32)
 b.cyl(0,6.958,-18.91,3.283,.161,cream,S.stucco,32)
 b.box(0,5.276,-15.473,12.96,2.097,.454,deep,S.enamel)
 m.place(0,0,-15.228,Math.PI,()=>letters(m,'CORAL',0,5.385,0,1.125,0x80fff0,false,true,.898))
 for(const j of both){
  for(let k=0;k<3;k++){
   const w=2.646-.313*k
   s.box(4.467*j,5.362+.205*(k-1),-15.221,w,.079,.058,k===1?0xffce72:cream,k===1?S.neon:S.stucco)
  }
 }
 // A tiled line separates the arcade from the pool deck.
 floorMosaic(m,0,.223,-16.022,17.693,.724,14,.242)
 for(let i=-12;i<=12;i++)s.tile(i*1.35,.222,-17.764,.027,2.82,slate,S.mark)
 for(const j of both){
  s.box(8.444*j,2.657,-15.632,1.764,.513,.079,deep,S.enamel)
  m.place(8.444*j,0,-15.588,Math.PI,()=>letters(m,'SWIM',0,2.683,0,.267,cream,false,false))
 }
}
function gate(t:Works,r:RNG){
 const {base:b,style:s,mid:m,near:n}=t
 const z=20.429
 for(const j of both){
  for(const x of [1.486,3.871])s.cyl(x*j,1.964,z,.154,3.611,deep,S.enamel,10)
  s.box(2.669*j,.673,z,2.651,.991,.661,mint,S.stucco)
  m.box(2.669*j,1.222,z,2.692,.162,.732,stone,S.granite)
  n.place(2.669*j,0,z+.341,Math.PI,()=>letters(n,j===1?'CLUB':'RACE',0,.711,0,.281,cream,false,false,1.226))
  s.box(10.872*j,.384,20.331,9.748,.439,1.267,0xf9e8cd,S.stucco)
  s.box(10.872*j,.613,20.331,9.476,.123,1.104,0x7c5338,S.teak)
  for(let i=0;i<17;i++){
   const x=(6.583+i*.53)*j
   const p=[x,.576,20.331+.241*sin(i)] as const
   m.oval(...p,.452,r.range(.273,.722),.561,r.pick([0x6ba33a,0x849c48,0x3a7138]),S.foliage,7,4,true)
   if(i%3===0)flowerPot(n,x,.565,20.442,1.13,r,orange)
  }
  for(const x of [16.986,12.11,7.931,4.877,2.283])for(const side of both)s.cyl(x*j,.776,24.814*side,.066,1.227,deep,S.enamel,8)
  s.box(j*21.05,.564,0,.182,.737,49.629,0x488586,S.stucco)
  for(const y of [.975,1.254])s.box(j*21.05,y,0,.164,.111,49.651,cream,S.enamel)
  for(let i=-10;i<=10;i++)s.cyl(j*21.05,.691,i*2.386,.077,1.15,deep,S.railSteel,7)
  for(const side of both){
   const f=24.814*side
   s.box(j*11.3,.527,f,19.71,.743,.154,mint,S.stucco)
   m.box(j*11.3,.903,f,19.73,.094,.17,stone,S.stucco)
   s.box(j*11.3,1.262,f,19.71,.072,.113,deep,S.enamel)
  }
 }
 b.box(0,3.724,z,8.838,.618,2.947,cream,S.stucco)
 s.box(0,4.011,z,8.912,.171,3.109,deep,S.enamel)
 s.box(0,3.572,z,8.974,.081,3.104,orange,S.enamel)
 b.box(0,4.284,z+.865,4.986,1.162,1.653,mint,S.enamel)
 m.place(0,0,z+1.714,Math.PI,()=>letters(m,'SWIM',0,4.312,0,.671,0xffedac,false,true,1.234))
 m.box(0,3.416,z,6.881,.142,.218,light,S.lamp)
 for(const j of both)hoop(m,2.635*j,2.382,20.411,.471,.133,orange,true)
}
function parasol(t:Works,x:number,z:number,ink:number,color:number){
 const {style:b,mid:m}=t
 b.cyl(x,1.601,z,.047,2.872,cream,S.railSteel,8)
 b.cyl(x,.314,z,.186,.209,slate,S.concrete,12)
 const p=(k:number,y:number,r:number):V=>[x+r*sin(k*TAU/16),y,z+r*cos(k*TAU/16)]
 const a:V=[x,3.078,z]
 for(let i=0;i<16;i++){
  const c=i%2?color:ink
  b.tri(a,p(i,2.418,2.584),p(i+1,2.418,2.584),c,S.cloth)
  m.quad(p(i,2.418,2.584),p(i+1,2.418,2.584),p(i+1,2.236,2.584),p(i,2.236,2.584),c,S.cloth)
  m.tube(a,p(i,2.388,2.583),.016,cream,S.enamel,5)
 }
 for(const j of both){
  const l=z+1.277*j,u=x-.417
  for(const side of both){
   m.tube([u-.824,.321,l+side*.371],[u+.824,.717,l+side*.371],.033,stone,S.enamel)
   m.tube([u+.714,.236,l+side*.371],[u-.336,.699,l+side*.371],.033,cream,S.enamel)
  }
  b.box(u-.176,.694,l,1.589,.153,.753,ink,S.cloth)
  for(let k=-1;k<=1;k++)m.box(u-.17,.773,l+k*.142,1.541,.007,.058,color,S.cloth)
  b.beam([u+.63,.675,l],[u+1.271,1.213,l],.761,ink,S.cloth,.144)
  m.beam([u+.972,1.033,l],[u+1.103,1.15,l],.621,cream,S.cloth,.11)
  if(j<0)m.tube([u-1.073,.844,l-.29],[u-1.073,.844,l+.29],.107,0xffdb6e,S.cloth)
 }
}
function bleachers(t:Works,z:number){
 const {base:b,style:s,mid:m}=t
 for(let i=0;i<3;i++){
  const x=-11.594-1.776*i,h=.558+.395*i
  b.box(x,h*.5+.051,z,1.799,h-.071,7.033,cream,S.stucco)
  for(let k=0;k<12;k++)s.box(x-.454+k*.113,h,z,.1,.064,7.019,k%2?teak:brass,S.teak)
 }
 for(const j of both){
  s.cyl(-16.262,2.167,z+3.159*j,.124,3.943,deep,S.enamel,8)
  s.beam([-16.241,2.917,z+3.159*j],[-13.391,4.101,z+3.159*j],.118,deep,S.enamel,.152)
 }
 // Three rows under a sun shade, open toward the pool.
 b.box(-13.536,4.26,z,6.224,.328,7.338,stone,S.stucco)
 s.box(-13.552,4.419,z,6.311,.205,7.39,mint,S.enamel)
 s.box(-13.581,3.969,z,6.313,.204,7.367,deep,S.stucco)
 m.box(-13.056,3.83,z,.244,.091,6.146,0xffce81,S.lamp)
 s.box(-16.088,1.948,z,.127,.959,6.577,deep,S.stucco)
 m.box(-16.088,2.51,z,.153,.165,6.658,teak,S.teak)
}
export function coralClub(t:Works,sc:Pick<StreetBuilder,'shade'|'glow'>,drawWater=true){
 const r=new RNG(17924)
 placeWork(t,baths,()=>{
  pool(t,drawWater)
  gallery(t)
  gate(t,r)
  for(const j of both)for(const z of deckPalms){
   const x=j*19.173
   t.style.cyl(x,.407,z,.764,.491,cream,S.terrazzo,14)
   t.mid.cyl(x,.659,z,.695,.047,0x7d5036,S.cobbles,14)
   palm(t.mid,x,z,r.range(7.318,10.491),r,.668)
  }
  shadeRow.forEach((z,k)=>parasol(t,13.538,z,[orange,blue,orange,mint][k],cream))
  for(const z of terraceSeats)bleachers(t,z)
 })
 for(const j of both){
  for(const z of [-13.09,0,13.09])sc.glow(at(baths.x+7.187*j,baths.z+z),14.793,0xd4faff,.774)
  sc.glow(at(baths.x+9.831*j,baths.z-16.598),11.587,0xffc374,.665)
 }
 for(const z of terraceSeats)sc.shade(at(baths.x-13.474,baths.z+z),6.363,7.176,.329)
 for(const z of shadeRow)sc.shade(at(baths.x+13.538,baths.z+z),4.592,4.591,.381)
 sc.glow(at(baths.x,baths.z+19.866),11.57,0xffcc82,.801)
}
