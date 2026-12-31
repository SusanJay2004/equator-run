import * as T from 'three'
import {Batch,V,add,between,sub,cross,unit,color} from '../geometry'
import {lerp,clamp,cos,sin,smooth,RNG,TAU} from '../math'
import {Variant,material as M,tailor,lining,belt,shell,piping,skin,lip,shoe,hair,print,pearl,black} from '../seams'
import {tailoring} from '../tailor'
import {streetwear} from '../streetwear'
import {npcLook,design,Garment} from '../silhouette'
import {M as faceCode} from './costume'
import {eyes,faceCoordinates} from './portrait'
import {incisors,jawWeights} from './jaw'
import {drape,piece,skirt,seam,tape,pocket} from './garment'
import {streetHair} from './streetHair'
import {cityWear} from './cityWear'
import {shareSeams} from './shareSeams'
import {Faces,conform,surfaceMesh,refine} from './facialMesh'
import {offset} from './coach'
import {pi,pipe,sculpt,bezier,arc,changeY,smoothChain} from './loft'
const ink=0x19171d
export function residentFace(id:number,data:Faces,close=false){
 const {points:base,quads,rims}=data.heads
 const {points,faces}=close?refine(base[id],quads):{points:base[id],faces:quads}
 const coord=faceCoordinates(data,id,close)
 const skinMesh=surfaceMesh(points,faces,skin,faceCode.face,coord)
 // The skin swatch lives in the pose texture. Pack cavity, jaw and
 // oral lining into the three otherwise unused tint components.
 const tint=skinMesh.getAttribute('tint')
 const weights=jawWeights(data,id,close)
 for(let i=0;i<coord.length;i++)tint.setXYZ(i,coord[i][2],weights[i][1],weights[i][2])
 const b=new Batch()
 const attach=eyes(b,id,points,rims,conform(points,faces),close)
 incisors(b,base[id])
 b.oval(0,[.048,.045,.048,.046][id],-.078,.027,.011,.012,0x281620,M.shade,12,6)
 const details=b.geometry()
 attach(details)
 shareSeams(details)
 return join([[1,skinMesh],[1,details]])
}
function join(parts:[number,T.BufferGeometry][]){
 const geom=new T.InstancedBufferGeometry()
 let n=0,m=0
 for(const [,g] of parts){n+=g.getAttribute('position').count;m+=g.getIndex()!.count}
 const data=new Float32Array(n*13),index=n<65536?new Uint16Array(m):new Uint32Array(m)
 let offset=0,head=0
 for(const [j,g] of parts){
  const p=g.getAttribute('position'),dir=g.getAttribute('normal'),rgb=g.getAttribute('tint'),tex=g.getAttribute('uv'),finish=g.getAttribute('surface')
  for(let i=0;i<p.count;i++){
   const t=13*(i+offset)
   data[t]=p.getX(i);data[t+1]=p.getY(i);data[t+2]=p.getZ(i)
   data[t+3]=dir.getX(i);data[t+4]=dir.getY(i);data[t+5]=dir.getZ(i)
   data[t+6]=rgb.getX(i);data[t+7]=rgb.getY(i);data[t+8]=rgb.getZ(i)
   data[t+9]=tex.getX(i);data[t+10]=tex.getY(i);data[t+11]=finish.getX(i);data[t+12]=j
  }
  for(const v of g.getIndex()!.array)index[head++]=offset+v
  offset+=p.count
  g.dispose()
 }
 const buf=new T.InterleavedBuffer(data,13)
 for(const [a,n,k] of [['position',3,0],['normal',3,3],['tint',3,6],['uv',2,9],['surface',1,11],['joint',1,12]] as const)
  geom.setAttribute(a,new T.InterleavedBufferAttribute(buf,n,k))
 geom.setIndex(new T.BufferAttribute(index,1))
 return geom
}
function headwear(head:Batch,q:Variant){
 const {style,femme,design}=q
 const near=q.level===2
 const n=near?28:12
 if(!near){
  tailor(head,[[.0,.032,.031,-.061],[.033,.064,.072,-.036],[.091,.079,.101,-.014],[.149,.081,.096,-.006],[.199,.06,.07]],skin,M.face,10,true)
  for(const k of [-1,1]){
   head.beam([k*.015,.117,-.111],[k*.05,.117,-.093],.007,ink,M.brow)
   head.beam([k*.016,.132,-.106],[k*.055,.132,-.082],.006,hair,M.brow)
  }
  head.oval(0,.049,-.109,.023,.005,.004,lip,M.cheek,7,4)
  head.oval(0,.081,-.108,.011,.019,.014,skin,M.face,6,4)
 }
 const long=style===7||style===1
 const hood=style===9,cap=style===5||style===4
 const col=hood?lining:cap?shell:hair
 const crown=(a:number,v:number,h=0):V=>{
  const t=cos(a),z=sin(a)
  const rim=clamp(.425+1.171*smooth(-.12,.94,t)-.096*cos(3*a),.4,1.41)
  const angle=lerp(-.417+.75*rim,1.561,v)
  const rx=.094+(style===10?.021:hood?.011:0)
  const x=(rx+h)*z*cos(angle)
  return [x,.111+(.132+h)*sin(angle)-.008*t*v,.008-(.122+h)*t*cos(angle)]
 }
 sculpt(head,(s,t)=>crown(TAU*s,t),n,near?11:5,col,M.hair)
 const locks=new RNG(1467+design)
 if(hood||long){
  const lower=(s:number,t:number):V=>{
   const a=lerp(.729,TAU-.729,s),p=crown(a,.213,.003)
   const y=lerp(hood?-.109:style===7?-.049:.018,p[1],t)
   const r=.113+.026*(1-t)+.004*cos(a*28)
   const u=sin(a)*r+.007*cos(t*6+a)
   const z=.031-cos(a)*(.109+.037*(1-t))
   return [lerp(u,p[0],t*t*t),y+.007*sin(a*17.6+.42)*(1-t),lerp(z,p[2],t*t*t)]
  }
  sculpt(head,lower,n,near?10:4,col,hood?M.textile:M.hair)
  if(hood){
   pipe(head,t=>lower(t,.017),14,.018,lining,M.textile)
   for(const k of [0,1])pipe(head,t=>lower(k,t),8,.009,lining,M.textile)
  }else if(near){
   for(let i=0;i<24;i++){
    const a=i/23
    pipe(head,t=>lower(clamp(a+.014*sin(t*4+7*a)),t),8,t=>.0089*Math.max(.12,sin(pi*t)),hair,M.hair,4)
   }
  }
 }
 for(const k of [-1,1]){
  if(style===8){
   head.oval(.091*k,.093,.006,.033,.061,.047,ink,M.rubber,10,6)
   head.oval(.111*k,.093,.006,.015,.04,.037,piping,M.glow,9,6)
   pipe(head,t=>crown(k*pi*.5,t,.006),9,.011,black,M.rubber,4)
  }
  if(near&&femme&&!hood)head.oval(.081*k,.06,-.003,.005,.014,.005,0xccad70,M.metal,6,5)
  if([4,8,13,14].includes(design)){
   head.oval(.035*k,.112,-.108,.032,.019,.011,0x182029,M.glass,11,6)
   head.beam([.061*k,.111,-.108],[.091*k,.109,.0],.004,steel,M.metal)
   head.beam([.011*k,.114,-.116],[0,.115,-.116],.003,steel,M.metal)
  }
 }
 if(style===10){
  for(let i=0;i<(near?53:11);i++){
   const u=crown(i*2.399,locks.range(.04,.88))
   const radius=locks.range(.018,.034)
   head.oval(...u,radius,radius*.874,radius,hair,M.hair,6,4)
  }
 }else if(style===2||style===3){
  head.oval(0,.204,.113,.051,.056,.046,hair,M.hair,11,6)
  if(style===3)pipe(head,bezier([0,.207,.124],[.013,.18,.2],[.048,.073,.189],[.027,-.049,.194]),10,t=>.041-.023*t,hair,M.hair,8)
 }else if(cap){
  head.oval(0,.18,.009,.104,.077,.122,shell,M.textile,14,6)
  head.oval(0,.165,-.106,.102,.009,.072,shell,M.textile,13,5)
 }else if(style===6){
  head.cyl(0,.173,.015,.172,.014,0xb78242,M.textile,23,.178)
  head.cyl(0,.205,.013,.121,.071,0xce9c5a,M.textile,20,.104)
  head.cyl(0,.192,.013,.117,.02,belt,M.textile,16)
 }else if(near&&!hood){
  for(let i=0;i<44;i++){
   const u=(i+locks.next()*.78)/44*TAU,v=locks.range(.002,.009)
   const sweep=(style===0?.676:.345)*sin(u*.5)
   const stripe=(t:number)=>crown(u+sweep*t,t*.827,.0017+v*sin(pi*t))
   pipe(head,stripe,7,t=>.00187+.00724*sin(pi*t),hair,M.hair,4)
  }
 }
}
const steel=0xbbc3c3

