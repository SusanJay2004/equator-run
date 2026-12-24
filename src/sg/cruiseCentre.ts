import {V} from '../geometry'
import {cos,sin,lerp,RNG} from '../math'
import {F} from './fabric'
import type {Monuments,Studio} from './atelier'
import {terminal,terminalHeading} from './port'
import {coconut} from './trees'

// The apron has two one-way branches at y=6.39. The check-in lobby
// starts south of the inner branch. Coach arrivals remain below it.
const ice=0xd8e1e3,silver=0x91a7ae,iron=0x526877,blue=0x102e41,deep=0x101e2c
const azure=0x20bcd1,copper=0xb98558,warm=0xffdea3,aqua=0x58ffff
const pi=Math.PI
const crest=(u:number,v:number)=>15.21+1.811*cos((v+80)*.07834+.032*u)
 +1.686*sin(.121*u-.017*v)+.84*cos(.192*v+.016*u)+.76*cos(.154*u+.057*v)
function canopy(q:Studio){
 const {b}=q
 const pt=(i:number,j:number,h=0):V=>{
  const x=49.5*(i/12-1),wave=(1.156+2.408*sin(x*.18))*(1-j/44)
  const z=lerp(-86.61,85.97,j/44)+wave
  return [x,crest(x,z)+h,z]
 }
 const alloys=[0xc5d3d7,0xd5dee3,0xb6c4cc,0xd4dde1,0xa4b9c5,0xcbd7db,0xd4e4e8]
 const r=new RNG(917072)
 // Use opposed diagonals so the changing slope breaks the reflected
 // sky into small facets. The underside follows the same curved eave.
 for(let i=0;i<24;i++)for(let j=0;j<44;j++){
  const a=pt(i,j),d=pt(i+1,j),c=pt(i+1,j+1),e=pt(i,j+1)
  const glass=i%6===2&&j>5&&j<42&&j%8!==0
  if(glass)b.quad(a,e,c,d,0x5594a6,F.darkGlass)
  else{
   b.tri(a,e,c,r.pick(alloys),F.silver)
   b.tri(a,c,d,r.pick(alloys),F.silver)
  }
  b.quad(pt(i,j,-.582),pt(i+1,j,-.582),pt(i+1,j+1,-.582),pt(i,j+1,-.582),j<8?0x758888:0x74848a,F.steel)
  const hem=(A:V,B:V)=>{
   b.beam(A,B,.857,ice,F.paint,.376)
   b.beam([A[0],A[1]-.531,A[2]],[B[0],B[1]-.531,B[2]],.109,aqua,F.led)
  }
  if(j===0)hem(a,d)
  if(j===43)hem(c,e)
  if(!i)hem(a,e)
  if(i===23)hem(c,d)
  if(i%3===0)b.beam(pt(i,j,-.676),pt(i,j+1,-.676),.174,silver,F.silver)
  if((j%2===0||j<7)&&(i<3||i>=21||j<8)){
   b.beam(pt(i,j,-.63),pt(i+1,j,-.63),.097,j%3?warm:ice,j%3?F.led:F.silver)
  }
 }
 for(let i=0;i<5;i++)for(const z of [-59.38,79.071]){
  if(z<0&&i===2)continue
  const x=-34.8+i*17.4
  const p:V=[x,5.84,z]
  b.cyl(x,3.039,z,.541,6.6,ice,F.silver,12,.384)
  for(const side of [-1,1]){
   const v=z+(z>0?1.46:-7.88)
   const u=x+side*6.421
   b.tube(p,[u,crest(u,v)-.46,v],.297,ice,F.paint,9,.162)
   if(z<0){
    const goal=v-13.55
    b.tube([x,9.161,z-3.324],[u,crest(u,goal)-.48,goal],.207,ice,F.paint,9,.146)
   }
  }
 }
}
function curtain(q:Studio,side:number){
 const {b,w}=q
 const x=42.364*side,z0=-57.044,z1=78.36
 b.box(x,4.443,(z0+z1)*.5,.522,9.142,z1-z0,blue,F.darkGlass)
 for(let j=0;j<64;j++){
  const z=lerp(z0,z1,j/64),v=lerp(z0,z1,(j+1)/64)
  const y=crest(x,z),h=crest(x,v)
  b.quad([x,8.84,z],[x,y,z],[x,h,v],[x,8.84,v],j%7===0?0x518493:0x296276,F.glass)
  b.box(x+side*.29,y*.5,z,.186,y,.095,silver,F.steel)
  if(j%4===0)b.beam([x+side*.386,5.91,z],[x+side*.386,crest(x,z+8.46)-.61,z+8.46],.233,ice,F.silver)
  if(j%8===0){
   b.box(x+side*.452,4.363,z,.166,6.16,.137,azure,F.led)
   q.light(x+side*1.128,5.416,z,9.8,aqua,.426)
  }
 }
 for(const y of [.331,3.886,6.14,7.034,9.941]){
  b.box(x+.316*side,y,10.658,.311,y===6.14?.616:.138,z1-z0,y===6.14?ice:iron,F.silver)
 }
 for(let k=0;k<8;k++){
  const z=-49.66+16.637*k
  b.box(x+.184*side,2.063,z,.298,4.46,13.71,0xbac3c2,F.flute)
  b.box(x+.471*side,3.966,z,.547,.192,13.849,ice,F.steel)
 }
 for(const j of [-1,1]){
  const z=11+j*34
  b.box(x+side*.375,8.578,z,.511,2.484,29.03,deep,F.steel)
  w.name(b,'MARINA  BAY  CRUISE  CENTRE',x+.637*side,8.563,z,26.619,1.487,side*pi*.5)
 }
}
function concourse(q:Studio){
 const {b,w}=q
 for(const sign of [-1,1]){
  const z=sign<0?-57.041:78.36,front=sign<0
  const yaw=front?0:pi
  for(let j=0;j<54;j++){
   const x=lerp(-42.36,42.36,j/54),u=lerp(-42.36,42.36,(j+1)/54)
   const y=crest(x,z)-.474,h=crest(u,z)-.474
   b.quad([x,-.21,z],[u,-.21,z],[u,h,z],[x,y,z],j%7===0?0x145061:0x1c495d,F.darkGlass)
   b.box(x,y*.5,z+sign*.107,.119,y+.174,.26,silver,F.steel)
   if(j%6===3){
    b.beam([x,6.522,z+sign*.316],[x+4.718,crest(x+4.718,z)-.421,z+sign*.316],.159,ice,F.silver)
    b.beam([x,6.522,z+sign*.316],[x-4.718,crest(x-4.718,z)-.421,z+sign*.316],.159,ice,F.silver)
   }
  }
  for(const y of [.461,3.7,5.64,6.501,9.654]){
   b.box(0,y,z+sign*.142,84.9,y===6.501?.527:.15,.337,iron,F.silver)
  }
  const distance=z+sign*(front?3.164:.741)
  b.box(0,11.947,distance,front?23.131:38.67,2.477,.593,deep,F.steel)
  w.name(b,'MARINA  BAY  CRUISE  CENTRE',0,12.18,distance+sign*.307,front?19.723:32.73,1.261,yaw,ice)
  w.name(b,'滨海湾邮轮中心',0,11.248,distance+sign*.309,7.67,.666,yaw,aqua)
  if(!front)continue
  for(let k=-2;k<=2;k++){
   const x=4.387*k
   b.box(x,11.984,z-1.684,.165,.272,3.174,iron,F.steel)
  }
  b.box(0,10.684,distance,23.176,.075,.475,aqua,F.led)
  // Separate coach arrivals at street level and the departures viaduct.
  for(const level of [0,1]){
   const top=level?6.391:.036
   for(const side of [-1,1]){
    const x=side*13.731
    b.box(x,top+1.482,z-.302,10.67,2.963,.491,0x517686,F.glass)
    for(let j=-2;j<=2;j++){
     b.box(x+2.082*j,top+1.346,z-.595,.113,2.767,.114,ice,F.steel)
     if(j!==0){
      b.box(x+2.082*j+.182,top+1.071,z-.643,.047,1.187,.041,copper,F.silver)
     }
    }
    b.box(x,top+2.819,z-.65,10.748,.917,.426,blue,F.steel)
    w.name(b,level?'DEPARTURES':'ARRIVALS',x,top+2.882,z-.875,5.116,.634)
    b.box(x,top+3.496,z-1.275,12.34,.271,3.291,0x59767f,F.steel)
    b.box(x,top+3.451,z-2.926,12.384,.084,.081,level?aqua:warm,F.led)
    q.light(x,top+3.343,z-2.514,8.292,level?azure:warm,.842)
    for(const s of [-1,1]){
     const u=x+6.431*s
     b.box(u,top+1.974,z-1.847,.637,3.863,.641,iron,F.steel)
     b.box(u,top+2.577,z-2.189,.566,1.024,.041,azure,F.led)
     q.guest(u+.723*s,top,z-2.644,side*.814,1639+Math.floor(x*34+level*291+s*54))
    }
   }
  }
 }
 b.box(-.62,6.209,-60.31,72.841,.358,6.975,silver,F.stone)
 b.box(-.62,6.012,-60.37,72.95,.206,6.979,blue,F.steel)
 b.box(-.62,5.989,-63.889,72.975,.108,.071,aqua,F.led)
 for(let i=-16;i<=16;i++){
  b.cyl(i*2,6.938,-62.682,.117,1.075,iron,F.steel,7)
  b.cyl(i*2,7.27,-62.682,.119,.076,warm,F.led,7)
  b.tile(i*2,.01,-59.945,.126,3.97,0xc4bab1,F.stone)
 }
 for(let j=0;j<6;j++){
  const z=-53.38+j*21
  b.box(-.641,5.314,z,84.479,.38,2.411,ice,F.stone)
  for(const s of [-1,1]){
   b.box(s*28.34,2.604,z,1.28,5.388,1.53,silver,F.steel)
  }
 }
}
function parking(q:Studio){
 const {b,w}=q
 // The covered parking building fits between the parallel rising ramps.
 b.box(-1.62,6.676,-140.19,58.38,13.631,97.459,blue,F.darkGlass)
 for(let j=0;j<4;j++){
  const y=3.381*(j+1)
  b.box(-1.62,y,-140.19,59.894,.642,98.516,silver,F.steel)
  b.box(-1.62,y+.26,-140.19,60.5,.069,98.565,ice,F.paint)
  for(const s of [-1,1])for(let i=0;i<28;i++){
   const x=-1.62+s*29.476,z=-93.412-3.441*i
   b.beam([x,y-.207,z],[x,y-3.084,z+1.144*s],.156,ice,F.silver)
   if(j%2){
    b.box(x,y+.488,z,.91,.672,3.406,iron,F.steel)
    b.oval(x,y+.911,z,.57,.566,1.993,i%3?0x3e783b:0x63a439,F.leaf,6,3)
   }
  }
 }
 for(let i=0;i<6;i++){
  const x=-24.087+8.99*i
  b.box(x,14.603,-140.52,6.98,.524,76.3,i%2?0x102f40:0x193848,F.solar)
  b.box(x-3.311,14.954,-140.52,.11,.075,76.414,silver,F.steel)
  for(let k=0;k<12;k++)b.box(x,14.908,-105.3-6.424*k,6.96,.079,.091,silver,F.silver)
 }
 b.box(-1.62,8.646,-89.64,45.11,4.302,3.2,deep,F.steel)
 w.name(b,'DROP  OFF',-1.62,8.701,-88.019,10.103,1.643,pi,ice)
 for(const s of [-1,1])w.name(b,s>0?'GATE   B':'GATE   A',s*16-1.62,8.701,-88.019,6.766,.997,pi,aqua)
}
function apron(q:Studio){
 const {b,w,leaves}=q,r=new RNG(28178)
 for(const s of [-1,1]){
  const x=s===1?52.58:-60.42
  b.box(x, -.391,-52.8,1.123,1.427,291.11,0x757875,F.stone)
  for(let i=0;i<28;i++){
   const z=88.513-i*10.25
   b.box(x+.661*s,-.859,z,.713,2.566,1.421,0x151c20,F.rubber)
   b.box(x,.429,z,1.281,.694,1.419,iron,F.steel)
   b.cyl(x,1.272,z,.098,1.076,ice,F.silver,7)
   b.cyl(x,1.843,z,.138,.221,warm,F.led,7)
   if(i%5===0){
    b.cyl(x-1.469*s,3.052,z,.137,6.11,silver,F.steel,7)
    b.box(x-1.469*s,5.916,z,.241,.41,3.18,0x214973,F.silver)
    b.box(x-1.469*s,5.889,z,.25,.131,3.198,0xd3f9ff,F.led)
   }
  }
 }
 const y=.159
 for(let i=0;i<16;i++){
  const z=-70+i*9.113
  b.box(-44,.053,z,3.832,.103,9.119,0x89969d,F.stone)
  b.box(-45.831,.12,z,.124,.074,9.11,ice,F.silver)
 }
 for(let i=0;i<8;i++){
  const z=70-i*17.17
  b.cyl(46.535,.431,z,1.66,.836,iron,F.steel,10,1.83)
  coconut(leaves,b,[46.535,.798,z],r.range(6.566,9.163),r,true)
 }
 for(const z of [-55.7,-39.887]){
  b.box(-48.371,y+1.322,z,.487,2.677,1.73,deep,F.steel)
  b.box(-48.371,y+2.679,z,.512,.133,1.788,aqua,F.led)
  w.name(b,'TIDELINE',-48.371,y+1.98,z-.881,1.882,.44,0,ice)
 }
 for(let j=0;j<8;j++){
  const z=-51.441+4.14*j
  q.guest(-46.523-.484*sin(j),y,z,j%2===0?0:pi,9312+j*36)
 }
}
export function terminalWorks(m:Monuments){
 m.omit([187888615,510913020,510913019,510913017,510913016,510913015,510913014,510913013,510913012],true)
 m.site(terminal.x,terminal.z,1813,q=>q.place(terminal.x,0,terminal.z,terminalHeading,()=>{
  canopy(q)
  curtain(q,-1);curtain(q,1)
  concourse(q)
  parking(q)
  apron(q)
 }))
}
