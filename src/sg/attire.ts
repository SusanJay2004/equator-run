import {Batch,add,tone,type V} from '../geometry'
import {sin,cos,TAU,smooth,lerp} from '../math'
import {B,C,type Cut} from './cut'
import {drape,piece,skirt,seam,tape,pocket,folds,softGroove} from './garment'
import {glove,type Faces} from './facialMesh'
import {pipe,stroke} from './loft'

export type Passenger={n:number,skin:number,hair:number,age:number,palette:readonly number[]}
const smoke=0x201e26,ink=0x101319,gold=0xecbd68,metal=0xb2b5b8
// The six jackets use the original ticket illustrations as a costume chart.
// The same articulated suit can walk to a kerb, crouch, then sit in a cabin.
export function tailoring(c:Cut,data:Faces,style:Passenger){
 const {n,skin,palette:sw}=style
 const [cloth,trim,accent,liner]=sw
 const denim=n===5,tee=n===4,kopi=n===0,flower=n===1,film=n===3,audio=n===2
 const open=denim||audio
 const b=new Batch(),arm=new Batch(),neck=new Batch()
 const size=(c.male?1.095:1.007)*(kopi?1.069:1)
 const form=drape([[961,172*size,132,11],[1030,181*size,147,9],[1088,175*size,142,8],
  [1174,155*size,117,8],[1268,161*size,114,1],[1347,176*size,132,-7],
  [1402,181*size,123,-5],[1477,189*size,104,2],[1512,175*size,84,5],
  [1535,121,78,4],[1547,72,66,1],[1561,54,61,0]],0,
  (a,y)=>folds(a,y,1091+18*sin(a*7),1.87)+softGroove(y,1187,144)*2.829*cos(7*a-y*.02)+1.14*cos(10*a+1.7*sin(.049*y)),.935)
 const front=(h:number)=>open?.289+.328*smooth(1323,1532,h):.006+(tee?.634:.393)*smooth(tee?1406:1441,1543,h)
 const collar=kopi?trim:cloth
 const inner=denim?0xd54d1d:open?0x141725:tee?0x242438:skin
 // Limit the lining to the opening. A coarse extra cylinder under the
 // entire shirt pierced the outer folds at the belt during a shoulder turn.
 piece(b,form,-1.12,1.12,open?975:1399,1557,inner,tee||open?C.knit:C.skin,-12.81,22,24)
 skirt(b,form,1529,1556,inner,tee||open?C.knit:C.skin,-5.28,35,6)
 piece(b,form,front,h=>TAU-front(h),981,1554,cloth,C.knit,0,38,42)
 tape(b,form,991,1.71,tone(cloth,.87),C.web,1.9)
 if(kopi||flower){
  // Subtle woven check across the smock.
  for(let h=1022;h<=1452;h+=41)tape(b,form,h,1.03,tone(cloth,.869),C.knit,1.71)
  for(let i=0;i<17;i++)seam(b,form,(i+.5)*TAU/17,1005,1472,1.14,tone(cloth,1.088),C.knit,1.94,13)
 }
 for(const dir of [-1,1]){
  const line=(y:number)=>dir*front(y)
  seam(b,form,line,981,1550,3.63,tee?tone(cloth,.792):cloth,C.knit,2.95,29)
  seam(b,form,y=>line(y)+dir*.049,990,1543,.827,denim?0xb48454:tone(cloth,.827),C.web,3.49,24)
  if(!tee){
   const lapel=(y:number)=>.032+.213*smooth(1457,1551,y)
   const a=(y:number)=>line(y)+dir*lapel(y)
   const e=(y:number)=>line(y)+dir*(lapel(y)+.01+.569*smooth(1430,1516,y))
   piece(b,form,dir<0?e:a,dir<0?a:e,1432,1546,collar,C.knit,8.1,13,11)
   seam(b,form,e,1437,1545,1.74,tone(collar,.871),C.knit,8.91)
   seam(b,form,a,1437,1545,1.56,tone(collar,1.11),C.knit,9.6)
  }
  if(film||audio||denim){
   const end=denim?(dir<0?1:0):1
   if(end){
    const strap=(y:number)=>dir*(denim?.919-.00411*(1490-y):.814+.00071*(y-1340))
    const w=denim?.153:audio?.173:.064
    piece(b,form,y=>strap(y)-w,y=>strap(y)+w,995,1523,denim?0x56272a:smoke,C.web,11.6,7,17)
    for(let y=1022;y<=1513;y+=denim?36:71){
     if(!denim&&y<1300)continue
     piece(b,form,y=>strap(y)-w,y=>strap(y)+w,y,y+(denim?14:4),denim?0xeec18d:0x535c59,C.web,13.8,6,2)
    }
   }
  }
  if(film||audio){
   const strap:V=[dir*.117,1.527,.008]
   stroke(b,[[dir*.119,1.437,-.097],strap,[dir*.125,1.446,.113]],.012,smoke,C.leather,6)
  }
  if(kopi){
   seam(b,form,y=>dir*(.831+.017*sin(y*.04)),1182,1512,9.63,0x551e25,C.web,6.46)
  }
 }
 if(!tee&&!open)for(let j=0;j<6;j++){
  const y=1059+j*75,at=form(.026,y,6)
  b.tube(at,add(at,[0,0,-.005]),.00677,kopi?trim:metal,C.crest,8)
 }
 if(flower||film||tee||denim)pocket(b,form,1280,1397,.592,.284,tone(cloth,.937),C.knit,3.2)
 if(flower){
  const p=form(.552,1432,16)
  for(let j=0;j<11;j++){
   const a=TAU*j/11,t:V=add(p,[.022*cos(a),.022*sin(a),0])
   b.tube(p,t,.0082,j%2?0xffa922:0xf4680d,C.crest,5,.005)
  }
  b.oval(...add(p,[0,0,-.006]),.011,.012,.005,0x833d11,C.knit,8,5)
  for(const k of [-1,1])b.beam(form(.57,1395,8),form(.574+k*.18,1418,12),.014,0x467054,C.knit,.007)
 }
 if(tee){
  const q=form(.562,1374,10)
  b.box(...q,.067,.047,.005,0xe2e5e9,C.ceramic,-.36)
  b.box(...add(q,[-.017,.002,-.011]),.019,.022,.004,0x213840,C.crest)
  for(const y of [-.006,.002,.009])b.box(...add(q,[.006,y,-.004]),.026,.003,.003,0x453a73,C.web)
  b.box(...add(q,[0,.022,0]),.017,.024,.01,metal,C.chrome)
 }
 if(kopi){
  piece(b,form,-1.056,1.056,981,1193,0x641f21,C.knit,7.123,17,19)
  seam(b,form,.854,992,1188,1.3,trim,C.web,8.7)
  pocket(b,form,1036,1131,-.421,.312,0x792725,C.knit,8.36)
  tape(b,form,1183,4.,tone(cloth,.672),C.web,9)
 }
 if(film){
  const pos:V=[0,1.281,-.157]
  for(const k of [-1,1])stroke(b,[[k*.114,1.45,-.105],[k*.103,1.362,-.128],[k*.066,1.297,-.155]],.007,liner,C.web,5)
  b.box(...pos,.145,.093,.061,ink,C.leather)
  for(const y of [-.042,.032])b.box(...add(pos,[0,y,0]),.147,.012,.063,metal,C.chrome)
  b.box(...add(pos,[0,.046,0]),.066,.03,.054,ink,C.ceramic)
  const f=(z:number):V=>add(pos,[0,0,-z])
  b.tube(f(.025),f(.091),.036,0x1a2028,C.ceramic,17)
  for(let j=0;j<7;j++)b.tube(f(.049+j*.006),f(.051+j*.006),.037,j===6?metal:0x404344,C.chrome,17)
  b.tube(f(.088),f(.094),.029,0x203148,C.chrome,17)
 }
 if(audio){
  pipe(b,t=>[.084*cos(TAU*t),1.509+.066*sin(TAU*t),.103*sin(TAU*t)],21,.013,ink,C.leather,8)
  for(const k of [-1,1]){
   const p:V=[k*.081,1.459,-.095],q:V=[k*.126,1.451,-.107]
   b.tube(p,q,.048,ink,C.leather,16)
   b.tube(q,add(q,[k*.008,0,-.002]),.044,0x793526,C.ceramic,14)
   b.tube(q,add(q,[k*.011,0,-.003]),.035,smoke,C.ceramic,14)
  }
 }
 const neckline=drape([[1478,61,59,1],[1517,51,54,3],[1559,38,43,1]])
 skirt(neck,neckline,1478,1559,skin,C.skin,0,32,8)
 if(!tee){
  const rim=drape([[1515,88,82],[1545,75,74,4],[1571,73,71,7]])
  const openEdge=(y:number)=>.524+.592*(1-smooth(1517,1566,y))
  piece(b,rim,openEdge,y=>TAU-openEdge(y),1517,1567,collar,C.knit,0,32,11)
  pipe(b,t=>rim(.524+t*(TAU-1.048),1567,0),31,.00175,tone(collar,1.134),C.knit,6)
 }
 c.add(B.neck,neck)
 c.add('shirt',b)
 for(const dir of [-1,1]){
  const ax=c.ax*1000*dir
  const shirt=!open&&!film
  const m=drape([[879,17,21],[926,16+3*c.male,19+4*c.male,-2],[956,22+3*c.male,27+4*c.male,0],[1012,32+4*c.male,39+5*c.male,3],[1093,42+4*c.male,46+5*c.male,3],[1174,39+3*c.male,41+5*c.male,7],[1253,49+4*c.male,53+5*c.male,5],[1331,56,62],[1419,63,69],[1477,67,73,0,-dir*6],[1512,56,65,0,-dir*21],[1531,31,43,3,-dir*48],[1541,3,6,4,-dir*67]],
    ax,(u,y)=>shirt?0:folds(u,y,969,1.05)+folds(u,y,1174)+1.6*sin(y*.036+4*u)*softGroove(y,1320,71))
  const short=shirt?1266:film?1082:908
  skirt(arm,m,short,1545,cloth,C.knit,4.16,22,26)
  skirt(arm,m,short,short+28,tone(cloth,.881),C.knit,6.4,20,4)
  tape(arm,m,short+6,1.46,tone(cloth,.713),C.knit,7.4)
  if(dir>0){
   skirt(arm,m,947,961,denim?liner:smoke,C.leather,8.71,19,5)
   const v=m(1.57,954,11)
   arm.tube(v,add(v,[.008,0,0]),.016,gold,C.chrome,14)
   arm.tube(v,add(v,[.01,0,0]),.012,accent,C.ceramic,14)
  }
  const hand=glove(data,!!c.male,dir,skin,C.skin,{axis:ax*.001,upper:Math.max(short+24,942),shape:m})
  hand.translate(.001*ax,.90,0)
  c.add('glove',hand)
 }
 c.add('sleeve',arm)
}
