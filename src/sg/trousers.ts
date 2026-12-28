import {Batch,V,add,sub,scale,between,tone,unit} from '../geometry'
import {sin,cos,clamp,RNG,smooth,lerp,TAU} from '../math'
import {gusset,trouserSide,waist} from './waistband'
import {legPanels} from './flightwear'
import {C,B,Cut} from './cut'
import {drape,piece,skirt,cord,seam,tape,pocket,softGroove,folds,Band,Sample} from './garment'
import {arc,pipe,sculpt,pi,smoothChain,plus,changeY,up} from './loft'
const black=0x0b0e17,steel=0x859397,iron=0x363b48,carbon=0x202334,white=0xe8e6dc
export function trousers(c:Cut,hero=true,dyes?:readonly number[]){
 const {id,male,cfg,fine}=c
 const {coat,accent,lit,band}=cfg
 const fabric=dyes?.[4]??[0x222535,0x28242c,0x181927,0x242833][id]
 const fit=[1.,1.12,.983,1.044][id]
 const b=new Batch(),belt=new Batch()
 const shell=new Batch()
 const s=waist(!!male,id===1)
 skirt(belt,s,1015,1092,fabric,id===2?C.leather:C.nylon,0,36,11)
 skirt(belt,s,1012,1058,black,C.web,5.4,34,4)
 tape(belt,s,1013,2.31,iron,C.knit,6.3)
 tape(belt,s,1058,2.31,iron,C.knit,6.3)
 for(let j=0;j<9;j++){
  const a=(j+.5)*TAU/9
  piece(belt,s,a-.061,a+.061,998,1076,iron,C.web,8.15,3,6)
  belt.oval(...s(a,1052,11),.004,.004,.004,steel,C.chrome,7,4)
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
  const fitAt=(h:number)=>{
   if(!hero)return fit
   const gather=smooth(196,389,h)*(1-smooth(651,843,h))
   if(id===1)return fit+.171*gather
   if(id===2)return fit-.077*gather
   return fit+(id===3?.036:.031)*gather
  }
  const tube=drape(deform.map(([h,w,d,z,a])=>[h,w*fitAt(h),d*fitAt(h),z,a]),x,(u,v)=>{
   const k=folds(u,v,524+26*cos(u),male?1.28:.86)+folds(u-.561,v,seamY+30,male?1.162:.69)
   const crease=sin(v*.139+u*2)*softGroove(v,582+12*sin(u),69)*3
   const gather=softGroove(v,354+47*sin(u+.318),71)*sin(v*.156+4.221*cos(u))
   const diagonal=softGroove(v,722-43*sin(u+.392),64)*sin(v*.096+2.713*sin(3*u))
   return k+crease+2.4*softGroove(v,777+36*cos(u),13)+(hero?1.782*gather+1.86*diagonal:0)
  },.953)
  const pants=trouserSide(dir,tube,s)
  const textile=id===2?C.leather:C.nylon,steps=fine?32:20
  piece(shell,pants,th-pi,th+pi,121,gusset,fabric,textile,0,steps,fine?83:28)
  piece(shell,pants,th-pi,th+pi,gusset,1018,fabric,textile,0,steps,fine?22:14)
  const hem:Sample=(a,y,d=0)=>pants(a*2-th,y,d)
  pocket(b,hem,898,983,dir*2.539,.318,tone(fabric,1.124),C.nylon,3.7)
  piece(b,hem,dir*2.539-.306,dir*2.539+.306,966,982,iron,C.web,5.6,9,3)
  b.oval(...hem(dir*2.79,974,7),.0048,.0048,.003,steel,C.chrome,7,4)
  seam(b,hem,dir*.025,855,1011,1.021,black,C.knit,1.41,18)
  if(dir>0){
   const edge=(y:number)=>.023+.14*smooth(902,932,y)
   seam(b,hem,edge,904,1009,.927,tone(fabric,1.93),C.knit,1.81,18)
  }
  const fly=(y:number)=>dir*(1.27-.553*smooth(899,1007,y))
  seam(b,hem,fly,896,1003,2.46,black,C.web,1.96,18)
  seam(b,hem,y=>fly(y)+dir*.041,901,1004,1.12,tone(fabric,1.6),C.knit,2.54,18)
  seam(b,hem,dir*3.134,848,1012,1.27,tone(fabric,1.7),C.knit,1.91,19)
  seam(b,pants,th,seamY,905,1.12,0x454958,C.web,1.34,41)
  piece(b,pants,th-.13,th+.12,254,774,tone(fabric,.71),C.leather,2.3,3,31)
  if(id!==3&&(!hero||!id)){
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
  if(id===2&&!hero){
   piece(b,pants,th-.326,th+.385,281,430,band,C.foil,4.737,7,12)
   seam(b,pants,th,286,439,1.619,lit,C.glow,6.,11)
  }
  if(hero)legPanels(c,b,pants,dir)
  footwear(c,dir,dyes)
 }
 c.add('trouser',shell)
 c.add('trouser',b)
}
export function footwear(c:Cut,dir:number,dyes?:readonly number[]){
 const {cfg,id,fine}=c,{band,accent,lit}=cfg
 const b=new Batch(),hi=id===3?161:id===2?198:174
 const pale=id===0||id===1,base=dyes?.[5]??(pale?white:0x151726),sole=pale?0xd6d4c5:0x212630
 const x=c.hip*1000*dir
 // Rounded heel, flexible midsole and a separately shaped toe box.
 const soleShape=drape([[4,52,133,-52],[12,63,146,-52],[34,64,146,-52],[49,63,144,-52],[73,61,134,-49],[83,58,119,-37],[102,53,89,-14],[128,49,64,4],[hi,51,61,6],[hi+13,48,59,6]],x,()=>0,.813)
 // Shape each last around the ankle. The rear contact must stay aft
 // of the heel pivot; shorten only the free end of the toe box.
 const width=[.831,.949,.809,.937][id],length=[.861,.955,.832,.978][id]
 const last=(p:V,y:number)=>{
  const weight=1-smooth(46,164,y)
  const toe=smooth(.021,-.167,p[2])
  const w=lerp(.967,width,weight)*(1.-.056*smooth(.048,.083,p[2]))
  p[0]=x*.001+(p[0]-x*.001)*w+.0081*dir*toe
  const arch=softGroove(p[2],-.026,.046)*smooth(.011,-.041,(p[0]-x*.001)*dir)
  p[1]+=.012*smooth(-.138,-.193,p[2])+.012*arch*(1.-smooth(32,76,y))
  p[2]*=lerp(1.,length,smooth(-.016,-.151,p[2]))
  return p
 }
 const shoe=(a:number,y:number,d=0)=>last(soleShape(a,y,d),y)
 skirt(b,shoe,5,18,black,C.sole,0,48,4)
 skirt(b,shoe,16,43,sole,C.sole,1,48,6)
 skirt(b,shoe,41,hi+11,base,C.leather,0,47,26)
 tape(b,shoe,19,.92,iron,C.web,1.7,42)
 tape(b,shoe,42,1.51,sole,C.sole,1.31,52)
 tape(b,shoe,46,.871,iron,C.web,.679,51)
 skirt(b,shoe,hi-34,hi+12,black,C.knit,2.,22,5)
 tape(b,shoe,hi+7,3.12,accent,C.foil,4,25)
 const centre:V=[x*.001,.008,-.049]
 for(let i=0;i<48;i++)b.tri(centre,shoe(i/48*TAU,5),shoe((i+1)/48*TAU,5),black,C.sole,[0,-1,0])
 // Herringbone rubber pads follow the instep and the beveled toe.
 for(const side of [-1,1])for(let j=0;j<12;j++){
  const z=.065-.021*j
  const w=.049*Math.sqrt(Math.max(.083,1-((z+.051)/.139)**2))
  const lug=(u:number,d:number,h:number)=>last([x*.001+side*(.003+u*w),.0088+h,z+.008*u+d],9)
  const a=lug(0,0,0),t=lug(1,0,0)
  b.beam(a,t,.014,j===0||j===10?carbon:black,C.sole,.0096)
 }
 for(const s of [-1,1])for(let i=0;i<5;i++){
  const theta=s*(.413+i*.321)
  seam(b,shoe,theta,8,21,1.121,iron,C.sole,1.15,4)
 }
 const cap=(a:number)=>54+13*softGroove(a,0,.573)
 pipe(b,t=>shoe(t*1.842-.921,cap(t*1.842-.921),1.54),22,.00121,sole,C.web,5)
 for(let row=0;row<3;row++)for(let i=0;i<6;i++){
  const a=(i-2.5)*.119+(row%2?.04:0)
  b.oval(...shoe(a,72+row*5.22,1.17),.00118,.00092,.00129,iron,C.mesh,6,3)
 }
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
 const cut=drape([[78,36,37,-131],[127,33,33,-67],[hi+14,31,26,-44]],x)
 const tongue:Sample=(a,h,d=0)=>last(cut(a,h,d),h)
 piece(b,tongue,-.981,.981,82,hi+14,black,C.knit,0,16,22)
 for(const sign of [-1,1])seam(b,tongue,.92*sign,85,hi+14,.966,iron,C.web,1.743,17)
 piece(b,tongue,-.612,.612,hi-12,hi+5,accent,C.crest,1.89,8,4)
 if(fine)for(let j=0;j<5;j++){
  const y=88+j*11
  for(const k of [-1,1]){
   const f=smoothChain([shoe(.673*k,y,4),tongue(-.086*k,y+6,2),shoe(-.672*k,y+12,3)])
   b.oval(...shoe(.673*k,y,3),.0058,.0049,.0059,iron,C.trim,8,4)
   b.oval(...shoe(.673*k,y,5.14),.00391,.00332,.00418,black,C.web,7,4)
   pipe(b,f,11,.00223,pale?0xcdc7ba:iron,C.knit,6)
  }
 }
 c.add(dir>0?B.ankleR:B.ankleL,b)
}
