import {Batch,V,add,sub,unit,tone,between,scale} from '../geometry'
import {RNG,sin,cos,lerp,smooth,TAU,clamp} from '../math'
import {sculpt,arc,pipe,smoothChain,pi,changeY,plus} from './loft'
import {C,B,Cut} from './cut'
import {drape,piece,skirt,seam,cord,tape,pocket,softGroove,folds,Sample,Rows,coords,Band} from './garment'
import {courier,gloves} from './flightwear'
import {Lettering} from './wordmarks'
import {selection} from '../wardrobe'
import {Faces,glove} from './facialMesh'

const black=0x0c1017,graf=0x252939,chrome=0x9faeb1,alabaster=0xeeeae4,bronze=0xb8a47f,gun=0x485467
function size(q:Band[],w:number,d:number){
 return q.map(([y,x,z,v,h])=>[y,x*w,z*d,(v||0)*d,h] as Band)
}
function patch(w:Pick<Lettering,'map'>,b:Batch,s:Sample,key:string,a:number,y:number,width:number,h:number,d:number,col:number){
 const uv=w.map.get(key)
 if(!uv)return
 // Read left to right on the outside of the coat.
 sculpt(b,(u,v)=>s(a+width*(.5-u),y+h*(v-.5),d),11,3,col,C.print,false,uv)
}
export function jacket(c:Cut,w:Pick<Lettering,'map'>,heads:Faces){
 const b=new Batch(),{id,male,fine,cfg}=c
 const {shape,coat,accent,lit,base,band}=cfg
 const sh=id===3,hm=id===1,mi=id===2,white=id===0
 // Technical underlayer continues uninterrupted through the waistband.
 const ribs=drape(size([[952,139,109,12],[1034,146,111,10],[1144,123,95,6],[1232,132,99],[1295,149,108,-3],[1362,167,117,-6],[1405,166,105,-4],[1480,166,88,2],[1537,67,64,1],[1578,56,56,-4]],shape,male?1.09:1),0,()=>0,.92)
 skirt(b,ribs,966,1543,coat,C.knit,0,24,27)
 const hem=mi?1160:sh?1038:hm?1056:1090
 const bulk=hm?1.151:sh?1.126:1.
 const section=size([
  [996,169,124,16],[1053,164,119,13],[1100,156,115,9],[1143,151,111,8],[1182,146,108,7],
  [1240,149,111,3],[1297,161,119,-2],[1355,171,128,-7],[1396,176,122,-6],[1435,180,117,-2],
  [1473,191,109,2],[1505,179,98,6],[1522,138,88,9],[1544,84,77,7],[1552,71,68,3]
 ],shape,bulk)
 const surface=drape(section,0,(u,y)=>{
  const cut=2.021*sin(6*u+sin(y*.059))*softGroove(y,1189+49*cos(3*u),118)
  const pinch=folds(u,y,hem+17,1.08)-1.667*softGroove(y,1450+55*cos(3*u),8)
  const seam=1.5*softGroove(cos(u),.88,.048)
  const tension=sin(u*2.26+.73)
  const pulled=softGroove(y,1191+64*tension,52)*cos((y-62*tension)*.125)
  const gather=softGroove(y,1278+93*sin(2*u-.9),73)*sin(y*.072+5.24*sin(4*u))
  const shoulder=softGroove(y,1447-81*sin(u*3.1),41)*sin(y*.147+3.*u)
  return 1.316*cut+pinch+seam+2.695*pulled+1.72*gather+shoulder*1.118
 },.891)
 const front=(y:number)=>mi?.26+.59*smooth(1281,1529,y):sh?.213+.364*smooth(1144,1494,y):.014+.226*smooth(1453,1539,y)
 const n=fine?63:32,m=fine?74:31
 piece(b,surface,front,y=>TAU-front(y),hem,1550,base,hm?C.nylon:mi?C.leather:C.nylon,0,n,m)
 skirt(b,surface,hem-13,hem+12,coat,C.knit,1.33,32,4)
 if(mi||sh){
  piece(b,surface,.301,TAU-.301,hem-6,hem+6,accent,C.crest,4.391,57,4)
 }
 for(const side of [-1,1]){
  // Zips, topstitched storm flaps and pockets.
  const line=(y:number)=>side*front(y)
  seam(b,surface,line,hem+2,1549,4.3,coat,C.leather,2.414,37)
  seam(b,surface,line,hem+3,1544,1.63,hm?chrome:bronze,C.chrome,5.966,37)
  seam(b,surface,y=>line(y)+side*.124,hem+1,1543,1.03,white?0xb8bdca:gun,C.web,2.1,42)
  if(fine)for(let k=hem+11;k<1537;k+=6){
   b.tube(surface(line(k)-.017,k,6.8),surface(line(k)+.017,k,6.8),.00071,chrome,C.chrome,4)
  }
  if(side===1){
   const z=surface(line(1432),1432,8)
   b.box(...z,.009,.014,.0055,0x3d4952,C.chrome)
   b.beam(z,add(z,[.002,-.036,-.007]),.006,band,C.web,.003)
  }
  const low=hem+17,high=Math.max(low+67,1263)
  const slant=(y:number)=>side*(.549+.396*(y-low)/(high-low))
  seam(b,surface,slant,low,high,6.83,coat,C.leather,1.,21)
  seam(b,surface,slant,low,high,1.718,chrome,C.chrome,7.281,21)
  const p=surface(slant(high),high,8)
  b.box(...p,.007,.018,.009,black,C.leather)
  const angled=(y:number)=>.866+.415*smooth(1210,1465,y)
  const wedge=(y:number)=>.58+.451*smooth(1339,1499,y)
  const left=(y:number)=>side>0?angled(y):TAU-pi+angled(y)*.826
  const right=(y:number)=>side>0?pi-angled(y)*.826:TAU-angled(y)
  piece(b,surface,left,right,hem+4,1484,coat,C.mesh,2.811,10,32)
  seam(b,surface,left,hem+6,1484,1.6,accent,C.crest,3.23,31)
  seam(b,surface,right,hem+4,1484,2.45,accent,C.crest,3.282,31)
  if(mi||hm||white){
   const start=(y:number)=>side>0?wedge(y):-wedge(y)-.12
   piece(b,surface,start,y=>start(y)+.111,1277,1501,white?coat:accent,C.leather,2.32,4,24)
   seam(b,surface,start,1333,1481,1.41,lit,C.glow,3.394)
  }
 }
 // A curved stand is lower at the throat and rolls back towards the
 // nape. Each cut has its own opening and amount of padding.
 const lift=sh?21:hm?16:mi?12:22
 const pad=hm?8:sh?5:0
 const collar=drape([[1498,106,92,7],[1528,99+pad,96+pad,5],[1545,84+pad,86+pad,4],[1572,77+pad,78+pad,1],[1602,74+pad,73+pad,0]],0,()=>0,.97)
 const rim:Sample=(a,y,d=0)=>{
  const p=collar(a,y,d)
  const k=clamp((y-1512)/90)
  p[1]=.001*(1512+k*(48+lift*(.655-.345*cos(a))))
  return p
 }
 const edge=(y:number)=>.089+smooth(1508,1604,y)*(mi?.847:sh?.736:hm?.546:.513)
 piece(b,rim,edge,y=>TAU-edge(y),1512,1602,coat,C.leather,0,45,13)
 piece(b,rim,edge,y=>TAU-edge(y),1511,1602,black,C.knit,-4,43,8)
 piece(b,rim,edge,y=>TAU-edge(y),hm?1565:1580,1596,mi?accent:base,C.nylon,1.34,48,4)
 pipe(b,t=>rim(lerp(edge(1601),TAU-edge(1601),t),1601,-1),51,.00338,black,C.leather,6)
 for(const side of [-1,1]){
  seam(b,rim,y=>side*edge(y),1515,1602,3.3,black,C.leather,0)
  seam(b,rim,y=>side*edge(y),1521,1597,1.31,lit,C.glow,3.36)
  for(let i=0;i<3;i++){
   const angle=side*(1.246+.137*i)
   pipe(b,t=>rim(angle+t*.049,1569+t*17,3.05),5,.001667,i===0?lit:gun,i===0?C.glow:C.chrome,5)
  }
 }
 const neck=new Batch()
 const neckshape=drape([[1491,57,54,0],[1531,48,54,1],[1563,41,47,3],[1589,40,42,2]])
 skirt(neck,neckshape,1495,1558,cfg.skin,C.skin,0,32,9)
 const jersey=drape([[1510,74,70,4],[1543,58+male*4,61+male*3,2],[1551,56+male*5,57+male*5,0],[1571,53+male*5,53+male*5,0]])
 const roll=mi?1557:sh?1552:hm?1554:1560
 skirt(neck,jersey,1511,roll,coat,C.knit,0,39,9)
 tape(neck,jersey,roll-1.4,2.77,black,C.knit,.08,39)
 tape(neck,jersey,roll-5.12,1.074,accent,C.crest,.57,39)
 c.add(B.neck,neck)
 if(sh)trench(c,surface,w)
 if(mi||hm){
  const side=hm?1:-1,guide=(y:number)=>side*(.008+.676*(y-1320)/230)
  seam(b,surface,guide,1319,1527,8.22,coat,C.web,4.124,22)
  seam(b,surface,guide,1319,1527,2.75,accent,C.foil,10.11,22)
 }
 // Chest markings and transponder.
 // On the open overcoat the forearm rests on the left panel. Fix
 // the woven plate to the inner jersey, above the crossed sleeves.
 const y=hm?1420:mi?1364:sh?1435:1406,h=mi?19:18
 const badge=hm?-.451:mi?.705:sh?0:.484,tag=sh?ribs:surface
 piece(b,tag,badge-.216,badge+.216,y-h,y+h,sh?base:coat,C.web,sh?2.4:6.981,12,7)
 patch(w,b,tag,cfg.tag,badge,y+2,.361,h*.914,sh?3.6:8.981,alabaster)
 const indicator=hm?.533:mi?-.648:sh?-.696:-.486
 for(let j=0;j<3;j++)b.oval(...surface(indicator+(hm?1:-1)*j*.075,1432,6.1),.0042,.0042,.0042,j===0?lit:accent,j===0?C.glow:C.foil,6,4)
 // Short folds and tape at the hem.
 tape(b,surface,hem-7.61,1.916,black,C.knit,3.374,57)
 if(!mi)patch(w,b,surface,'1°17′N',-1.994,hem+33,.37,18,6.,alabaster)
 regalia(c,b,w,surface)
 c.add('shirt',b)
 sleeves(c,w,heads)
}

