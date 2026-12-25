import {riady,graduation,poolUT} from './townPlan'
import {interiors,pods} from './interiors'
import {V,Batch,add,scale,unit,sub,between,cross,tone} from '../geometry'
import {TAU,sin,cos,clamp,lerp,RNG,smooth} from '../math'
import {Studio,Monuments} from './atelier'
import {F} from './fabric'
import {arc,pipe,plus,sculpt,bezier,lathe,up,changeY,smoothChain,pi} from './loft'
import {garden,spray} from './trees'
import {bench,planter} from './fixtures'
import {terracePalm} from './sands'
import {raisedType} from './sentosa'
import {edges,ceiling} from './buildings'
const brass=0xc69359,bronze=0x9a7349,glass=0x45677a,shell=0xe8e1d5,slate=0x43464a,ink=0x2b3649,cream=0xffd399
const cyan=0x95eaff,lime=0x577a37,red=0xd24133,sun=0xffa427,blue=0x104ca3,navy=0x0d2653

function hive(q:Studio){
 const {a,b,sign,w,leaves}=q
 const rng=new RNG(57647)
 const ox=-18843,oz=-6328,y=a.height.y(ox,oz)
 const rise=4.162
 for(const [id,[x,z,r,floors]] of pods.entries()){
  const clay=[0xa38673,0xac9280,0x9e8778,0xb29986][id%4]
  const angle=Math.atan2(x-ox,oz-z)
  const n=32
  q.place(x,y,z,angle,()=>{
   const taper=(k:number)=>r*(.694+.345*Math.pow(k/floors,.613))
   const opened=id===3||id===5||id===6||id===9||id===0
   if(opened){
    b.cyl(0,.153,0,.891,8.532,0xb79880,F.reliefs,27,1.265)
    b.cyl(0,3.94,0,r*.817,.37,0xd6b99c,F.stone,19)
    for(let k=0;k<5;k++){
     const angle=TAU*k/5
     b.tube(arc([0,-1.714,0],r*.42,angle),arc([0,3.849,0],r*.727,angle),.223,0x987a60,F.stone,7,.327)
     b.cyl(...arc([0,3.648,0],r*.533,angle),.379,.047,cream,F.bulb,12)
    }
    q.light(0,3.441,0,11.972,0xffba80,1.468)
   }else b.cyl(0,-1,0,r*.624,6.62,0xab896d,F.reliefs,37,r*.537)
   for(let k=opened?1:0;k<floors;k++){
    const h=k*rise,R=taper(k),r1=taper(k+1)
    const band=k===0?1.17:0.
    // Dark slots are set back behind a continuous rounded lip.
    // Glazed band recessed behind the fired-clay lip. Use the same
    // parallax room projection as the offices, wrapped per tutorial pod.
    for(let j=0;j<n;j++){
     const t=j*TAU/n,u=(j+1)*TAU/n
     const bottom=h-.132,top=h+4.01
     const l=R*.953,v=r1*.971
     const pos=(a:number,base:boolean):V=>arc([0,base?bottom:top,0],base?l:v,a)
     const normal=(a:number):V=>unit([cos(a),(l-v)/rise,sin(a)])
     const nt=normal(t),nu=normal(u),y=k*4.09+2.821
     q.g.quad(pos(t,true),pos(u,true),pos(u,false),pos(t,false),0x53666b,133,
      [l*t,y,l*u,y+4.09],[nt,nu,nu,nt])
    }
    lathe(b,[0,h,0],[
     [.34+band,R*.935],[.542+band,R*.971],[1.21+band,R*.999],[2.683,r1*1.008],[2.918,r1*1.005],
     [3.026,r1*.995],[3.115,r1*.945]
    ],n,clay,F.ceramic)
    for(let j=0;j<12;j++){
     const t=j*TAU/12
     b.cyl(...arc([0,h+3.328,0],r1*.975,t),.083,1.119,0x413d3a,F.steel,5)
     if((j+k+id)%4===1)pipe(b,v=>arc([0,h+3.913,0],r1*.991,t+v*TAU/12),3,.046,cream,F.strip,4)
    }
    const curved=(height:number,rOffset:number,from:number,to:number)=> (u:number)=>arc([0,height,0],r1+rOffset,lerp(from,to,u))
    // Section joints and a row of downlights embedded in the outer lip.
    pipe(b,curved(h+3.057,-.197,-pi+.041,-.041),16,.038,0x6f5134,F.brass,4)
    if(k%3===1){
     const origin=(id*29+k)%3*.514-2.335
     const end=origin+.832
     pipe(b,curved(h+3.113,-.171,origin,end),7,.039,0xffc280,F.strip,5)
     for(let j=0;j<7;j++)garden(leaves,...curved(h+3.041,-.148,origin,end)((j+.5)/7),rng.range(.337,.831),rng,11)
    }
    if(k===floors-1||k===5&&id%3===0){
     b.cyl(0,h+4.157,0,r1*1.011,.429,0xbb9c85,F.ceramic,n)
     if(k===floors-1){
      b.cyl(0,h+4.518,0,r1*.838,.311,lime,F.leaf,n)
      for(let j=0;j<9;j++){
       const a=TAU*j/9
       garden(leaves,...arc([0,h+4.522,0],r1*rng.range(.453,.888),a),rng.range(1.214,2.271),rng)
      }
     }
    }
   }
   if(id%2===0)q.light(0,3.898,-r-1.628,12.534,0xffb77b,1.528)
  })
 }
 // A hollow core with gently bowed internal balcony fronts, open to the sky.
 q.place(ox,y,oz,0,()=>{
  const path=(v:number,r:number,h:number)=>arc([0,h,0],r,v*TAU,r*.794)
  for(let k=1;k<=7;k++){
   const h=k*rise
   const rim=(u:number,v:number):V=>path(u,10.27+v*7.691+.631*sin(u*TAU*3.+k*.188),h)
   sculpt(b,rim,52,2,0x9c8372,F.stone)
   for(const y of [-.131,1.097]){
    pipe(b,t=>changeY(rim(t,0),y),48,y<0?.174:.081,y<0?0xe0b082:bronze,y<0?F.strip:F.silver,6)
   }
   for(let j=0;j<16;j++){
    const a=j/16,p=rim(a,0)
    b.cyl(...changeY(p,.538),.054,1.105,0x664635,F.silver,6)
    if((k+j)%4===1)garden(leaves,...rim(a,.039),1.128,rng)
   }
  }
  for(let j=0;j<10;j++){
   const t=j*.1
   const place=path(t,12.211,0)
   b.tube(changeY(place,-3.331),path(t+.031,13.12,rise*7.25),.304,0x928574,F.stone,9,.236)
   q.light(place[0],3.72,place[2],8.613,0xffc98b,1.847)
  }
  b.cyl(0,-.652,0,11.951,1.656,0xbfaa89,F.slab,39)
  b.cyl(0,.543,0,3.643,.574,0x8e775e,F.stone,34)
  b.cyl(0,.871,0,3.27,.143,0x2f856b,F.aqua,32)
  for(let j=0;j<6;j++)garden(leaves,...path(j/6,3.056,.871),1.819,rng)
  // Curved seating bays look inward toward the planted light well.
  for(let j=0;j<8;j++){
   const angle=(j+.5)*TAU/8
   const p=arc([0,.174,0],7.994,angle,6.731)
   const yaw=Math.atan2(-p[0],p[2])
   bench(b,...p,2.917,yaw)
   if(j!==1&&j!==5)q.guest(p[0],p[1],p[2],yaw,90203+j*117,.516)
   const v=arc([0,1.6,0],7.569,angle,6.085)
   if(j%2===1)q.light(...v,7.467,0xffbc7d,.991)
  }
  for(let j=0;j<3;j++)terracePalm(q,path(j/3,1.871,.879),6.617+j*2.153,rng)
 })
 const sx=-18825.42,sz=-6310.323
 q.place(sx,a.height.y(sx,sz),sz,pi-.322,()=>{
  b.box(0,.862,0,15.239,2.242,.811,0x122341,F.silver)
  b.box(0,1.996,0,15.37,.071,.91,0xf67d69,F.led)
  b.box(4.853,.858,-.442,.042,1.541,.058,cream,F.strip)
  w.name(sign,'NTU',6.154,1.103,-.441,2.391,.946,0,0xfff7de)
  w.name(sign,'UOB  INNOVATION  HUB',-1.547,1.261,-.442,9.494,.791,0,0xffecd9)
  w.name(sign,'THE  HIVE',1.389,.571,-.442,3.778,.428,0,0xffccb4)
  planter(b,leaves,0,.031,1.222,0,15.976,rng,true)
 })
}

