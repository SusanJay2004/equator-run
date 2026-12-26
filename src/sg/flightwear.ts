import {Batch,V,tone,add} from '../geometry'
import {TAU,sin,cos,lerp,smooth} from '../math'
import {sculpt,pipe,pi,smoothChain} from './loft'
import {type Sample,piece,seam,skirt,tape,pocket,softGroove} from './garment'
import {C,Cut} from './cut'
import type {Lettering} from './wordmarks'

const obsidian=0x11131e,iron=0x363d4b,alloy=0x969fab,pearl=0xf4f2e6
type Panel=(u:number,v:number,offset?:number)=>V

// A soft shell with three stitched folds. Both the outer seam and
// its lining are sampled from the same drape over the shoulders.
function stormCollar(c:Cut,b:Batch,s:Sample){
 const {coat,base,lit}=c.cfg
 const shell:Panel=(u,v,pad=0)=>{
  const k=sin(u*pi),w=.5+.5*cos((u-.5)*pi*1.8)
  const a=lerp(1.027,TAU-1.027,u)+.086*sin(2*u*pi)*v
  const top=1519+45*w+5*sin(9*u)
  const hem=1501-197*w**1.623-5*sin(u*12)
  const y=lerp(hem,top,v)
  const crease=sin(v*18.7+2.76*w+u*1.53)*softGroove(v,.59,.382)+.41*sin(u*25+v*8)
  const reach=7.+k**2*(13+26*sin(pi*v)**.74+6.6*crease)+pad
  return s(a,y,reach)
 }
 sculpt(b,(u,v)=>shell(u,v,-6),38,13,obsidian,C.knit,true)
 sculpt(b,shell,c.fine?62:39,c.fine?34:21,tone(coat,1.25),C.nylon,true)
 const edge=(v:number,w:number,col:number,k:number,pad=1.6)=>pipe(b,u=>shell(u,v,pad),55,w,col,k,6)
 edge(.009,.0052,obsidian,C.web)
 edge(.026,.0014,base,C.crest,3.4)
 edge(.991,.0068,obsidian,C.knit)
 edge(.948,.0017,iron,C.web,2.7)
 // Offset fastening, piping and an amber check tab on the centre seam.
 for(const dir of [-1,1]){
  pipe(b,t=>shell(.5+dir*(.009+.126*t*t),t,3.6),27,.00151,iron,C.web,5)
  pipe(b,t=>shell(dir<0?.004:.996,t),11,.0058,obsidian,C.web,6)
  const p=s(dir*.758,1513,12)
  b.tube(p,add(p,[.001*dir,.001,-.006]),.0067,iron,C.chrome,11)
  const rope=smoothChain([p,s(dir*.796,1487,19),s(dir*.841,1438,15),s(dir*.839,1414+dir*17,11)])
  pipe(b,rope,13,.00271,obsidian,C.web,6)
  b.tube(rope(.895),rope(1),.0047,lit,C.foil,7)
 }
 sculpt(b,(u,v)=>shell(.478+u*.044,v*.199,6.7),6,9,obsidian,C.web,true)
 for(let i=0;i<3;i++)sculpt(b,(u,v)=>shell(.489+u*.022,.052+i*.043+v*.019,8.1),4,2,i===2?lit:base,i===2?C.glow:C.crest,true)
}

