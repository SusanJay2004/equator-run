import {type Batch,type V} from '../geometry'
import {cos,lerp,RNG,sin,TAU} from '../math'
import type {Monuments,Studio} from './atelier'
import {cape,fieldPoint} from './cape'
import {F} from './fabric'
import {pipe} from './loft'
import {apron} from './apron'

// Cape Air Base, an original island station in the 2070 setting. The
// lower edge of every earthwork samples the terrain along its full length.
const chalk=0xe1e2d6,red=0xcd4b31,amber=0xe9b342,ink=0x142631,blue=0x577d8b
const steel=0x708481,concrete=0x999e96,asphalt=0x41494c,night=0x1d3338
const moss=0x526b5c,mint=0x96a993,khaki=0x9a945f,ice=0xa2f4ff
const stripe=(b:Batch,x:number,z:number,w:number,d:number,c=chalk,a=0,h=.022)=>b.tile(x,h,z,w,d,c,F.paint,a)
function ring(b:Batch,x:number,z:number,r:number,w:number,c:number,h=.032){
 const pt=(a:number,d:number):V=>[x+d*cos(a),h,z+d*sin(a)]
 const divisions=r<2?18:62
 for(let j=0;j<divisions;j++){
  const a=j*TAU/divisions,t=(j+1)*TAU/divisions
  b.quad(pt(a,r),pt(t,r),pt(t,r+w),pt(a,r+w),c,F.paint,undefined,[0,1,0])
 }
}
function number(b:Batch,value:number,w:number,h:number,c:number){
 const segments=[[0,0,1,0],[1,0,1,.5],[1,.5,1,1],[1,1,0,1],[0,1,0,.5],[0,.5,0,0],[0,.5,1,.5]]
 const code=[63,6,91,79,102,109,125,7,127,111]
 for(const [k,d] of [Math.floor(value/10),value%10].entries()){
  for(let j=0;j<7;j++){
   if(!(code[d]&(1<<j)))continue
   const [l,t,r,u]=segments[j],off=(k-.5)*w*1.66
   b.beam([off+w*(l-.5),0,h*(t-.5)],[off+w*(r-.5),0,h*(u-.5)],w*.204,c,F.paint,.016)
  }
 }
}
function grounds(q:Studio){
 const {b}=q
 const margin=(ax:number,az:number,bx:number,bz:number,dx:number,dz:number)=>{
  const n=Math.ceil(Math.hypot(ax-bx,az-bz)/12)
  const p=(i:number,top:boolean):V=>{
   const x=lerp(ax,bx,i/n)+(top?0:dx),z=lerp(az,bz,i/n)+(top?0:dz)
   const u=fieldPoint(x,z)
   return [x,top?-.12:q.a.height.y(u.x,u.z)-cape.y-.39,z]
  }
  for(let i=0;i<n;i++){
   b.quad(p(i,true),p(i+1,true),p(i+1,false),p(i,false),0x61734d,F.lawn)
  }
 }
 // Split the long surface for frustum and collision bounds.
 for(let i=-17;i<17;i++){
  const z=(i+.5)*31
  b.box(0,-.252,z,56,.504,31,0x777e73,F.stone)
  b.tile(0,.011,z,37,31,asphalt,F.runway)
 }
 b.box(96,-.271,0,138,.54,456,concrete,F.apron)
 margin(-28,527,-28,-527,-21,0)
 margin(28,-527,28,-228,19,0);margin(28,228,28,527,19,0)
 margin(-28,-527,28,-527,0,-21);margin(28,527,-28,527,0,21)
 margin(28,-228,165,-228,0,-17);margin(165,228,28,228,0,17)
 margin(165,-228,165,13,14,0);margin(165,27,165,228,14,0)
 // A two-lane entrance, joining the road at its actual elevation.
 const edge=(x:number,z:number)=>{
  const p=fieldPoint(x,z)
  return Math.max(.005,q.a.height.y(p.x,p.z)+.13-cape.y)
 }
 for(let x=165;x<293;x+=4){
  const w=(u:number)=>6.9+Math.max(0,u-274)*.214
  const next=x+4
  const pt=(u:number,v:number,drop=0):V=>[u,edge(u,v)-drop,v]
  const patch=(a:number,l:number,h:number,d:number,c:number,y=0)=>{
   b.quad(pt(x,a,y),pt(x,h,y),pt(next,d,y),pt(next,l,y),c,F.stone,undefined,[0,1,0])
  }
  patch(20-w(x),20-w(next),20+w(x),20+w(next),0x606862)
  if(x<285)patch(19.942,19.942,20.058,20.058,amber,-.017)
  for(const s of [-1,1]){
   const a=20+w(x)*s,d=20+w(next)*s
   patch(a-s*.32,d-s*.32,a-s*.118,d-s*.118,chalk,-.016)
   b.quad(pt(x,a),pt(next,d),pt(next,d,4),pt(x,a,4),concrete,F.slab)
   if(x<281&&x%8===5){
    b.box(x,edge(x,a)+.13,a,.71,.253,.243,slate,F.steel)
    b.box(x,edge(x,a)+.269,a,.46,.042,.187,ice,F.led)
   }
  }
 }
}
const slate=0x374649
function landings(q:Studio,far:boolean){
 const {b}=q
 for(const s of [-1,1]){
  stripe(b,17.6*s,0,.32,1046)
  b.place(0,.043,473*s,s===1?0:Math.PI,()=>number(b,s===1?24:6,4.32,13.47,chalk))
  for(let k=0;k<6;k++)for(const side of [-1,1])
   stripe(b,side*(1.573+k*2.73),503*s,1.68,25)
  for(const u of [-1,1]){
   stripe(b,u*8.53,339*s,4.9,30)
   for(let j=0;j<3;j++)stripe(b,u*(9.2+j*1.97),412*s,1.01,17.4)
  }
  if(far)continue
  for(let i=-17;i<=17;i++){
   const z=i*30
   b.cyl(s*19.66,.063,z,.202,.134,night,F.steel,10)
   b.oval(s*19.66,.168,z,.14,.085,.14,Math.abs(i)>12?0xffba51:0xe2fbff,F.led,8,5)
   if(i%3===0)q.light(s*19.66,.31,z,.163,Math.abs(i)>12?0xffbd69:ice,.65)
  }
  for(let i=-5;i<=5;i++){
   b.cyl(i*3,.058,522*s,.131,.114,night,F.steel,8)
   b.box(i*3,.146,522*s,.202,.078,.133,s===1?0x65fdae:0xff5f32,F.led)
  }
 }
 for(let i=-10;i<=10;i++)stripe(b,0,i*43,.51,23)
 // Tyre rubber near the two touchdown zones.
 if(!far){
  const r=new RNG(1274)
  for(let j=0;j<93;j++){
   const x=(j%2?-1:1)*(1.1+r.next()*3.63),len=5+r.next()*41
   stripe(b,x,(j%3===0?-1:1)*(263+r.next()*108),.06+r.next()*.189,len,j%2?0x323c3f:0x3b4346,r.next()*.021-.01,.016)
  }
 }
 for(const a of [-1,1])for(const x of [43,139])stripe(b,x,a*116,.16,173,amber)
 for(const z of [-207,-96,70,207])stripe(b,81,z,106,.179,amber)
 for(const d of [-1,1]){
  const p=(i:number,u:number):V=>[28+u*cos(i*pi/38),.029,d*(187+u*sin(i*pi/38))]
  for(let i=0;i<38;i++)b.quad(p(i,20),p(i,20.18),p(i+1,20.18),p(i+1,20),amber,F.paint,undefined,[0,1,0])
 }
 stripe(b,81,20,167,.17,amber)
 for(const z of [14,26])stripe(b,99,z,132,.193,chalk)
 for(const x of [72,93,113])for(let k=0;k<8;k++)stripe(b,x,14.9+k*1.43,2.84,.617)
 b.cyl(77,.009,-147,17.54,.025,0x466062,F.stone,62)
 ring(b,77,-147,14.21,.524,amber)
 stripe(b,77,-147,6.9,1.23,chalk,0,.039)
 for(const s of [-1,1]){
  stripe(b,77+s*3.176,-147,1.31,10.27,chalk,0,.039)
  for(const t of [-1,1])b.cyl(77+s*13,.086,-147+t*13,.16,.143,0x6cfff1,F.led,10)
 }
}
const pi=Math.PI

