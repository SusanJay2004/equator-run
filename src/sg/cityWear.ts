import * as T from 'three'
import {Batch,add,type V} from '../geometry'
import {sin,cos,clamp,smooth,lerp,TAU} from '../math'
import {type Variant,material as M,shell,lining,belt,piping,trouser,shoe,skin,print} from '../seams'
import {drape,piece,seam,skirt,tape,softGroove,type Band,type Sample} from './garment'
import {pipe,sculpt,pi,bezier} from './loft'
import {type Faces,glove} from './facialMesh'

// Resident patterns share the parade's joint space. Each upper limb
// continues past the elbow or knee. The crowd vertex shader blends both
// transforms on the same piece of material at those bends.
const W={cotton:30,ripstop:31,denim:32,batik:33,knit:34,leather:35,stitch:36,sole:37,patch:38,check:39,team:40,sport:41,tech:42,facing:43,clasp:44,pique:45,silk:46}
const dark=0x101921,pale=0xe6e2d4,rubber=0x20242b,silver=0xa6a6ab,stitch=0xbcb7ad
function sneaker(b:Batch,q:Variant,dir:number){
 const smart=q.top===7,trainer=q.design===6||q.design===10||q.design===15
 const leather=smart?belt:shoe
 const boot=drape([[-118,51,129,-56],[-108,54,132,-56],[-92,54,132,-56],
  [-84,51,132,-56],[-71,51,125,-53],[-61,51,107,-42],[-39,48,79,-18],[-22,47,63,-1],[14,45,52,6],[32,41,45,6]],0,
  (a,h)=>1.47*sin(14*a+.02*h)*softGroove(h,-69,8),.792)
 const sole=smart?dark:trainer?lining:pale
 const n=20
 skirt(b,boot,-117,-107,rubber,W.sole,.47,n,2)
 skirt(b,boot,-107,-84,sole,W.sole,.27,n,3)
 skirt(b,boot,-84,trainer?29:14,leather,smart?W.leather:W.ripstop,.03,n,10)
 // A capped tread so the raised foot also reads correctly from below.
 sculpt(b,(u,v)=>{
  const p=boot(TAU*u,-117)
  return [p[0]*v,p[1],lerp(-.056,p[2],v)]
 },n,1,rubber,W.sole)
 tape(b,boot,-85,1.81,smart?stitch:belt,W.stitch,1.7,n)
 piece(b,boot,-1.01,1.01,-84,-61,leather,W.leather,1.21,10,4)
 piece(b,boot,2.17,TAU-2.17,-83,-31,belt,W.leather,1.391,9,4)
 if(!smart){
  const th=dir*pi*.5
  for(let i=0;i<2;i++)piece(b,boot,h=>th-.487+i*.242+(h+77)*.009,h=>th-.335+i*.242+(h+77)*.009,-77,-42,i?piping:lining,W.patch,2.86,4,4)
  seam(b,boot,pi,-68,21,5.16,piping,W.knit,2.92,8)
 }
 for(let j=0;j<4;j++){
  const h=-56+j*9
  pipe(b,t=>boot(lerp(-.611,.611,t),h+3.4*sin(t*pi),4.92),6,.00236,smart?dark:lining,W.knit,4)
 }
}
function bottoms(d:Batch[],q:Variant){
 const {femme,design:id}=q,formal=q.top===7,short=id===9
 const cargo=id===6||id===8||id===0,wide=id===1||id===12||id===5||cargo
 const fit=wide?1.08:formal?.981:femme?.906:1.
 const finish=formal?W.cotton:cargo?W.ripstop:W.denim
 const seat=drape([[-81,157,93,5],[-68,157,93,5],[-5,148,97,4],[57,138,92,1],[89,127,92,0]],0,()=>0,.855)
 skirt(d[0],seat,-81,77,trouser,finish,0,36,12)
 seam(d[0],seat,.093,-63,39,1.14,trouser,W.stitch,.97,8)
 skirt(d[0],seat,16,46,belt,W.leather,3.11,21,3)
 d[0].box(0,.033,-.096,.049,.026,.007,silver,M.metal)
 for(const dir of [-1,1]){
  const k=dir<0?2:6,b=d[k]
  const rows:Band[]=[
   [-753,42,44,2],[-704,46,54,2],[-657,49,61,6],[-558,53,64,7],[-508,56,67,4],
   [-456,51,59,1],[-411,51,64,0],[-376,58,68,0],[-316,60,69,2],
   [-213,67,78,3],[-121,73,84,4],[-72,74,81,5],[-29,69,76,6],[-7,61,67,5],[27,46,62,6]
  ]
  const legs=drape(rows.map(([h,x,z,o])=>[h,x*fit,z*fit,o]),0,(a,h)=>{
   if(short&&h<-297)return 0
   const knee=softGroove(h,-399+19*cos(a),57)*sin(.159*h+3.1*cos(3*a))
   const cuff=softGroove(h,-701+15*sin(a),44)*cos(h*.184+2.7*cos(a*2.9))
   return 3.82*knee+2.43*cuff+1.59*sin(a*4.97+h*.026)
  },.92)
  // Unfold the top ring of each leg onto one half of the waistband.
  // Eighteen edges join the seat, six close the shared centre seam.
  // Keep these values in sync with the hip blend in crowd.ts.
  sculpt(b,(u,v)=>{
   const h=lerp(short?-306:-733,-81,v)
   const a=TAU*u-pi*.25
   const p=legs(a*dir,h)
   const weight=smooth(-201,-81,h)
   if(weight>0){
    const rim=u<=.75?seat(u*pi/.75,-81):[0,0,.005+.093*cos((u-.75)*TAU*2)]
    p[0]=lerp(p[0],dir*(rim[0]-.088),weight)
    p[2]=lerp(p[2],rim[2],weight)
   }
   return p
  },24,short?15:36,trouser,finish,dir>0)
  const th=dir*pi*.5
  seam(b,legs,th,short?-304:-716,-157,1.43,belt,W.stitch,2.15,23)
  seam(b,legs,a=>th+(a+351)*.00231,-243,-161,1.91,cargo?lining:belt,W.stitch,2.3,9)
  if(short){
   skirt(b,legs,-741,-301,skin,M.face,-8.,17,19)
   tape(b,legs,-301,3.57,lining,W.knit,2.31,18)
   skirt(b,legs,-744,-603,lining,W.knit,-4.6,16,6)
  }
  if(cargo){
   piece(b,legs,th-.615,th+.615,-331,-211,trouser,W.ripstop,5.13,9,8)
   piece(b,legs,th-.673,th+.673,-249,-207,trouser,W.ripstop,9.86,9,2)
   for(const side of [-1,1])seam(b,legs,th+.62*side,-330,-211,1.41,belt,W.stitch,5.16,9)
   b.oval(...legs(th,-238,11.),.005,.005,.005,silver,M.metal,7,5)
  }
  // The cuff is fully on the lower leg and moves with the shin.
  const calf=d[k+1],loose=wide&&id!==12
  calf.cyl(0,-.321,.002,fit*(loose?.052:.046),.043,short?lining:trouser,W.knit,15,fit*.049)
  if(!formal)calf.cyl(0,-.325,.002,.051*fit,.006,short?belt:piping,W.stitch,15)
  sneaker(d[dir<0?10:11],q,dir)
 }
}
const rolled=(id:number)=>[0,2,6,8,9,10,12,13,15].includes(id)
const cuffHeight=(id:number)=>rolled(id)?id===6||id===8?-199:id===10?-97:-159:-505
function sleeve(d:Batch[],q:Variant,side:number,cloth:number,stock:number,joined:boolean){
 const {design:id,femme}=q
 const k=side<0?4:8,b=d[k],hand=d[k+1]
 const short=rolled(id)
 const taper=femme?.914:1.,roll=id===6||id===8
 const detail=id===2||id===6||id===12
 const mark=id===9||id===13
 const th=pi*.5*side
 const arm=drape([
  [-523,31,31],[-479,33,36],[-428,37,41],[-376,42,48],[-313,44,49],[-268,43,49,4],
  [-225,43,49,2],[-174,44,53,1,-2*side],[-122,46,57,-1,-4*side],[-83,47,59,0,-7*side],
  [-55,50,62,2,-10*side],[-33,53,65,3,-14*side],[-13,54,66,3,-20*side],
  [3,52,64,2,-27*side],[17,48,61,1,-37*side],
  [29,43,56,0,-49*side],[39,35,46,0,-62*side],[50,24,34,0,-77*side],[58,4,6,0,-97*side]
 ],0,(a,h)=>{
  // Gather on the inside of the elbow. A fitted sleeve stays taut on
  // the outside of a bent arm and over the cap of the deltoid.
  const inner=.58+.42*cos(a),line=h+258-27*sin(a)-8*cos(2*a+id)
  const fold=(softGroove(line,-9,12)-.79*softGroove(line,8,9)+.57*softGroove(line,27,11))*inner
  const tension=h+97+43*sin(side*a+.832)+sin(2*a)*12+side*7.1*cos(a+id*.117)
  const press=(softGroove(tension,0,14)-.782*softGroove(tension,17,8))*(.71-.29*side*sin(a))
  const grain=cos(5*a+h*.021)*.68+sin(8*a-h*.032)*.35
  const crown=h+44-32*side*sin(a)-13*cos(2*a)
  const tuck=softGroove(crown,-4,8)-.71*softGroove(crown,7.6,7)
  return h<-(short?185:533)?0:(4.31*fold+1.97*press+1.28*tuck+grain*.77)*(1.-.88*smooth(-41,31,h))
 },.976)
 const s:Sample=(a,h,u=0)=>{
  const p=arm(a,h,u)
  p[0]*=taper;p[2]*=taper
  return p
 }
 const end=cuffHeight(id)
 if(short&&!joined)skirt(b,s,-513,end+9,skin,M.face,-6.93,17,23)
 // Retain a close ring spacing on the deltoid even on long sleeves.
 skirt(b,s,end,-57,stock,cloth,0,31,short?16:42)
 skirt(b,s,-57,59,stock,cloth,0,31,22)
 // Raglan sleeve. Both rows are sewn into the shoulder cap.
 const line=(h:number)=>th-side*(.511+.643*smooth(-114,24,h))
 const join=(h:number)=>line(h)+side*.063
 seam(b,s,line,Math.max(end+6,-236),29,1.12,stock,W.stitch,.94,25)
 seam(b,s,join,Math.max(end+6,-236),29,.58,stock,W.stitch,1.04,25)
 const trim=roll?lining:id===10?belt:stock
 skirt(b,s,end-8,end+24,trim,W.knit,1.97,17,3)
 tape(b,s,end+24,1.43,detail?piping:trim,W.stitch,2.47,17)
 seam(b,s,th-1.67,end+3,7,1.43,stock,W.stitch,1.69,18)
 if(detail||id===8||id===15){
  piece(b,s,th-.651,th+.651,-128,-58,detail?belt:lining,W.patch,2.31,10,8)
  for(let j=0;j<3;j++){
   const y=-115+j*15
   piece(b,s,h=>th-.436+(h-y)*.009,h=>th+.436+(h-y)*.009,y,y+7,j===2?lining:piping,W.stitch,4.,6,1)
  }
 }else if(mark){
  for(let i=0;i<2;i++)tape(b,s,end+i*9,1.87,i?piping:lining,W.stitch,4.011,16)
 }
 // The distant unskinned variant uses a small plug at the wrist.
 if(!joined)hand.cyl(0,-.237,0,.0237*taper,.023,skin,M.face,17,.0262*taper)
 if(side===(id%3===0?1:-1)){
  hand.cyl(0,-.213,.0,.039,.028,belt,W.leather,13,.038)
  hand.cyl(0,-.222,.0,.0395,.005,silver,M.metal,13)
  const disk:V=[.034*side,-.21,0]
  hand.tube(disk,add(disk,[.013*side,0,0]),.019,dark,W.leather,13)
  hand.tube(add(disk,[.013*side,0,0]),add(disk,[.015*side,0,0]),.015,piping,id%2===0?M.glow:M.metal,12)
 }
}
// Join the wide shoulder cut to a smaller stand. A doubled-over strip
// carries the colour of the inside facing when looking down on a collar.
function neckline(b:Batch,s:Sample,q:Variant,utility:boolean,snug:boolean,open:boolean,hood:boolean){
 const {femme}=q
 const start=open?478:487
 const rise=open?495:utility?503:snug?512:hood?499:494
 const collar=drape([[469,femme?62:66,66,-7],[485,femme?56:61,61,-10],[496,femme?52:56,56,-11],[518,femme?48:52,53,-13]],0,
  (a,h)=>.747*cos(6.*a+.04*h))
 const stand:Sample=(a,h,r=0)=>{
  const p=collar(a,h,r)
  p[1]+=(open?.0031:.0047)*(1-cos(a))*smooth(476,rise,h)
  return p
 }
 const band=open?lining:snug||hood?shell:q.design===0?lining:belt
 const join=(a:number,t:number):V=>{
  const neck=stand(a,rise,-1.03)
  const shoulder=s(a,start-2.84,1.12)
  if(open)shoulder[2]+=.0043*smooth(.812,.903,cos(a))
  const v=1.-(1.-t)**1.29
  const lift=sin(t*pi)*.00331
  return [lerp(shoulder[0],neck[0],v),lerp(shoulder[1],neck[1],t)+lift,lerp(shoulder[2],neck[2],v)]
 }
 sculpt(b,(u,v)=>join(TAU*u,v),64,8,band,W.facing,true)
 skirt(b,stand,478,rise+1,band,W.knit,0,37,6)
 tape(b,stand,rise,1.92,snug?piping:band,W.knit,.17,38)
 pipe(b,t=>join(t*TAU,0),66,.001977,band,W.knit,6)
 pipe(b,t=>join(t*TAU,.284),62,.00073,band,W.stitch,5)
 sculpt(b,(u,v)=>stand(TAU*u,rise+1-12.3*v,-1.4-8.15*v),48,4,band,W.facing)
 if(!open&&!snug&&!hood&&!utility){
  pipe(b,t=>join(t*TAU,.79),48,.00071,q.design===0?belt:piping,W.stitch,5)
  // Double-needle triangular reinforcement below a crew neck.
  for(const d of [-1,1])for(const offset of [0,2]){
   pipe(b,t=>s(d*(.27*t+offset*.009),462+21*t-offset*.6,1.42),9,.00068,shell,W.stitch,4)
  }
 }
}

