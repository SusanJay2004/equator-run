// The expansion between Bayfront and Sheares in the game's 2070 skyline.
// Authored sections share a metric frame with the vehicle and camera solids.
import {Batch,V,between,sub} from '../geometry'
import {TAU,cos,sin,RNG} from '../math'
import {Studio,Monuments} from './atelier'
import {L} from './optics'
import {F} from './fabric'
import {pi,Path,changeY,len,sculpt} from './loft'
import {garden,coconut} from './trees'
import {backWall} from './boutique'
import {ir2,block,axis,blade,hotelSection,arena,resort,oval,roof,lobby,floors} from './skyloopPlan'

const iron=0x26303c,titanium=0x99a4a5,bronze=0xab7c52,honey=0xf6c880,brass=0xdaaa71
const warm=0xffcd84,pearl=0xffe5b3,shell=0xe8e6da,fawn=0xa49072,coal=0x121b22
const silver=0x88999f,cyan=0x72d5ff

// Closed rings proceed clockwise in the XZ plan. Keeping the same index
// between the rims makes the overhangs continuous on the inside of a bend.
function band(b:Batch,a:Path,d:Path,n:number,c:number,f:number,s=1){
 let run=0,p=a(0),q=d(0)
 for(let i=1;i<=n;i++){
  const v=a(i/n),w=d(i/n),u=run+len(sub(v,p))
  b.quad(v,p,q,w,c,f,[s*u,0,s*run,len(sub(q,p))])
  p=v;q=w;run=u
 }
}
function face(b:Batch,path:Path,p:V,n:number,c:number,f:number,down=false){
 for(let j=0;j<n;j++){
  const r=path(j/n),s=path((j+1)/n)
  if(down)b.tri(p,r,s,c,f)
  else b.tri(p,s,r,c,f)
 }
}
function rail(b:Batch,path:Path,n:number,width:number,c:number,f:number,h=width){
 let p=path(0)
 for(let i=1;i<=n;i++){
  const r=path(i/n)
  b.beam(p,r,width,c,f,h)
  p=r
 }
}
function bayWindows(g:Batch,below:Path,above:Path,count:number,seed:number,lit:boolean){
 for(let i=0;i<count;i++){
  const t=i/count,v=(i+1)/count
  g.quad(below(v),below(t),above(t),above(v),lit?0xd2b089:0x525d62,lit?247:250,[i+.008,seed+.008,i+.992,seed+.992])
 }
}
function tower(q:Studio){
 const {g,b}=q,n=44
 const row=(i:number,extra=0,vertical=0)=>(t:number)=>changeY(hotelSection(t,i,extra),vertical)
 face(b,row(floors),[0,roof,0],n,titanium,F.tiles)
 for(let i=0;i<floors;i++){
  const balcony=i===13||i===28||i===43||i===48
  const overhang=balcony?2.511:i%5===3?.751:.412
  const pane=row(i),slab=row(i,overhang),lip=row(i,overhang,-.371)
  bayWindows(g,pane,row(i+1),n,17+i,balcony)
  band(b,lip,slab,n,i%5===3?fawn:silver,F.silver)
  band(b,slab,pane,n,titanium,F.stone)
  if(balcony||i%5===3){
   band(b,row(i,overhang+.024,-.347),row(i,overhang+.024,-.188),n,balcony?pearl:brass,F.skyline)
   band(b,row(i,0,-.374),lip,n,bronze,F.silver)
  }
  if(balcony){
   band(b,slab,row(i,overhang,1.01),n,0x607e8b,F.darkGlass)
   band(b,row(i,overhang+.032,.948),row(i,overhang+.032,1.124),n,brass,F.brass)
   for(let j=0;j<n;j+=3){
    const p=row(i,1.481)(j/n)
    garden(q.leaves,...p,1.678,new RNG((i+16)*33+j))
   }
  }
 }
 for(let i=0;i<n;i++){
  const t=i/n,k=i%(n/2)
  const main=k===10||k===12,end=k===0
  const line=main||end||k===3||k===19
  const width=main?.686:line?.376:.201
  const size=line?.653:.277
  const path=(j:number,d=0)=>row(j,size+d)(t)
  for(let j=0;j<floors;j+=5){
   b.beam(path(j),path(j+5),width,main?shell:line?brass:silver,main?F.silver:F.brass,size*1.348)
   if(line)b.beam(path(j,.538),path(j+5,.538),main?.296:.137,main?pearl:brass,F.skyline)
  }
  if(main||end){
   for(const side of [-1,1])b.beam(path(44),row(50,2.33)(t+side*.025),.492,honey,F.brass)
  }
 }
}
function deckPlant(q:Studio,p:V,h:number,r:RNG,fronds=true){
 const {b,leaves}=q
 const [x,y,z]=p
 b.cyl(x,y+.343,z,1.369,.734,iron,F.silver,10,1.633)
 b.cyl(x,y+.698,z,1.648,.102,warm,F.strip,10)
 b.cyl(x,y+.77,z,1.619,.078,0x46533b,F.lawn,10)
 if(fronds)coconut(leaves,b,changeY(p,.792),h,r,false)
 for(let i=0;i<7;i++)garden(leaves,x+1.27*cos(i*2.69),y+.672,z+.916*sin(i*2.69),r.range(1.094,1.941),r)
}
function crown(q:Studio,top:boolean){
 const {b,g}=q,n=76
 const side=top?-1:1
 const edge=(scale=1,d=0):Path=>t=>blade(t,top,scale,d)
 const y=edge()(0)[1]
 const center:V=[side*4,y,side*9.1]
 const sweep=(u:number,v:number):V=>{
  const angle=1.42*v
  return blade(u,top,.963-.58*(1-sin(angle)),(1-cos(angle))*9.871-10.31)
 }
 const sign=top?1:-1
 sculpt(b,sweep,n,9,honey,F.scales,true,[0,0,sign*223,17.5])
 const bottomShell:Path=t=>sweep(t,0)
 face(b,bottomShell,changeY(center,-10.31),n,fawn,F.brass,true)
 band(b,t=>sweep(t,1),edge(.991,-1.286),n,bronze,F.brass)
 band(b,edge(.991,-1.286),edge(1,-.53),n,brass,F.brass)
 band(b,edge(1,-.53),edge(),n,shell,F.silver)
 band(b,edge(1.001,-.448),edge(1.001,-.197),n,warm,F.skyline)
 band(b,edge(),edge(1,1.02),n,0x719797,F.darkGlass)
 band(b,edge(1,1.02),edge(1,1.174),n,honey,F.brass)
 for(let i=0;i<n;i+=2){
  const t=i/n
  b.beam(edge()(t),edge(1,1.1)(t),.111,titanium,F.silver)
  if(i%4===0)b.beam(edge(.99,-1.51)(t),sweep(t,.795),.13,honey,F.brass)
 }
 face(b,edge(),center,n,0xb7b7a2,F.tiles)
 const mid=top?-8.8:4.7
 const room=(h:number,rx:number,rz:number):Path=>t=>{
  const [x,z]=oval(t,rx,rz)
  return [x,y+h,z+mid]
 }
 if(!top){
  bayWindows(g,room(0,22,11),room(6.02,23.8,12.69),32,113,true)
  face(b,room(6.43,24.7,13.192),[0,y+6.43,mid],48,0x325161,F.solar)
  band(b,room(6.026,24.7,13.192),room(6.43,24.7,13.192),48,brass,F.silver)
  band(b,room(6.029,23.7,12.652),room(6.029,24.7,13.192),48,bronze,F.brass)
  band(b,room(6.08,24.743,13.213),room(6.207,24.743,13.213),48,warm,F.strip)
  for(let j=0;j<32;j++)b.beam(room(0,22,11)(j/32),room(6.084,23.8,12.69)(j/32),.169,titanium,F.silver)
  for(let j=0;j<12;j++){
   const t=(j+.5)/12
   const left=hotelSection(t,floors)
   const aim=blade(t,false,.875,-.73)
   b.beam(left,aim,.672,shell,F.silver)
  }
  for(let j=0;j<16;j++){
   const p=room(0,23.3,12.89)(j/16)
   for(const k of [-1,1]){
    const t=(j+.537*k)/16
    const v=blade(t,true,.67,-7.742)
    const c=between(v,room(7.885,23.4,12.89)(t),.34)
    b.beam(p,c,.75,shell,F.silver)
   }
  }
 }else{
  bayWindows(g,room(.013,22,6.07),room(4.011,22,6.07),22,132,true)
  face(b,room(4.42,24.33,7.971),[0,y+4.42,mid],40,0x52808d,F.solar)
  band(b,room(4.011,24.33,7.971),room(4.42,24.33,7.971),40,shell,F.silver)
  face(b,room(4.011,24.33,7.971),[0,y+4.011,mid],40,warm,F.brass,true)
  for(let j=0;j<22;j++)b.beam(room(0,22,6.07)(j/22),room(4.084,22,6.07)(j/22),.182,iron,F.silver)
 }
 const r=new RNG(top?6275:8393)
 // A shallow pool follows the curved outer lip. Its two ends are open
 // to the sky from the bay side, with a planted deck behind.
 const radius=top?61:55
 const seat=(x:number,s:number,h:number):V=>{
  const a=(x-side*4)/radius
  const d=(top?19.5:17.8)*Math.sqrt(1-a*a)*(1+.201*a*a)
  return [x,y+h,side*(12.75-15.96*a*a+s*d)]
 }
 const lap=(s:number,h:number):Path=>t=>seat(side*4+radius*1.507*(t-.5),s,h)
 sculpt(b,(u,v)=>lap(.61+.323*v,.163)(u),40,2,0x137e8e,F.aqua,!top,[0,0,105,6.714])
 for(const s of [.597,.941])rail(b,lap(s,.147),40,.293,0x80b1bd,F.silver,.297)
 for(const t of [0,1])b.beam(lap(.584,.149)(t),lap(.96,.149)(t),.313,titanium,F.silver,.298)
 for(let j=0;j<11;j++){
  const x=(j-5)*4.497+side*2
  const [,,z]=seat(x,.406,0)
  const turn=-side*(x-side*4)*.0115
  for(const v of [-1,1]){
   const sx=x+v*.887
   b.box(sx,y+.151,z+turn*v,.981,.293,2.472,iron,F.wood,turn)
   b.box(sx,y+.325,z+turn*v,1.022,.192,2.471,0xd4e5de,F.cloth,turn)
   b.box(sx,y+.531,z+turn*v-side*.917,.924,.389,.467,shell,F.cloth,turn)
  }
  if(j%2===1){
   b.cyl(x,y+1.222,z-side*1.28,.069,2.449,bronze,F.brass,6)
   b.cyl(x,y+2.511,z-side*1.28,1.717,.522,shell,F.cloth,10,.15)
  }
 }
 for(const dir of [-1,1]){
  for(let i=0;i<6;i++){
   const x=side*4+dir*(29.4+i*(top?4.049:3.345))
   const p=seat(x,i===5?.144:.257+.103*sin(i*2.861),0)
   deckPlant(q,p,5.487+r.next()*3.48,r,i%4!==2)
   const b1=seat(x,-.352,0)
   if(i===0)continue
   deckPlant(q,b1,4.863+r.next()*3.411,r,i%3===0)
  }
 }
 if(top){
  for(let j=0;j<10;j++){
   deckPlant(q,seat((j-4.5)*5.771,-.716,0),4.217+r.next()*3.223,r,j%3===1)
  }
  for(const dir of [-1,1]){
   const x=-4+dir*36
   for(const d of [-1,1])for(const u of [-1,1])b.cyl(x+d*4,y+1.767,1.86+u*3.376,.141,3.487,brass,F.brass,8)
   b.box(x,y+3.527,1.86,8.731,.331,7.358,iron,F.silver)
   b.box(x,y+3.53,1.86,8.845,.119,7.41,pearl,F.strip)
   for(let j=0;j<10;j++)b.box(x-3.951+.864*j,y+3.791,1.86,.753,.216,7.516,fawn,F.wood)
   b.box(x,y+.569,3.811,5.697,1.073,1.411,shell,F.cloth)
  }
 }
}
function high(q:Studio){
 q.place(block[0],0,block[1],block[2],()=>q.place(axis[0],0,axis[1],axis[2],()=>{
  tower(q)
  crown(q,false)
  crown(q,true)
 }))
}

