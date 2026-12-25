import {V} from '../geometry'
import {RNG,sin,cos,TAU} from '../math'
import {Studio,Monuments} from './atelier'
import {F} from './fabric'
import {edges,ceiling} from './buildings'
import {quayEdge,misters,allees} from './quayGarden'
import {pi,bezier,pipe,sculpt} from './loft'
import {Fountains} from './fountains'
import {bench,planter} from './fixtures'
import {garden} from './trees'

const basalt=0x515656,light=0xd4d3cd,stone=0x969891,teak=0xaa784b,nickel=0x8799a2,iron=0x243239
const brass=0xc3905e,pearl=0xffe7b8,amber=0xffaf5c,white=0xe2f8ff,blue=0x5dd6ff,teal=0x37ffdc,salmon=0xff4227
const ground=.072

function pylon(q:Studio,x:number,z:number,facing:number,c:number,k:number){
 const {b}=q
 q.place(x,ground,z,facing,()=>{
  const h=k%3===1?5.669:4.909
  b.cyl(0,.214,0,.309,.622,basalt,F.stone,8,.226)
  b.cyl(0,h/2,0,.134,h,iron,F.silver,7,.082)
  b.cyl(0,.47,0,.232,.069,c,F.strip,7)
  b.cyl(0,2.053,0,.145,1.286,nickel,F.silver,7)
  b.box(0,2.049,-.142,.072,.934,.048,c,F.skyline)
  // Offset folded blades keep the walking plane clear under the lamp.
  b.beam([0,h-.932,0],[0,h+.194,-.942],.134,nickel,F.silver,.233)
  b.beam([0,h+.21,-.937],[0,h+.244,-2.27],.48,nickel,F.silver,.138)
  b.beam([0,h+.114,-.925],[0,h+.134,-2.227],.413,pearl,F.bulb,.091)
  b.cyl(0,h-.112,0,.169,.223,c,F.skyline,7)
  b.cyl(0,h+.101,0,.138,.212,iron,F.silver,7)
  if(k%4===2){
   b.box(0,3.267,.082,.503,1.35,.113,iron,F.fascia)
   b.box(-.249,3.278,.083,.063,1.243,.124,c,F.strip)
   q.w.name(q.sign,'SG   2070',0,3.276,.155,.386,.129,pi,c)
  }
  q.light(0,h-.032,-1.551,14.773,0xffd08a,1.491)
 })
}

type Rim=[number,number]
function rail(q:Studio,path:Rim[],width:number,plaza=false){
 const {b}=q
 let index=0
 for(let i=1;i<path.length;i++){
  const [x,z]=path[i-1],[u,v]=path[i],dir=Math.atan2(v-z,u-x)
  const d=Math.hypot(u-x,v-z),n=Math.ceil(d/(plaza?3.851:4.634))
  const size=d/n
  q.place(x,0,z,dir,()=>{
   b.box(d/2,-.693,0,d+.451,1.573,.49,basalt,F.stone)
   b.box(d/2,-.61,-.268,d+.031,.12,.092,iron,F.rubber)
   b.box(d/2,-.277,-.27,d+.088,.109,.091,plaza?amber:pearl,F.skyline)
   b.box(d/2,.11,0,d+.032,.22,.622,light,F.stone)
   if(width){
    b.tile(d/2,ground+.0012*i,width/2,d+.023,width,plaza?0xb29a81:teak,plaza?F.tiles:F.deck)
    b.box(d/2,ground+.01,width,d,.04,.248,basalt,F.stone)
    b.box(d/2,.345,.297,d,.331,.498,iron,F.steel)
    b.box(d/2,.507,.304,d,.098,.561,teak,F.wood)
    b.box(d/2,.296,.557,d,.087,.057,pearl,F.strip)
   }
   const c=plaza?blue:pearl
   b.box(d/2,1.215,.022,d+.068,.113,.124,nickel,F.silver)
   b.box(d/2,1.147,-.006,d+.046,.05,.073,c,F.strip)
   for(const h of [width?.753:.462,.977])b.box(d/2,h,0,d,.033,.043,nickel,F.steel)
   for(let j=0;j<n;j++){
    const xx=j*size,step=index++
    b.box(xx,.556,0,.118,1.276,.167,iron,F.silver)
    b.box(xx,1.242,0,.155,.124,.156,c,F.strip)
    b.box(xx,-.689,-.312,.445,1.26,.226,iron,F.rubber)
    if(step%4===0&&width>2.6&&xx<d-4.521){
     pylon(q,xx+1.34,width-.442,0,c,step/4)
     if(step%8===0)q.guest(xx+1.38,ground,.951,.224,371+step*3+i)
    }
    if(step%3===2)b.box(xx+size*.53,.734,0,.367,.54,.124,plaza?nickel:salmon,F.paint)
   }
  })
 }
}