// Back graphics wrap the body rather than floating on a planar card.
// Pairs in the drawing below are distance around the spine and height.
function regalia(c:Cut,b:Batch,w:Pick<Lettering,'map'>,s:Sample){
 const {cfg,id}=c,{base,coat,accent,lit,band}=cfg
 const patchInk=id===0?coat:id===3?0xcaa16a:alabaster
 const strip=(side:number,inner:Rows,outer:Rows,ink:number,mat:number,d:number,n=18)=>{
  const k=(curve:Rows,y:number)=>pi+side*coords(curve,y)
  const lo=inner[0][1],hi=inner[inner.length-1][1]
  const a=side>0?inner:outer,r=side>0?outer:inner
  piece(b,s,y=>k(a,y),y=>k(r,y),lo,hi,ink,mat,d,9,n)
 }
 if(id===0){
  // Cobalt ray in a dive. The narrow gaps reveal the pearl fabric.
  for(const k of [-1,1]){
   const lower:Rows=[[.034,1182],[.072,1251],[.102,1327],[.129,1391],[.472,1435],[.724,1456],[1.143,1480]]
   const upper:Rows=[[.034,1182],[.172,1238],[.296,1292],[.678,1376],[.983,1433],[1.143,1480]]
   strip(k,lower,upper,coat,C.leather,3.1,37)
   const inner:Rows=[[.072,1214],[.131,1311],[.159,1364],[.458,1402],[.968,1442]]
   const outer:Rows=[[.072,1214],[.278,1290],[.563,1352],[.878,1415],[.968,1442]]
   strip(k,inner,outer,accent,C.crest,5.236,31)
   seam(b,s,y=>pi+k*coords(inner,y),1281,1415,1.216,lit,C.glow,6.683,18)
   strip(k,[[.37,1275],[.83,1388],[.978,1404]],[[.37,1275],[.81,1356],[.978,1404]],0x9098ab,C.foil,4.306)
   strip(k,[[.413,1439],[1.09,1492]],[[.413,1439],[.924,1467],[1.09,1492]],accent,C.crest,3.812)
  }
  patch(w,b,s,'MANTA',pi,1158,.557,20,4.16,coat)
 }else if(id===1){
  courier(c,b,s,w)
 }else if(id===2){
  for(const side of [-1,1]){
   for(let j=0;j<3;j++){
    const t=j*67
    strip(side,[[.041,1214+t],[.448,1319+t],[.85,1361+t]],[[.041,1214+t],[.678,1269+t],[.85,1361+t]],j%2?0xce54cb:accent,C.foil,6.21)
    seam(b,s,y=>pi+side*(.101+.72*(y-t-1225)/143),1233+t,1369+t,1.78,lit,C.glow,7.7)
   }
  }
  patch(w,b,s,'ORCHID',pi,1201,.583,24,4.,alabaster)
 }else{
  for(let i=-2;i<=2;i++){
   const base=pi+i*.31
   for(let j=0;j<5;j++){
    const h=1191+39*j+95*cos(i*.873)
    piece(b,s,y=>base+(y-h)*.004,y=>base+.074+(y-h)*.004,h,h+36,Math.abs(i)===j?lit:band,Math.abs(i)===j?C.glow:C.foil,4.11,3,4)
   }
  }
  patch(w,b,s,'MONSOON',pi,1197,.754,22,4.771,accent)
 }
 // Articulated collar clasp with two separate contact lights.
 const u=s(pi,1485,7.)
 b.oval(...u,.024,.038,.012,coat,C.leather,11,8)
 b.box(...add(u,[0,-.012,.009]),.026,.045,.012,gun,C.ceramic)
 for(let i=0;i<3;i++)b.box(...add(u,[0,.002-i*.009,.015]),.014,.0037,.002,i?accent:lit,i?C.crest:C.glow)
 for(const k of [-1,1]){
  seam(b,s,y=>pi+k*(.261+.89*(1503-y)/66),1437,1503,1.247,id===0?0xc2ccd1:gun,C.knit,3)
 }
}
function trench(c:Cut,upper:Sample,w:Pick<Lettering,'map'>){
 const b=new Batch(),{cfg}=c
 const s=drape([[518,253,172,61],[714,218,158,44],[945,194,141,18],[1018,171,128,13],[1058,160,118,11]],0,(a,y)=>sin(a*11+y*.003)*smooth(973,544,y)*8.,.93)
 // Open front, two tails with independent swing bones.
 for(const side of [-1,1]){
  const a=(h:number)=>.186+.963*(1058-h)/540,z=(h:number)=>pi-.27*(1058-h)/533
  const u=(h:number)=>side>0?a(h):-z(h),v=(h:number)=>side>0?z(h):-a(h)
  const y=541+13*side
  piece(b,s,u,v,y,1058,cfg.base,C.nylon,0,28,23)
  piece(b,s,u,v,y,1056,cfg.coat,C.knit,-3,20,13)
  piece(b,s,u,v,y+12,y+21,cfg.accent,C.foil,1.52,28,3)
  seam(b,s,u,y,1055,2.851,cfg.coat,C.leather,0)
  seam(b,s,v,y,1055,2.851,cfg.coat,C.leather,0)
  seam(b,s,h=>side*(a(h)+.041),y+4,1059,1.19,cfg.lit,C.crest,3.)
  pocket(b,s,818,981,side*1.431,.281,cfg.coat,C.leather,9.)
  patch(w,b,s,'1°17′N',pi+side*.373,629,.393,17,5,cfg.accent)
 }
 c.add('coat',b)
}

