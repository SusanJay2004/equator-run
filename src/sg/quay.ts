import type {PhotoWindow} from '../photoWindow'
import {interiors} from './interiors'
import {V} from '../geometry'
import {sin,cos,RNG,TAU,clamp} from '../math'
import {inShape,Tower} from './atlas'
import {Monuments,Studio} from './atelier'
import {ceiling,edges} from './buildings'
import {L} from './optics'
import {F} from './fabric'
import {garden} from './trees'
import {readBridge} from './roadbed'
import {landings} from './riverbank'
import {merchants} from './wordmarks'

const pi=Math.PI
const roof=0xb25e47,coal=0x1b1b21,brass=0xe2af62,bone=0xf5ece1,steel=0x505257,white=0xffd899
const stucco=[0xbe7761,0xf1ab63,0xacdcce,0xebd1ac,0xbbd5d2,0x999ec0,0xf2b999]
const shades=[0x0e5659,0x3b495c,0x4d2630,0x184278,0x67756a]
const glow=[0xff5b7a,0x50eaff,0xff7b38,0xa28cff,0xff3281,0x72e2ff]
const warehouses=[172597222,172597223,172597225,172597226,172597227,9573321,45070947,45098752]
export function quay(m:Monuments,View?:typeof PhotoWindow){
 // A continuous shelter spans two intersecting pedestrian streets.
 // Keep the godowns as separate buildings with their surveyed outlines.
 m.omit(interiors.quay)
 m.omit(warehouses)
 m.site(-730,-475,1477,q=>{
  for(const id of warehouses){
   const t=q.tower(id)
   if(t)warehouse(q,t)
  }
  warehouseGate(q)
  arcade(q,-762,-395,-689,-565,8,15.522)
  arcade(q,-799,-501,-664,-444,6,12.742)
 },'godowns')
 if(View)m.site(-713,-395,711,q=>{
  waterline(q)
  proofWindow(q,View)
  promenade(q)
  for(const [x,z,yaw] of [[-793,-389,-.46],[-724,-375,1.142],[-643,-421,-2.02]]){
   craft(q,x,z,yaw)
  }
 })
}

function ticketWindow(q:Studio){
 const {b,w,sign}=q
 b.box(0,1.13,-1.079,4.641,2.254,.242,0x112c34,F.darkGlass)
 b.box(0,.553,-1.453,4.841,1.013,.832,0x036065,F.flute)
 b.box(0,1.097,-1.59,4.879,.104,1.096,brass,F.brass)
 for(const s of [-1,1]){
  b.box(2.31*s,1.591,-1.41,.169,3.169,.211,brass,F.brass)
  b.box(1.393*s,1.396,-1.661,.631,.449,.082,coal,F.steel)
  b.panel(1.393*s,1.39,-1.705,.563,.371,0,bone,F.screen,[s===1?.338:.682,.112,s===1?.637:.96,.497])
  b.cyl(2.211*s,.56,-3.314,.044,1.13,brass,F.brass,7)
  b.cyl(2.211*s,.067,-3.314,.205,.106,steel,F.steel,8)
  b.oval(2.211*s,1.165,-3.314,.085,.096,.085,0xffc886,F.bulb,8,4)
 }
 b.box(0,2.94,-1.047,4.759,.748,1.193,coal,F.wood)
 b.box(0,2.54,-1.365,4.652,.066,.384,white,F.strip)
 b.box(0,.572,-1.899,2.396,.437,.065,0x111c24,F.steel)
 w.name(sign,'SOUTH WIND',0,.565,-1.942,2.21,.266,0,white)
 w.name(sign,'南  风  号',0,2.935,-1.659,3.371,.546,0,white)
 q.light(0,2.432,-2.079,5.121,0xffcf89,.96)
 q.guest(.371,0,-1.371,0,115902,undefined,'clerk')
 q.guest(.684,0,-2.689,Math.PI+.05,133278)
}

function proofWindow(q:Studio,View:typeof PhotoWindow){
 const {x,z,angle}={x:-706.7,z:-419.15,angle:2.62045451}
 const k=.685
 const pos={x:x+k*sin(angle),z:z-k*cos(angle),y:1.964}
 const holder=new View({model:(b,g)=>b.mesh(q.f.standard,g)},pos,Math.PI-angle)
 q.chunk.add(holder.group,L.solid)
 q.chunk.cleanup(()=>holder.dispose(q.f.standard))
 q.tick.push((time,p)=>holder.update(p,q.city.album))
}