// Webbing travels from the lower left ribs over the opposite shoulder.
// The back panel and pull tab follow the body even when leaning on a bike.
export function courier(c:Cut,b:Batch,s:Sample,w:Pick<Lettering,'map'>){
 const {base,coat,lit,band}=c.cfg
 const course=(y:number)=>lerp(-1.23,.887,(y-1126)/397)+.087*sin((y-1126)*.011)
 for(const front of [true,false]){
  const mid=(y:number)=>front?course(y):pi-course(y)
  const a=(y:number)=>mid(y)-.148,bound=(y:number)=>mid(y)+.148
  const pad=front?14.31:4.76
  piece(b,s,a,bound,1126,1523,obsidian,C.web,pad,8,47)
  for(const dir of [-1,1]){
   seam(b,s,y=>mid(y)+dir*.143,1126,1523,.994,iron,C.leather,pad+1.,41)
   if(c.fine)seam(b,s,y=>mid(y)+dir*.116,1126,1523,.481,tone(iron,1.53),C.knit,pad+.78,52)
  }
  if(front){
   piece(b,s,y=>a(y)-.026,y=>bound(y)+.026,1324,1371,iron,C.ceramic,pad+4.1,8,5)
   piece(b,s,a,bound,1334,1362,obsidian,C.knit,pad+5.3,8,4)
   piece(b,s,a,bound,1344,1351,band,C.foil,pad+6.6,8,2)
   for(let j=0;j<4;j++){
    const h=1201+j*18
    piece(b,s,a,bound,h,h+7,j===1?base:iron,C.web,pad+3.,8,3)
   }
  }
 }
 for(const top of [false,true]){
  piece(b,s,.746,pi-.746,1517,1534,obsidian,C.leather,top?6.:2.,26,4)
 }
 stormCollar(c,b,s)
 const pack:Panel=(u,v,d=0)=>{
  const lean=u-.5,round=Math.pow(Math.abs(v*2-1),5)
  const a=pi+lean*(1.997-.097*round)-.141*(v-.5)+.075
  const h=1122+v*128-lean*61+6*(1-2*v)*lean*lean
  const bevel=1.-smooth(.827,1.,Math.max(Math.abs(lean*2.),Math.abs(2*v-1)))
  return s(a,h,16.88+bevel*42.2+d+2.31*sin(17*u+2.8*v))
 }
 sculpt(b,(u,v)=>pack(u,v,-12),28,16,obsidian,C.mesh,true)
 sculpt(b,pack,35,23,tone(coat,1.47),C.nylon,true)
 for(const f of [0,1]){
  pipe(b,u=>pack(.076+.848*u,.094+f*.811,2.36),21,.0021,obsidian,C.leather,6)
  pipe(b,v=>pack(.086+f*.83,.094+.811*v,3.5),19,.0026,obsidian,C.leather,6)
 }
 sculpt(b,(u,v)=>pack(.089+u*.82,.632+.189*v,3.4),25,5,obsidian,C.web,true)
 pipe(b,u=>pack(.115+.777*u,.665,5),29,.0017,iron,C.chrome,6)
 const zip=pack(.821,.684,7.92)
 b.oval(...zip,.009,.009,.007,alloy,C.chrome,9,6)
 b.beam(zip,add(zip,[.021,-.046,.011]),.013,base,C.web,.004)
 const uv=w.map.get('FORGE')
 if(uv)sculpt(b,(u,v)=>pack(.673-u*.361,.303+v*.207,5.63),17,3,pearl,C.print,false,uv)
 for(let j=0;j<3;j++)sculpt(b,(u,v)=>pack(.17+j*.042+.024*u,.273+v*.236+.023*u,5.26),3,6,j===2?lit:base,j===2?C.glow:C.crest,true)
}