function sleeves(c:Cut,w:Pick<Lettering,'map'>,heads:Faces){
 const b=new Batch(),{id,male,fine,cfg}=c
 const {shape,coat,accent,lit,base,band}=cfg
 for(const side of [-1,1]){
  const x=1000*side*c.ax,th=side*pi/2
  const fit=size([
   [883,37,39],[912,41,42],[956,42,46],[1013,48,52],[1071,54,58],[1134,54,59],[1171,51,58,4],
   [1209,56,63,5],[1232,56,63],[1320,58,66],[1407,61,73],[1451,64,75,1,-2*side],
   [1474,62,74,1,-5*side],[1497,53,66,1,-12*side],[1512,39,51,3,-24*side],
   [1522,20,28,6,-36*side],[1528,2,3,8,-47*side]
  ],shape*(male?.952:.912),shape*(male?.981:.937))
  const s=drape(fit,x,(a,y)=>{
   const fold=folds(a,y,1188,1.092)+folds(a,y,941,.786)
   const crease=softGroove(y,1282+47*sin(2*a),83)*sin(y*.138+4*cos(a+.756))
   return fold+1.92*sin(5*a+y*.022)*softGroove(y,1331,173)+2.53*crease
  },.947)
  // A continuous sleeve with a stitched colour transition. Two curved,
  // differently sampled layers here used to intersect at a bent elbow.
  const upper=id===1||id===2,n=fine?31:19
  skirt(b,s,886,1133,coat,C.nylon,0,n,fine?35:21)
  skirt(b,s,1133,1528,upper?base:coat,id===2?C.leather:C.nylon,0,n,fine?57:34)
  const line=(y:number)=>.726+.528*smooth(1072,1438,y)
  if(!upper)piece(b,s,y=>th-line(y),y=>th+line(y),1172,1521,base,C.nylon,3.314,17,53)
  const outer=(y:number)=>.19+.85*smooth(1165,1348,y)
  const depth=upper?4.76:6.412
  piece(b,s,y=>th-outer(y),y=>th+outer(y),1143,1313,accent,C.leather,depth,16,28)
  piece(b,s,th-.773,th+.773,1324,1337,band,C.crest,4.616,8,3)
  for(const k of [-1,1]){
   seam(b,s,y=>th+k*line(y),1169,1507,upper?.937:1.341,id===1?0x972b14:black,C.web,upper?1.28:4.913,40)
   seam(b,s,y=>th+k*outer(y),1171,1308,1.434,lit,C.glow,depth+.94,26)
  }
  piece(b,s,th-.806,th+.806,1356,1435,coat,C.web,4.787,11,6)
  patch(w,b,s,cfg.tag,th,1407,1.292,24,5.948,alabaster)
  patch(w,b,s,'1°17′N',th,1376,1.11,15,5.921,lit)
  for(let i=0;i<3;i++)piece(b,s,th-.831,th+.831,1113+i*18,1125+i*18,0x161827,C.knit,3.768,9,2)
  piece(b,s,th-.893,th+.893,949,1104,0x24242d,C.leather,4.074,8,13)
  piece(b,s,th-.646,th+.646,962,1091,id===2?band:accent,C.crest,5.476,7,11)
  piece(b,s,th-.53,th+.53,969,1089,coat,C.ceramic,6.729,6,11)
  seam(b,s,th,979,1043,2.13,lit,C.glow,7.32,9)
  const p=s(th,1058,9.1)
  b.tube(p,add(p,[side*.003,0,0]),.0065,chrome,C.chrome,9)
  skirt(b,s,889,938,black,C.knit,3.461,24,6)
  // Roll the knit over the raw edge, then turn the lining back onto
  // the wrist. It remains attached when the glove switches to a fist.
  const axis=x*.001
  sculpt(b,(u,v)=>{
   const roll=Math.min(1,v*4)*pi*.61,fold=Math.max(0,(v-.25)/.75)
   const p=s(u*TAU,889-5.2*sin(roll),-.37+3.831*cos(roll))
   const weight=fold*.999
   return [lerp(p[0],axis,weight),p[1]+fold*fold*.017,p[2]*(1-weight)]
  },24,8,black,C.knit)
  tape(b,s,893,1.71,gun,C.web,3.99,24)
  tape(b,s,912,3.291,accent,C.foil,6.32,23)
  tape(b,s,931,3.113,gun,C.leather,5.22,23)
  const hands=glove(heads,!!male,side,0x252933,C.glove)
  hands.translate(x*.001,.9,0)
  c.add('glove',hands)
  gloves(c,side)
  if(side<0){
   const center=s(th,959,9)
   b.tube(center,add(center,[-.012,0,0]),.02341,0x111111,C.ceramic,12)
   b.tube(add(center,[-.012,0,0]),add(center,[-.014,0,0]),.0218,gun,C.chrome,16)
   b.tube(add(center,[-.014,0,0]),add(center,[-.015,0,0]),.01871,black,C.ceramic,21)
   pipe(b,t=>add(center,[-.015,.014*sin(t*5.2),.014*cos(t*5.2)]),19,.00154,lit,C.glow,5)
  }
 }
 c.add('sleeve',b)
}
export function setPalette(c:Cut,kit:number){
 if(!kit)return
 const [base,lining,lit,belt,coat,,,,,band]=selection(kit).swatch
 c.cfg={...c.cfg,base,coat,accent:lining,lit,band:band||belt}
}