function hangar(q:Studio,z:number,id:number,open:boolean,far:boolean){
 const {b}=q
 q.place(130,0,z,0,()=>{
  const roof=(x:number,t:number,d=0):V=>[x,8.21+(7.31+d)*sin(t*pi),-(24.6+d)*cos(t*pi)]
  // Parallel ribs and trapezoid gussets continue through the open bay.
  const n=far?10:28
  for(let j=0;j<n;j++){
   const u=j/n,v=(j+1)/n
   b.quad(roof(-28,u),roof(-28,v),roof(29,v),roof(29,u),j%7===2?mint:moss,F.flute)
   for(const s of [-1,1]){
    const x=s*27.42,a=roof(x,u),c=roof(x,v)
    b.quad([x,8.13,a[2]],a,c,[x,8.13,c[2]],moss,F.industrial,undefined,[s,0,0])
   }
  }
  for(const s of [-1,1]){
   b.box(0,4.13,24.41*s,55.46,8.26,.46,moss,F.flute)
   b.box(0,2,24.61*s,55.56,4,.45,slate,F.slab)
   b.box(0,6.13,24.65*s,55.65,2.42,.267,blue,F.darkGlass)
   b.box(-27.42,4.165,21.69*s,.63,8.33,5.44,night,F.flute)
   b.box(-27.82,4.03,19.14*s,.231,8.08,.346,amber,F.paint)
   b.box(-27.75,4.585,23.91*s,.267,9.19,.432,chalk,F.steel)
   b.box(-27.832,4.33,21.627*s,.19,8.26,.32,slate,F.steel)
  }
  b.box(27.38,4.126,0,.442,8.31,48.78,moss,F.industrial)
  if(!open)b.box(-27.292,4.101,0,.278,8.14,38.29,0x657769,F.shutter)
  else{
   b.tile(-.36,.013,0,55.73,48.02,0x657370,F.stone)
   for(const s of [-1,1]){
    b.box(-27.96,4.165,s*18.14,.823,8.26,1.762,slate,F.industrial)
    stripe(b,0,s*13.41,49,.17,amber)
   }
   stripe(b,0,0,56,.15,amber)
   b.box(27.13,5.571,0,.212,.71,47.99,amber,F.paint)
  }
  b.box(-28.018,8.197,0,.49,.632,48.923,night,F.steel)
  b.box(-27.772,11.179,0,.373,4.573,24.125,ink,F.paint)
  q.w.name(b,'EQUATOR',-28.03,11.192,4.456,12.31,2.06,-pi/2)
  b.place(-28.05,11.2,-7.51,0,()=>{
   const segments=[[0,1,1,1],[1,1,1,0],[1,0,1,-1],[0,-1,1,-1],[0,0,0,-1],[0,1,0,0],[0,0,1,0]]
   for(const [side,c] of [[0,63],[1,[6,91,79][id-1]]]){
    for(let i=0;i<7;i++)if(c&(1<<i)){
     const [a,t,d,u]=segments[i]
     const p=(v:number,h:number):V=>[0,1.47*h,1.31*(v-.5)+(side-.5)*2.44]
     b.beam(p(a,t),p(d,u),.27,amber,F.paint,.193)
    }
   }
  })
  if(far)return
  for(let x=-27.8;x<29.1;x+=4.71){
   pipe(b,t=>roof(x,t,.114),24,.177,steel,F.steel,6)
   for(const s of [-1,1]){
    b.box(x,4.09,s*24.943,.196,8.292,.386,steel,F.steel)
    b.beam([x,6.4,s*24],[x,9.83,s*19.5],.22,night,F.steel)
    b.box(x,8.97,s*13.43,.18,.119,5.24,ice,F.led)
   }
   b.beam([x,9.19,-23.19],[x,9.19,23.19],.224,steel,F.steel)
  }
  for(let j=-3;j<=3;j++){
   b.box(-28.47,8.63,j*5.84,.563,.229,1.511,slate,F.steel)
   b.box(-28.53,8.5,j*5.84,.49,.051,1.371,0xffe7be,F.led)
   if(j%2===0)q.light(-28.5,8.31,j*5.84,.32,0xffebd4,.87)
  }
  for(let j=0;j<8;j++){
   const x=-19+5.18*j
   b.box(x,1.22,-20.75,3.71,2.44,3.16,j%3===0?khaki:slate,F.flute)
   for(const s of [-1,1]){
    b.box(x+s*1.28,1.22,-19.12,.179,2.42,.092,amber,F.steel)
    b.box(x,2.433,-20.75+s*1.536,3.891,.132,.152,slate,F.silver)
   }
  }
 })
}