// Separate construction for a compression gaiter, a loose courier pant,
// a segmented riding boot and a pressed trouser. The calf and ankle share
// the same weight field, with all closures on the outside of the leg.
export function legPanels(c:Cut,b:Batch,s:Sample,dir:number){
 const {cfg,id}=c,{lit,accent,band,base,coat}=cfg
 const side=dir*pi*.5
 if(id===0){
  // Cutaway device pocket and a bright latch on the left thigh.
  if(dir<0){
   const pad=(h:number)=>side-.121+.0043*(h-745)
   piece(b,s,y=>pad(y)-.364,y=>pad(y)+.353,693,802,obsidian,C.ceramic,22.41,8,15)
   piece(b,s,y=>pad(y)-.285,y=>pad(y)+.285,701,793,accent,C.crest,23.93,8,13)
   piece(b,s,y=>pad(y)-.22,y=>pad(y)+.22,707,784,coat,C.leather,25.13,6,11)
   for(let i=0;i<4;i++){
    const y=723+i*9
    piece(b,s,t=>pad(t)-.131,t=>pad(t)+.121,y,y+3,i===2?lit:alloy,i===2?C.glow:C.foil,27.21,6,2)
   }
   const hook=s(side,799,25.1)
   b.tube(hook,add(hook,[-.008,.002,0]),.006,alloy,C.chrome,9)
  }
  // Bonded calf strips, two heel reflectors and curved shin dart.
  const swept=(h:number)=>dir*(1.09+1.43*smooth(244,461,h))
  piece(b,s,y=>swept(y)-.179,y=>swept(y)+.18,247,454,iron,C.web,3.33,6,24)
  seam(b,s,swept,264,439,1.242,accent,C.foil,5.62,28)
  for(let j=0;j<2;j++)piece(b,s,pi-.528,pi+.517,283+j*14,290+j*14,j?accent:lit,j?C.crest:C.glow,3.23,9,2)
  piece(b,s,side-.257,side+.323,336,387,base,C.crest,4.83,6,8)
 }else if(id===1){
  // Bellows cargo with expansion folds, an offset flap and safety web.
  const centre=side-dir*.179
  const lo=dir>0?606:642
  pocket(b,s,lo,822,centre,.899,0x383845,C.nylon,19.86)
  piece(b,s,centre-.912,centre+.916,775,829,obsidian,C.knit,22.57,14,7)
  for(const edge of [-1,1]){
   const bind=centre+.63*edge
   seam(b,s,bind,lo+16,769,3.27,iron,C.knit,21.94)
   piece(b,s,bind-.124,bind+.124,748,834,obsidian,C.web,24.55,6,6)
   piece(b,s,bind-.132,bind+.132,752,779,alloy,C.ceramic,26.73,5,5)
   piece(b,s,bind-.096,bind+.096,759,772,obsidian,C.leather,27.35,5,4)
  }
  piece(b,s,centre-.238,centre+.231,787,814,base,C.crest,24.91,8,3)
  if(dir>0)for(let j=0;j<6;j++)piece(b,s,centre-.413,centre+.38,671+j*11,676+j*11,j===2?band:iron,C.foil,21.64,8,2)
  const dart=(y:number)=>dir*(1.29+.33*sin(.016*y))
  piece(b,s,y=>dart(y)-.163,y=>dart(y)+.139,322,593,obsidian,C.web,4.821,7,23)
  seam(b,s,dart,329,449,2.13,base,C.crest,6.,17)
  for(let n=0;n<2;n++){
   skirt(b,s,237+27*n,254+27*n,obsidian,C.web,5.4,27,4)
   piece(b,s,side-.316,side+.32,237+27*n,254+27*n,n?base:iron,C.crest,7.181,6,4)
  }
 }else if(id===2){
  // Tall gaiter. Thin diagonal ribs are set in the instep, broad leather
  // panels take the outer calf, hard heel and shin share an inlaid stripe.
  skirt(b,s,174,448,obsidian,C.leather,7.419,29,24)
  skirt(b,s,427,461,coat,C.knit,8.718,31,6)
  tape(b,s,433,2.714,accent,C.crest,9.719,32)
  tape(b,s,453,1.81,iron,C.foil,9.83,32)
  const a=(y:number)=>.33+.64*smooth(246,408,y)
  piece(b,s,y=>-a(y),a,207,423,tone(coat,1.194),C.ceramic,10.236,16,18)
  for(const edge of [-1,1]){
   seam(b,s,y=>edge*a(y),232,412,1.623,accent,C.foil,12.41,22)
   piece(b,s,pi+edge*.56-.123,pi+edge*.56+.123,224,431,iron,C.web,8.814,4,15)
  }
  const slash=(y:number)=>side+dir*.674*sin((y-309)*.0114)
  piece(b,s,y=>slash(y)-.23,y=>slash(y)+.222,234,429,accent,C.foil,10.09,7,24)
  piece(b,s,y=>slash(y)-.158,y=>slash(y)+.151,238,426,obsidian,C.web,11.8,5,22)
  seam(b,s,slash,286,411,2.379,lit,C.glow,12.87,16)
  for(let j=0;j<7;j++)piece(b,s,-.778,.778,178+j*8,182+j*8,0x2b2a3c,C.knit,9.31,12,2)
  for(let j=0;j<3;j++){
   const y=307+j*24
   piece(b,s,pi-.373,pi+.373,y,y+7,j===1?band:accent,C.crest,9.3,9,2)
  }
  // Integrated zip cover in place of a second loose cargo bag.
  const curve=(h:number)=>dir*(1.433+.356*sin(h*.0171))
  piece(b,s,y=>curve(y)-.311,y=>curve(y)+.311,601,889,tone(coat,1.25),C.mesh,4.71,9,23)
  for(const d of [-1,1])seam(b,s,y=>curve(y)+d*.236,615,886,1.37,d>0?accent:iron,C.foil,6.42,26)
  const anchor=s(dir*1.54,786,9)
  b.oval(...anchor,.0047,.011,.011,iron,C.ceramic,8,4)
  seam(b,s,curve,782,879,2.,accent,C.leather,6.42,13)
 }else{
  // A clean pressed front and a double satin braid on tailored trousers.
  for(const k of [-1,1])seam(b,s,side+k*.079,198,829,1.16,k===dir?accent:iron,C.foil,3.62,37)
  seam(b,s,y=>.031*sin(.022*y),212,478,1.09,iron,C.web,1.8,21)
  seam(b,s,0,528,883,1.19,iron,C.web,1.681,21)
  piece(b,s,side-.188,side+.192,212,249,obsidian,C.leather,5.28,5,4)
  for(let i=0;i<2;i++){
   const p=s(side,221+i*16,7.8)
   b.tube(p,add(p,[.004*dir,0,0]),.00457,accent,C.chrome,7)
  }
 }
}