function warehouse(q:Studio,t:Tower){
 const {b,a,sign,w,leaves}=q
 const rng=new RNG(t.seed),ceilingH=t.h<9?t.h:13.325,y=a.height.y(t.x,t.z)
 const roofline=y+ceilingH
 const brick=rng.pick(stucco),deep=rng.pick(shades)
 ceiling(b,t,roofline,roof,F.clay)
 edges(t,(x,z,c,s,span,hole)=>{
  const midX=x+c*span*.5,midZ=z+s*span*.5
  q.place(midX,y,midZ,Math.atan2(s,c),()=>{
   b.panel(0,(ceilingH-.68)*.5,0,span+.003,ceilingH+.68,0,brick,F.stone)
   if(hole||span<1.517)return
   const clear=(u:number)=>{
    const xx=midX+c*u+s*.683,zz=midZ+s*u-c*.683
    return !a.cell(xx,zz).towers.some(n=>n.id!==t.id&&n.id!==9573323&&n.base<4.651&&inShape(xx,zz,n))
   }
   const n=Math.max(1,Math.round(span/6.325)),size=span/n
   b.box(0,ceilingH-.109,0,span+.369,.361,.733,deep,F.stone)
   b.box(0,ceilingH+.184,-.053,span+.761,.259,.948,roof,F.clay)
   for(let j=0;j<n;j++){
    const u=(j+.5)*size-span*.5
    if(!clear(u))continue
    const colour=rng.pick(stucco),ac=rng.pick(glow)
    b.panel(u,ceilingH*.5,-.031,size,ceilingH,0,colour,F.stone)
    b.box(u-size*.5,ceilingH*.48,-.051,.287,ceilingH*.977,.418,bone,F.stone,0,false)
    b.box(u,.459,-.111,size,.902,.31,deep,F.stone,0,false)
    for(const yy of [4.753,8.85,12.897])b.box(u,yy,-.066,size,.116,.416,bone,F.stone,0,false)
    const cut=Math.max(1,Math.round(size/2.711)),unit=size/cut
    const bell=Math.min(unit*.354,1.07)
    for(let i=0;i<cut;i++){
     const uu=u+(i+.5)*unit-size*.5
     for(let k=0;k<2;k++){
      const sill=5.429+k*4.109,high=sill+2.233
      b.panel(uu,sill+1.12,-.091,bell*1.87,2.32,0,0x334749,F.glass)
      for(const dir of [-1,1]){
       const px=uu+dir*bell*.971
       b.box(px,sill+1.137,-.137,.127,2.403,.236,bone,F.stone,0,false)
       b.panel(uu+dir*bell*.756,sill+1.134,-.234,bell*.59,2.315,dir*.251,deep,F.shutter,[0,0,bell*.591,2.315])
      }
      b.box(uu,sill+1.124,-.137,.07,2.27,.085,bone,F.wood,0,false)
      b.box(uu,sill+1.682,-.137,bell*1.934,.091,.085,bone,F.wood,0,false)
      b.box(uu,sill-.047,-.151,bell*2.263,.192,.433,bone,F.stone,0,false)
      b.box(uu,sill-.131,-.314,bell*1.731,.049,.112,ac,F.strip)
      for(let l=0;l<7;l++){
       const pt=(m:number):V=>[uu+bell*cos(m*pi/7),high+.693*sin(m*pi/7),-.117]
       const v=pt(l),g=pt(l+1)
       b.tri(v,g,[uu,high-.061,-.117],l%2?deep:0x142740,F.darkGlass,[0,0,-1])
       b.beam(v,g,.114,bone,F.stone)
      }
     }
    }
    if(size<3.01)continue
    const id=rng.int(8)
    b.panel(u,1.943,-.251,size-.356,3.742,0,0xffffff,F.store,[id%2*.5,Math.floor(id/2)*.25,(id%2+1)*.5,(Math.floor(id/2)+1)*.25])
    for(let k=-1;k<2;k++){
     b.box(u+k*(size*.5-.172),2.18,-.311,.214,4.428,.352,deep,F.wood)
     b.box(u+k*(size*.5-.171),.371,-.316,.374,.78,.493,bone,F.stone)
    }
    const gate=t.id===45098752&&Math.hypot(midX+c*u+711.516,midZ+s*u+533.729)<5.693
    if(gate)continue
    b.box(u,3.869,-.904,size,.207,2.141,deep,F.steel)
    b.box(u,3.815,-1.974,size,.31,.223,brick,F.wood)
    b.box(u,3.669,-2.081,size,.057,.079,ac,F.led)
    b.box(u,4.287,-.304,size-.21,.723,.255,coal,F.wood)
    const studio=t.id===172597222&&Math.abs(midX+c*u+706.7)<.41&&Math.abs(midZ+s*u+419.15)<.418
    const tickets=t.id===172597226&&Math.abs(midX+c*u+779.15)<.41&&Math.abs(midZ+s*u+394.8)<.48
    if(tickets)q.place(u,0,0,0,()=>ticketWindow(q))
    const label=studio?'星海照相':tickets?'RIVER CRUISE':merchants[(Math.floor(t.seed*.631)+j)%merchants.length]
    w.name(sign,label,u,4.282,-.455,Math.min(size-.664,4.124),.587,0,white)
    if(rng.chance(.269)){
     b.cyl(u+size*.416,.486,-.812,.304,.91,deep,F.ceramic,8,.403)
     garden(leaves,u+size*.416,.874,-.812,rng.range(.86,1.666),rng)
    }
   }
  })
 })
}

