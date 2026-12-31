import {Batch,V,add,between,tone} from '../geometry'
import {TAU,sin,cos} from '../math'
import {frontAxis,frontGuest,frontCoat,frontHinge,frontLatch} from './trafficSeats'
import {foldedLeg} from './seated'
import {driverHead,driverStyle} from './driverHead'
import type {Faces} from './facialMesh'
import {G} from './bodies'
import {pipe,sculpt,bezier,smoothChain} from './loft'
import type {Envelope} from './vehicleSize'

const trim=0x171b24,satin=0x4c515b,carbon=0x101217
function ring(c:V,a:number):V{
 const y=.166*sin(a)
 return add(c,[.166*cos(a),.878*y,-.391*y])
}

function steering(b:Batch,c:V){
 pipe(b,t=>ring(c,t*TAU),36,.0178,trim,G.dark,8)
 const hub=add(c,[0,-.021,-.039])
 b.tube(hub,add(hub,[0,-.076,-.263]),.045,carbon,G.dark,9,.069)
 b.oval(...hub,.079,.069,.047,trim,G.dark,10,5)
 for(const side of [-1,1]){
  const p=ring(c,side>0?-.115:Math.PI+.115)
  b.beam(p,hub,.037,carbon,G.dark)
  b.tube(add(p,[0,.018,.002]),add(hub,[0,.03,.041]),.004,satin,G.silver,5)
  b.box(hub[0]+side*.099,hub[1],hub[2]+.032,.039,.019,.016,0x353849,G.cushion)
  for(let k=0;k<3;k++)b.box(hub[0]+side*(.087+.011*k),hub[1]+.004,hub[2]+.041,.006,.004,.001,0xadc9ce,G.interior)
  b.beam(ring(c,4.712+side*.341),hub,.022,satin,G.cushion)
 }
 b.box(c[0],hub[1],c[2]+.008,.029,.012,.003,0x798695,G.silver)
 b.box(c[0],c[1]+.147,c[2]-.063,.016,.036,.031,0xaad5dd,G.matte)
 // Instrument cowl and recessed screen, facing the driver.
 const panel=add(c,[0,.038,-.195])
 b.box(...panel,.33,.126,.057,carbon,G.dark)
 for(let j=0;j<16;j++){
  const h=.007+.034*(.5+.5*sin(6+j*.664))
  b.box(panel[0]+j*.016-.12,panel[1]+h*.5-.026,panel[2]+.03,.011,h,.002,j>12?0xeb5a33:0x3488a2,G.interior)
 }
}

function grip(b:Batch,c:V,k:number,skin:number):V{
 const p=ring(c,k>0?.283:Math.PI-.283)
 b.oval(...add(p,[k*.015,0,.012]),.0235,.046,.03,skin,G.grip,8,5)
 for(let j=0;j<4;j++){
  const h=.031-.019*j
  const a=add(p,[k*(.026-h*.26),h*.925,.001-h*.385])
  const m=add(a,[-k*.009,-.006,-.026]),l=add(m,[-k*.027,0,.002])
  b.tube(a,m,.0097,skin,G.grip,6,.009)
  b.tube(m,l,.0094,skin,G.grip,6,.0082)
  b.oval(...m,.0093,.0092,.0089,skin,G.grip,5,4)
  b.tube(l,add(l,[-k*.008,.003,.013]),.0082,skin,G.grip,6,.0068)
 }
 b.tube(add(p,[k*.008,-.011,.03]),add(p,[-k*.023,.022,.008]),.014,skin,G.grip,6,.01)
 const wrist=add(p,[k*.024,-.023,.045])
 b.tube(wrist,add(p,[k*.013,-.008,.014]),.024,skin,G.grip,8,.029)
 return wrist
}