// A full-height, glazed ground floor runs around both lobbies. Each bay
// is drawn in its own tangent frame, with eaves covering the outer walkway.

// One continuous space sits behind the four door bays. Passing the
// entrance shifts the chandelier against the reception and seating beyond.
function foyer(q:Studio,width:number,stage:boolean){
 const {b,g,sign}=q
 const tint=stage?cyan:pearl
 const k=stage?0x152838:0x35251b
 const wall=stage?0x374b5a:0xa58c74
 const r=new RNG(stage?809:710)
 b.box(0,.017,6.47,width,.11,12.98,0x817667,F.tiles)
 b.box(0,5.837,6.47,width,.391,12.98,k,F.wood)
 b.box(0,2.867,12.58,width,5.76,.29,wall,F.stone)
 b.box(0,2.831,12.218,11.487,5.852,.269,k,F.fascia)
 b.box(0,2.846,12.019,11.537,4.911,.183,iron,F.silver)
 q.w.name(sign,stage?'海 湾 剧 场':'S K Y L O O P',0,3.357,11.87,8.531,1.283,0,tint)
 b.box(0,.593,9.171,9.83,1.185,1.078,wall,F.stone)
 b.box(0,1.214,9.171,10.151,.122,1.19,brass,F.brass)
 b.box(0,1.068,8.61,9.789,.121,.11,tint,F.strip)
 for(let i=-1;i<=1;i++){
  b.box(i*3.37,1.648,9.167,1.027,.62,.061,iron,F.darkGlass)
  b.box(i*3.37,1.403,9.151,.158,.263,.1,brass,F.brass)
 }
 for(const v of [-1,1]){
  const side=width*.5*v
  b.box(side,2.892,6.505,.346,5.971,12.821,k,F.wood)
  const end=width*.5-5.729
  backWall(g,stage?(v===-1?22:16):(v===1?12:6),v*(5.734+.5*end),2.711,12.385,end-.14,5.25,false,0xbfae91)
  for(let j=0;j<5;j++){
   b.box(v*(5.881+.319*j),2.871,11.823,.221,5.672,.899,brass,F.brass)
   b.box(v*(5.881+.319*j),2.871,11.3,.049,5.196,.078,tint,F.strip)
  }
  for(let j=0;j<2;j++){
   const x=v*(width*.5-2.083-j*10.515),z=2.773+.86*j
   b.cyl(x,.556,z,.632,1.097,0x584843,F.stone,11,.83)
   b.cyl(x,1.013,z,.84,.105,brass,F.brass,11)
   for(let t=0;t<7;t++)garden(q.leaves,x+.609*cos(t*2.292),1.066,z+.637*sin(t*2.292),r.range(1.31,2.417),r)
  }
  for(let i=0;i<2;i++){
   const x=v*(8.128+i*4.658),z=7.83-(i%2)*1.371
   b.box(x,.419,z,3.36,.721,1.234,stage?0x355567:0x984a2c,F.cloth)
   b.box(x,.866,z+.481,3.421,.887,.428,stage?0x386173:0xa44a2d,F.cloth)
   b.cyl(x,.42,z-1.8,.618,.783,iron,F.stone,12,.359)
   b.cyl(x,.822,z-1.8,.938,.107,titanium,F.silver,12)
   b.cyl(x,5.169,z,.052,1.377,bronze,F.brass,6)
   b.cyl(x,4.436,z,.542,.682,0xffce91,F.bulb,12,.271)
  }
  b.box(v*(width*.5-2.717),5.538,6.58,1.033,.201,11.86,warm,F.strip)
  q.light(v*8.876,4.381,5.681,9.693,0xffce96,1.616)
 }
 q.light(0,4.4,6.153,9.414,tint,1.397)
 for(let j=0;j<4;j++)b.box(0,5.535,1.088+j*3.241,width-.439,.191,.168,tint,F.strip)
 for(let j=0;j<37;j++){
  const t=TAU*j/37,x=3.56*cos(t),z=4.723+1.71*sin(t)
  const y=3.217+.517*cos(t*3)+(stage?.417:.225)*sin(t*2)
  b.cyl(x,(5.726+y)*.5,z,.034,5.746-y,brass,F.brass,4)
  b.oval(x,y,z,.144,.446,.144,j%2?tint:pearl,F.strip,5,3,true)
 }
}