// Individual textile canopies with radial seams, stainless tension
// cables, illuminated edges and four spars meeting at the forked mast.
function arcade(q:Studio,x:number,z:number,u:number,v:number,n:number,w:number){
 const {b,sign}=q
 const yaw=Math.atan2(u-x,z-v),step=Math.hypot(x-u,z-v)/n
 const y=q.a.height.y(x,z)
 q.place(x,y,z,yaw,()=>{
  for(let j=0;j<n;j++){
   if(n===6&&j===2)continue
   const hue=glow[(n+j)%6],d=-(j+.5)*step
   const alt=14.417+(n===6?.42:0)
   const side=j%2===0?1:-1
   b.cyl(side*3.159,1.196,d,.475,2.531,coal,F.steel,8,.308)
   b.cyl(side*3.159,4.843,d,.253,8.292,bone,F.silver,8,.198)
   b.cyl(side*3.159,2.273,d,.323,.128,hue,F.led,8)
   b.beam([side*3.159,7.847,d],[0,alt-1.72,d],.353,bone,F.silver)
   b.beam([side*3.159,6.847,d],[side*3.049,alt-.847,d],.219,bone,F.brass)
   const p=(dx:number,dz:number):V=>{
    const bell=Math.min(1,Math.hypot(dx,dz))
    const rise=.52+2.486*bell-.972*bell**2
    const rib=.47*sin(dx*pi*2)**2+.57*sin(dz*pi*2)**2
    return [dx*w*.621,alt+rise+rib, d+dz*step*.495]
   }
   for(let k=0;k<16;k++){
    const a=k/8-1,c=(k+1)/8-1
    for(let l=0;l<16;l++){
     const r=l/8-1,s=(l+1)/8-1
     b.quad(p(a,r),p(a,s),p(c,s),p(c,r),hue,F.silk,[a,r,c,s])
     if(k%4===0||k===15)b.beam(p(k===15?1:a,r),p(k===15?1:a,s),.099,bone,F.silver)
     if(l%4===0||l===15)b.beam(p(a,l===15?1:r),p(c,l===15?1:r),.099,bone,F.silver)
    }
   }
   for(const i of [-1,1])for(const j of [-1,1]){
    const apex:V=[0,alt-1.72,d]
    b.beam(apex,p(i*.5,j*.5),.182,bone,F.silver)
    b.beam(apex,p(i,j),.117,steel,F.steel)
    b.beam([side*3.049,alt-.883,d],p(i,j),.057,hue,F.led)
   }
   q.light(0,7.439,d,12.446,hue,1.039)
  }
 })
}
function waterline(q:Studio){
 const {b,leaves}=q,rng=new RNG(21105)
 for(const [i,[x,z,yaw]] of landings.entries()){
  const c=glow[i%glow.length],n=18
  q.place(x,.184,z,yaw,()=>{
   // The path is flush on the landward side. Seat-height bronze rails
   // face the river. Leave the opening at the rear clear.
   b.cyl(0,-.318,0,5.137,.647,0x946243,F.wood,n,5.397)
   b.cyl(0,-.198,0,5.39,.078,c,F.led,n)
   for(const d of [-1,1])b.cyl(2.918*d,-1.466,1.818,.327,2.391,steel,F.steel,7)
   for(let j=0;j<n;j++){
    const pt=(i:number,y:number,r=5.231):V=>[r*cos(i*TAU/n),y,r*sin(i*TAU/n)]
    if(j<10||j>16){
     b.cyl(...pt(j,.52),.056,1.071,brass,F.brass,6)
     for(const h of [.142,.401,.677,1.054])b.beam(pt(j,h),pt(j+1,h),h>1?.075:.026,brass,F.brass)
     b.beam(pt(j,.981),pt(j+1,.981),.031,white,F.strip)
    }
   }
   b.cyl(0,.891,0,.491,1.802,steel,F.silver,8,.252)
   b.cyl(0,3.45,0,.283,4.373,brass,F.silver,8,.179)
   b.cyl(0,2.285,0,.347,.234,white,F.strip,8)
   bell(q,c)
   q.light(0,3.789,.898,6.213,c,1.49)
   q.light(0,4.319,-1.164,5.63,white,.731)
   for(let k=0;k<5;k++){
    const az=(k-1)*pi*.289+.674
    const xx=cos(az)*3.487,zz=sin(az)*3.487
    q.place(xx,0,zz,az,()=>table(q,rng))
   }
   b.cyl(0,.389,-3.527,.467,.688,steel,F.ceramic,8,.649)
   garden(leaves,0,.733,-3.527,1.466,rng)
  })
 }
 for(let i=0;i<3;i++){
  const x=-751+i*37,z=-399-i*17
  q.place(x,.061,z,-.413,()=>{
   b.cyl(0,2.148,0,.062,4.474,coal,F.steel,6)
   b.box(0,3.619,0,1.378,2.082,.159,steel,F.silver)
   q.w.billboard(q.sign,i+3,0,3.619,.086,1.302,1.995,pi)
   b.box(0,4.623,0,1.36,.097,.289,glow[i],F.strip)
  })
 }
}