function satchel(b:Batch,s:Sample,side:number,small:boolean){
 const a=(h:number)=>side*(lerp(-.842,.688,(h-83)/367)+.272*smooth(393,458,h))
 const back=(h:number)=>pi-a(h)
 for(const t of [a,back]){
  const start=t===back?115:98
  const radius=(h:number)=>.159+.052*smooth(397,449,h)
  piece(b,s,h=>t(h)-radius(h),h=>t(h)+radius(h),start,450,belt,W.pique,7.6,8,67)
  for(const j of [-1,1]){
   seam(b,s,h=>t(h)+j*radius(h),start,450,1.451,belt,W.leather,8.16,67)
   seam(b,s,h=>t(h)+j*(radius(h)-.021),start,450,.564,stitch,W.stitch,8.39,67)
  }
 }
 const shoulder=(u:number,t:number):V=>{
  const half=.211*(u*2-1)
  const angle=lerp(a(450)+half,side*pi-a(450)-half,t)
  return s(angle,450+(11.16-side*half*37.91)*sin(pi*t),7.62+1.1*sin(pi*t))
 }
 sculpt(b,shoulder,9,14,belt,W.pique,true)
 for(const i of [0,1])pipe(b,t=>shoulder(i,t),18,.0013,belt,W.leather,6)
 // Adjustable tri-glide. Thread the strap underneath two rounded bars.
 const centre=small?374:353
 const slot=(u:number,v:number,raise=0)=>{
  const h=centre+v*14.1-u*side*8.73
  return s(a(h)+u*.19,h,13.58+raise)
 }
 for(const v of [-1,0,1]){
  pipe(b,t=>slot(2*t-1,v),12,v===0?.0032:.00243,v===0?silver:rubber,W.clasp,8)
 }
 for(const u of [-1,1])pipe(b,t=>slot(u,2*t-1),9,.0034,rubber,W.clasp,7,true)
 sculpt(b,(u,v)=>slot((u-.5)*1.623,(v-.5)*1.69,4.421*sin(pi*v)-1.13),8,10,belt,W.pique,true)
 for(let i=0;i<3;i++)pipe(b,t=>slot((i-1)*.224+.129*t,.244*t-.126,4.),5,.001276,i===0?piping:silver,W.clasp,6)

 const h=small?134:157
 const bagX=-side*.116
 const roll=small?.111:.18
 // A sling sits diagonally across the hip, turning out at the side
 // seam. Round both gussets and close the body behind the zip.
 const block=drape([[-75,51,18],[-71,71,28],[-61,84,36],
  [-28,91,39],[31,89,41],[54,84,38],[66,77,32],[72,61,22]],0,
  (a,r)=>.75*cos(a*4.+r*.078)*softGroove(r,-34,34),.665)
 const carry=(x:number,y:number,z:number):V=>[
  bagX+x*.94+side*z*.341,(h+y)*.001+side*roll*x,-.104+z*.94-side*x*.341
 ]
 const pack:Sample=(t,y,d=0)=>{
  const p=block(t,y,d)
  return carry(p[0],y,p[2])
 }
 skirt(b,pack,-75,72,belt,W.ripstop,0,30,19)
 for(const cap of [-75,72]){
  const top=cap>0
  sculpt(b,(s,t)=>{
   const [a,,c]=block(s*TAU,cap)
   return carry(a*(1.-t),cap+(top?4.23:-3.26)*t*(2.-t),c*(1.-t))
  },30,4,belt,W.ripstop,!top)
  tape(b,pack,cap+(top?-9:8),1.525,belt,W.leather,.15,32)
 }
 // Webbing from the back reaches around the hip to a sewn loop
 // on the outer gusset. Keep the hardware clear of the swinging hand.
 const ring=(a:number)=>pack(-side*pi*.5+.268*cos(a),38+10.5*sin(a),3.36)
 pipe(b,t=>ring(TAU*t),18,.00179,dark,W.clasp,7)
 sculpt(b,(u,v)=>{
  const from=s(back(115)-side*(u-.5)*.24,115,7.8)
  const via=s(side*4.633-side*(u-.5)*.24,128,12.21)
  const around=s(-side*1.532,144+(u-.5)*24,37.84)
  return bezier(from,via,around,pack(-side*pi*.5+(u-.5)*.433,43,3.21))(v)
 },6,20,belt,W.pique,true)
 const zip=(u:number,d=0)=>carry(lerp(-.064,.064,u),75.5-2.76*(2.*u-1.)**2,-.0048+d)
 for(const k of [-1,1])pipe(b,t=>zip(t,k*.0033),24,.00238,belt,W.leather,6)
 pipe(b,t=>zip(t),24,.00145,silver,M.metal,5)
 const pull=zip(side<0?.236:.835)
 const down=add(pull,[.011*side,-.006,-.031])
 b.beam(pull,down,.0054,dark,W.clasp,.0034)
 b.oval(...pull,.0049,.0028,.0061,silver,W.clasp,8,5)
 piece(b,pack,-1.201,1.201,-43,32,shell,W.ripstop,3.15,21,12)
 seam(b,pack,-.836,-38,31,.91,belt,W.leather,4.03,9)
 pipe(b,t=>pack((t-.5)*2.424,32,4.15),26,.00216,lining,W.stitch,6)
 pipe(b,t=>pack((t-.5)*2.394,-43,3.54),26,.00176,belt,W.leather,6)
 piece(b,pack,-.289,.289,-13,1,dark,W.patch,5.41,12,2)
 for(let i=0;i<3;i++){
  const a=-.182+.138*i
  piece(b,pack,a,a+.073,-10,-2,i?lining:piping,i?W.stitch:M.glow,6.25,3,2)
 }
}
function openCollar(b:Batch,s:Sample,q:Variant){
 const formal=q.top===7
 const edge=(h:number)=>smooth(94,482,h)*.34+.23*smooth(331,443,h)
 piece(b,s,h=>-edge(h)-.055,h=>edge(h)+.055,78,481,lining,W.cotton,-4.22,23,42)
 piece(b,s,edge,h=>TAU-edge(h),-36,478,shell,formal?W.cotton:W.ripstop,0,54,54)
 for(const side of [-1,1]){
  const inner=(h:number)=>side*edge(h)
  const outer=(h:number)=>side*(edge(h)+.291*smooth(197,334,h)+.098*smooth(305,402,h)
   -.146*smooth(391,403,h)+.119*smooth(405,413,h)-.144*smooth(422,467,h))
  const lo=(h:number)=>Math.min(outer(h),inner(h)),hi=(h:number)=>Math.max(outer(h),inner(h))
  piece(b,s,lo,hi,201,466,shell,formal?W.silk:W.denim,4.72,12,42)
  seam(b,s,inner,-31,473,1.611,belt,W.stitch,4.951,42)
  seam(b,s,outer,203,465,.883,shell,W.stitch,5.66,41)
  seam(b,s,h=>outer(h)-side*.018,243,465,.562,formal?stitch:lining,W.stitch,5.77,41)
  sculpt(b,(u,v)=>{
   const h=lerp(211,465,v),a=outer(h)
   return s(a,h,5.1*u)
  },2,31,shell,W.cotton,true)
  piece(b,s,side*.813-.33,side*.813+.33,111,132,shell,W.knit,3.74,8,2)
  if(!formal||side>0){
   piece(b,s,side*.748-.242,side*.748+.242,323,336,formal?shell:lining,W.knit,5.16,9,2)
   seam(b,s,side*.746-.196,226,325,1.28,stitch,W.stitch,4.1,9)
  }
 }
 if(formal){
  const half=(h:number)=>Math.min(edge(h)*.756,.146-.069*smooth(232,456,h))
  const silk=q.design===14?piping:belt
  piece(b,s,h=>-half(h),half,148,453,silk,W.silk,-.24,12,31)
  // Folded collar points and a tapered knot follow the changing slope
  // of the chest. The centre dimple leads into the tie blade.
  for(const d of [-1,1]){
   sculpt(b,(u,v)=>{
    const a=lerp(.131+.133*(1.-v),.291+.316*v,u)
    const h=lerp(401+27*u,479+3*u,v)
    return s(d*a,h,4.32+5.11*(1.-u)+2.61*sin(v*pi))
   },9,12,lining,W.cotton,true)
   seam(b,s,h=>d*(.131+.133*(1.-(h-401)/78)),401,479,.783,lining,W.stitch,9.6,11)
  }
  sculpt(b,(u,v)=>{
   const t=u*2.-1.,a=t*(.071+.087*v),h=lerp(431,478,v)+2.11*t*t
   const fold=1.-Math.pow(Math.abs(t),3.)
   return s(a,h,-1.+fold*(12.87-5.61*Math.exp(-t*t*18)*(1.-v))+.604*sin(v*pi))
  },14,9,silk,W.silk,true)
  // A double-point pocket square peeking through the welt.
  const corner=-.892
  for(const shift of [-1,1])sculpt(b,(u,v)=>{
   const a=corner+.042*shift+(u-.5)*(.194-.186*v)
   return s(a,lerp(337,362-4.9*shift,v),6.98+1.3*Math.sin(pi*u)+shift)
  },8,6,shift===1?lining:piping,W.silk,true)
  piece(b,s,corner-.182,corner+.182,329,342,shell,W.pique,10.61,9,3)
  pipe(b,t=>s(corner-.166+.332*t,342,11.41),11,.00117,shell,W.stitch,5)
  piece(b,s,-.134,.134,313,318,silver,M.metal,2.78,8,1)
  b.oval(...s(.68,393,10),.007,.007,.006,piping,M.metal,9,6)
 }
 for(const h of [87,158,236])b.oval(...s(-edge(h)-.106,h,6),.006,.006,.006,formal?belt:silver,M.metal,8,4)
}
function top(d:Batch[],q:Variant,joined:boolean){
 const {design:id,femme}=q
 const formal=q.top===7,utility=id===6||id===8||id===15,team=id===2||id===12
 const hoody=id===7||id===1,printShirt=id===9||id===13,runner=id===10||id===15
 const open=formal||id===8,loose=utility||hoody||id===0||team
 const snug=id===11||id===3
 const b=d[0]
 const fit=femme?.922:1.,pad=loose?7.1:formal?2:-1.8
 const range:Band[]=[
  [-135,162,122,7],[-52,164,117,6],[18,160,113,6],[74,151,106,5],
  [129,143,103,3],[192,femme?129:140,98,2],[249,141,103,-1],[291,150,femme?113:107,-5],
  [324,158,femme?116:109,-5],[361,162,107,-3],[394,171,102,0],
  [415,178,96,0],[435,164,89,-1],[449,144,81,-3],[468,112,71,-6],[484,78,62,-8],[494,62,56,-9]
 ]
 const bands=range.map(([h,x,z,o])=>{
  const seat=1-smooth(32,143,h)
  return [h,fit*x+pad+seat*(femme?23:14),z+.74*pad+seat*11.7,o] as Band
 })
 const s=drape(bands,0,(a,h)=>{
  const u=sin(a),v=cos(a),side=Math.abs(u),bias=sin(1.92*id)
  // Tension fans out from the armscye. Wrinkles bunch asymmetrically
  // at the waistband, leaving the front and the lapels largely smooth.
  const seam=h-254-97*side-22*u-9*v
  const axilla=(softGroove(seam,0,13)-.77*softGroove(seam,17,8))*side**2
  const rise=h-88-41*side-33*u*bias-8*cos(3*a)
  const gather=softGroove(rise,0,18)-.76*softGroove(rise,24,12)+.67*softGroove(rise,-33,15)
  const pin=softGroove(h,157+39*u,84)*(softGroove(u,.84-.0011*(h-130),.084)-
   .69*softGroove(u,.939-.0011*(h-130),.047)+.81*softGroove(u,-.762-.0016*(h-120),.071))
  const pull=softGroove(h,123,199)*(.74*cos(7*a+sin(h*.019+bias))+.36*cos(13*a-.014*h))
  const dart=femme?softGroove(h,307,49)*smooth(.12,.81,v)*(4.1*softGroove(side,.48,.278)-1.38):0
  return (axilla*(formal?1.57:3.49)+gather*(.48+.68*side)*(loose?3.98:snug?2.18:2.83)+
   pin*(loose?4.65:2.95)+pull*(loose?1.74:1.)+dart)*(1.-.862*smooth(397,482,h))
 },.919)
 const hem=hoody?-73:team?-44:snug?69:utility?39:-42
 const cloth=formal?W.cotton:printShirt?W.batik:runner?W.sport:hoody?W.ripstop:team?W.team:id===0?W.check:W.cotton
 if(open)openCollar(b,s,q)
 else{
  skirt(b,s,hem,487,shell,cloth,0,54,58)
  skirt(b,s,hem-4,hem+13,shell,W.knit,2.46,27,3)
  tape(b,s,hem+15,1.11,team?piping:lining,W.stitch,2.32,27)
  if(hoody||utility||snug){
   seam(b,s,0,hem+5,481,3.97,belt,W.leather,3.46,32)
   seam(b,s,0,hem+6,477,1.63,silver,M.metal,6.5,33)
   b.box(...s(0,414,8),.009,.029,.005,dark,W.leather)
   for(const k of [-1,1]){
    seam(b,s,h=>k*(.461+.0034*(h-64)),57,151,4.23,belt,W.leather,3.2,10)
    seam(b,s,h=>k*(.461+.0034*(h-64)),60,148,1.31,lining,W.stitch,7.19,10)
   }
  }
  if(team||runner){
   for(const side of [-1,1]){
    const g=(h:number)=>side*(.124+smooth(267,429,h)*.838)
    piece(b,s,h=>g(h)-.099,h=>g(h)+.099,239,431,lining,W.ripstop,2.84,5,15)
    seam(b,s,g,258,423,1.717,piping,W.stitch,3.419,16)
    seam(b,s,h=>pi-g(h),181,425,5.317,lining,W.patch,3.34,16)
   }
   for(const h of [319,339,359])piece(b,s,pi-.33,pi+.33,h,h+7,print,W.stitch,3.4,7,1)
  }
  if(utility||id===11){
   for(const side of [-1,1]){
    const a=side*.539
    piece(b,s,a-.312,a+.312,241,333,shell,W.ripstop,4.91,9,8)
    piece(b,s,a-.337,a+.337,307,339,belt,W.ripstop,7.33,9,3)
    b.oval(...s(a,314,10),.005,.005,.005,silver,M.metal,7,4)
    seam(b,s,a+.31,246,330,.971,lining,W.stitch,6.7,8)
   }
  }
  if(hoody){
   const h=drape([[313,87,32,84],[351,129,63,96],[421,151,81,75],[459,131,97,36],[508,101,80,24],[518,96,78,26]],0,(a,h)=>4.769*sin(7*a+.046*h))
   piece(b,h,.711,TAU-.711,323,514,shell,W.knit,0,24,16)
   pipe(b,t=>h(lerp(.71,TAU-.71,t),514),29,.007,belt,W.knit,6)
   for(const dir of [-1,1]){
    pipe(b,t=>s(.297*dir+.044*sin(t*5.),469-t*166,7.15),18,.00251,lining,W.stitch,5)
    b.tube(s(.297*dir-.044,317,7.151),s(.297*dir-.044,303,7.151),.0044,silver,M.metal,6)
   }
  }
  if(snug){
   for(let j=0;j<4;j++){
    const h=269+51*j
    pipe(b,t=>s(-.192+.38*t,h+4.*cos(t*TAU),5.317),11,.003,lining,W.knit,4)
    b.oval(...s(.014,h+4,9.3),.006,.005,.005,piping,M.metal,7,4)
   }
  }
 }
 neckline(b,s,q,utility,snug,open,hoody)
 // Throat behind the collar. The exposed section belongs to the head mesh.
 b.cyl(0,.479,-.014,femme?.033:.036,.045,skin,M.face,20,femme?.032:.035)
 if(id===3||id===11||id===5){
  const base=id===3?-229:-111
  const apron=drape([[base,207,164,9],[base+39,196,153,11],[-42,181,134,9],[58,161,121,5],[105,149,107,3]],0,
   (a,h)=>4.43*cos(a*19.)*(1.-smooth(base,69,h)),.931)
  // Cut the underlap from the same block as the jacket. A separate
  // waistband drifts outside on the hip when the blazer narrows.
  const layer:Sample=(a,h,r=0)=>{
   const edge=apron(a,h,r)
   const inset=s(a,h,r-(id===5?10.8:5.7))
   const mix=smooth(id===5?-89:7,id===5?-37:52,h)
   return [lerp(edge[0],inset[0],mix),edge[1],lerp(edge[2],inset[2],mix)]
  }
  skirt(b,layer,base,86,id===5?trouser:shell,id===3?W.batik:W.ripstop,.8,54,19)
  tape(b,apron,base+11,2.05,lining,W.stitch,2.137,37)
 }
 if([0,2,13].includes(id))satchel(b,s,id===13?-1:1,id!==0)
 if(id===6||id===15){
  for(const side of [-1,1]){
   const th=side*.933
   piece(b,s,th-.171,th+.171,118,438,belt,W.tech,4.09,6,12)
   seam(b,s,th,119,428,2.74,lining,W.stitch,5.91,14)
   const bridge=(u:number,v:number)=>s(th+.158*u,339+17*v,10.32+1.17*sin(pi*v))
   for(const k of [-1,1]){
    pipe(b,t=>bridge(k,2*t-1),7,.00293,rubber,W.clasp,7)
    pipe(b,t=>bridge(2*t-1,k),7,.00342,silver,W.clasp,8)
   }
   piece(b,s,th-.175,th+.175,330,347,dark,W.pique,13.299,7,3)
   pipe(b,t=>s(th+.19*(t-.5),339,14.6),9,.0013,piping,id===15?M.glow:W.stitch,5)
  }
  for(let i=0;i<3;i++){
   const lo=155+i*33
   piece(b,s,pi-.97,pi+.97,lo,lo+11,lining,W.patch,5.02,17,2)
  }
 }
 if(utility||hoody){
  piece(b,s,-.856,-.373,352,381,belt,W.patch,7.5,8,3)
  for(let j=0;j<3;j++){
   const a=-.641+j*.059
   piece(b,s,a,a+.027,360,373,j===1?lining:piping,W.stitch,9.481,1,2)
  }
 }
 for(const side of [-1,1])sleeve(d,q,side,cloth,shell,joined)
}

