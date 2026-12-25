import {V,add,sub,unit,cross,scale,Batch,between,tone} from '../geometry'
import {TAU,sin,cos,lerp,RNG,smooth,clamp} from '../math'
import {Monuments,Studio} from './atelier'
import {bridgePoint,bridgeCount,branches} from './skyPath'
import {F} from './fabric'
import {pipe,arc,pi,sculpt,up,smoothChain,changeY,lathe} from './loft'
import {garden,spray} from './trees'
import {bench,planter} from './fixtures'

const alloy=0xc1c7c4,dark=0x48384b,pearl=0xefeee9,lavender=0xb361fa
const grove=[
 [1328,449,50,21.3],[1354,406,45,19.76],[1306,488,41,17.71],[1350,480,32,13.57],
 [1298,519,36,14.5],[1380,388,34,13.211],[1382,470,32,13.616],[1389,421,37.8,15.91],
 [1371,442,28,12],[1318,395,33.8,14.19],[1290,410,36.1,15.635],[1276,442,33.9,14.559],
 [1520,385,27.6,11.81],[1536,416,34,14.7],[1550,390,27,12],
 [1284,177,26,11.4],[1261,182,26,10.926],[1288,200,30,11.873]
]
function supertree(q:Studio,i:number){
 const {b,leaves}=q,[x,z,h,width]=grove[i]
 const r=new RNG(2977+i*37)
 const silver=i>=15,golden=i>=12&&i<15
 const bronze=golden?0xc18b4e:silver?0xc9c5b8:0x9f5969
 const highlight=golden?0xff993c:silver?0x4edffe:r.pick([0xff57ad,0x944cff,0xff64d2,0xf4538b,0x99ceff])
 const wire=golden?0x965944:silver?0x93b0ba:0x6b414a
 const R=width*.193
 const tips=i===0?27:19
 const radius=(u:number)=>R*(.874+.326*Math.pow(1-u,2))+Math.pow(u,8.8)*width*.827
 const light=(j:number)=>j%4===0?0x75eaff:highlight
 q.place(x,q.a.height.y(x,z),z,0,()=>{
  b.cyl(0,.147,0,R*1.688,.294,0x7f7d74,F.stone,24)
  b.cyl(0,h*.364,0,R*.777,h*.747,0x25432d,F.grate,14,R*.89)
  const trunk=(angle:number,u:number,off=0):V=>arc([0,h*u,0],radius(u)+off,angle)
  for(let j=0;j<tips;j++){
   const a=j*TAU/tips,twist=.212+.062*sin(a*3),wt=j%2===0?1:-1
   const route=(t:number)=>trunk(a+twist*(1-t),t)
   const end=arc([0,h+.57+2.2*r.next(),0],width*r.range(.935,1.157),a+.107)
   const primary=route(.899)
   pipe(b,route,12,t=>.21-.134*t,bronze,F.silver,4)
   b.tube(primary,end,.099,wire,F.silver,4,.045,false)
   for(let k=0;k<4;k++){
    const u=.698+.283*(k/4)
    const base=route(u),end=trunk(a+wt*TAU/tips*(.63+.49*k),Math.min(1,u+.116),.32)
    const mid=between(base,end,.496);mid[1]+=.617
    b.tube(base,mid,.092,wire,F.silver,4,.081,false)
    b.tube(mid,end,.081,bronze,F.silver,4,.057,false)
    b.oval(...end,.138,.134,.132,light(j+k),F.illumine,4,2)
   }
   const fork=trunk(a+.093,.968,width*.123)
   b.tube(route(.925),fork,.054,light(j),F.illumine,4,.079,false)
   b.tube(fork,end,.046,light(j+1),F.illumine,4,.046,false)
   b.oval(...end,.169,.157,.165,0xffcc8e,F.illumine,4,3)
   for(let j2=0;j2<8;j2++){
    const u=.017+j2*.088+r.range(.01,.05)
    const v=a+twist*(1-u)
    const p=trunk(v,u,-.213)
    const k=r.pick([4,4,5,11,11,11,12,13])
    spray(leaves,p,v+pi*.5,R*(.722+r.next()*.661),r.range(1.281,3.113),-.491,k,r.pick([0xaddf99,0xd9d694,0x88b683,0xacda8d]),r.chance(.5),false)
    if(j2%3===2){
     const lightPoint=trunk(v,u,.038)
     b.oval(...lightPoint,.15,.257,.149,light(j),F.illumine,5,2)
    }
   }
  }
  for(const [id,u] of [.112,.212,.342,.48,.608,.702,.799,.864,.931,.985].entries()){
   pipe(b,t=>trunk(TAU*t,u),tips,.063,id>6?highlight:wire,id>6?F.illumine:F.silver,4)
  }
  b.cyl(0,h-.926,0,width*.49,.421,0x304651,F.darkGlass,24)
  if(i!==0){
   lathe(b,[0,h,0],[[-3.61,width*.22],[-2.356,width*.317],[-1.44,width*.47],[-1.15,width*.49]],22,wire,F.silver)
   pipe(b,t=>arc([0,h-1.411,0],width*.471,t*TAU),25,.129,light(3),F.illumine,5)
  }
  if(i===0){
   lathe(b,[0,h,0],[[-15.454,3.84],[-13.276,6.447],[-10.982,11.381],[-10.086,13.626]],36,bronze,F.silver)
   for(let k=0;k<16;k++){
    b.beam(arc([0,h-15.533,0],3.852,k*TAU/16),arc([0,h-10.01,0],13.511,k*TAU/16),.147,light(k),F.illumine,.121)
   }
   b.cyl(0,h-6.974,0,12.06,6.239,0x425269,F.darkGlass,37,13.61)
   for(const k of [h-10,h-6,h-3]){
    b.cyl(0,k,0,13.62,.612,0xe3d7c3,F.silver,38)
    b.cyl(0,k+.372,0,13.71,.171,0xffcf72,F.illumine,38)
   }
   q.w.name(q.sign,'SKY PARK',0,h-4.66,-13.729,9.88,1.752,0,0xffd59d)
  }
  for(let k=0;k<5;k++){
   const p=trunk(k*TAU/5,.018,1.37)
   garden(leaves,...p,r.range(1.016,1.868),r)
  }
  q.light(0,6.212,.0,17.18,highlight,2.58)
 })
}
function treetop(q:Studio){
 const {b}=q,pos=bridgePoint
 const anchors:V[]=[[1306,39.71,488],[1276,32.4,442],[1328,45.9,449],[1318,31.107,395],[1354,42.46,406]]
 for(let i=0;i<bridgeCount;i++){
  const t=i/bridgeCount,v=(i+1)/bridgeCount
  b.quad(pos(t,-1.178,.0965),pos(v,-1.178,.0965),pos(v,1.178,.0965),pos(t,1.178,.0965),0xb79551,F.grate,undefined,up)
  b.beam(pos(t,0,-.041),pos(v,0,-.041),2.39,0x896f44,F.brass,.201)
  for(const s of [-1,1]){
   b.beam(pos(t,s*1.114,.091),pos(t,s*1.114,1.247),.061,0xc69241,F.silver)
   b.beam(pos(t,s*1.114,1.248),pos(v,s*1.114,1.248),.079,0xf0c884,F.brass)
   b.beam(pos(t,s*1.116,1.192),pos(v,s*1.116,1.192),.039,0xffbe55,F.strip,.028)
   b.beam(pos(t,s*1.20,-.04),pos(v,s*1.20,-.04),.084,0xffb142,F.illumine,.075)
   if(i%5===0){
    const a=anchors[Math.floor(t*5)],m=pos(t,0,0),p=pos(t,1.253*s,.089)
    // Put the stays on the anchor's side. A stay reaching across
    // the opposite rail would cut through a pedestrian's headroom.
    if((p[0]-m[0])*(a[0]-m[0])+(p[2]-m[2])*(a[2]-m[2])>0){
     b.tube(p,a,.035,alloy,F.silver,5,.034,false)
     b.beam(p,pos(t,1.061*s,.088),.176,0x957344,F.brass)
    }
   }
  }
 }
 for(const p of branches){
  q.place(p.x,p.y,p.z,p.angle,()=>{
   b.cyl(0,-.217,0,p.r,.389,0x9a7856,F.silver,39,p.r-.336)
   b.cyl(0,-.021,0,p.r,.029,0xc99a4e,F.grate,39)
   b.cyl(0,-.286,0,p.r,.109,0xffba41,F.strip,39)
   b.cyl(0,-1.216,0,p.r-.362,1.699,0xa47862,F.silver,25,3.134)
   for(let i=0;i<40;i++){
    const a=TAU*i/40,c=TAU*(i+1)/40
    if(i>1&&i<38){
     const pt=(h:number,u:number)=>arc([0,h,0],p.r-.149,u)
     b.beam(pt(0,a),pt(1.141,a),.077,alloy,F.silver)
     b.beam(pt(1.141,a),pt(1.141,c),.093,0xe3b25e,F.brass)
     b.beam(pt(1.081,a),pt(1.081,c),.038,0xffc46d,F.illumine)
    }
   }
   b.box(4.279,1.574,0,.216,3.162,2.94,dark,F.silver)
   for(const k of [-1,1]){
    b.box(4.397,1.343,k*.656,.063,2.721,1.261,0x46535b,F.darkGlass)
    b.box(4.439,1.344,k*1.287,.041,2.718,.032,0xffce87,F.strip)
   }
   q.w.name(q.sign,'SKYWAY',4.402,2.918,0,1.564,.236,pi/2,0xffebc4)
   q.w.name(q.sign,'22 M',4.441,1.657,0,.708,.27,pi/2,0xffbe55)
   q.light(5.264,3.224,0,8,0xffb056,1.73)
  })
 }
}
type Lift=(q:Studio,id:number)=>void
function skywayDetail(q:Studio,lift:Lift){
 const {b}=q
 lift(q,1);lift(q,2)
 for(let i=0;i<bridgeCount;i++){
  const p=(d:number,w:number,h:number)=>bridgePoint((i+d)/bridgeCount,w,h)
  for(const s of [-1,1]){
   for(const y of [.391,.626,.867,1.032])b.beam(p(0,s*1.112,y),p(1,s*1.112,y),.009,alloy,F.silver)
   b.beam(p(.24,s*1.112,.244),p(.24,s*1.112,1.193),.013,0x855748,F.brass)
   b.beam(p(.73,s*.942,.104),p(.941,s*.942,.104),.047,0xffda8c,F.strip,.007)
   b.beam(p(0,s*1.086,.164),p(1,s*1.086,.164),.132,0x493235,F.silver,.144)
   if(i%5===1){
    b.oval(...p(.022,s*1.014,.789),.035,.063,.056,0xfff1de,F.bulb,6,4)
    if(s===1)q.light(...p(.5,.14,1.182),7.652,0xffc055,1.041)
   }
  }
  b.beam(p(.001,-1.118,.107),p(.001,1.118,.107),.052,0x6c4e3c,F.brass,.014)
 }
}