function office(q:Variant){
 const b=new Batch(),fine=q.level===2,woman=q.femme
 const n=fine?26:14
 const contour=smoothChain([
  [woman?.214:.232,-.051,.187],[.197,.043,.157],[woman?.137:.158,.147,.112],
  [woman?.149:.165,.219,.119],[woman?.175:.182,.317,woman?.137:.126],
  [woman?.184:.213,.401,.116],[woman?.183:.202,.438,.099],[.111,.478,.081],[.062,.493,.061]
 ])
 const point=(a:number,t:number,extra=0):V=>{
  const [rx,y,rz]=contour(t)
  const pinch=.0035*sin(15.*a+t*7.)+.0014*cos(34*a-t*8)
  const dr=extra+pinch*(1-smooth(.23,.46,y))
  const x=sin(a)*(rx+dr)
  const z=-cos(a)*(rz+dr)-.005*smooth(.11,.31,y)
  return [x,y,z]
 }
 sculpt(b,(u,v)=>point(TAU*u,v),n,fine?27:13,shell,0,true)
 tailor(b,[[-.069,.137,.101,.01],[-.017,.165,.131],[.066,.152,.111]],0x104,M.textile,n,true)
 b.cyl(0,.492,0,woman?.056:.063,.132,skin,M.face,n,woman?.043:.053)
 tailor(b,[[.449,.109,.091],[.473,.097,.08],[.49,.082,.076],[.512,.078,.072]],lining,M.thread,n,true)
 b.cyl(0,.51,0,.079,.005,shell,M.thread,n,.078)
 // Shirt insert, collar and notched lapels lie on successive shells.
 const angular=(t:number)=>.003+.542*t+.12*t*t
 const shirt=(u:number,t:number)=>point((u*2-1)*angular(t),lerp(.339,.995,t),.003)
 sculpt(b,shirt,8,17,lining,0,true)
 if(!woman){
  const tie=(u:number,t:number)=>point((u*2-1)*(.024+.089*sin(pi*t)),lerp(.371,1,t),.005)
  sculpt(b,tie,5,12,belt,0,true)
  b.oval(0,.459,-.104,.016,.02,.008,piping,M.thread,8,4)
 }
 for(const k of [-1,1]){
  const flap=(u:number,t:number)=>{
   const tip=.07+.347*Math.pow(t,1.11)
   const h=lerp(.322,.759,t)+u*(.016+.029*t)
   const f=t<.76?t*.79:.6+(t-.76)*1.66
   return point(k*(angular(f)-.072+u*tip),h,.01+.009*sin(pi*u)+.005*t)
  }
  sculpt(b,flap,7,12,shell,M.welt,k>0)
  pipe(b,t=>flap(.98,t),11,.0018,print,M.thread,4)
  const turn=(u:number,t:number)=>{
   const a=lerp(.31,.754,t)+(.221+.156*t)*u
   return point(k*a,.972-.211*t+.018*u,.012+.008*sin(pi*u))
  }
  sculpt(b,turn,7,7,shell,M.welt,k<0)
  pipe(b,t=>turn(1,t),7,.002,print,M.thread,4)
  const edge=(t:number)=>point(k*(.584*t-.069),lerp(.34,.978,t),.01)
  pipe(b,edge,11,.0029,shell,M.thread,4)
  const pocket=(u:number,v:number)=>point(k*(.312+u*.585),.241+v*.031+u*.037,.0031)
  sculpt(b,pocket,6,2,shell,12,k>0)
  pipe(b,t=>pocket(t,1),6,.0021,belt,M.thread,4)
  pipe(b,t=>point(k*1.42,lerp(.01,.753,t),.0006),22,.0016,lining,M.thread,4)
  if(fine)for(let j=0;j<2;j++){
   b.oval(...point(k*.126,.266-.069*j,.006),.007,.007,.005,0xc8a36f,M.metal,8,5)
  }
 }
 const pin=point(-.64,.658,.032)
 b.oval(...pin,.011,.012,.006,0xc1ba9e,M.metal,9,6)
 b.oval(...offset(pin,0,0,-.005),.006,.007,.003,piping,M.glow,8,5)
 return b
}
export function streetDress(index:number,lod:number,faces?:Faces,articulate=false){
 const q=npcLook(index,lod)
 if(lod===2){
  const head=new Batch()
  streetHair(head,q)
  const mesh=join(cityWear(q,head,faces,articulate))
  shareSeams(mesh)
  return mesh
 }
 q.player=false
 const model=lod===0?streetwear(q):{...tailoring(q),head:new Batch()}
 if(lod>0&&q.top===7)model.body=office(q)
 const {head,body,legs,arms}=model
 if(lod!==0)headwear(head,q)
 if(lod>0){
  const accent=[2,6,10,13].includes(index)
  if(accent){
   for(const s of [-1,1]){
    body.beam([s*.042,.407,-.142],[s*.016,.359,-.139],.007,piping,M.glow)
    const p=arms[s===1?1:0][1]
    p.cyl(0,-.185,.0,.054,.028,belt,M.rubber,9)
    p.cyl(0,-.189,.0,.055,.006,piping,M.glow,9)
   }
  }
  if(index===2||index===11){
   body.beam([-.042,.468,-.087],[0,.312,-.158],.009,piping,M.thread)
   body.beam([.043,.469,-.082],[0,.312,-.158],.009,piping,M.thread)
   body.box(0,.287,-.158,.049,.069,.003,pearl,M.rubber)
   body.box(0,.289,-.16,.028,.017,.003,hair,M.thread)
  }
 }
 const layers=[body,head,legs[0][0],legs[0][1],arms[0][0],arms[0][1],legs[1][0],legs[1][1],arms[1][0],arms[1][1],legs[0][2],legs[1][2]]
 return join(layers.map((b,i)=>[i,b.geometry()]))
}