// The vertical stair lights and cool window ribbon remain legible from
// the circuit. The foreground pass adds reveals, mullions and chases.
function lantern(q:Studio,far:boolean){
 const {b}=q
 const tint=[0x7da1a7,0x50788b,0xb4ced2,0x86b0b7,0xa9bbbd,0x597683]
 for(let j=0;j<10;j++){
  const a=TAU*j/10,d=a+TAU/10
  const point=(u:number,y:number,lift=.043):V=>{
   const r=6.421+1.708*(y-27.0415)/3.963+lift
   return [r*lerp(cos(a),cos(d),u),y,r*lerp(sin(a),sin(d),u)]
  }
  const face=(u:number,v:number,h:number,t:number,c:number,k:number,lift=.043)=>{
   b.quad(point(v,h,lift),point(u,h,lift),point(u,t,lift),point(v,t,lift),c,k,undefined,
    [.921*cos((a+d)/2),-.376,.921*sin((a+d)/2)])
  }
  for(let i=0;i<4;i++){
   const l=i*.25+.019,r=l+.217
   const ink=tint[(j*5+i+(i===1?3:0))%tint.length]
   face(l,r,28.735,30.218,ink,F.skyline,.067)
   face(l,r,30.245,30.389,i===0&&j%3===0?0x799ca3:0xdaeee8,F.led,.085)
   face(l,r,27.487,28.572,0x263f55,F.darkGlass,.088)
   if(far)continue
   face(l,r,28.719,28.947,0x456978,F.skyline,.091)
   if((j+2*i)%3===0)face(l+.049,r-.02,28.942,29.137,0x203847,F.steel,.109)
   if((j+i)%4===1)face(l+.052,r-.068,29.121,29.194,0xffbc56,F.led,.127)
   b.beam(point(i*.25,27.276,.114),point(i*.25,30.617,.114),.095,steel,F.silver)
  }
  face(0,1,28.56,28.719,steel,F.steel,.113)
  face(0,1,30.413,30.608,night,F.steel,.11)
  const mid=.5*(a+d)
  if(j%2===0)b.oval(8.87*cos(a),31.622,8.87*sin(a),.138,.145,.138,0xff4728,F.beacon,8,4)
  if(far)continue
  const p=(r:number,y:number):V=>[r*cos(mid),y,r*sin(mid)]
  b.beam(p(4.032,22.88),p(7.419,25.552),.411,chalk,F.ceramic)
  b.beam(p(6.724,27.377),p(8.498,30.667),.22,chalk,F.ceramic)
  b.beam(p(7.097,26.118),p(8.009,26.118),.216,amber,F.steel)
  b.tube(p(8.163,31.432),p(8.163,32.433),.046,steel,F.steel,6)
  for(const y of [32.023,32.42])b.tube(p(8.163,y),[8.163*cos(mid+TAU/10),y,8.163*sin(mid+TAU/10)],.034,steel,F.silver,6)
 }
 b.cyl(0,30.945,0,8.962,.139,0xf9e3bf,F.led,10)
 b.cyl(0,25.75,0,8.11,.237,0xadc6cc,F.skyline,10)
 b.cyl(0,27.097,0,8.123,.18,0xffe1a6,F.led,10)
 for(let side=0;side<4;side++)b.place(0,0,0,side*TAU/4,()=>{
  for(const d of [-1,1]){
   b.box(.584*d,14.583,4.315,.154,17.112,.427,chalk,F.ceramic)
   b.box(.443*d,14.583,4.436,.067,17.126,.108,amber,F.silver)
  }
  b.box(0,14.583,4.193,1.07,17.103,.424,night,F.steel)
  for(let level=0;level<12;level++){
   const y=7.071+1.384*level
   b.box(0,y,4.427,.774,1.064,.037,level%3===0?0x92c3cf:0x547881,F.skyline)
   b.box(0,y+.494,4.431,.758,.117,.05,level%4===1?0xfad69c:0xb7f0f3,F.led)
   if(!far)b.box(0,y-.568,4.518,1.173,.074,.418,steel,F.silver)
  }
  b.box(0,6.438,5.366,1.985,.523,.819,slate,F.steel)
  b.box(0,6.711,5.326,1.76,.071,.581,0xffedc6,F.led)
  if(far)return
  for(const d of [-1,1]){
   b.tube([d*.579,6.317,5.389],[d*.579,6.352,4.49],.041,steel,F.steel,6)
   b.box(.645*d,23.517,4.583,.27,.596,.176,ink,F.steel)
   b.box(.645*d,23.438,4.716,.224,.113,.173,0xffce91,F.bulb)
  }
 })
}