function bloom(q:Studio){
 const {b}=q
 const r=new RNG(14304)
 const o:V=[1328,.128,449]
 b.cyl(...o,32.14,.066,0xb6a595,F.slab,64)
 for(const radius of [11.4,16.91,23.12,29.64,30.02,30.41,31.89]){
  pipe(b,t=>arc(changeY(o,.01),radius,t*TAU),67,.08,0xd09663,F.stone,4)
 }
 for(let i=0;i<12;i++){
  const a=TAU*i/12
  const g=arc(o,25.14,a)
  if(i%3===0)continue
  const loc=arc(o,30,a)
  bench(b,g[0],.141,g[2],3.9,a-pi/2)
  planter(b,q.leaves,loc[0],.138,loc[2],a+pi/2,7.62,r,true)
  const p=arc(o,28.91,a)
  b.cyl(...p,.58,.26,0xc5bab1,F.stone,14)
  b.cyl(...changeY(p,.18),.42,.09,0x9bedff,F.illumine,14)
  q.light(p[0],1.68,p[2],9.2,i%2?lavender:0xf671a0,1.17)
 }
 b.cyl(1375.7,2.732,510.9,17.33,5.91,dark,F.darkGlass,23)
 b.cyl(1375.7,5.832,510.9,20.87,.32,0xb69f82,F.silver,29,20.4)
 b.cyl(1375.7,6.403,510.9,17.75,.852,0x537747,F.leaf,25,16.35)
}
function conservatory(q:Studio,cloud:boolean){
 const {b,sign,w}=q
 const a=cloud?52.36:82.95,depth=cloud?44.6:51.06,height=cloud?53.54:35.786
 const x=cloud?1562.3:1412,z=cloud?235:163
 const colour=cloud?0x57b1e6:0xe4ffa8
 const yaw=cloud?.465:.36
 const count=cloud?13:17
 q.place(x,0,z,yaw,()=>{
  const face=(u:number,v:number,ext=0):V=>{
   const t=pi*(u-.5)
   const k=(v-.5)*pi
   const r=cos(t)
   const fold=.205*r*cos(k)
   const tilt=cloud?.466:-.221
   const y=cos(k)*r
   const a0=sin(t)*a+height*y*tilt-ext*sin(-t)
   return [a0,4.12+(height+ext)*y*(1-.112*sin(t))+(cloud?2.81:1.86)*r,
    (depth+ext)*r*(sin(k)-fold*.746)+y*height*.102]
  }
  const pigment=(u:number,v:number)=>tone(cloud?0x3296af:0x57a2ac,.861+.269*Math.abs(sin(u*135.26+v*223.4)))
  sculpt(b,(u,v)=>face(u,v),count*4,32,pigment,F.darkGlass,true)
  for(const s of [0,1]){
   sculpt(b,(t,v)=>{
    const p=face(t,s);p[1]=lerp(-1,p[1],v);return p
   },count*3,2,0x304850,F.glass,s===0)
   pipe(b,t=>face(t,s,.173),count*3,.431,pearl,F.silver,6)
   pipe(b,t=>face(t,s,.638),count*3,.115,colour,F.led,5)
  }
  for(let j=1;j<count*3;j++){
   const t=j/(count*3),large=j%3===0
   const magnitude=large?2.756:.151
   const point=(v:number)=>face(t,v,magnitude+.74*magnitude*cos(v*pi-pi/2))
   if(large){
    const thick=(v:number)=>.227+.245*sin(v*pi)
    pipe(b,point,27,thick,pearl,F.silver,6)
    pipe(b,v=>face(t,v,.325),25,.253,alloy,F.silver,6)
    for(const v of [0,1]){
     const bottom=point(v)
     const a:V=[bottom[0],-.813,bottom[2]+(v===1?1:-1)*2]
     b.tube(a,bottom,.653,pearl,F.silver,7,.253)
     b.cyl(...a,.95,2.68,0x7d7a7a,F.stone,6)
    }
    for(let n=0;n<=10;n++){
     const v=n/10
     b.tube(point(v),face(t,v,.034),.069,alloy,F.silver,4,.069,false)
    }
    pipe(b,v=>face(t+.0022,v,.601),25,.086,colour,F.strip,5)
   }else pipe(b,point,24,.084,alloy,F.silver,4)
  }
  for(let j=1;j<20;j++)pipe(b,t=>face(t,j/20,.172),count*2,.106,alloy,F.silver,4)
  const p=face(.5,1,1.484)
  b.box(0,2.666,p[2]+1.163,27.8,5.332,3.047,0x243744,F.glass)
  b.box(0,5.389,p[2]+2.265,31.158,.242,5.987,pearl,F.silver)
  w.name(sign,cloud?'CLOUD FOREST':'FLOWER DOME',0,4.159,p[2]+2.758,19.283,1.355,pi,0xffd1a1)
  for(let i=-2;i<=2;i++)b.cyl(i*6.573,2.62,p[2]+4.243,.117,5.26,alloy,F.silver,9)
 })
}
export function gardens(m:Monuments,lift?:Lift){
 m.omit([171142595,171142597,886129429,530421063])
 m.omitIn(t=>t.x>1250&&t.x<1560&&t.z>170&&t.z<535&&grove.some(([x,z])=>Math.hypot(t.x-x,t.z-z)<4.39),true)
 if(lift)m.site(1328,449,309,q=>skywayDetail(q,lift))
 m.site(1328,449,1354,q=>{
  bloom(q)
  for(let i=0;i<12;i++)supertree(q,i)
  treetop(q)
 },'supertree-grove')
 m.site(1536,396,935,q=>{for(let i=12;i<15;i++)supertree(q,i)},'golden-garden')
 m.site(1276,188,978,q=>{for(let i=15;i<18;i++)supertree(q,i)},'silver-garden')
 m.site(1495,401,1381,q=>{
  q.place(1495,0,401,-.035,()=>{
   const rng=new RNG(3123)
   for(let i=0;i<7;i++){
    const z=-49.621+i*16.44
    q.b.box(0,3.143,z,24.219,6.382,16.434,0x345d69,F.darkGlass)
    q.b.box(0,6.429,z,30.864,.364,17.156,pearl,F.silver)
    q.b.box(0,7.233,z,28.833,1.262,17.149,0x40582f,F.leaf)
    for(let j=-1;j<2;j++)garden(q.leaves,-10.623+j*7.122,7.659,z,4.77,rng)
   }
   q.w.name(q.sign,'GARDENS  BY  THE  BAY',-12.181,4.827,0,29.32,1.669,-pi/2,0xffcc80)
  })
 })
 m.site(1412,163,1811,q=>conservatory(q,false),'flower-dome')
 m.site(1562,235,2037,q=>conservatory(q,true),'cloud-forest')
}