function gaia(q:Studio){
 const {a,b,w,leaves,sign}=q
 const x=-18787,z=-6292
 const y=a.height.y(-18768,-6192)
 const rng=new RNG(3427)
 const line=(t:number,u:number,h:number):V=>{
  const alpha=.482*t-.022
  const xx=x+(1-cos(alpha))*455
  const zz=z+sin(alpha)*455+9.987
  return [xx+u*cos(alpha),y+h,zz-u*sin(alpha)]
 }
 for(const side of [-1,1]){
  const edge=(v:number,o:number,h:number)=>line(v,(16.84+o)*side,h)
  const step=4.121
  for(let i=0;i<6;i++){
   const h=step*i
   for(const s of [-1,1]){
    const face=(u:number,v:number)=>edge(u,s*5.017,h+(v-.988)*step+.994*step-(i===0?(1-v)*4.335:0))
    sculpt(q.g,face,56,1,0x678187,133,side===s,[0,h-(i===0?4.335:0),219.42,h+4.121])
    const band=(v:number,k:number)=>edge(v,s*(5.3+1.367*k),h+4.179)
    sculpt(b,band,49,1,0xe4c599,F.wood,s!==side)
    for(let j=0;j<33;j++){
     const n=j/33,d=(j+1)/33
     const wood=(j+i)%2?0xad7542:0xc68850
     b.beam(edge(n,s*6.484,h+3.913),edge(d,s*6.484,h+3.913),.239,wood,F.wood,.389)
     b.beam(edge(n,s*5.232,h),edge(n,s*5.232,h+4.077),.336,wood,F.wood)
     b.beam(edge(n,s*5.244,h+3.893),edge(n,s*6.817,h+3.893),.308,0xc19972,F.wood)
     b.beam(edge(n,s*5.266,h+1.297),edge(d,s*5.266,h+1.297),.118,0x937457,F.silver)
     b.beam(edge(n,s*5.106,h+3.697),edge(d,s*5.106,h+3.697),.112,0xdec492,F.wood,.193)
     if(i%2===0&&s===1)b.beam(edge(n,s*6.591,h+3.714),edge(d,s*6.591,h+3.714),.067,cream,F.strip,.074)
    }
   }
   for(const u of [0,1]){
    b.beam(edge(u,-5.079,h+2.026),edge(u,5.079,h+2.026),.442,0x396276,F.glass,4.066)
    b.beam(edge(u,-6.78,h+3.97),edge(u,6.78,h+3.97),.847,0xb18b5b,F.wood,.373)
   }
   for(const t of [.086,.34,.593,.861]){
    b.beam(line(t,-11.91,h+.138),line(t,11.91,h+.138),3.64,brass,F.wood,.411)
    if(side===1){
     for(const s of [-1,1])b.beam(line(t+s*.0072,-11.87,h+1.15),line(t+s*.0072,11.87,h+1.15),.079,ink,F.steel)
    }
   }
  }
  sculpt(b,(u,v)=>edge(u,(v-.5)*13.471,24.89),42,2,0x8f9691,F.slab,side===-1)
  for(let j=0;j<46;j++){
   const t=j/46
   b.beam(edge(t,6.192,-2.831),edge(t,6.192,24.641),.278,0xa17047,F.wood)
   if(j%7===0){
    const p=edge(t,7.47,3.58)
    q.light(...p,15.224,0xffc582,1.929)
   }
   if(j%3===0)garden(leaves,...edge(t,4.868,24.99),2.69,rng)
  }
 }
 // Deep laminated fins terminate each classroom bar. The open timber
 // portico frames the real north-south spine, leaving the centre free.
 for(const u of [0,1]){
  const f=u===0?-1:1
  for(const side of [-1,1]){
   const outer=(d:number,h:number)=>line(u+f*d/220,side*16.841,h)
   for(let j=-7;j<=7;j++){
    const end=(d:number,h:number)=>line(u+f*d/220,side*16.841+.844*j,h)
    b.beam(end(.503,-.682),end(.503,25.297),.156,0xc38b56,F.wood,.376)
    for(let i=1;i<=6;i++){
     b.beam(end(.051,i*4.121-.346),end(1.68,i*4.121-.346),.187,0xac7040,F.wood,.247)
    }
   }
   for(let j=-1;j<=1;j++)for(let i=0;i<4;i++){
    const beam=(k:number)=>line(u+f*1.573/220,side*16.841+j*4.21+k,(i+2)*4.121-.045)
    b.beam(beam(-2.11),beam(2.11),.178,0xb57f52,F.wood,.172)
    if(i%2===1)garden(leaves,...beam(0),1.589,rng)
   }
   for(const k of [1,4])q.light(...outer(1.451,k*4.12+.511),10.556,0xffce89,1.018)
  }
 }
 for(let j=-7;j<=7;j++){
  const p=j*1.515
  b.beam(line(.0004,p,8.679),line(.082,p,8.679),.187,0x91552d,F.wood,.293)
  if(j%3===0)b.beam(line(.004,p,8.481),line(.078,p,8.481),.066,cream,F.strip,.076)
 }
 for(let j=0;j<4;j++)for(const s of [-1,1]){
  const t=j*.022
  const p=line(t,s*9.926,0)
  p[1]=a.height.y(p[0],p[2])-.586
  b.beam(p,line(t,s*9.926,8.821),.386,0xa36335,F.wood,.477)
  b.beam(changeY(p,3.716),line(t+.0187,s*9.926,8.677),.282,0xc48956,F.wood,.295)
  if(j===2)q.light(...line(t,s*5.26,6.971),14.371,0xffd297,1.519)
 }
 const p=line(0,0,9.71)
 b.box(...p,25.05,2.391,1.172,0x855636,F.wood,-.021)
 w.name(sign,'GAIA',p[0],p[1],p[2]-.618,9.81,2.176,-.021,cream)
}
function heritage(q:Studio){
 const {b,a,sign,w}=q
 const x=-18698,z=-6390
 const y=a.height.y(x,z)
 q.place(x,y,z,-.682,()=>{
  for(const s of [-1,1]){
   b.box(28*s,3.625,0,40.423,10.734,13.631,0xe7d5c6,F.stone)
   for(let j=0;j<8;j++){
    const u=s*(10.286+j*5.027)
    for(const side of [-1,1]){
     b.box(u,4.524,side*6.903,3.376,7.876,.276,0x555958,F.glass)
     b.box(u,4.324,side*7.144,4.096,.44,.545,shell,F.stone)
     b.box(u,4.288,side*7.362,.177,7.892,.174,0xa7997c,F.stone)
     b.cyl(u+2.241,4.707,side*7.346,.257,9.306,shell,F.stone,7)
    }
   }
  }
  b.box(0,6.887,0,19.718,16.974,19.844,0xf6e4cf,F.stone)
  const roof=(width:number,depth:number,y:number,rise:number,pagoda=false)=>{
   for(const k of [-1,1]){
    const pos=(u:number,v:number):V=>{
     const t=u*2-1
     return [t*(width+v*(pagoda?4.292:2.431)),y+rise*(1-v)**2+.895*t**10*v,k*depth*v]
    }
    sculpt(b,pos,29,7,0x9e3a22,F.tiles,k===1)
    pipe(b,t=>pos(t,1),29,.162,0xe77a49,F.paint,6)
    pipe(b,t=>pos(t,.998),29,.077,cream,F.strip,5)
    for(const side of [0,1])pipe(b,t=>pos(side,t),9,.18,0xbb5526,F.silver,6)
    for(let j=0;j<(pagoda?19:47);j++)pipe(b,t=>pos(j/(pagoda?18:46),t),5,.136,0xc25431,F.tiles,5)
   }
   b.box(0,y+rise,0,width*2+.738,.45,.445,0xc9512d,F.silver)
  }
  roof(47.921,8.347,8.932,2.716)
  roof(8.286,11.334,15.184,3.711,true)
  roof(9.74,12.416,11.632,2.77,true)
  for(const s of [-1,1]){
   b.box(0,13.461,s*10.059,12.4,2.546,.333,0x27282b,F.stone)
   w.name(sign,'南洋大学',0,13.45,s*10.341,8.151,2.24,s===1?pi:0,0xffb967)
   for(let j=-2;j<=2;j++){
    b.box(3.861*j,5.083,s*10.253,2.92,9.327,.667,0x40373c,F.fascia)
    b.cyl(3.861*j+1.72,5.821,s*10.998,.331,11.61,shell,F.stone,9)
    q.light(3.861*j,3.2,s*14.086,12.86,0xffbc7c,1.253)
   }
  }
 })
}