function occupant(b:Batch,x:number,seat:number,z:number,d:Envelope,wheel:V,faces?:Faces){
 const driver=x>0,side=driver?1:-1,id=d.model+(driver?0:29)
 const {skin,form}=driverStyle(id),patrol=d.model===6
 const jacket=frontCoat(d.model,id)
 const seam=tone(jacket,.741),band=patrol?0x8dc7e8:d.model===17?0xc3e951:0x92bfc3
 const phone=!driver&&id%3===0
 const shoulder=seat+.325+(form%2?.014:-.009)
 const y=shoulder+.078
 b.place(x,y,z-(phone?.056:.029),driver?.017:.26,()=>driverHead(b,faces,id))
 if(!faces)b.cyl(x,y-.064,z-.015,.046,.141,skin,G.cushion,11,.043)
 const a=shoulder-seat
 const cloth=G.cushion,dye=patrol||d.model===8?cloth:G.shirt
 // Arc-length profile of the waist, chest, shoulder slope and collar.
 const profile=smoothChain([[.137,-.028,.091],[.142,.061,.094],[.162,a-.149,.105],[.179,a-.091,.114],
   [.187,a-.024,.105],[.173,a+.014,.081],[.108,a+.041,.062],[.063,a+.052,.055],[.037,a+.056,.049]])
 const tunic=(u:number,t:number):V=>{
  const [w,h,l]=profile(t),f=TAU*u
  return [x+w*sin(f),seat+h,z-l*cos(f)-.01*t]
 }
 sculpt(b,tunic,18,15,jacket,dye,true)
 pipe(b,t=>add(tunic(t,.878),[0,.001,0]),18,.006,seam,dye,4)
 pipe(b,t=>add(tunic(0,.177+t*.686),[0,0,-.001]),11,.0027,seam,dye,4)
 for(const k of [-1,1])pipe(b,t=>add(tunic(k*(.081+t*.093),.781),[0,.003,-.001]),5,.0037,band,cloth,4)
 if(patrol){
  b.box(x,shoulder-.128,z-.114,.292,.238,.031,0x111a21,G.cushion)
  b.box(x-.084,shoulder-.069,z-.131,.05,.021,.004,band,cloth)
  b.box(x-.103,shoulder-.021,z-.099,.043,.063,.039,carbon,G.dark)
  b.cyl(x-.109,shoulder+.026,z-.106,.003,.068,carbon,G.dark,5)
 }
 // Path moves across the shirt. The outer edges follow its curvature
 // independently rather than cutting a straight chord through the chest.
 const web=(t:number,v:number):V=>{
  const [w,h,l]=profile(.11+.613*t)
  const dx=side*(.249*t-.126+.048*(v-.5))
  const offset=l*Math.sqrt(Math.max(.01,1-(dx/w)**2))+.009
  return [x+dx,seat+h,z-(patrol?Math.max(offset,.139):offset)]
 }
 const belt=(t:number,v:number):V=>t<=.8?web(t/.8,v):bezier(web(1,v),
  [x+side*(.122+.044*(v-.5)),shoulder+.067,z-.041],[x+side*(.121+.043*(v-.5)),shoulder+.059,z+.017],
  [x+side*(.148+.041*(v-.5)),shoulder+.069,z+.176])((t-.8)*5)
 sculpt(b,belt,22,2,0x252329,cloth)
 for(const k of [.048,.952])pipe(b,t=>add(belt(t,k),[0,.0004,-.0003]),20,.0018,0x3e3c42,cloth,3)
 for(const k of [-1,1]){
  const from:V=[x+k*.167,shoulder-.021,z]
  const elbow:V=[x+k*.219,shoulder-.224,z-.133]
  const checking=phone&&k===1
  const wrist:V=driver?grip(b,wheel,k,skin):[x+k*(checking?.072:.123),shoulder-(checking?.052:.241),z-(checking?.318:.341)]
  if(!driver){
   b.oval(...add(wrist,[-.011,.012,-.024]),.037,.024,.049,skin,G.cushion,8,4)
   if(checking){
    b.box(wrist[0],wrist[1]+.043,wrist[2]-.046,.074,.141,.011,carbon,G.dark)
    b.box(wrist[0],wrist[1]+.043,wrist[2]-.039,.067,.132,.004,0x4aaabe,G.interior)
    b.tube(add(wrist,[-.025,0,.005]),add(wrist,[.031,.051,-.032]),.012,skin,G.cushion,5,.008)
   }
  }
  const cuff=between(from,elbow,.761)
  b.oval(...from,.064,.067,.065,jacket,dye,8,5)
  b.tube(from,cuff,.064,jacket,dye,9,.055)
  b.tube(cuff,between(from,elbow,.837),.055,seam,dye,9,.053)
  b.tube(cuff,elbow,.045,skin,cloth,8,.039)
  b.oval(...elbow,.041,.038,.039,skin,cloth,7,4)
  b.tube(elbow,wrist,.043,skin,cloth,8,.023)
  if(k<0){
   b.tube(between(elbow,wrist,.806),between(elbow,wrist,.89),.031,carbon,G.dark,8,.029)
   b.box(...add(between(elbow,wrist,.848),[-.027,.007,.008]),.012,.037,.033,0x647383,G.silver)
  }
  foldedLeg(b,x,seat,z,k,id,false)
 }
}