// A shaped carrier worn over the civilian skeleton, including a body
// camera and reflective lettering which follows the curve of the back.
export function patrolPin(cap:Batch){
 const plate=0x1a3247,brite=0xcfebef
 cap.oval(0,.191,-.106,.015,.018,.004,0xefbd5f,M.metal,10,6)
 cap.oval(0,.191,-.109,.011,.014,.004,plate,M.metal,9,6)
 for(const k of [-1,1])cap.tube([.008*k,.194,-.113],[0,.184,-.114],.0027,brite,M.thread,5)
}
export function officerKit(){
 const b=new Batch(),cap=new Batch()
 const cloth=0x122237,plate=0x1a3247,rim=0x405d6b,brite=0xcfebef,tag=0x75cef6
 const vest=drape([[45,172,129,7],[119,171,124,2],[182,162,119,-1],[241,166,127,-4],
  [321,184,148,-5],[356,191,141,-4],[409,192,127,2],[432,190,108,3],
  [451,170,97,3],[473,138,81,4],[482,99,76,3]],0,()=>0,.844)
 const edge=(h:number)=>1.383-.54*smooth(298,391,h)
 skirt(b,vest,87,253,cloth,31,0,26,8)
 for(const a of [0,pi]){
  const front=a===0
  piece(b,vest,h=>a-edge(h),h=>a+edge(h),229,427,plate,31,1.41,19,11)
  for(const side of [-1,1]){
   const strap=(h:number)=>a+side*(.627+.43*smooth(352,477,h))
   piece(b,vest,h=>strap(h)-.172,h=>strap(h)+.172,285,472,cloth,35,5.12,6,8)
   piece(b,vest,h=>strap(h)-.141,h=>strap(h)+.141,396,407,brite,M.thread,6.72,6,1)
   seam(b,vest,strap,417,472,2.37,tag,M.glow,7.45,8)
  }
  for(const y of [158,194,230]){
   piece(b,vest,a-1.36,a+1.36,y,y+20,plate,36,3.71,17,2)
   for(let j=-5;j<=5;j++)piece(b,vest,a+j*.245-.009,a+j*.245+.008,y,y+20,cloth,35,5.9,1,1)
  }
  const f=front?.54:.61
  piece(b,vest,a-f,a+f,326,394,0x0d1925,35,8.41,12,4)
  piece(b,vest,a-f,a+f,311,321,tag,M.glow,8.41,13,1)
  const glyphs=[[6,5,6,4,4],[2,5,5,5,2],[4,4,4,4,7],[7,2,2,2,7],[3,4,4,4,3],[7,4,6,4,7]]
  for(let j=0;j<6;j++)for(let y=0;y<5;y++)for(let x=0;x<3;x++){
   if(glyphs[j][y]&(4>>x)){
    const u=a-(j*4+x-11)*.037
    const h=376-9*y
    piece(b,vest,u-.0187,u+.0187,h,h+9.34,brite,M.thread,10.42,1,1)
   }
  }
 }
 for(const h of [62,94,123])tape(b,vest,h,3.4,plate,35,5.42,27)
 skirt(b,vest,61,95,cloth,M.rubber,5.57,29,3)
 b.box(0,.078,-.134,.072,.042,.018,rim,M.metal)
 b.box(0,.078,-.144,.051,.029,.009,cloth,35)
 for(const k of [-1,1]){
  pocket(b,vest,65,153,.744*k,.194,plate,31,22)
  pocket(b,vest,126,223,2.034*k,.223,plate,31,17)
  piece(b,vest,.744*k-.179,.744*k+.179,130,155,cloth,35,24,6,2)
 }
 b.box(-.039,.272,-.156,.046,.064,.03,0x09151d,M.rubber)
 b.box(-.039,.259,-.172,.042,.022,.004,rim,M.metal)
 b.oval(-.039,.284,-.172,.013,.013,.006,0x163755,M.glass,10,5)
 b.oval(-.026,.268,-.176,.002,.002,.002,0xff6731,M.glow,6,4)
 b.box(.052,.273,-.154,.084,.028,.009,rim,M.metal)
 for(let j=0;j<4;j++)b.box(.029+.016*j,.273,-.16,.009,.018,.004,j<2?tag:cloth,M.thread)
 patrolPin(cap)
 return join([[0,b.geometry()],[1,cap.geometry()]])
}
export function parasol(){
 const b=new Batch(),h=.814
 const rib=(i:number,t:number):V=>{
  const a=TAU*i/10,r=.609*t
  return [r*sin(a)-.213*t*t,h-.235*t**1.74-.024*sin(pi*t),r*cos(a)+.124*t]
 }
 for(let i=0;i<10;i++){
  const surface=(u:number,t:number)=>{
   const v=between(rib(i,t),rib(i+1,t),u)
   v[1]+=.027*sin(pi*u)*t
   return v
  }
  sculpt(b,surface,3,5,i===0||i===5?piping:lining,M.textile)
  pipe(b,t=>changeY(rib(i,t),-.004),6,.004,belt,M.metal,4)
  pipe(b,t=>surface(t,1),4,.006,i%2?piping:shell,M.glow,3)
 }
 b.tube([0,-.11,0],[0,h+.026,0],.008,steel,M.metal,7)
 b.cyl(0,-.035,0,.017,.193,belt,M.rubber,8)
 return join([[12,b.geometry()]])
}
export function phoneMesh(){
 const b=new Batch()
 // Black ceramic, a machined edge with antenna breaks and three folded
 // lenses. The flat portion of the back is reserved for the fingertips.
 const ring=(inset:number,z:number)=>{
  const pts:V[]=[]
  for(let corner=0;corner<4;corner++)for(let j=0;j<=6;j++){
   const a=(corner+j/6)*Math.PI/2
   const x=(corner===1||corner===2?-1:1)*.0287
   const y=(corner<2?1:-1)*.0662
   pts.push([x+cos(a)*(.0088-inset),y+sin(a)*(.0088-inset),z])
  }
  return pts
 }
 const bands=[ring(.0023,-.0043),ring(.0005,-.0036),ring(0,-.0029),ring(0,.0031),
  ring(.00052,.0037),ring(.0018,.0046)]
 const n=bands[0].length
 for(let i=0;i<n;i++){
  const k=(i+1)%n
  b.tri([0,0,-.0043],bands[0][k],bands[0][i],0x263440,50)
  b.tri([0,0,.0046],bands[5][i],bands[5][k],0x06080d,50)
  for(let j=0;j<bands.length-1;j++){
   const a=bands[j],z=bands[j+1]
   b.quad(a[i],a[k],z[k],z[i],j===2?0x617386:j===1?0xc3d2d1:0x424650,M.metal)
  }
 }
 b.panel(0,0,.00482,.0658,.138,Math.PI,0xffffff,48)
 for(const [x,y] of [[.022,.0602],[.022,.044],[.0078,.0521]]){
  const at=(z:number):V=>[x,y,z]
  b.tube(at(-.0041),at(-.0082),.0076,0x10131a,M.rubber,14,.0072)
  b.tube(at(-.0079),at(-.0092),.00728,0x96a9af,M.metal,16,.00674)
  b.tube(at(-.009),at(-.0095),.0064,0x0c0e12,M.rubber,16)
  b.tube(at(-.0094),at(-.0097),.0051,0x1a3762,49,16)
  b.tube(at(-.00965),at(-.00984),.0032,0x07090e,50,13)
  b.oval(x+.0024,y+.0028,-.00975,.00065,.00065,.00016,0xa8f4ef,M.metal,6,3)
 }
 b.tube([.0078,.065,-.004],[.0078,.065,-.0054],.0032,0xeeddbc,M.metal,13)
 b.tube([-.013,.065,-.004],[-.013,.065,-.0053],.0016,0x0f131a,M.rubber,8)
 for(const k of [-1,1]){
  b.box(k*.03772,.031,0,.00069,k===1?.012:.026,.0034,steel,M.metal)
  for(const y of [-.058,.059])b.box(k*.03741,y,0,.00033,.0011,.00647,0x16181b,M.rubber)
 }
 b.box(0,.066,.005,.0144,.0028,.00068,0x070710,M.rubber)
 b.tube([.0041,.066,.0051],[.0041,.066,.00555],.00112,0x274672,49,9)
 // Flush, split equator emblem on the back.
 for(const side of [-1,1]){
  for(let j=0;j<7;j++){
   const hex=(t:number):V=>[side*.0059*cos(t),.019+side*.0059*sin(t),-.00441]
   b.beam(hex(-1.224+j*.35),hex(-1.224+(j+1)*.35),.00087,steel,M.metal,.00033)
  }
 }
 b.beam([-.008,.019,-.00449],[.008,.019,-.00449],.00071,steel,M.metal,.0003)
 return join([[12,b.geometry()]])
}