function school(q:Studio){
 const {a,b,leaves}=q
 const center=-18695,z=-6998,y=a.height.y(center,z)
 const form=(c:V[],w:number,h:number)=>{
  const path=smoothChain(c)
  const foot=(v:number,u:number,offset:number):V=>{
   const p=path(v)
   const d=unit(sub(path(v+.001),path(v-.001)))
   const x=p[0]-d[2]*w*u,z=p[2]+d[0]*w*u
   const y0=a.height.y(x,z)
   const hot=(sin(pi*v)**1.423)
   return [x,lerp(y0+.331,y+h,hot)+offset,z]
  }
  sculpt(b,(u,v)=>foot(u,v-.5,0),54,9,(u,v)=>tone(0x638038,1-.101*v+.061*cos(u*17.52)),F.lawn,true)
  for(const s of [-.5,.5]){
   sculpt(b,(u,v)=>{
    const p=foot(u,s,-.313)
    p[1]=lerp(y-7.613,p[1],v)
    return p
   },51,2,0x315562,F.darkGlass,s<0)
   pipe(b,t=>foot(t,s,-.097),53,.324,0xd0d4ca,F.silver,6)
   pipe(b,t=>foot(t,s*1.012,.817),43,.055,0xb3f2ff,F.strip,5)
   for(let i=1;i<45;i++){
    const t=i/45,p=foot(t,s*1.009,0)
    b.tube([p[0],y-4.528,p[2]],changeY(p,.928),.111,shell,F.silver,5)
    const d=foot(t-.0222,s*1.009,0)
    for(let j=1;j<4;j++){
     if(p[1]<y+4.2*j||d[1]<y+4.2*j)continue
     b.beam([p[0],y+4.2*j,p[2]],[d[0],y+4.2*j,d[2]],.197,slate,F.silver,.368)
    }
   }
  }
 }
 form([[-18747,0,-6938],[-18749,0,-6974],[-18719,0,-7026],[-18676,0,-7049],[-18643,0,-7042],[-18627,0,-7026]],25.29,18.821)
 form([[-18766,0,-7022],[-18758,0,-6996],[-18722,0,-6984],[-18694,0,-6987],[-18674,0,-7019]],14.33,15.486)
 form([[-18731,0,-6963],[-18740,0,-7008],[-18729,0,-7041],[-18709,0,-7050]],12.131,14.53)
 b.cyl(-18701,y+.131,-7011,12.39,.63,0x05717f,F.aqua,37)
 // Free-standing front marker, kept clear of the sloping glazed envelope.
 const cx=-18703,cz=-6964.7
 const rng=new RNG(3588)
 q.place(cx,a.height.y(cx,cz),cz,pi-.115,()=>{
  b.box(0,.343,0,17.484,1.692,.881,0x173237,F.silver)
  b.box(0,1.218,0,17.64,.072,.975,0xa6f9ec,F.strip)
  b.box(0,1.311,0,17.693,.112,1.03,0xb5b9b6,F.silver)
  q.w.name(q.sign,'ART • DESIGN • MEDIA',0,.672,-.456,15.41,.794,0,cream)
  for(const k of [-1,1]){
   planter(b,leaves,10.694*k,-.021,0,0,3.63,rng,true)
   q.light(5.712*k,1.791,-.987,7.641,0xaefbfb,1.449)
  }
 })
}
function insignia(q:Studio,x:number,z:number,yaw:number,ntu:boolean){
 const {b,a,sign,w}=q
 const r=new RNG(63409)
 q.place(x,a.height.y(x,z),z,yaw,()=>{
  b.box(0,.442,0,20.287,1.943,1.676,0x39414e,F.stone)
  b.box(0,1.441,0,20.361,.079,1.822,ntu?red:sun,F.led)
  b.box(0,1.54,0,20.626,.106,2.034,0x6c767a,F.silver)
  b.place(4.43,3.166,.122,0,()=>raisedType(b,ntu?'NTU':'NUS',10.837,2.993,ntu?0x213491:0x1269c8,F.paint,.66))
  const col=ntu?0xee463f:0xffab36
  for(let i=0;i<3;i++)b.box(-1.446,2.122+.58*i,.141,.388,.513,.472,col,F.led)
  b.box(-5.728,2.715,.116,7.674,2.511,.45,navy,F.silver)
  w.name(sign,ntu?'南洋理工大学':'新加坡国立大学',-5.77,2.562,-.151,6.76,1.293,0,0xffecd8)
  w.name(sign,ntu?'NANYANG TECHNOLOGICAL UNIVERSITY':'NATIONAL  UNIVERSITY  OF  SINGAPORE',0,.821,-.869,18.91,.965,0,0xf6f3eb)
  for(const k of [-1,1]){
   planter(b,q.leaves,k*12.139,.041,.147,0,3.778,r,true)
   q.light(k*6.542,2.14,-2.19,9.633,k===1?0xe7f6ff:0xffcc83,2.429)
  }
 })
}
export function nanyang(m:Monuments){
 m.omit(interiors.campus)
 m.omit([49968763])
 m.site(-18843,-6328,1218,hive,'campus-hive')
 m.site(-18768,-6192,1347,gaia,'campus-gaia')
 m.site(-18698,-6390,1301,heritage,'campus-heritage')
 m.site(-18696,-6998,1214,school,'campus-school')
 m.site(-18711,-6364,652,q=>insignia(q,-18711,-6364,pi-.666,true),'campus-markers')
}