export function busCab(b:Batch,d:Envelope,faces?:Faces){
 const wheel:V=[.683,1.201,-5.322]
 b.box(.683,.817,-4.902,.504,.176,.454,trim,G.cushion)
 b.box(.683,1.176,-4.704,.477,.702,.113,trim,G.cushion)
 b.oval(.683,1.482,-4.699,.184,.122,.075,carbon,G.dark,9,6)
 steering(b,wheel)
 b.seat(0,()=>occupant(b,.683,.906,-4.899,d,wheel,faces))
 b.tube([.335,.845,-4.524],[.335,1.718,-4.524],.022,0xff9512,G.matte,6)
 b.tube([.335,1.718,-4.524],[.335,1.718,-5.589],.022,0xff9512,G.matte,6)
 b.box(.288,1.326,-5.472,.184,.114,.087,carbon,G.dark,-.341)
 b.box(.302,1.33,-5.419,.164,.089,.006,0x1b697c,G.interior,-.341)
}

export function driverAxis(d:Envelope){
 return frontAxis(d)
}

// The moving insert terminates just inside the painted skin. Both cut
// edges, the capping and the lower return are visible with the door open.
function doorCard(b:Batch,d:Envelope,k:number){
 const {beam:B,glass0,glass1,belt}=d
 const {z,back,bottom}=frontHinge(d),inside=frontLatch(d,true)
 const forward=z+.006,aft=back-.006,length=aft-forward,centre=(aft+forward)*.5
 const top=belt-.031,base=bottom+.006,h=top-base
 const box=(x:number,y:number,at:number,w:number,high:number,l:number,c:number,m:number=G.dark)=>{
  b.box(k*x,y,at,w,high,l,c,m)
 }
 const panel=B*.813
 const depth=B*.128
 const side=panel+depth*.5
 const storm=d.model===17?0x632534:d.model===15?0x784f35:d.model===5?0x203e48:0x2c343c
 // Split the long inner rail at both seams. No stationary strip crosses
 // the opening, including on the van with the high wheel housing.
 for(const [a,t] of [[glass0+.081,z-.007],[back+.006,glass1-.081]]){
  if(t-a>.01)box(side,belt-.188,(a+t)*.5,depth,.341,t-a,trim)
 }
 box(side,(top+base)*.5,centre,depth,h,length,trim)
 box(panel-.004,top-h*.293,centre,.011,h*.402,length-.047,storm,G.cushion)
 box(side,top-.006,centre,depth+.014,.019,length-.012,0x161920,G.rubber)
 for(const end of [forward+.007,aft-.007]){
  box(side,(top+base)*.5,end,depth+.011,h,.013,trim)
  box(panel+.015,(top+base)*.5,end,.012,h,.014,carbon,G.rubber)
 }
 const draw=inside.y-.037
 box(panel-.026,draw,inside.z+.013,.064,.045,length*.489,storm,G.cushion)
 box(panel-.034,draw+.022,inside.z-.151,.042,.008,.112,carbon)
 box(panel-.024,draw+.031,inside.z-.151,.01,.008,.041,0x6598a2,G.interior)
 box(panel-.008,inside.y+.008,inside.z,.024,.037,.192,carbon)
 for(const end of [-1,1])box((panel+inside.x)*.5,inside.y,inside.z+end*.078,panel-inside.x,.018,.017,satin,G.silver)
 b.tube([k*inside.x,inside.y,inside.z-.082],[k*inside.x,inside.y,inside.z+.082],.013,0x99a5ad,G.silver,9,.011)
 const speaker=forward+.172,low=base+h*.24
 const r=Math.min(.073,h*.168)
 b.tube([k*panel,low,speaker],[k*(panel-.014),low,speaker],r,carbon,G.rubber,16)
 for(let i=-2;i<=2;i++)box(panel-.018,low+r*i*.245,speaker,.005,.003,r*(1.65-.15*Math.abs(i)),0x414954,G.cushion)
 box(panel-.006,base+.043,aft-.094,.018,.028,.098,0x97221e,G.matte)
 box(side,(top+base)*.5,aft-.004,.05,.072,.013,satin,G.silver)
 box(side,(top+base)*.5,aft-.002,.031,.022,.012,carbon)
 box(B*.799,bottom-.024,centre,B*.247,.039,length+.026,carbon,G.rubber)
 box(B*.824,bottom-.005,centre,B*.077,.006,length*.701,0x626a73,G.silver)
}
export function cabin(b:Batch,d:Envelope,faces?:Faces){
 const {model:id,beam:B,height:H,glass0:a,glass1:z,roof0:h,belt}=d
 const [seats]=driverAxis(d),van=id===7
 const y=belt-.434+(van?.232:0),dash=a+.197,knee=h+.161
 const wheel:V=[seats,belt-.074+(van?.165:0),knee-.388]
 b.box(0,belt-.48,(z+a)*.5,B*1.496,.167,z-a-.126,0x12141b,G.dark)
 b.box(0,belt-.092,dash,B*1.585,.147,.389,carbon,G.dark)
 b.box(0,belt-.072,z-.168,B*1.412,.096,.248,carbon,G.dark)
 b.box(0,belt-.129,dash+.227,B*1.522,.123,.092,trim,G.cushion)
 b.box(0,belt-.058,dash+.273,B*1.496,.008,.005,0x268190,G.interior)
 b.box(0,belt-.308,h,.273,.162,1.346,trim,G.dark)
 for(const k of [-1,1]){
  const pad:V=[k*seats,y+.253,knee+.226]
  if(van){
   b.box(k*seats,y-.093,knee,.413,.224,.417,carbon,G.dark)
   b.box(k*seats,y+.017,knee,.416,.095,.435,trim,G.cushion)
  }
  const seam=id===17?0xb99343:0x455361
  b.box(...pad,.408,.612,.124,trim,G.cushion)
  b.oval(...add(pad,[0,.36,-.029]),.142,.106,.069,carbon,G.cushion,12,7)
  b.box(...add(pad,[0,.111,-.069]),.29,.253,.017,0x212837,G.cushion)
  for(const t of [-1,1]){
   b.tube(add(pad,[t*.073,.19,-.012]),add(pad,[t*.073,.376,-.012]),.012,satin,G.silver,6)
   b.oval(...add(pad,[t*.178,-.018,-.053]),.045,.268,.076,trim,G.cushion,7,5)
   b.beam(add(pad,[t*.135,-.181,-.081]),add(pad,[t*.135,.223,-.081]),.006,seam,G.cushion)
  }
  doorCard(b,d,k)
  if(k>0||frontGuest(id))b.seat(k>0?0:1,()=>occupant(b,k*seats,y+.068,knee+.02,d,wheel,faces))
 }
 steering(b,wheel)
 b.box(0,belt+.021,dash+.209,.239,.127,.026,carbon,G.dark)
 b.box(0,belt+.022,dash+.223,.222,.111,.004,0x133045,G.interior)
 for(let k=0;k<4;k++)b.box(-.064,belt+.053-.019*k,dash+.226,.067,.005,.002,k===1?0x8fc0c8:0x296177,G.interior)
 b.box(.062,belt+.027,dash+.226,.069,.079,.002,0x1d637b,G.interior)
 if(id!==17&&!van){
  b.beam([0,H-.042,h+.282],[0,H-.156,h+.233],.018,trim,G.dark)
  b.box(0,H-.156,h+.233,.209,.056,.027,0x262a33,G.dark)
  b.box(0,H-.156,h+.249,.202,.05,.005,0x465267,G.glass)
 }
}
