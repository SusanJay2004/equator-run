import {Batch,tone,between} from '../geometry'
import {sin,cos,TAU,smooth} from '../math'
import {C,B,Cut} from './cut'
import {gusset,trouserSide,waist} from './waistband'
import {drape,skirt,piece,tape,seam,type Sample} from './garment'
import {glove,type Faces} from './facialMesh'
import {sculpt,pi,pipe} from './loft'
import {footwear} from './trousers'
import {F} from './fabric'

export type Team={
 kit:'pool'|'hall'|'boxing'|'court'
 stripe:number
 second?:number
 number?:number
}
const ink=0x131b33,bone=0xf2f3e5,foil=0xbeccde
// Ribbed silicone, strapped nose bridge and a separate iridescent lens.
// The cap is lower at the back and closes round the ears.
export function swimmingCap(b:Batch,team:Team){
 const accent=team.stripe
 const edge=(a:number)=>.072+.083*(.5+.5*cos(a))-.02*sin(a)**2
 const pt=(a:number,h:number,d=0):[number,number,number]=>{
  const top=.23,v=(h-.12)/.11
  const u=Math.sqrt(Math.max(0,1-v*v))
  const f=1-.023*smooth(.16,.215,h)
  return [sin(a)*(.093*u*f+d),Math.min(h,top),.003-cos(a)*(.119*u+d)]
 }
 const point=(a:number,v:number,d=0)=>pt(a,edge(a)+(.23-edge(a))*v,d)
 sculpt(b,(u,v)=>point(u*TAU,v),42,14,accent,F.paint,true)
 pipe(b,t=>point(t*TAU,.006,.001),42,.00312,ink,F.rubber,6)
 for(const side of [-1,1]){
  const stripe=(u:number,v:number)=>point(side*(1.395+u*.421+v*.481),v,.00091)
  sculpt(b,stripe,5,14,ink,F.dark,side>0)
  pipe(b,t=>point(side*(1.942+t*.481),t,.0014),19,.0015,bone,F.paint,6)
  pipe(b,t=>point(side*(1.868+t*.481),t,.0015),19,.00089,ink,F.rubber,5)
  for(const j of [1,-1]){
   pipe(b,t=>{
    const a=.494+t*2.65
    return [side*.095*sin(a),.116+j*.013*t-.018*sin(t*pi),.004-.118*cos(a)]
   },25,.0032,ink,F.rubber,7)
  }
  b.place(.034*side,.114,-.099,side*.22,()=>{
   b.oval(0,0,0,.033,.0241,.013,ink,F.rubber,21,11)
   b.oval(0,.001,-.003,.0314,.0228,.0131,accent,F.paint,21,10)
   b.oval(0,.001,-.006,.0296,.0207,.0131,0x0f2934,F.glass,24,12)
   b.oval(.002*side,.004,-.0064,.024,.016,.0131,0x174c8e,F.steel,24,10)
   b.tube([-.014,.011,-.017],[.007,.012,-.018],.0011,0x67dbf5,F.silver,6)
  })
 }
 b.tube([-.014,.117,-.113],[.014,.117,-.113],.0047,ink,F.rubber,7)
}
export function teamKit(c:Cut,data:Faces,team:Team){
 const {cfg,male}=c
 const {stripe,kit}=team,base=team.second??ink
 const pool=kit==='pool',box=kit==='boxing'
 const shell=new Batch(),arms=new Batch(),legs=new Batch(),collar=new Batch()
 const width=cfg.shape*(pool?1:1.047)
 // Smooth, articulated shoulder line, fitted waist and raglan seams.
 const s=drape([[865,49,59,5],[893,124,96,7],[949,164,116,9],[1007,163,108,11],
  [1092,137+male*12,102,3],[1155,122+male*19,92,0],[1244,132+male*17,98,0],
  [1328,150+male*12,111,-4],[1387,161+male*7,114,-1],[1452,179,106,3],[1498,194,86,5],
  [1522,144,72,5],[1549,72,69,5],[1551,59,63,3]].map(([y,x,z,d])=>[y,x*width,z,d]))
 skirt(shell,s,978,1551,base,pool?C.leather:C.mesh,0,40,33)
 skirt(shell,s,1512,1551,stripe,C.crest,1.16,26,6)
 seam(shell,s,pi,998,1548,2.4,ink,C.knit,2.714,21)
 tape(shell,s,1549,3.31,bone,C.web,3,28)
 for(const side of [-1,1]){
  for(const m of [0,pi]){
   const guide=(y:number)=>m+side*(.121+1.057*smooth(1166,1437,y)-.391*smooth(1431,1527,y))
   const edge=(y:number)=>guide(y)+side*(.049+.284*smooth(1259,1397,y))
   piece(shell,s,side<0?edge:guide,side<0?guide:edge,1166,1523,stripe,C.crest,2.46,6,23)
   seam(shell,s,y=>edge(y)+side*.058,1214,1511,1.77,bone,C.trim,2.168,27)
   if(m===0)seam(shell,s,y=>guide(y)-side*.065,1287,1519,1.843,stripe,C.glow,2.115,25)
  }
  const sideLine=(y:number)=>side*(1.63+.48*sin((y-989)*.0081))
  piece(shell,s,y=>sideLine(y)-.193,y=>sideLine(y)+.193,980,1395,tone(stripe,.587),C.mesh,1.52,6,17)
  seam(shell,s,sideLine,979,1452,1.65,stripe,C.crest,3,22)
 }
 if(!pool){
  skirt(shell,s,1009,1037,stripe,C.web,2.147,27,4)
  tape(shell,s,1021,2.726,ink,C.knit,4.681,34)
 }
 const neck=drape([[1494,56,55,0],[1527,49,51,3],[1559,38,43,1]])
 skirt(collar,neck,1508,1559,cfg.skin,C.skin,0,32,8)
 c.add(B.neck,collar)
 c.add('shirt',shell)
 const hip=waist(!!male,false)
 // Share the shirt's last ring, including the thickness of the shorts.
 const band:Sample=(a,y,depth=0)=>between(hip(a,y,depth),s(a,y,depth-(pool?0:12)),smooth(889,965,y))
 const toneSkin=cfg.skin
 for(const side of [-1,1]){
  const x=c.ax*1000*side
  const g=side*pi*.5
  const covered=pool||box
  const a=drape([[883,covered?24:15,covered?29:20,-1.5],
   [928,covered?25:16+3*male,covered?33:20+4*male,-2],
   [969,covered?29:23+3*male,covered?36:28+4*male,0],
   [1014,32+3*male,37+3*male,4],[1089,43+male*5,47,5],
   [1168,37,37,3],[1239,47+male*6,49+male*6,3],[1315,51+male*7,57+male*6,0],[1411,56+male*6,61+male*4,0],
   [1464,64,67,0,-8*side],[1496,59,65,0,-17*side],[1528,25,31,0,-28*side],[1535,1,2,0,-32*side]],x)
  const style=pool?C.leather:C.nylon
  if(pool||box)skirt(arms,a,883,pool?1535:1310,pool?base:toneSkin,pool?style:C.skin,0,16,26)
  if(!pool)skirt(arms,a,1286,1535,base,style,4,18,16)
  const lo=pool?893:1287
  piece(arms,a,g-.516,g+.516,lo+44,1509,stripe,C.crest,5.341,7,21)
  tape(arms,a,lo+12,6,stripe,C.knit,5.672,21)
  seam(arms,a,g,lo+93,1461,2.413,bone,C.glow,7,16)
  tape(arms,a,lo+24,3,foil,C.trim,5.918,23)
  if(box){
   const mitt=new Batch()
   // Profile the closed fist from the impact face to the wrist. The
   // seam around the rolled edge continues under the thumb gusset.
   const roll=drape([[722,3,4,-8],[727,25,39,-7],[741,47,67,-8],[768,62,86,-8],
    [796,67,89,-7],[832,63,81,-4],[858,56,71,-1],[882,49,57,1],
    [898,45,52,1],[909,40,49,0]],x,()=>0,.868)
   skirt(mitt,roll,722,909,stripe,C.leather,0,37,28)
   const inner=-side*pi*.5
   piece(mitt,roll,inner-1.17,inner+1.17,752,891,tone(ink,1.44),C.mesh,.96,22,19)
   for(const t of [-1,1]){
    const line=(y:number)=>inner+t*(1.162+.069*sin((y-755)*.024))
    seam(mitt,roll,line,752,891,1.89,bone,C.trim,1.58,23)
    for(let j=0;j<14;j++){
     const h=758+j*9.34
     mitt.tube(roll(line(h)-t*.078,h,1.82),roll(line(h+4.48)-t*.078,h+4.48,1.82),.000814,foil,C.knit,4)
    }
   }
   const thumb=drape([[797,3,4,-68],[804,13,17,-68],[821,24,29,-68],
    [849,28,34,-65],[876,26,30,-54],[894,19,23,-42],[906,6,6,-28]],x-side*43)
   skirt(mitt,thumb,797,906,tone(stripe,.846),C.leather,0,20,13)
   seam(mitt,thumb,()=>-side*.31,803,891,1.464,ink,C.trim,1.1,16)
   for(const k of [1,-1]){
    const a0=g+.352*k
    const path=(h:number)=>g+(a0-g)*(1.-smooth(787,851,h))
    seam(mitt,roll,path,786,851,3.671,bone,C.crest,1.847,16)
    seam(mitt,roll,y=>path(y)+.094*k,805,858,.894,ink,C.trim,2.1,15)
   }
   skirt(mitt,a,882,967,ink,C.knit,20,28,9)
   piece(mitt,a,g-1.68,g+1.68,893,949,tone(stripe,.61),C.leather,23.12,22,7)
   tape(mitt,a,954,8,stripe,C.crest,21.11,21)
   tape(mitt,a,891,3,bone,C.trim,22.61,26)
   for(let k=-1;k<=1;k++)seam(mitt,a,y=>g+k*.194+(y-925)*.0061,910,937,2.61,foil,C.crest,24.238,8)
   c.add(side>0?B.wristR:B.wristL,mitt)
  }else{
   const hands=glove(data,!!male,side,toneSkin,C.skin,pool?undefined:{axis:x*.001,upper:1310,shape:a})
   hands.translate(x*.001,.9,0)
   c.add('glove',hands)
   if(pool)arms.oval(x*.001,.889,0,.022,.033,.026,toneSkin,C.skin,12,6)
  }
  const legX=c.hip*1000*side
  const leg=drape([[91,32,42,4],[171,36,42,6],[226,39,46,8],[356,58+male*6,63,8],[444,54,63,0],
   [518,51,60,-16],[606,57+male*6,69,-8],[692,68+male*6,81,-1],[800,81+male*4,87,1],
   [880,87,104,3,-13*side],[938,93,111,6,-23*side],[989,66,86,4,-26*side]],legX)
  const d=trouserSide(side,leg,band)
  function pattern(y0:number,y1:number,colour:number,mat:number,offset:number,n:number){
   // The split and shared sections must have the same vertex count.
   piece(legs,d,g-pi,g+pi,y0,gusset,colour,mat,offset,20,n)
   piece(legs,d,g-pi,g+pi,gusset,y1,colour,mat,offset,20,13)
  }
  if(pool)pattern(91,978,ink,C.leather,0,28)
  else{
   skirt(legs,d,91,714,ink,C.knit,0,18,24)
   pattern(672,978,base,C.nylon,12,9)
   tape(legs,d,676,5,stripe,C.trim,12,22)
   skirt(legs,d,109,351,bone,C.knit,4,17,9)
   tape(legs,d,332,7,stripe,C.web,6,21)
   tape(legs,d,313,3,ink,C.web,6,21)
   footwear(c,side)
  }
  if(pool){
   // Flexible toe box and a split heel on the hydrophobic training boot.
   const foot=new Batch(),h=legX*.001
   foot.oval(h,.081,.009,.042,.067,.053,base,C.leather,13,8)
   foot.oval(h,.055,-.059,.045,.044,.115,base,C.leather,15,8)
   foot.oval(h+.003*side,.049,-.129,.05,.032,.072,ink,C.knit,15,8)
   foot.oval(h,.037,-.129,.049,.019,.072,stripe,C.leather,15,7)
   foot.oval(h,.044,.013,.043,.031,.056,stripe,C.leather,13,7)
   c.add(side>0?B.ankleR:B.ankleL,foot)
   tape(legs,d,115,4,stripe,C.trim,3,22)
   const swoop=(y:number)=>g+side*.611*sin((y-371)*.0071)
   piece(legs,d,y=>swoop(y)-.077,y=>swoop(y)+.077,133,759,stripe,C.foil,1.682,4,28)
  }
  const h=pool?592:691
  piece(legs,d,g-.177,g+.177,h,933,stripe,C.trim,pool?2.2:14,4,16)
  seam(legs,d,g+side*.236,h,935,1.79,bone,C.trim,pool?2.31:14,17)
 }
 c.add('trouser',legs)
 c.add('sleeve',arms)
}