const pavilions:Rim[]=[[152.6,479],[201.3,445.2],[280,434.2],[291,500.2],[267.1,546.17],[324,587.2],[409,640.6],[467.34,602.24],[547.7,455.7]]
function edgesOfBay(q:Studio){
 rail(q,quayEdge,6.155,true)
 // Timber lower promenade. Gaps allow passage to existing boarding
 // piers and the footbridge to the floating restaurant.
 rail(q,[[236.96,60.22],[216.6,115],[182,119.2]],4.126)
 rail(q,[[174.4,157],[178.8,157.2],[177.8,177],[173,177.4],[172.8,189.4],[165.8,189.4]],.924)
 rail(q,[[167.4,202],[197.3,204.7]],0)
 rail(q,[[206.4,205.32],[216.8,205.6],[214.4,254],[203.2,253],[203.6,246.8],[172.2,245.4]],0)
 rail(q,[[172.2,245.4],[169.6,282.6],[207.2,284.8]],3.56)
 rail(q,[[207.2,284.8],[204.2,334],[152.4,331.4]],0)
 rail(q,[[152.4,331.4],[150.6,366.8],[177.6,368.2],[179.2,337.2],[204,338.4],[201,397.4],[133,393.8]],0)
 rail(q,[[133,393.8],[134.4,400.8],[134,429.4],[129,428.2],[129,421.4]],0)
 for(const [x,z] of [[209.1,209.3],[210.4,250.7],[198.2,243.1],[199,286.2],[197.8,385.1],[174.73,395.5]]){
  pylon(q,x,z,pi/2,amber,1)
 }
}

function breeze(q:Studio,index:number){
 const {b}=q
 const [x,z]=pavilions[index]
 const c=index%3===1?blue:index%3===2?teal:pearl
 q.place(x,ground,z,index<5?.55:-1.02,()=>{
  b.cyl(0,.024,0,3.526,.074,stone,F.tiles,24)
  b.cyl(0,1.985,0,.257,4.013,iron,F.silver,12,.139)
  b.cyl(0,1.619,0,.264,.157,c,F.skyline,12)
  b.cyl(0,3.029,0,.416,.572,nickel,F.silver,10,.513)
  b.cyl(0,3.226,0,.531,.133,white,F.bulb,12)
  b.cyl(0,3.873,0,.531,.87,basalt,F.grate,12)
  b.cyl(0,.326,0,1.116,.319,iron,F.steel,16)
  b.cyl(0,.348,0,1.243,.087,c,F.skyline,16)
  b.cyl(0,.485,0,1.456,.157,teak,F.wood,16)
  // Petal-shaped photovoltaic sails curl up to catch the sun. The
  // hardware leaves a ventilated annulus above the seat in the centre.
  for(let i=0;i<8;i++){
   const a=TAU*i/8
   const at=(u:number,v:number,h=0):V=>{
    const dir=a+u*.714+(v-.5)*.182
    const radius=.461+v*(3.79+.316*cos(pi*(u-.5))+.288*sin(a))
    const height=4.036+v*v*(1.226+.619*sin(a))+.49*v*(u-.5)**2-.394*v
    return [radius*cos(dir),height+h,radius*sin(dir)]
   }
   sculpt(b,at,2,3,0x2b485d,F.solar,false,[0,0,3,5])
   b.beam(at(0,0,-.05),at(0,.5,-.05),.133,nickel,F.silver)
   b.beam(at(0,.5,-.05),at(0,1,-.05),.142,nickel,F.silver)
   for(let t=0;t<2;t++){
    b.beam(at(t/2,1),at((t+1)/2,1),.139,c,F.skyline)
    b.beam(at(.912,t/2,-.077),at(.912,(t+1)/2,-.077),.094,c,F.strip)
   }
   if(i%2===0){
    b.beam([0,2.873,0],at(.4,.623,-.13),.121,brass,F.brass)
    b.beam([0,3.434,0],at(.4,.623,-.13),.063,nickel,F.silver)
   }
   if(i===3||i===7&&index%2)q.guest(1.063*sin(a),.013,-1.063*cos(a),a,2127+index*39+i,.506)
  }
  q.light(.922,3.125,-.239,9.856,0xb5e8ff,1.093)
 })
}