function tower(q:Studio,far:boolean){
 const {b}=q
 q.place(70,0,-44,0,()=>{
  b.box(1,2.894,0,22,5.788,25,0xaeb6a8,F.slab)
  b.box(.8,4.636,0,22.413,1.352,25.42,blue,F.darkGlass)
  b.box(1,5.949,0,24.56,.471,27.32,slate,F.steel)
  b.box(-9.414,1.429,-6.13,1.31,2.858,4.122,ink,F.darkGlass)
  b.box(-10.87,3.05,-6.13,3.398,.29,6.113,amber,F.steel)
  b.cyl(0,14,0,4.698,19,concrete,F.flute,8,3.48)
  for(const s of [-1,1]){
   b.box(3.181*s,14.906,0,1.54,18.548,3.447,moss,F.steel)
   b.box(3.982*s,15.4,0,.246,18.881,.634,amber,F.paint)
  }
  b.cyl(0,24.348,0,4.491,2.942,slate,F.steel,10,7.984)
  b.cyl(0,26.406,0,7.962,1.589,steel,F.flute,10)
  b.cyl(0,29.023,0,6.421,3.963,0x496a73,F.darkGlass,10,8.129)
  b.cyl(0,30.969,0,8.932,.839,slate,F.steel,10)
  b.cyl(0,31.361,0,8.752,.163,0xf7dab4,F.led,10)
  b.cyl(0,32.324,0,4.061,1.944,chalk,F.flute,12)
  // Overlapping fibreglass gores keep the warm dome from reading as
  // a flat lamp at night. Dim the crown between the uplights.
  const dome=(az:number,el:number,lift=0):V=>[
   (3.691+lift)*cos(az)*cos(el),33.763+(3.636+lift)*sin(el),(3.691+lift)*sin(az)*cos(el)]
  const segments=far?16:28
  for(let j=0;j<segments;j++){
   const a=TAU*j/segments,d=a+TAU/segments
   for(let k=0;k<10;k++){
    const el=-.19+k*.171,el1=el+.171
    const colour=[0xc68444,0xf5c88d,0xf5d8af,0xffe1c1,0xf4d7bd,0xe6c6a3,0xd6b894,0xd3b18d,0xc5a37e,0xaf9177][k]
    b.quad(dome(a,el),dome(a,el1),dome(d,el1),dome(d,el),colour,F.skyline)
   }
   if(far)continue
   const seam=(u:number)=>dome(a+.122*sin(1.59*u),-.149+1.657*u,.017)
   pipe(b,seam,10,.027,0x91684a,F.skyline,5)
  }
  b.cyl(0,37.38,0,.269,.114,slate,F.steel,14,.165)
  b.cyl(0,37.511,0,.106,.174,0xe9341c,F.beacon,11)
  lantern(q,far)
  b.cyl(3.819,35.876,2.822,.132,9.943,red,F.steel,8,.067)
  b.oval(3.819,41,2.822,.209,.176,.209,0xff3322,F.beacon,8,6)
  if(far)return
  for(let j=0;j<10;j++){
   const a=j*TAU/10
   b.beam([6.34*cos(a),27,6.34*sin(a)],[8.173*cos(a),30.751,8.173*sin(a)],.293,night,F.steel)
   b.box(3.819,32.6+j*.756,2.822,.272,.293,.272,chalk,F.paint)
   const c=(j+1)*TAU/10
   for(const y of [27.712,28.19]){
    b.tube([7.71*cos(a),y,7.71*sin(a)],[7.71*cos(c),y,7.71*sin(c)],.055,steel,F.silver,6)
   }
   b.cyl(7.71*cos(a),27.71,7.71*sin(a),.063,1.148,night,F.steel,7)
  }
  for(const s of [-1,1])for(let k=-5;k<=5;k++)b.box(1+s*11.26,4.711,k*2.28,.232,1.879,.174,night,F.steel)
  b.cyl(-3.736,32.87,-3.71,.044,3.591,silver,F.steel,8)
  for(let j=0;j<9;j++){
   const yaw=j*.146+.133
   b.beam([-3.73,32.14+j*.249,-3.71],[-3.737+cos(yaw)*.7,32.14+j*.249,-3.71+sin(yaw)*.7],.032,steel,F.steel)
  }
  q.light(-10.699,2.747,-6.13,.19,0xffffcc,.96)
  q.light(3.819,41.21,2.822,.16,0xff7856,.67)
 })
}
const silver=0xb5c0bd