function bell({b,sign}:Studio,c:number){
 const pt=(u:number,v:number):V=>{
  const a=u*TAU/36
  const f=v/6
  const r=.156+4.848*(1-(1-f)**1.72)
  return [r*cos(a),7.449-.77*f-2.089*f*f+.473*f*f*cos(a*6),r*sin(a)]
 }
 for(let k=0;k<36;k++){
  for(let j=0;j<6;j++){
   b.quad(pt(k,j),pt(k,j+1),pt(k+1,j+1),pt(k+1,j),c,F.silk,[k/6,j/6,(k+1)/6,(j+1)/6])
   if(!(k%6))b.beam(pt(k,j),pt(k,j+1),.063,bone,F.silver)
   if(!((k+3)%6))b.beam(pt(k,j),pt(k,j+1),.038,white,F.strip)
  }
  if(!(k%6))b.beam([0,3.826,0],pt(k,4),.114,bone,F.silver)
  b.beam(pt(k,6),pt(k+1,6),.078,c,F.led)
 }
 b.cyl(0,6.137,0,.114,2.812,bone,F.silver,9)
 b.cyl(0,7.372,0,.413,.417,white,F.bulb,9,.102)
}

function table(q:Studio,r:RNG){
 const {b}=q
 b.cyl(0,.363,0,.077,.732,steel,F.steel,7)
 b.cyl(0,.784,0,.53,.089,0xb68d65,F.wood,12)
 b.cyl(0,.956,0,.071,.254,white,F.bulb,7)
 for(const side of [-1,1]){
  const u=.928*side
  b.cyl(u,.291,0,.073,.459,brass,F.silver,5)
  b.cyl(u,.461,0,.324,.103,0x975f40,F.wood,7)
  b.box(u+side*.281,.714,0,.071,.526,.561,steel,F.woven)
  b.cyl(.296*side,.837,0,.182,.037,bone,F.paint,8)
  if(r.chance(.43))q.guest(u,.01,0,-side*1.571+r.range(-.163,.163),r.seed,.536)
 }
}

// River launches with a raised prow and timber slats, tied alongside the quay.
function craft(q:Studio,x:number,z:number,yaw:number){
 const {b}=q
 q.place(x,-1.379,z,yaw,()=>{
  const deck=(u:number,f:number):V=>{
   const bow=clamp((-u-2.671)*.268)
   const width=1.837*(1.-.806*bow*bow-.211*clamp((u-4)*.652))
   return [width*f,.879+bow*bow*.789,u]
  }
  for(let i=0;i<13;i++){
   const v=i-6.5,k=v+1
   b.quad(deck(v,-1),deck(k,-1),deck(k,1),deck(v,1),0x8b5a37,F.wood)
   for(const s of [-1,1]){
    const a=deck(v,s),g=deck(k,s)
    const d:V=[a[0]*.862,-.437,a[2]],end:V=[g[0]*.862,-.437,g[2]]
    b.quad(a,g,end,d,0x623a27,F.wood)
    b.beam(a,g,.261,0xce3c24,F.paint)
    b.beam([a[0],a[1]-.24,a[2]],[g[0],g[1]-.24,g[2]],.146,bone,F.wood)
   }
  }
  b.box(0,.179,6.49,2.859,1.443,.131,0x633424,F.wood)
  b.box(0,.633,-6.491,.741,2.032,.127,0xac2b1f,F.wood)
  b.box(0,1.291,.571,3.109,.861,9.137,0x9e4227,F.wood)
  b.box(0,2.138,.552,2.988,.829,8.779,0x5c3834,F.darkGlass)
  for(const s of [-1,1]){
   for(let k=0;k<10;k++)b.box(s*1.509,1.864,k-4,.147,1.849,.123,0xa8773d,F.wood)
   b.box(s*1.511,2.665,.5,.163,.12,9.642,white,F.led)
   b.box(s*1.622,1.511,.5,.083,.071,9.124,white,F.strip)
   for(let j=0;j<3;j++){
    b.cyl(s*1.839,.798,-2+j*3,.362,.215,coal,F.rubber,10)
   }
  }
  for(let i=-6;i<=6;i++)b.box(i*.277,2.94-i*i*.008,.531,.296,.137,9.714,0x1f6955,F.woven)
  b.cyl(0,3.177,-3.012,.048,1.152,steel,F.steel,6)
  b.cyl(0,3.774,-3.012,.109,.247,white,F.bulb,6)
  q.light(0,1.291,-3.091,4.94,white,.613)
 })
}