function mistChimneys(q:Studio){
 const {b}=q
 for(const [i,[x,z]] of misters.entries()){
  q.place(x,ground,z,i<3?.568:-.989,()=>{
   b.cyl(0,.389,0,.546,.774,basalt,F.stone,11,.421)
   b.cyl(0,.667,0,.472,.106,teal,F.strip,12)
   for(const k of [-1,1]){
    const p:V=[k*.187,.737,0],r:V=[k*.284,3.332,.255],end:V=[k*.284,4.66,1.689]
    b.beam(p,r,.117,nickel,F.silver,.334)
    b.beam(r,end,.126,nickel,F.silver,.323)
    b.beam([k*.174,1.266,-.159],[k*.289,3.33,.077],.072,blue,F.skyline)
    b.beam([k*.295,3.307,.129],[k*.295,4.626,1.583],.082,white,F.skyline)
   }
   b.box(0,4.548,1.713,.714,.236,.606,iron,F.steel)
   b.cyl(0,4.43,1.716,.262,.071,teal,F.bulb,9)
   b.box(0,1.931,.061,.461,1.698,.097,iron,F.fascia)
   q.w.name(q.sign,'MIST   WALK',0,2.022,-.011,.452,.136,0,white)
   q.light(0,3.763,1.594,9.371,0x76e9ff,1.028)
  })
 }
}
export function mistJets(q:Studio){
 const jets=new Fountains(),rng=new RNG(6135)
 for(const [i,[x,z]] of misters.entries()){
  const a=i<3?.568:-.989
  const start:V=[x-1.71*sin(a),4.467,z+1.71*cos(a)]
  for(let j=0;j<1164;j++){
   const t=rng.range(0,TAU),d=rng.range(.39,2.34)
   jets.add(start,[start[0]+d*sin(t)+.673,rng.range(.371,2.189),start[2]+d*cos(t)-.553],.563,rng.range(1.3,2.274),rng.range(3.41,18.34))
  }
 }
 jets.finish(q,true,true)
}

// A continuous twisted ribbon marks the tip of the green. Its reflection
// at night reads as a small figure eight from the opposite shore.
function latitude(q:Studio){
 const {b}=q
 q.place(269.17,ground,438.7,-.287,()=>{
  b.cyl(0,.132,0,4.943,.276,iron,F.tiles,36)
  b.cyl(0,.147,0,4.977,.092,pearl,F.skyline,36)
  b.cyl(0,.374,0,4.359,.361,basalt,F.silver,32,4.023)
  b.cyl(0,.659,0,1.969,.269,nickel,F.silver,28)
  const point=(t:number,s:number):V=>{
   const p=t*TAU
   const w=1.972*(s-.5)
   return [(5.144+w*cos(p*1.5))*sin(p),6.627+(6.082+w*cos(p*1.5))*cos(p),3.441*sin(p*2)+w*sin(p*1.5)]
  }
  sculpt(b,point,84,4,brass,F.brass)
  for(const v of [0,1])pipe(b,t=>point(t,v),80,.133,v?amber:blue,F.skyline,5)
  pipe(b,t=>point(t,.5),64,.082,white,F.illumine,5)
  b.box(0,.391,-4.123,4.617,.513,.234,iron,F.steel)
  q.w.name(q.sign,'滨 海 湾',0,.416,-4.255,2.615,.423,0,pearl)
  for(const k of [-1,1])q.light(k*3.429,1.676,-.364,11.11,k===1?amber:blue,1.544)
 })
}