function operations(q:Studio,far:boolean){
 const {b}=q
 // The gate leaves both through lanes, including their shoulders, open.
 for(const z of [9.12,30.88]){
  b.box(151,1.702,z,8.42,3.404,5.51,moss,F.flute)
  b.box(151,2.153,z,8.621,1.371,5.791,blue,F.darkGlass)
  b.box(151,3.527,z,10.23,.26,7.77,slate,F.steel)
  b.box(151,3.405,z,10.05,.092,7.71,ice,F.led)
  for(const u of [-1,1]){
   b.box(155.31,2.22,z+u*2.63,.21,1.776,.146,steel,F.steel)
   b.box(149,3.966,z+u*2.11,2.67,.945,1.28,steel,F.industrial)
  }
 }
 b.box(156,7.604,20,1.392,2.493,28.69,ink,F.flute)
 b.box(156,8.762,20,1.479,.197,28.939,amber,F.paint)
 for(const s of [-1,1]){
  const z=20+s*11.91
  b.box(156,4.211,z,.796,8.422,.827,slate,F.steel)
  b.box(156,3.716,z-s*.417,.492,7.432,.107,amber,F.paint)
  q.w.name(b,'STRAITS  RESCUE',156+s*.742,7.582,20,14.741,1.296,s*pi/2)
  for(const end of [-1,1])b.box(156+s*.731,7.582,20+end*10.2,.104,1.239,.89,red,F.paint)
  b.box(158,1.49,20+s*133,1,2.98,181,steel,F.industrial)
  for(const offset of [54,126,204]){
   const d=20+s*offset
   if(d>221)continue
   b.cyl(157,5,d,.139,10,slate,F.steel,9,.091)
   b.box(155.583,10.113,d,3.118,.223,.282,steel,F.silver)
   b.box(154.23,9.954,d,.941,.12,.557,0xffefc6,F.led)
   q.light(154.23,9.7,d,.224,0xffdba8,.88)
  }
 }
 // Painted rescue chevrons and a rooftop receiver above the operations bay.
 b.box(126,2.699,-164,38,5.398,54,moss,F.flute)
 b.box(126,4.459,-164,38.48,1.569,54.392,blue,F.darkGlass)
 b.box(126,5.68,-164,40.57,.556,56,concrete,F.stone)
 b.box(126,6.021,-164,39.1,.29,55,slate,F.steel)
 for(let i=0;i<7;i++){
  b.box(126,6.277,-185.6+i*7.172,32,.32,5.85,0x294361,F.solar)
 }
 for(let j=0;j<4;j++){
  const z=-183+12.74*j
  b.box(106.779,2.224,z,.467,4.448,10.16,night,F.shutter)
  for(const s of [-1,1])b.box(106.611,2.119,z+s*5.298,.618,4.238,.32,amber,F.paint)
 }
 if(far)return
 for(let j=0;j<9;j++){
  for(const z of [-106,159]){
   const x=36+j*13.3
   b.box(x,.092,z,.184,.18,.186,steel,F.steel)
   b.oval(x,.212,z,.113,.083,.11,0x58ceff,F.led,8,4)
  }
 }
 for(let j=0;j<8;j++){
  const x=103.88+j*4.421
  stripe(b,x,-18,.155,8.281)
  b.box(x+1.944,.124,-22.71,3,.248,.293,j%2===0?amber:slate,F.rubber)
 }
 // Barracks and a courtyard.
 for(const z of [-111,204]){
  b.box(131,4.92,z,44,9.84,23,0x959f88,F.stone)
  b.box(131,9.911,z,46,.313,25,slate,F.steel)
  for(const s of [-1,1])for(let j=0;j<10;j++){
   const x=112+j*4.21
   for(const y of [2.17,5.34,8.51]){
    b.box(x,y,z+s*11.511,3.417,1.367,.19,blue,F.darkGlass)
    b.box(x,y+.77,z+s*11.824,3.782,.144,.929,steel,F.steel)
    b.box(x+.53,y,z+s*11.642,.098,1.391,.096,ink,F.steel)
   }
  }
 }
 for(let j=0;j<8;j++){
  const z=-84+8.16*j
  b.box(37,.276,z,.256,.552,.298,chalk,F.stone)
  b.box(37,.517,z,.294,.099,.317,amber,F.led)
 }
 // Wind cone points along the coast. Band spacing follows the taper.
 b.cyl(-22,3.406,-163,.071,6.812,steel,F.steel,9,.051)
 b.oval(-22,6.937,-163,.102,.124,.101,0xff6129,F.beacon,8,6)
 for(let j=0;j<7;j++){
  const p=(i:number):V=>[-22-i*.308,6.49-i*i*.009,-163+i*.441]
  b.tube(p(j),p(j+1),.331-j*.029,j%2?chalk:red,F.cloth,16,.302-j*.029,false)
 }
 for(const [x,z,dir,id] of [[148.3,13.23,1.5,641988],[153.7,26.79,1.3,565877],[98.1,72,-.41,225781],[80,-30,2.79,572243]]){
  q.guest(x,.025,z,dir,id,undefined,'security')
 }
 for(const [x,z,dir,id] of [[79,77,1.96,135869],[88,-141,2.09,325064],[98,17,-1.15,894039]])
  q.guest(x,.025,z,dir,id,undefined,'delivery')
}
function draw(q:Studio,far:boolean){
 q.place(cape.x,cape.y,cape.z,cape.yaw,()=>{
  grounds(q);landings(q,far)
  hangar(q,69,1,true,far);hangar(q,143,2,false,far);hangar(q,-64,3,true,far)
  tower(q,far);operations(q,far);apron(q,far)
 })
}
export function airBase(m:Monuments){
 m.site(cape.x,cape.z,4620,q=>draw(q,false),undefined,{swapAt:1248,draw:q=>draw(q,true)})
}