function arcade(q:Studio,stage:boolean){
 const pane=new Batch()
 const {b,g}=q,n=52
 const at=stage?arena:resort
 const ring=(y:number,gain=0):Path=>t=>at(t,y,gain)
 const tint=stage?0x86d7fb:0xffda97
 const rng=new RNG(stage?1199:5426)
 for(let i=0;i<n;i++){
  const a=at(i/n),d=at((i+1)/n),delta=sub(d,a),span=len(delta)
  const mid=between(a,d,.5),yaw=Math.atan2(delta[2],delta[0])
  const j=i%(n/2)
  const gate=j===25||j===0||j===1||j===24
  const shop=stage?[12,8,6,22,18,12,8,9,23,22,14,19,23]:[14,3,12,19,21,0,16,12,14,15,12,20,10]
  q.place(...mid,yaw,()=>{
   if(gate){
    const corner=(x:number,h:number)=>b.pos([x,h,0])
    const u=span*.5
    pane.quad(corner(u,.057),corner(-u,.057),corner(-u,5.862),corner(u,5.862),0xc3dade,12)
    b.box(0,4.716,-.033,span-.16,.184,.22,brass,F.brass)
    for(const s of [-1,1])b.box(s*span*.141,2.394,-.033,.069,4.607,.089,brass,F.brass)
   }else backWall(g,shop[(i*3+2)%shop.length],0,2.86,0,span+.117,6.22,false,stage?0xcddadd:0xf7e6cd)
   b.box(0,.112,-.058,span+.029,.398,.285,iron,F.stone)
   b.box(-span*.5,3,-.128,.255,6.2,.398,titanium,F.silver)
   b.box(0,4.972,-.093,span+.142,.171,.222,bronze,F.brass)
   b.box(0,5.674,-.284,span+.178,.494,.704,iron,F.fascia)
   for(const k of [-1,1]){
    const x=k*span*.228
    b.box(x,2.594,-.069,.135,4.948,.213,iron,F.silver)
    if(gate){
     b.box(x,1.5,-.316,.081,1.127,.091,brass,F.brass)
     for(const h of [1.071,1.943])b.box(x,h,-.186,.073,.095,.293,brass,F.brass)
    }
   }
   if(!gate&&i%3===1){
    b.box(0,2.227,-.167,2.25,3.928,.261,iron,F.silver)
    q.w.billboard(q.sign,(i+3)%8,0,2.23,-.32,2.106,3.753,0,false)
   }
   const x0=-span*.5
   if(i%2===0){
    b.cyl(x0,2.79,-2.687,.363,5.884,0xb0a693,F.silver,10,.198)
    b.cyl(x0,.41,-2.687,.479,1.014,iron,F.stone,10,.379)
    b.cyl(x0,.889,-2.687,.4,.126,tint,F.strip,10)
    for(const s of [-1,1])b.beam([x0,3.269,-2.687],[x0+s*span*.733,5.957,-2.687],.242,brass,F.brass)
    if(i%6===2)q.guest(x0+.8,.071,-1.83,rng.range(-.61,1.038),21132+i+(stage?121:0))
   }
   if(gate||i%2===0)q.light(0,5.247,-3.51,11.542,tint,1.015)
   if(gate&&i%2===0)q.light(-span*.5,5.247,-9.621,12.344,pearl,.877)
  })
 }
 q.chunk.static(pane,q.f.laminate,L.glass,11)
 const brow=(y:number,offset=0):Path=>t=>at(t,y,4.097+5.148*Math.abs(cos(t*TAU))**9+offset)
 band(b,ring(5.861,-.126),brow(5.861),n,bronze,F.deck)
 band(b,brow(5.864),brow(6.273),n,brass,F.silver)
 band(b,brow(6.26),ring(6.31),n,silver,F.silver)
 band(b,brow(5.916,.038),brow(6.021,.053),n,tint,F.strip)
 for(const s of [-1,1]){
  const [x,,z]=at(s<0?.5:0)
  q.place(x,0,z,s*pi/2,()=>{
   foyer(q,Math.abs(at(2/n)[2]-z)*2,stage)
   const words=stage?'BAYFRONT    ARENA':'S K Y L O O P',w=stage?22.66:18.421
   b.box(0,8.488,-5.346,w+2.727,3.463,.941,iron,F.fascia)
   b.box(0,6.716,-5.267,w+2.872,.188,1.011,brass,F.brass)
   q.w.name(q.sign,words,0,8.512,-5.863,w,2.051,0,stage?0x9eefff:warm)
   for(const k of [-1,1])b.box(k*(w*.5+.34),6.624,-5,.23,.961,.369,titanium,F.silver)
  })
 }
 for(let i=0;i<3;i++){
  const y=6.141+5.7*i
  bayWindows(g,ring(y),ring(y+5.761),n,i+302,!i)
  band(b,ring(y,1.169),ring(y),n,shell,F.silver)
  band(b,ring(y,1.169),ring(y+.516,1.169),n,titanium,F.silver)
  band(b,ring(y+.432,1.196),ring(y+.568,1.191),n,i?bronze:tint,i?F.brass:F.skyline)
  band(b,ring(y+.52,1.169),ring(y+.52),n,titanium,F.silver)
 }
 for(let i=0;i<n;i++){
  const t=i/n
  b.beam(at(t,6.23,.28),at(t,23.446,.28),.311,shell,F.silver,.383)
  if(i%2!==1)continue
  for(const d of [-1,1])b.beam(at(t,6.222,.743),at(t+d/n,23.211,1.893),.216,brass,F.brass,.23)
  b.beam(at(t,6.717,.581),at(t,22.796,.581),.111,tint,F.strip)
 }
}
function concertRoof(q:Studio){
 arcade(q,true)
 const {b,g}=q,n=92
 const rim=(t:number,v:number):V=>{
  const reach=1.0+.154*sin(v*pi)-.115*v**4
  const [u,z]=oval(t,47.78*reach,56.921*reach,.396-v*.271)
  const amplitude=1.077+.347*sin(t*TAU+.4)
  return [u+1,22.33+17.111*v+(1.47-v*.31)*(1.797*sin(t*TAU*2+.32)-cos(t*TAU-.17))*amplitude,z-66.5]
 }
 const crown=(v:number):Path=>t=>rim(t,v)
 const plate=(h:number):Path=>t=>arena(t,h,1.311)
 band(b,plate(22.36),crown(.074),n,bronze,F.brass)
 sculpt(b,rim,n,8,0xe9c8a1,F.scales,true,[0,0,323,17.13])
 // Three lifted ribbon edges cast deep shadows over the entrance hall.
 for(const [i,base] of [.106,.346,.715].entries()){
  const line=(v:number):Path=>t=>{
   const k=i===1?.171:i===2?-.207:.049
   const [x,y,z]=rim(t,base+v*.168+k*cos(t*TAU+.283))
   const d=1.014+.036*(1-v)
   return [x*d,y-.369*(1-v),(z+66.5)*d-66.5]
  }
  band(b,line(0),line(1),n,i===0?bronze:0xe7e5d0,F.silver)
  band(b,line(.018),line(.109),n,i===1?cyan:pearl,F.skyline)
  if(i===0){
   bayWindows(g,plate(20.114),line(0),n,338,true)
   band(b,plate(22.341),line(0),n,0x88715d,F.silver)
  }
 }
 // In plan the shell narrows toward an offset oculus. Ribs end at a
 // translucent-looking clerestory and radiate out over the seating bowl.
 const top=(u:number,v:number):V=>changeY(between(rim(u,1),[1,43.26,-66.5],v),1.192*sin(v*pi))
 sculpt(b,(u,v)=>top(u,.752*v),n,4,0xb5b7b2,F.silver,true,[0,0,212,43])
 const glass=(y:number):Path=>t=>changeY(top(t,.752),y)
 band(b,glass(0),glass(.926),n,iron,F.steel)
 face(b,glass(.926),[1,44.856,-66.5],n,0x264a62,F.darkGlass)
 for(let i=0;i<n;i+=2){
  const t=i/n
  for(let j=0;j<4;j++){
   b.beam(top(t,j*.188),top(t,(j+1)*.188),.249,shell,F.silver)
  }
  if(i%4===0)b.beam(glass(.957)(t),[1,44.878,-66.5],.18,iron,F.silver)
 }
 rail(b,glass(.919),n,.296,cyan,F.strip)
 rail(b,crown(1),n,.354,shell,F.silver)
}
function spa(q:Studio){
 arcade(q,false)
 const {b,leaves}=q,n=72,r=new RNG(4813)
 const edge=(y:number,gain=0):Path=>t=>resort(t,y,gain)
 band(b,edge(22.921),edge(22.378,2.867),n,bronze,F.brass)
 band(b,edge(22.378,2.867),edge(lobby,3.113),n,shell,F.silver)
 band(b,edge(22.639,3.056),edge(22.87,3.131),n,honey,F.skyline)
 face(b,edge(lobby,3.113),[1,lobby,65],n,0x988368,F.deck)
 band(b,edge(lobby,2.867),edge(lobby+1.037,2.867),n,0x62747d,F.darkGlass)
 rail(b,edge(lobby+1.061,2.867),n,.144,brass,F.brass)
 band(b,edge(lobby+.062,-8.276),edge(lobby+.066,-2.291),n,0x617438,F.lawn)
 for(let i=0;i<n;i++){
  const t=i/n
  const p=edge(lobby,-5.648)(t)
  if(i%4===3)coconut(leaves,b,p,5.66+3.7*r.next(),r,false)
  garden(leaves,...p,r.range(2.11,3.441),r)
  if(i%4===1)garden(leaves,...edge(lobby,-6.82)(t+.042),r.range(2.5,3.33),r)
 }
 for(const s of [-1,1]){
  b.box(33.113*s+1,lobby+.328,65,10.341,.788,32.557,iron,F.silver)
  b.box(33.113*s+1,lobby+.741,65,9.947,.096,32.229,0x5acec9,F.aqua)
  for(let j=0;j<11;j++){
   const z=50.871+j*2.848
   b.box(24.437*s+1,lobby+.318,z,2.371,.53,1.049,shell,F.cloth)
   b.box(24.437*s+1,lobby+.701,z-1.12,1.31,.079,.661,fawn,F.wood)
  }
 }
}
function passage(q:Studio){
 const {b,g,sign}=q,n=48
 const path=(y:number,add=0):Path=>t=>{
  const [x,z]=oval(t,44.23+add,22.034+add,.461)
  return [x,y,z+1.9]
 }
 face(b,path(7.861),[0,7.861,2.71],n,0x796252,F.deck,true)
 face(b,path(12.837,1.238),[0,12.837,2.71],n,0xb6b3a0,F.tiles)
 bayWindows(g,path(7.861),path(12.831),n,867,true)
 for(let j=0;j<n;j++)b.beam(path(7.861)(j/n),path(12.85)(j/n),.18,shell,F.silver)
 for(const y of [7.87,12.39]){
  band(b,path(y,1.238),path(y+.45,1.238),n,shell,F.silver)
  band(b,path(y,1.246),path(y+.107,1.246),n,warm,F.strip)
 }
 for(const off of [-1,1]){
  const x=off*42.441
  b.box(x,9.96,1.91,.811,2.877,19.91,iron,F.fascia)
  b.box(x+off*2.52,9.96,1.91,1.397,2.877,19.651,iron,F.fascia)
  q.w.name(sign,'BAYFRONT    LINK',x+off*3.23,9.931,1.91,16.755,1.523,pi*off*.5,pearl)
 }
 for(const j of [-1,1]){
  const z=1.928+j*7.286
  b.box(0,7.674,z,82.51,.461,2.86,bronze,F.deck)
  b.box(0,7.4,z,82.547,.193,.181,0xbcebf2,F.strip)
  for(let i=0;i<5;i++){
   const x=i*16-32
   b.cyl(x,3.543,z,.511,7.229,shell,F.silver,9,.299)
   b.cyl(x,.389,z,.814,.886,iron,F.steel,9,.59)
   b.cyl(x,.814,z,.61,.104,cyan,F.strip,9)
   for(const s of [-1,1])b.beam([x,3.715,z],[x+5.382*s,7.611,z],.471,brass,F.brass)
   q.light(x,6.275,z,12.824,0xffd791,.927)
  }
  if(j===1)for(let i=0;i<29;i++){
   const x=i*2.714-38
   b.box(x,7.768,1.91,.202,.34,12.367,iron,F.wood)
   if(i%2===1)b.box(x-.403,7.561,1.91,.138,.161,10.017,pearl,F.strip)
  }
 }
 const r=new RNG(4283)
 for(let i=0;i<9;i++)q.guest(-38+i*10,.051,(i%2?1:-1)*r.range(2.986,4.448)+1.78,r.range(.288,TAU),17051+i)
}
function low(q:Studio){
 q.place(block[0],0,block[1],block[2],()=>{
  concertRoof(q)
  spa(q)
  passage(q)
 })
}
export function skyloop(m:Monuments){
 m.omit([ir2])
 m.site(778,621,3096,high,'sands-spiral')
 m.site(811,567,2358,low,'sands-court')
}