// Order matches the 12 animated rows in Parade.pose. The last two
// batches belong to the shoes, not the calves.
export function cityWear(q:Variant,head:Batch,faces?:Faces,articulate=false):[number,T.BufferGeometry][]{
 const d=Array.from({length:12},()=>new Batch())
 d[1]=head
 bottoms(d,q);top(d,q,!!faces&&articulate)
 const meshes=d.map((b,j):[number,T.BufferGeometry]=>[j,b.geometry()])
 for(const side of [-1,1]){
  const j=side<0?5:9
  if(faces){
   // Carry the twenty open hand edges through the wrist and into the
   // sleeve as one connected surface. Profiles are authored relative to
   // the elbow. Compensate for the palm scale before welding the rings.
   const forearm=drape([
    [-541,22,26],[-514,23,27],[-488,25.6,29.4],[-472,26,31],
    [-451,27,32],[-418,30,35],[-379,35,39],[-324,38,43],
    [-277,37,42,2],[-251,37,43,4],[-223,39,46],[-151,41,48],[-85,42,53]
   ])
   const taper=q.femme?.914:1.
   const upper=900+Math.max(69,cuffHeight(q.design)+517)/.874
   const shape=(angle:number,h:number):V=>{
    const [x,,z]=forearm(angle,-500+(h-900)*.874)
    return [x*taper/.933,h*.001,z*taper/.926]
   }
   const g=glove(faces,!q.femme,side,skin,M.face,articulate?{axis:0,shape,upper}:undefined)
   // Curl the fingertips towards the palm in their relaxed pose.
   const p=g.getAttribute('position')
   for(let i=0;i<p.count;i++){
    const k=articulate?0:smooth(.069,.185,-p.getY(i))
    p.setX(i,p.getX(i)-side*k*.024)
    p.setY(i,p.getY(i)+k*k*.021)
   }
   g.computeVertexNormals()
   g.scale(.933,.874,.926)
   if(!articulate)g.rotateY(.411*side)
   g.translate(0,-.232,0)
   meshes.push([j,g])
  }else{
   const hand=new Batch()
   hand.oval(0,-.289,0,.026,.067,.036,skin,M.face,9,7)
   meshes.push([j,hand.geometry()])
  }
 }
 return meshes
}