function paths(q:Studio){
 const {b,leaves}=q,r=new RNG(6074)
 const path=(start:V,a:V,c:V,end:V)=>{
  const centre=bezier(start,a,c,end)
  const at=(t:number,k:number):V=>{
   const p=centre(t),u=centre(t+.002),yaw=Math.atan2(u[2]-p[2],u[0]-p[0])
   return [p[0]-k*sin(yaw),p[1],p[2]+k*cos(yaw)]
  }
  for(let j=0;j<28;j++){
   const t=j/28,v=(j+1)/28
   b.quad(at(t,1.93),at(v,1.93),at(v,-1.93),at(t,-1.93),0xa59e91,F.tiles,[t*80,0,v*80,3.86],[0,1,0])
   for(const k of [-1,1]){
    b.beam(at(t,k*1.97),at(v,k*1.97),.168,light,F.stone,.127)
    b.beam(at(t,k*1.845),at(v,k*1.845),.055,amber,F.strip)
    if(j%6!==2)continue
    const [x,y,z]=at(t,k*2.623)
    b.cyl(x,y+.248,z,.143,.518,iron,F.silver,6,.111)
    b.cyl(x,y+.491,z,.114,.159,pearl,F.strip,6)
    q.light(x,y+.672,z,6.645,0xffae5b,.854)
    garden(leaves,x+k*.458,y-.026,z,r.range(.346,.677),r)
   }
  }
 }
 path([216.11,.069,527.56],[220,.066,504],[253,.057,484],[286,.063,476.6])
 path([229.2,.053,503.8],[242,.054,483],[234,.054,469],[212.31,.057,441.55])
 for(let i=0;i<allees.length;i++){
  const {x,z,family}=allees[i]
  const h=family===3?ground:.043
  b.cyl(x,h-.051,z,1.297,.198,iron,F.perforated,11)
  b.cyl(x,h+.031,z,1.304,.061,family===3?pearl:teal,F.strip,11,1.292,false)
  b.cyl(x,h+.046,z,.713,.067,0x3e3428,F.dark,9)
  if(i%2===1)q.light(x+.031,h+1.49,z-.583,9.186,family===3?0xffcf82:0x5efadd,.743)
 }
 for(const [x,z,d] of [[231,451,-.168],[258,527,.537],[313,580,.571],[383,622,.584],[455,621,-1.02],[523,518,-1.006]]){
  q.place(x,ground,z,d,()=>{
   bench(b,0,0,0,3.779,0)
   for(const k of [-1,1])planter(b,leaves,4.151*k,0,0,0,4.293,r)
   q.guest(.87,.006,0,.247,r.int(83)+74,.463)
  })
 }
}

