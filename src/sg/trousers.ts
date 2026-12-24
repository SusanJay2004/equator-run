import {Batch,V,add,sub,scale,between,tone,unit} from '../geometry'
import {sin,cos,clamp,RNG,smooth,lerp,TAU} from '../math'
import {C,B,Cut} from './cut'
import {drape,piece,skirt,cord,seam,tape,pocket,softGroove,folds,Band} from './garment'
import {arc,pipe,sculpt,pi,smoothChain,plus,changeY,up} from './loft'
const black=0x0b0e17,steel=0x859397,iron=0x363b48,carbon=0x202334,white=0xe8e6dc
export function trousers(c:Cut){
 const {id,male,cfg,fine}=c
 const {coat,accent,lit,band}=cfg
 const pale=id===0||id===2
 const fabric=[0x222535,0x28242c,0x181927,0x242833][id]
 const fit=[1.,1.12,.983,1.044][id]
 const b=new Batch(),belt=new Batch()
 const s=drape([[811,57,45,9],[846,136,97,14],[909,169,122,9],[979,163,115,5],[1035,145,109,7],[1082,139,106,9],[1094,115,96,5]],0,(u,h)=>3.99*cos(u*2.)*softGroove(h,991,51),.925)
 skirt(belt,s,819,1092,fabric,id===2?C.leather:C.nylon,0,35,21)
 skirt(belt,s,1012,1058,black,C.web,5.4,34,4)
 tape(belt,s,1013,2.31,iron,C.knit,6.3)
 tape(belt,s,1058,2.31,iron,C.knit,6.3)
 for(let j=0;j<9;j++){
  const a=(j+.5)*TAU/9
  piece(belt,s,a-.061,a+.061,998,1076,iron,C.web,8.15,3,6)
  belt.oval(...s(a,1052,11),.004,.004,.004,steel,C.chrome,7,4)
 }
 for(const dir of [-1,1]){
  pocket(belt,s,902,993,dir*2.523,.281,tone(fabric,1.08),C.nylon,4.3)
  seam(belt,s,dir*2.53,916,984,2.8,black,C.knit,11,6)
  const p=s(dir*2.63,978,9)
  belt.oval(...p,.006,.006,.005,iron,C.chrome,7,3)
 }
 belt.box(0,1.034,-.116,.091,.051,.016,iron,C.chrome)
 belt.box(0,1.034,-.124,.081,.039,.005,black,C.leather)
 for(let i=0;i<3;i++)belt.box(.011*i-.027,1.034,-.129,.006,.026,.004,i?accent:lit,i?C.crest:C.glow)
 pocket(belt,s,932,1051,-1.279,.283,0x1b1a24,C.leather,12.41)
 belt.box(-.153,.988,-.058,.058,.091,.059,black,C.leather,-1.19)
 belt.box(-.165,1.026,-.061,.063,.038,.061,iron,C.web,-1.19)
 c.add(B.pelvis,belt)
 for(const dir of [-1,1]){
  const x=c.hip*1000*dir,th=dir*pi*.5
  const deform:Band[]=[
   [107,40,40,12],[166,43,46,7],[199,45,47,6],[281,49,55,13],[357,59,67,8],[413,59,63,2],
   [479,54,57,-9],[534,59,63,-20],[581,58,67,-14],[638,65,78,-7],[731,74,89,0],[801,83,98,4],[863,90,108,8],
   [914,89,112,7,-dir*2],[963,72,87,10,-dir*6],[990,50,56,12,-dir*8],[1020,26,27,12,-dir*11]
  ]
  const seamY=id===3?179:239
  const pants=drape(deform.map(([h,w,d,z,a])=>[h,w*fit,d*fit,z,a]),x,(u,v)=>{
   const k=folds(u,v,524+26*cos(u),male?1.28:.86)+folds(u-.561,v,seamY+30,male?1.162:.69)
   const crease=sin(v*.139+u*2)*softGroove(v,582+12*sin(u),69)*3
   return k+crease+2.4*softGroove(v,777+36*cos(u),13)
  },.953)
  skirt(b,pants,121,1019,fabric,id===2?C.leather:C.nylon,0,fine?26:16,fine?61:34)
  seam(b,pants,th,seamY,905,1.12,0x454958,C.web,1.34,41)
  piece(b,pants,th-.13,th+.12,254,774,tone(fabric,.71),C.leather,2.3,3,31)
  if(id!==3){
   skirt(b,pants,663,694,black,C.web,4.262,22,4)
   skirt(b,pants,792,808,black,C.web,4.264,22,4)
   const height=dir<0?672:719
   pocket(b,pants,height,837,th-.2*dir,.643,carbon,C.nylon,12.6)
   piece(b,pants,th-.647,th+.317,794,823,iron,C.leather,14.111,13,4)
   seam(b,pants,th-.22*dir,767,824,4.057,black,C.web,16.213,6)
   b.oval(...pants(th-.21*dir,778,21),.006,.006,.006,steel,C.chrome,6,4)
  }
  // Articulated shin plate and knee gusset.
  if(id!==3){
   piece(b,pants,-.83,.83,477,592,black,C.mesh,3.316,12,12)
   const edge=(y:number)=>.392+.257*sin(pi*(y-486)/97)
   piece(b,pants,y=>-edge(y),edge,489,584,iron,C.leather,6.78,11,12)
   piece(b,pants,-.466,.466,567,577,accent,C.crest,8.09,7,2)
   for(let j=0;j<4;j++)piece(b,pants,pi-.812,pi+.812,492+j*24,507+j*24,0x161924,C.knit,3.148,7,2)
  }
  skirt(b,pants,seamY-9,seamY+31,black,C.knit,1.65,22,7)
  tape(b,pants,seamY+13,2.16,accent,C.web,2.96,22)
  if(id===2){
   piece(b,pants,th-.326,th+.385,281,430,band,C.foil,4.737,7,12)
   seam(b,pants,th,286,439,1.619,lit,C.glow,6.,11)
  }
  footwear(c,dir)
 }
 c.add('leg',b)
}
export function footwear(c:Cut,dir:number){
 const {cfg,id,fine}=c,{band,accent,lit}=cfg
 const b=new Batch(),hi=id===3?161:id===2?198:174
 const pale=id===0||id===1,base=pale?white:0x151726,sole=pale?0xd6d4c5:0x212630
 const x=c.hip*1000*dir
 // Rounded heel, flexible midsole and a separately shaped toe box.
 const soleShape=drape([[4,52,133,-52],[12,63,146,-52],[34,64,146,-52],[49,63,144,-52],[73,61,134,-49],[83,58,119,-37],[102,53,89,-14],[128,49,64,4],[hi,51,61,6],[hi+13,48,59,6]],x,()=>0,.813)
 const shoe=(a:number,y:number,d=0)=>{
  const p=soleShape(a,y,d)
  p[0]+=.013*dir*smooth(.021,-.159,p[2])
  p[1]+=.018*smooth(-.115,-.185,p[2])+.008*softGroove(p[2],-.053,.056)*(1.-smooth(35,79,y))
  return p
 }
 skirt(b,shoe,5,18,black,C.sole,0,29,3)
 skirt(b,shoe,16,48,sole,C.sole,1,29,5)
 skirt(b,shoe,45,hi+11,base,C.leather,0,33,19)
 skirt(b,shoe,hi-34,hi+12,black,C.knit,2.,22,5)
 tape(b,shoe,hi+7,3.12,accent,C.foil,4,25)
 const centre:V=[x*.001,.013,-.049]
 for(let i=0;i<28;i++)b.tri(centre,shoe(i/28*TAU,5),shoe((i+1)/28*TAU,5),black,C.sole,[0,-1,0])
 for(let j=0;j<10;j++)b.box(x*.001,.012,.063-.022*j,.099,.012,.016,black,C.sole)
 const outer=dir*pi*.5
 for(const k of [-1,1]){
  const a=k*pi/2
  piece(b,shoe,a-.771,a+.771,39,62,0x181b24,C.leather,2.116,10,4)
  piece(b,shoe,a-.729,a+.713,12,28,iron,C.sole,2.34,10,3)
  seam(b,shoe,a,32,69,1.378,black,C.leather,4,7)
  const slash=(y:number)=>a+k*(-.256+1.212*(y-63)/68)
  piece(b,shoe,y=>slash(y)-.28,y=>slash(y)+.279,64,131,accent,C.crest,2.946,4,9)
  seam(b,shoe,slash,64,131,1.5,lit,C.glow,4.718,9)
 }
 piece(b,shoe,pi-.627,pi+.627,21,84,accent,C.ceramic,3.,11,5)
 piece(b,shoe,pi-.432,pi+.432,40,59,black,C.web,4.5,8,4)
 piece(b,shoe,pi-.328,pi+.328,47,53,lit,C.glow,6.1,8,3)
 seam(b,shoe,pi,82,hi+21,6.022,black,C.web,3.,13)
 const tongue=drape([[78,36,37,-131],[127,33,33,-67],[hi+14,31,26,-44]],x)
 piece(b,tongue,-.981,.981,82,hi+14,black,C.knit,0,9,11)
 if(fine)for(let j=0;j<5;j++){
  const y=88+j*11
  for(const k of [-1,1]){
   const f=smoothChain([shoe(.673*k,y,4),tongue(-.086*k,y+6,2),shoe(-.672*k,y+12,3)])
   pipe(b,f,8,.0027,pale?0xdad5ca:iron,C.knit,4)
  }
 }
 c.add(dir>0?B.ankleR:B.ankleL,b)
}