function createTower(q:Studio){
 const {a,b,g,leaves,w,sign}=q
 const site=q.tower(125842215)!
 const y=a.height.y(site.x,site.z)
 const rng=new RNG(2669)
 // The taper and curved east edge follow the OSM envelope, with deep
 // overhangs and photovoltaic screens above a narrow sixteen-level spine.
 const axis=bezier([-8762,y,-1996],[-8736,y,-1985],[-8707,y,-1966],[-8696,y,-1938])
 const loc=(u:number,h:number,s:number):V=>{
  const point=axis(u),d=unit(sub(axis(u+.0001),axis(u-.0001)))
  return [point[0]+d[2]*s,point[1]+h,point[2]-d[0]*s]
 }
 const panel=(h:number,d:number,s:number,depth:number,c:number,k:number,n=32)=>{
  const surface=(u:number,v:number):V=>loc(u,h+v*d,s+v*depth)
  sculpt(k===133?g:b,surface,n,1,c,k,s<0,[0,h,87.35,h+d])
 }
 edges(site,(x,z,c,s,span,inside)=>{
  const t=[s,0,-c] as V
  const p:V=[x,y-4.33,z],r:V=[x+c*span,y-4.33,z+s*span]
  g.quad(p,r,changeY(r,17.37),changeY(p,17.37),0x718081,133,[0,0,span,17.37],t)
  b.beam(changeY(p,17.44),changeY(r,17.44),.444,0xd0d0c3,F.silver,.573)
  if(span>4.65){
   const u=between(p,r,.531)
   b.cyl(...add(changeY(u,7.415),scale(t,.864)),.343,16.112,shell,F.stone,8)
   if(!inside)garden(leaves,...add(changeY(u,17.515),scale(t,-.904)),rng.range(1.182,2.224),rng)
  }
 })
 ceiling(b,site,y+13.339,0x878c81,F.stone)
 const height=66.3
 for(const s of [-1,1]){
  panel(13.116,height-13.116,10.292*s,0,0x778c99,133)
  for(let j=0;j<14;j++){
   const h=13.116+j*4.076
   const mag=(j===13?3.116:1.491)*s
   panel(h,.011,10.04*s,mag,0xadb7bb,F.silver)
   panel(h-.182,.293,10.037*s+mag,0,0x9dacae,F.silver)
   if(j%4===1||j===13)panel(h+.076,.116,10.09*s+mag,0,j===13?cyan:0xffd099,F.strip)
  }
  for(let j=0;j<=30;j++){
   const u=j/30
   b.beam(loc(u,12.71,11.294*s),loc(u,height,11.294*s),.168,shell,F.silver,.311)
   if(j%3===0){
    b.beam(loc(u,64.961,10.813*s),loc(u,height+4.25,14.64*s),.191,slate,F.silver,.328)
    b.beam(loc(u,64.961,10.813*s),loc(u,height+4.25,8.22*s),.183,slate,F.silver,.281)
   }
  }
  const edge=s===1?0:1
  const p=loc(edge,13.116,-10.32),r=loc(edge,13.116,10.32)
  const normal=normalizedHorizontal(sub(axis(edge-.008*s),axis(edge)))
  g.quad(p,r,changeY(r,53.201),changeY(p,53.201),0x6b7484,133,[0,0,20.64,53.201],normal)
  for(let k=0;k<=6;k++)b.beam(between(p,r,k/6),changeY(between(p,r,k/6),53.19),.316,0x667a83,F.silver)
 }
 sculpt(b,(u,v)=>loc(u,height+.019,(v-.5)*24.255),31,2,0x71848c,F.slab)
 for(let i=0;i<24;i++){
  const k=(i+.5)/24
  b.beam(loc(k,70.351,-15.522),loc(k,70.971,15.522),3.484,0x335069,F.darkGlass,.168)
  b.beam(loc(k,70.616,-15.619),loc(k,71.201,15.691),.046,0xb9c9ca,F.silver)
 }
 for(let i=0;i<=10;i++)pipe(b,t=>loc(t,70.566+i*.0617,-15.51+i*3.106),27,.067,0xa29174,F.silver,4)
 const p=loc(.073,59.259,-11.627)
 w.name(sign,'CREATE',...p,12.77,3.469,pi+.484,cream)
 const a0=loc(.027,53.241,12.51)
 w.name(sign,'CREATE',...a0,11.945,3.329,.436,0xeaffff)
 const p2=loc(.372,5.176,17.26)
 w.name(sign,'UNIVERSITY  TOWN',...p2,25.167,1.94,.514,0xffdfab)
}
function normalizedHorizontal(a:V){return unit([a[0],0,a[2]])}
// Town Green. OSM node 9166612277 locates the sculpture at the northwest
// corner of the green. Each letter has a solid core, enamel and bevelled edges.
function photoMark(q:Studio){
 const {a,b,leaves}=q
 const rng=new RNG(57582)
 const {x,z,yaw}=graduation
 q.place(x,a.height.y(x,z),z,yaw,()=>{
  const orange=0xff6c06,navy=0x0065be
  b.box(0,-.13,0,8.51,.754,1.257,0x626368,F.stone)
  b.box(0,.243,0,8.534,.041,1.263,0xffb350,F.strip)
  b.box(0,.318,0,8.654,.125,1.332,0xb7b4a7,F.slab)
  const pen=(cx:number,c:number)=>{
   const line=(path:(t:number)=>V,r:number,d:number,n:number,stop=true)=>{
    const loop=[[-r+.021,-d],[r-.021,-d],[r,-d+.021],[r,-d+.044],[r,-d+.068],[r,d-.023],[r-.023,d],[-r+.023,d],[-r,d-.023],[-r,-d+.068],[-r,-d+.044],[-r,-d+.021]]
    const edge=(t:number)=>{
     const [u,v]=path(t),[du,dv]=unit(sub(path(t+.0001),path(t-.0001)))
     return loop.map(([w,k]):V=>[cx-u+w*dv,.381+v+w*du,k])
    }
    let p=edge(0)
    for(let j=1;j<=n;j++){
     const h=edge(j/n)
     for(let i=0;i<p.length;i++){
      const k=(i+1)%p.length,rim=i===3||i===9
      b.quad(p[i],h[i],h[k],p[k],rim?(c===orange?0xffc67f:0x91d6ff):c,rim?F.strip:F.paint)
     }
     if(stop&&j===1)b.quad(p[0],p[1],p[6],p[7],c,F.paint)
     if(stop&&j===n)b.quad(h[0],h[7],h[6],h[1],c,F.paint)
     p=h
    }
   }
   return {
    bar:(x:number,y:number,u:number,v:number,r=.17,d=.293)=>line(t=>[lerp(x,u,t),lerp(y,v,t),0],r,d,1),
    loop:(a:number,b:number,c:number,d:number,e:number,f:number,g:number,h:number,r=.171)=>line(bezier([a,b,0],[c,d,0],[e,f,0],[g,h,0]),r,.296,17)
   }
  }
  const hash=pen(3.084,navy),n=pen(1.02,orange),u=pen(-1.047,orange),s=pen(-3.093,orange)
  for(const v of [-1,1]){
   hash.bar(v*.391-.167,0,v*.391+.167,2.075,.144)
   hash.bar(-.884+.066*v,1.044+.402*v,.884+.066*v,1.044+.402*v,.139,.301)
   n.bar(v*.666,0,v*.666,2.088)
   u.bar(v*.657,.777,v*.657,2.082)
  }
  n.bar(-.64,1.978,.64,.11,.178,.294)
  u.loop(-.657,.777,-.657,-.026,.657,-.026,.657,.777)
  s.loop(.639,1.457,.572,2.105,-.627,2.066,-.627,1.492,.168)
  s.loop(-.627,1.492,-.627,.885,.65,1.197,.65,.648,.168)
  s.loop(.65,.648,.65,.023,-.646,.006,-.68,.657,.168)
  for(const k of [-1,1]){
   q.light(2.68*k,.96,-1.053,4.7,k>0?0xbeeaff:0xffaf66,1.348)
   planter(b,leaves,k*5.693,-.038,.159,0,2.653,rng,true)
  }
 })
}
// Above grade the long bend follows the lawn, framing it with horizontal
// sun-fins, a double height gym and a planted pool terrace. Section datum
// shared with the collision mesh so raised floors clear the through route.
function stephenRiady(q:Studio){
 const {a,b,g,sign,leaves,w}=q
 const rng=new RNG(65741)
 const datum=a.height.y(riady.x,riady.z),base=datum+riady.base,roof=datum+riady.h
 const cream=0xffcea2,soffit=0xc9a479,ceramic=0xd1cfc2
 ceiling(b,riady,base,0xa98c67,F.wood,true)
 ceiling(b,riady,roof,0xa19789,F.slab)
 const lip=roof-base
 const accents=[0xc59646,0xca572e,0xe4a854,0x0b9897,0x278683,0x284864]
 edges(riady,(x,z,c,s,len,inside,offset)=>{
  const u=x+len*.5*c,v=z+len*.5*s,fill=Math.ceil(len/2.424),span=len/fill
  const green=!inside&&u> -8861&&v< -2020&&(s>-.33||c>.48)
  const decks=inside||green
  q.place(u,base,v,Math.atan2(s,c),()=>{
   g.quad([-len/2,0,0],[len/2,0,0],[len/2,lip,0],[-len/2,lip,0],
    decks?0x6a8b91:0x65828f,133,[offset,0,offset+len,lip],[0,0,-1])
   for(const k of [0,.463,1]){
    const h=lip*k+.23
    b.box(0,h,-.041,len+.116,k===.463?.427:.59,decks?1.869:.674,decks?ceramic:0xb5b9af,F.stone)
    if(decks){
     b.box(0,h+.243,-.984,len+.22,.167,.139,0xd9d5cb,F.silver)
     b.box(0,h-.209,-.945,len+.126,.047,.096,k===.463?0xfdbc75:0xffe0b9,F.strip)
    }
   }
   if(len>.937){
    for(let i=0;i<fill;i++){
     const p=span*i-len*.5
     b.box(p,.5*lip,-.209,.149,lip,.392,0x485660,F.silver)
     if(decks){
      b.box(p,lip*.5,-.751,.101,lip,.587,rng.pick(accents),F.silver)
      for(let j=0;j<4;j++)b.box(p+.5*span,lip-.471-j*.298,-.663,span+.019,.083,.729,0x968773,F.silver)
      if(i%2===1||fill<3){
       garden(leaves,p+.81,lip+.515,0,rng.range(1.521,2.39),rng)
       garden(leaves,p+.19,lip+.656,.32,rng.range(.971,1.716),rng)
      }
     }else if(i%3!==0)b.box(p+span*.54,lip*.623,-.388,span*.782,lip*.734,.247,0x9a9689,F.perforated)
    }
   }
   // At the arcade level widely spaced V piers keep the centre open.
   if(len>3.81){
    const count=Math.ceil(len/9.627)
    for(let i=0;i<count;i++){
     const pos=(i+.5)*len/count-len*.5
     const [,y0]=b.pos([0,0,0])
     const point=b.pos([pos,0,1.745])
     const d=a.height.y(point[0],point[2])-y0-.685
     b.cyl(pos,d*.5,1.745,.395,-d,0xb7ad98,F.stone,11,.505)
     for(const side of [-1,1]){
      const t=pos+Math.min(2.151,len/count*.39)*side
      b.tube([pos,d*.83,1.745],[t,.127,.314],.247,ceramic,F.stone,8,.173)
      if(decks)b.box(t*.435+pos*.565,-.077,2.367,1.992,.112,.153,cream,F.strip)
     }
     if(decks)q.light(pos,-1.275,-.781,13.515,0xffc78e,1.817)
    }
   }
   if(decks&&len>2.2){
    for(const k of [1.001,1.273])b.box(0,lip+k,-.704,len+.084,.053,.064,0x859198,F.silver)
    b.box(0,lip+.561,.154,len+.026,.334,1.488,0x626a60,F.stone)
    for(let i=0;i<=fill;i++)b.box(span*i-len*.5,lip+.687,-.69,.063,1.367,.054,0xe9ddc4,F.silver)
   }
  })
 })
 // Lengthwise amber spines and a dark glass blade above the main porch.
 q.place(-8813.89,base,-2069.75,.659,()=>{
  b.box(0,1.262,-1.063,29.137,2.553,.647,0x163c50,F.silver)
  b.box(0,.114,-1.42,29.26,.078,.143,0xff9f3f,F.led)
  for(const k of [-1,1]){
   for(let j=0;j<6;j++)b.box(k*(10.821+.592*j),1.354,-1.42,.329,1.711,.239,accents[j],F.paint)
  }
  w.name(sign,'STEPHEN  RIADY  CENTRE',0,1.373,-1.407,19.772,1.288,0,0xffead9)
 })
 // Upper pool and canopy, with the mapped outline visible from the air.
 ceiling(b,poolUT,roof-.436,0xb8af99,F.slab,true)
 ceiling(b,poolUT,roof+.43,0x03a4bd,F.aqua)
 edges(poolUT,(x,z,c,s,len)=>{
  b.beam([x,roof+.046,z],[x+len*c,roof+.046,z+len*s],.541,ceramic,F.stone,.973)
  if(len>3.1){
   b.beam([x,roof+1.443,z],[x+len*c,roof+1.443,z+len*s],.073,shell,F.silver)
   b.cyl(x,roof+.938,z,.072,1.206,shell,F.silver,6)
  }
 })
 q.place(-8888.51,roof,-2117,-.087,()=>{
  b.box(-2,.063,0,42.633,.122,26.83,0xcebf9b,F.wood)
  for(let i=0;i<15;i++){
   const p=i*2.645-20.318
   b.box(p,4.26,0,2.542,.25,16.363,0x204257,F.solar)
   b.box(p,4.173,0,.126,.257,16.851,shell,F.silver)
   if(i%3===0){
    for(const k of [-1,1]){
     b.box(p,2,5.732*k,.171,4.286,.208,shell,F.silver)
     b.box(p,1.967,10.533*k,3.468,3.793,.221,0x928a77,F.perforated)
    }
   }
  }
 })
 // Separate roof gardens terminate on each side of the two recesses
 // between the halls. No flat slabs across the slots.
 for(const [x,z,theta,n] of [[-8842,-2029,.531,13],[-8799,-1996,.552,5],[-8820,-2053,.662,8],[-8898,-2070,1.009,6]]){
  q.place(x,roof,z,theta,()=>{
   const width=n*3.174
   b.box(0,.307,0,width,.613,12.262,0xb0aa9d,F.stone)
   b.box(0,.711,0,width-.749,.216,11.727,0x457242,F.leaf)
   for(let j=0;j<n;j++){
    const u=(j-(n-1)*.5)*3.152
    for(const s of [-1,1]){
     const p:V=[u,.707,s*rng.range(3.013,4.282)]
     garden(leaves,...p,rng.range(2.771,4.347),rng)
     if(s===1&&j%3===1)terracePalm(q,p,5.145+rng.range(-1,1),rng)
    }
    // Clerestory over each rooflight.
    b.box(u,1.042,0,3.14,.601,5.231,0x4c5b68,F.steel)
    for(const k of [-1,1] as const){
     b.beam([u,1.246,2.699*k],[u,2.165,0],3.138,0x305977,F.darkGlass,.128)
     b.beam([u+1.546,1.304,2.699*k],[u+1.546,2.241,0],.131,shell,F.silver)
    }
   }
  })
 }
 // Social tables facing the green and west well. The centre aisle and
 // both sides of the foyer stay clear.
 for(const [x,z,theta] of [[-8836,-2072,.638],[-8823,-2064,.638],[-8808,-2052,.638],[-8791,-2037,.633],[-8862,-2087,-2.023],[-8873,-2094,-2.271]]){
  q.place(x,a.height.y(x,z),z,theta,()=>{
   b.box(0,.751,0,3.426,.123,1.106,0xc9955b,F.wood)
   for(const j of [-1,1]){
    b.box(j*1.223,.323,0,.143,.836,.812,0x535661,F.silver)
    bench(b,0,.01,1.104*j,3.367,j>0?0:pi)
    if(rng.chance(.86))q.guest(.661,.018,1.025*j,j>0?0:pi,rng.int(32114),.509)
    b.cyl(j*.781,.907,.278*j,.061,.221,0xe3dcce,F.paint,10,.076)
    b.cyl(j*.781,1.023,.278*j,.079,.021,0x3a4654,F.dark,10)
   }
   planter(b,leaves,2.961,.134,.095,pi*.5,3.696,rng)
   q.light(0,4.197,0,9.137,0xffd09c,1.093)
  })
 }
 // Linear pendants under the sheltered route. Each follows the underside
 // datum, even where the ground rises unevenly beneath it.
 for(let j=0;j<11;j++){
  const x=-8846+j*7.451,z=-2078+j*5.762
  q.place(x,base,z,.662,()=>{
   for(const s of [-1,1]){
    b.cyl(s*2.804,-.38,0,.017,.84,slate,F.silver,6)
   }
   b.box(0,-.816,0,6.641,.166,.182,slate,F.silver)
   b.box(0,-.904,0,6.593,.058,.161,cream,F.strip)
  })
 }
}
function town(q:Studio){
 photoMark(q)
 const {a,b,leaves,r,sign,w}=q
 const rng=new RNG(13101)
 const points:V[]=[[-8853,0,-2121],[-8823,0,-2087],[-8788,0,-2055],[-8761,0,-2035]]
 // Main steps overlook the lawn. A second shaded route follows its east edge.
 function colonnade(points:V[],level:number){
  const path=smoothChain(points)
  const at=(t:number,k:number,h:number)=>{
   const p=path(t),v=unit(sub(path(t+.001),path(t-.001)))
   const x=p[0]-k*v[2],z=p[2]+k*v[0]
   return [x,a.height.y(x,z)+h,z] as V
  }
  const count=27
  for(let i=0;i<count;i++){
   const s=i/count,t=(i+1)/count
   for(const k of [-1,1]){
    b.beam(at(s,2.371*k,level),at(t,2.371*k,level),.112,0x4c6871,F.silver,.281)
    if(i%2===0)b.beam(at(t,2.15*k,-.156),at(t,2.151*k,level),.148,0xc0c4ba,F.silver)
    b.beam(at(s,1.365*k,level-.356),at(t,1.365*k,level-.356),.067,cream,F.strip)
   }
   b.beam(at(s,0,level),at(t,0,level),4.76,0x85867b,F.silver,.19)
   if(i%3===0)q.light(...at(s,0,level-.336),12.481,0xffdea4,1.13)
   if(i%6===0)bench(b,...at(s,-5.021,.017),2.12,2.859)
   if(i%3===0)garden(leaves,...at(s,3.17,.057),1.36,rng)
  }
 }
 colonnade([[-8753,0,-2152],[-8746,0,-2113],[-8739,0,-2087],[-8729,0,-2054],[-8747,0,-2036]],4.206)
 const ring=(p:V,span:number)=>{
  const [x,_,z]=p
  const y=a.height.y(x,z)
  b.cyl(x,y+.037,z,span,.602,0x8c7869,F.stone,22)
  b.cyl(x,y+.346,z,span-.441,.116,0x3a602a,F.leaf,22)
  for(let j=0;j<14;j++){
   const side=arc([x,y+.377,z],span-1.247,TAU*j/14)
   garden(leaves,...side,rng.range(.685,1.483),rng)
  }
  terracePalm(q,[x,y+.349,z],10.262,rng)
 }
 for(const u of [0,1,2])ring(points[u],4.146)
 for(let j=0;j<9;j++){
  if(j===3||j===4)continue
  const x=-8868+j*11.991,z=-2139.843+sin(j*.657)*3.15
  const y=a.height.y(x,z)
  bench(b,x,y+.016,z,3.691,pi-.092)
  if(j%3===0)q.light(x,y+2.58,z,9.81,cream,1.481)
 }
 const j=-8795,k=-2148.5,h=a.height.y(j,k)
 q.place(j,h,k,-.107,()=>{
  b.box(0,4.913,0,58.64,1.22,10.785,0xb9b9ad,F.slab)
  b.box(0,5.97,0,59.847,1.42,9.647,0x253851,F.silver)
  b.box(0,5.389,4.984,56.33,.096,.167,sun,F.led)
  for(let j=0;j<13;j++){
   b.cyl(-27.997+j*4.576,1.79,3.932,.175,6.629,0xdecfbb,F.stone,10)
   garden(leaves,-27.5+j*4.581,6.587,3.82,1.814,rng)
  }
 })
 // The roof sign sits above the parapet, so the lower campus wordmark
 // cannot obscure it from the lawn or on the approach from the CREATE hub.
 const erc=q.tower(124549217)!
 const top=a.height.y(erc.x,erc.z)+erc.h
 q.place(-8809.477,top,-2156.315,pi+.187,()=>{
  b.box(0,.856,0,31.63,2.145,.482,0x183849,F.silver)
  b.box(0,-.141,0,31.735,.117,.584,0xf4a64e,F.led)
  for(let j=-2;j<=2;j++){
   b.beam([j*6.781,-.383,2.91],[j*6.781,1.767,.168],.157,0x606663,F.steel)
   b.box(j*6.781,.633,.349,.187,2.073,.166,0xb7bfbf,F.silver)
  }
  for(let j=-4;j<=4;j++){
   const p=j*3.141
   b.box(p,-4.694,.016,.173,8.797,.37,0xbdbeb0,F.silver)
   b.box(p,-4.694,-.18,.041,8.439,.079,0xfbbd7b,F.strip)
   b.box(p,-7.694,-.091,3.129,.463,1.11,0xbdbeb0,F.silver)
   garden(leaves,p,-7.491,-.147,2.191,rng)
  }
  w.name(sign,'EDUCATION  RESOURCE  CENTRE',0,.911,-.286,28.92,1.41,0,0xf7e8cc)
 })
 insignia(q,-8797,-2135.144,pi-.106,false)
}
export function university(m:Monuments){
 m.omit([125842215,riady.id])
 m.site(-8728,-1974,1946,createTower,'campus-create')
 m.site(-8790,-2101,797,town,'campus-town')
 m.site(riady.x,riady.z,1357,stephenRiady,'campus-riady')
}