// The knuckle cap follows the measured comb of the glove. A thin dorsal
// plate leaves a soft hinge at the base of the fingers.
export function gloves(c:Cut,side:number){
 const b=new Batch(),x0=c.ax*side,span=c.male?1.:.873
 const {accent,lit}=c.cfg
 const pad=(u:number,v:number,r=0):V=>{
  const a=2*u-1
  const z=(.003+(u-.5)*.057*(.781+.211*sin(v*pi)))*span
  const y=.886-v*.054*span+.0031*a*a
  const x=.0191-.0093*v-.0063*a*a+.0024*sin(pi*v)+r
  return [x0+side*x,y,z]
 }
 sculpt(b,pad,14,10,obsidian,C.palm,side<0)
 for(const h of [.13,.912])pipe(b,t=>pad(t,h,.0003),16,.00084,iron,C.palm,5)
 for(const h of [0.,1.])pipe(b,t=>pad(h,t,.0003),11,.00081,iron,C.palm,5)
 sculpt(b,(u,v)=>pad(.17+.639*u,.174+.643*v,.001),9,8,iron,C.palm,side<0)
 sculpt(b,(u,v)=>pad(.22+.538*u,.217+.55*v,.00168),9,7,obsidian,C.palm,side<0)
 for(let i=0;i<3;i++){
  const x=i*.122+.299
  sculpt(b,(u,v)=>pad(x+u*.071+v*.149,.294+.361*v,.001986),3,5,i===1?lit:accent,C.palm,side<0)
 }
 // Individually fitted flexible pads do not follow the thumb bone.
 for(let j=0;j<4;j++){
  const z=(-.0237+.0188*j)*span
  const y=.9-(.079-.0032*Math.abs(j-1))*span
  const x=x0+side*(.0049-.00127*Math.abs(j-1))
  b.oval(x,y,z,.00417,.0104*span,.00729*span,iron,C.palm,9,6)
  b.oval(x+side*.00212,y+.0009,z,.00318,.0086*span,.00613*span,obsidian,C.palm,8,5)
 }
 c.add('glove',b)
}