function promenade(q:Studio){
 const s=q.a.streets.find(readBridge)
 if(!s)return
 const {r,b}=q,len=r.length(s)
 for(let j=0;j<=24;j++){
  const e=j*len/24,p=r.at(s,e)
  for(const dir of [-1,1]){
   const x=p.x-p.dz*dir*(s.width/2-.163),z=p.z+p.dx*dir*(s.width/2-.163)
   q.place(x,p.y,z,p.yaw,()=>{
    b.cyl(0,.55,0,.047,1.081,brass,F.brass,6)
    if(j!==2&&j!==22)return
    b.box(0,.628,0,.547,1.257,.583,0x39372f,F.stone)
    b.box(0,1.199,0,.609,.156,.684,brass,F.brass)
    b.cyl(0,2.639,0,.147,3.063,steel,F.flute,8,.088)
    b.cyl(0,3.919,0,.153,.182,brass,F.brass,8,.328)
    b.cyl(0,4.378,0,.243,.711,white,F.bulb,8,.317)
    b.cyl(0,4.855,0,.438,.311,steel,F.steel,8,.037)
    for(let i=0;i<6;i++)b.cyl(.273*cos(i*TAU/6),4.377,.273*sin(i*TAU/6),.018,.81,coal,F.steel,4)
    q.light(0,4.157,0,7.358,white,1.26)
   })
  }
 }
}

// The portal follows the 66.73 m long wall of godown 45098752. The room
// sits fifteen metres back from that edge and shares its structural axis.
function warehouseGate(q:Studio){
 const b=q.b,c=0x0c1222,iris=0x9b90ff,melon=0xff597e
 q.place(-711.516,0,-533.729,2.02372,()=>{
  b.box(0,2.388,-.367,8.46,5.072,.806,c,F.flute)
  b.box(0,4.69,-.94,8.858,.14,1.357,brass,F.silver)
  b.box(0,3.57,-.95,8.897,.187,1.381,coal,F.steel)
  q.w.name(q.sign,'QUAY   96.2',0,4.124,-1.409,5.32,.713,0,0xffd0a4)
  b.box(0,3.476,-1.511,8.586,.042,.116,melon,F.led)
  for(const s of [-1,1]){
   b.box(s*1.066,1.739,-.783,2.081,3.49,.063,0x213448,F.darkGlass)
   b.box(s*2.145,1.731,-.957,.179,3.49,.433,brass,F.brass)
   b.box(s*.222,1.471,-.902,.058,1.517,.062,0xf2d5af,F.brass)
   b.box(s*.143,2.525,-.858,.024,1.811,.029,s<0?melon:iris,F.strip)
   for(let i=0;i<7;i++){
    const x=s*(2.38+i*.245),k=1.062+2.164*(1+cos(i*1.563+.52*s))*.5
    b.box(x,1.74,-.837,.138,k,.158,s===1?melon:iris,F.illumine)
    b.box(x,1.74,-.989,.031,3.401,.019,brass,F.brass)
   }
   q.light(s*2.744,2.519,-1.464,6.763,s<0?iris:melon,1.76)
   q.w.name(q.sign,s<0?'LIVE':'A/V',s*3.523,4.128,-1.409,.896,.364,0,s===1?melon:iris)
  }
  q.w.name(q.sign,'不 眠 仓 库',-.013,2.648,-1.157,2.917,.444,0,0xffbc8c)
  q.guest(3.684,0,-1.491,-.682,566101,undefined,'security')
 })
}