function pavilion(q:Studio,id:number,h:number,museum=false){
 const {b,sign}=q
 const tower=q.tower(id)
 if(!tower)return
 let unit=419
 ceiling(b,tower,h,basalt,F.tiles)
 edges(tower,(x,z,c,s,l)=>q.place(x,0,z,Math.atan2(s,c),()=>{
  const n=Math.ceil(l/3.235),w=l/n
  const tiers=h>7?2:1
  for(let i=0;i<n;i++){
   const x=(i+.5)*w
   for(let k=0;k<tiers;k++){
    const y=(k+.5)*h/tiers
    const off=unit++%10
    q.g.panel(x,y,0,w+.009,h/tiers,0,museum?(i%4===2?0xb5311a:white):pearl,247,[off+.013,unit+.011,off+.986,unit+.982])
    b.box(x,y,-.043,.079,h/tiers,.091,basalt,F.silver)
   }
   b.box(x-w/2,h/2,-.071,.138,h,.218,iron,F.silver)
   if(i%3===0&&w>1.3)q.light(x,2.685,-1,8.292,museum?0xff7847:pearl,.964)
  }
  b.box(l/2,.149,0,l,.313,.43,basalt,F.stone)
  b.box(l/2,h-1.306,-.026,l,.162,.197,iron,F.steel)
  if(tiers===2)b.box(l/2,h/2,-.024,l,.516,.411,iron,F.steel)
  b.box(l/2,h-.138,0,l+.364,.342,1.003,iron,F.steel)
  b.box(l/2,h-.091,-.532,l+.151,.124,.11,museum?salmon:teal,F.skyline)
  if(museum&&l>29){
   const x=l*.533
   b.box(x,5.784,-.326,22.873,2.978,.421,0x29282a,F.fascia)
   q.w.name(sign,'RED  DOT',x+6.75,5.835,-.563,6.47,1.439,0,salmon)
   q.w.name(sign,'DESIGN   MUSEUM',x-3.16,5.86,-.563,11.661,1.22,0,white)
   b.box(x,3.421,-1.638,15.836,.34,3.631,iron,F.steel)
   b.box(x,3.231,-3.415,15.979,.121,.139,salmon,F.skyline)
   if(s<0)q.w.name(sign,'红点设计博物馆',x,2.838,-3.283,6.511,.714,0,white)
  }else if(l>12.64){
   b.box(l/2,h-.61,-.259,10.88,1.159,.286,iron,F.fascia)
   q.w.name(sign,'OLYMPIC  WALK',l/2,h-.59,-.422,8.818,.916,0,pearl)
  }
 }))
}

function museum(q:Studio){
 const {b}=q
 pavilion(q,116801907,7.603,true)
 // Split roofs expressed in a frame rotated to the long side of the
 // visitor centre. The two glass fronts follow the surveyed footprint.
 q.place(474.7,0,655.5,-.989,()=>{
  for(let k=0;k<2;k++){
   const side=k?-1:1
   q.place(0,0,-.96,k?pi:0,()=>{
    const corner:V[]=[[-7.2,7.97,-11.276],[35.727,10.597,-11.276],[21.61,9.774,.593],[-17.64,7.864,.593]]
    b.quad(corner[0],corner[1],corner[2],corner[3],0x385169,F.solar,[0,0,41,12],[.063,.998,.017])
    for(let j=0;j<4;j++){
     const a=corner[j],u=corner[(j+1)%4]
     const p:V=[a[0],7.593,a[2]],v:V=[u[0],7.593,u[2]]
     b.quad(a,u,v,p,0x383e40,F.grate,[0,a[1],30,u[1]+2.37])
     b.beam(a,u,.342,nickel,F.silver)
     b.beam(p,v,.237,salmon,F.skyline)
    }
    for(let i=0;i<9;i++){
     const t=i*.12
     b.beam([-7.19+42.921*t,8.086+2.62*t,-11.277],[-17.55+39.167*t,7.985+1.91*t,.57],.183,side>0?light:nickel,F.silver)
    }
   })
  }
 })
 pavilion(q,182819156,4.801)
 pavilion(q,1097416995,4.692)
}

export function harbourWalk(m:Monuments){
 m.omit([116801907,182819156,1097416995])
 m.site(272,443,1834,q=>{
  edgesOfBay(q)
  latitude(q)
  for(let k=0;k<pavilions.length;k++)breeze(q,k)
  mistChimneys(q)
 },'quay-boulevard')
 m.site(376,511,631,paths,'quay-grounds')
 m.site(454,584,1321,museum,'quay-red')
}
