import {Batch,V,add,sub,unit,scale,tone,between,cross} from '../geometry'
import {smooth,sin,cos,TAU,lerp,clamp} from '../math'
import {pipe,arc,sculpt,changeY,pi,bezier,up,smoothChain,plus} from './loft'
import {Coach,sgn,sq,bell,offset,band,black,satin,carbon,chalk,alloy,red,sky,daylight,amber} from './coach'
import {K} from './lacquer'

export function cabin(c:Coach){
 const {fast,hero,glass,b,spec}=c
 const n=hero?36:13,m=hero?18:6
 // A continuous canopy with a centre roof panel. A-pillar and C-pillar
 // boundaries share edge functions with both panes.
 for(const front of [true,false]){
  const panel=(u:number,t:number)=>c.pane(front,2*u-1,t)
  const dark=fast&&!front
  sculpt(glass,panel,n,m,0x334a58,front&&hero?K.screen:dark?K.sky:K.glass,front)
  for(const s of [0,1]){
   pipe(b,t=>panel(t,s),n,.0164,black,K.black,5)
   pipe(b,t=>panel(s,t),m,front?.028:.049,carbon,K.gloss,7)
   if(front)pipe(b,t=>offset(panel(s,t),s?.019:-.019,.0114,0),m,.0182,chalk,K.coat,8)
  }
  if(front&&hero){
   const h=fast?1.054:1.108,d=fast?-.327:-.252
   b.beam([0,h+.028,d-.025],[0,h+.14,d+.062],.014,black,K.leather)
   b.box(0,h,d-.014,.305,.095,.021,black,K.black,-.083)
  }
  if(!front){
   for(let i=0;i<(fast?8:3);i++){
    const t=.131+i*(fast?.089:.038)
    const a=(u:number)=>offset(panel(lerp(.063,.937,u),t),0,.007,.004)
    if(fast){
     const d=(u:number)=>offset(a(u),0,.036,-.047)
     band(b,a,d,carbon,K.carbon,23,3,true)
     pipe(b,a,24,.00741,black,K.gloss,6)
    }else if(hero)pipe(b,a,21,.0023,0x6c4536,K.alloy,3)
   }
  }
 }
 sculpt(b,(u,t)=>c.roof(u*2-1,t),n,m,fast?carbon:chalk,fast?K.carbon:K.coat,true)
 if(fast){
  const port=(u:number,t:number)=>{
   const q=c.roof((u-.5)*(.47-.17*t),.161+.831*t)
   q[1]+=.005+(.089-.042*t)*Math.max(0.,sin(pi*u))**.636
   return q
  }
  sculpt(b,port,15,m,chalk,K.coat,true)
  band(b,t=>port(t,0),t=>changeY(port(t,0),-.076),black,K.mesh,19,3)
 }else if(hero){
  const moon=(u:number,t:number)=>c.roof((u*2-1)*.769,.093+t*.763,.004)
  sculpt(b,moon,18,11,0x1a2631,K.gloss,true)
 }
 for(const s of [-1,1]){
  const door=(u:number,t:number)=>c.door(s,u,t)
  const pillar=(v:number)=>.642+.226*v
  const wing=(u:number,t:number)=>door(lerp(pillar(t),1,u),t)
  sculpt(glass,(u,t)=>door(u*pillar(t),t),hero?24:12,m,0x333e47,K.glass)
  sculpt(b,wing,hero?19:7,m,chalk,K.coat)
  const inset=(u:number,t:number)=>c.door(s,lerp(.552+.203*t,pillar(t),u),t,.0043)
  sculpt(b,inset,7,m,0x111820,K.gloss)
  for(const h of [0,1]){
   pipe(b,t=>door(t,h),19,h?.017:.0136,black,K.gloss,6)
   if(!h)pipe(b,t=>offset(door(t,0),s*.008,.003,0),19,.0043,alloy,K.silver,5)
   else pipe(b,t=>offset(door(t,1),s*.011,.003,0),19,.01943,fast?carbon:chalk,fast?K.carbon:K.coat,6)
  }
  pipe(b,t=>wing(0,t),15,.0111,black,K.gloss,6)
  if(hero){
   pipe(b,t=>c.door(s,.166-.112*t,t,.004),15,.0064,satin,K.black,5)
   // Air curtains at the trailing quarter
   for(let i=0;i<4;i++){
    const a=.298+.138*i
    const d=(u:number)=>c.door(s,lerp(pillar(lerp(.143,.79,u)),1,a+.043*u),lerp(.143,.79,u),.007)
    pipe(b,d,16,t=>.011*sin(pi*t)**.69,carbon,K.carbon,5)
   }
  }
  // Rear view camera housing on a carbon-fibre stalk.
  const root=c.door(s,.14,.123)
  const p:V=[1.057*s,fast?.837:.879,-.582]
  pipe(b,bezier(root,offset(root,.084*s,-.012,.003),offset(p,-.083*s,-.043,.054),p),12,t=>.038-.019*sin(t*pi),carbon,K.carbon,7)
  b.oval(...p,.11,.053,.078,chalk,K.coat,19,9)
  b.oval(...offset(p,.003*s,0,.049),.092,.047,.032,black,K.black,18,8)
  b.oval(...offset(p,.005*s,0,.058),.088,.041,.028,0x394f5a,K.gloss,18,8)
  pipe(b,t=>offset(p,.104*s*sin(t*1.48),-.009,-.077*cos(t*1.48)),10,.00645,amber,K.indicator,5)
 }
 if(hero)interior(c)
}

// Right hand drive. Wheel centre and driver's hip anchor are shared by
// the follow camera, driver pose and instrument panel.
export const hipX=.373
export const atWheel=(fast:boolean)=>fast?-.348:-.229
export const bucketZ=(fast:boolean)=>fast?.152:.269
export const wheelH=(fast:boolean)=>fast?.648:.701
function interior(c:Coach){
 const {fast,cabin:b,w,wheel}=c
 const x=hipX,z=atWheel(fast),y=wheelH(fast),p=bucketZ(fast)
 const hide=0x252634,coal=0x0f1219,edge=fast?0xb92534:0xb35b32
 pedals(b,x,p,.247,fast?.728:.756)
 // Tub and bulkhead.
 b.box(0,.205,.07,1.681,.084,2.786,coal,K.leather)
 b.box(0,.48,-.986,1.643,.609,.14,coal,K.leather)
 b.box(0,.51,.994,1.669,.67,.141,coal,K.leather)
 b.box(0,.577,1.487,1.615,.497,.894,coal,K.leather)
 b.box(0,.32,.231,.24,.316,1.762,hide,K.leather)
 b.box(0,.484,.243,.219,.039,1.666,carbon,K.carbon)
 b.box(0,.522,.338,.216,.065,.714,coal,K.leather)
 b.box(0,.509,-.147,.204,.011,.232,0x0f1527,K.gloss)
 for(let j=0;j<6;j++){
  const x0=(j%3-1)*.064,h=Math.floor(j/3)
  b.box(x0,.519,-.203+h*.107,.052,.016,.061,0x34343e,K.black)
  b.box(x0,.528,-.181+h*.107,.027,.002,.004,j===5?red:sky,K.display)
 }
 for(const s of [-1,1]){
  const q=s*x
  // Bucket seat with raised thigh bolsters, pivot, head restraint and
  // two shoulder openings surrounded by a contrasting harness trim.
  b.oval(q,.286,p-.153,.22,.087,.301,hide,K.leather,22,11)
  b.box(q,.249,p-.157,.431,.075,.47,coal,K.black)
  const seat=(v:number,t:number):V=>{
   const u=v*2-1,a=sq(u)
   const w=.209+.027*bell(t,.686,.193)-.093*smooth(.73,1,t)
   const padding=.108*a*bell(t,.426,.453)
   return [q+w*u,.302+.664*t,p+.143+.156*t-padding]
  }
  sculpt(b,seat,21,12,hide,K.leather)
  sculpt(b,(v,t)=>offset(seat(v,t),0,0,.067),16,8,carbon,K.carbon)
  band(b,t=>seat(t,1),t=>offset(seat(t,1),0,0,.067),carbon,K.carbon,15)
  for(const i of [0,1]){
   band(b,t=>seat(i,t),t=>offset(seat(i,t),0,0,.067),0x191c24,K.carbon,16,4)
   pipe(b,t=>seat(i,t),16,.021,edge,K.leather,7)
   pipe(b,t=>offset(seat(lerp(.123,.877,i),t),0,0,-.004),17,.00346,edge,K.leather,5)
   const hole=seat(.313+i*.374,.69)
   b.oval(...hole,.061,.032,.026,0x060609,K.liner,11,7)
   const a=q+(.192*(i*2-1))
   b.oval(a,.349,p-.145,.061,.076,.259,hide,K.leather,11,9)
   b.oval(a,.375,p-.147,.053,.046,.195,edge,K.leather,11,7)
  }
  b.oval(q,.921,p+.246,.136,.117,.084,hide,K.leather,19,10)
  const logo=w.map.get(fast?'V 1 2':'GT')
  if(logo)b.panel(q,.924,p+.16,.096,.034,0,alloy,K.label,logo)
  b.box(.737*s,.46,.023,.081,.515,1.91,hide,K.leather)
  b.box(.724*s,.55,.133,.079,.072,.677,coal,K.leather)
  b.box(.726*s,.673,-.184,.014,.02,.248,alloy,K.silver)
  b.box(.704*s,.647,.04,.006,.005,1.229,fast?red:sky,K.display)
 }
 const dash=(u:number,v:number):V=>{
  const q=u*2-1
  const mask=bell(q,.451,.344)
  const raised=.037*mask+.016*(1.-q*q)
  return [.812*q,y-.035+raised+.061*sin(v*2.881),z-.718+.602*v+.089*q*q]
 }
 sculpt(b,dash,34,19,hide,K.leather,true)
 band(b,t=>dash(t,1),t=>offset(dash(t,1),0,-.291,.031),coal,K.leather,32,7)
 pipe(b,t=>offset(dash(t,1),0,-.045,.009),31,.005,fast?red:sky,K.display,5)
 for(const i of [-.669,-.513,.668]){
  const u=dash(.5+i*.5,1)
  b.box(...offset(u,0,-.018,.018),.107,.069,.022,carbon,K.carbon)
  for(let j=0;j<4;j++)b.box(...offset(u,0,-.041+.014*j,.032),.099,.006,.008,alloy,K.silver)
 }
 // Saddle stitching follows the lip of the hood above the gauges.
 if(c.hero){
  const stitch=(t:number,a:number)=>offset(dash(t,.972),0,.0018,a)
  for(let j=0;j<188;j++){
   b.tube(stitch(j/188,0),stitch((j+.631)/188,0),.00061,fast?0xb83c32:0x8399a7,K.leather,3)
  }
  band(b,t=>offset(dash(t,.802),0,.001,0),t=>offset(dash(t,.889),0,.001,0),carbon,K.carbon,44,3)
  for(const v of [.801,.89]){
   pipe(b,t=>offset(dash(t,v),0,.001,0),42,.00168,alloy,K.alloy,5)
  }
  for(const s of [-1,1]){
   const trim=(u:number):V=>[s*(.663+.068*u),.679+.024*u+.016*sin(pi*u),-.669+.924*u]
   pipe(b,trim,19,.016,carbon,K.carbon,7)
   pipe(b,t=>offset(trim(t),-s*.014,.006,0),18,.00171,fast?0xff632e:0x439cff,K.display,5)
   for(let j=0;j<9;j++){
    const t=j/8
    b.box(.657*s,.636,t*.14-.315,.034,.015,.018,j===5?edge:coal,K.leather)
   }
  }
 }
 b.box(x,y+.021,z-.209,.432,.191,.19,black,K.leather)
 b.box(x,y+.024,z-.105,.418,.166,.016,0x0b1421,K.gloss)
 b.box(0,y-.011,z-.082,.303,.191,.045,black,K.leather)
 b.box(0,y-.011,z-.053,.283,.171,.009,0x121523,K.gloss)
 for(let j=0;j<32;j++){
  const u=j/31
  b.box(lerp(-.116,.116,u),y-.029,z-.044,.0046,.082*(.23+.26*sin(u*17.)+.38*Math.abs(sin(u*26))),.004,sky,K.display)
 }
 for(const [name,xx,h,d,ww,hh] of [['R  2070',0,y+.038,z-.044,.147,.026],['DRIVE',x,y+.059,z-.093,.094,.023],['KM/H',x+.09,y+.003,z-.093,.056,.017]] as const){
  const uv=w.map.get(name)
  if(uv)b.panel(xx,h,d,ww,hh,pi,daylight,K.label,uv)
 }
 b.tube([x,y-.018,z-.203],[x,y,z],.061,satin,K.black,11,.048)
 b.tube([x,y,z],[x,y+.019,z+.119],.047,satin,K.black,18,.043)
 helmDetail(wheel,b,x,y,z,edge,fast,c.hero)
}
export function helmDetail(wheel:Batch,b:Batch,x:number,y:number,z:number,edge:number,fast=false,hero=true){
 const hide=0x252634,coal=0x0f1219
 const hoop=(u:number):V=>{
  const v=u*TAU,t=.17*sgn(cos(v),.84)
  const h=clamp(.151*sgn(sin(v),.831),-.122,.133)
  return [t,h*1.039,0]
 }
 pipe(wheel,hoop,52,.019,0x222331,K.leather,9)
 pipe(wheel,t=>hoop(.236+t*.028),5,.0204,edge,K.leather,9)
 for(const s of [-1,1]){
  wheel.beam([.023*s,0,0],[s*.163,.026,-.002],.044,carbon,K.carbon,.063)
  wheel.box(.119*s,.017,.011,.052,.069,.019,hide,K.leather)
  wheel.box(.117*s,.035,.021,.026,.008,.006,sky,K.display)
  if(!hero)wheel.oval(.117*s,-.002,.023,.011,.011,.008,edge,K.coat,8,6)
  b.box(x+s*.166,y+.038,z-.053,.025,.113,.019,alloy,K.silver)
  wheel.beam([0,-.027,0],[s*.065,-.126,0],.023,alloy,K.alloy)
 }
 if(hero){
  // Alcantara, polished paddle backs, stitched rim and recessed switches.
  for(let j=0;j<109;j++){
   const tip=(u:number)=>offset(hoop(u),0,0,.01891)
   wheel.tube(tip(j/109),tip((j+.686)/109),.00079,edge,K.leather,4)
  }
  for(const s of [-1,1]){
   b.box(x+s*.166,y+.059,z-.039,.024,.057,.005,carbon,K.carbon)
   b.box(x+s*.166,y+.078,z-.035,.017,.0021,.005,daylight,K.labelMark)
   if(s>0)b.box(x+s*.166,y+.078,z-.035,.0021,.017,.005,daylight,K.labelMark)
   const q=s*.117
   wheel.box(q,.016,.022,.047,.059,.004,carbon,K.carbon)
   for(let i=-1;i<=1;i++){
    const offsetX=q+i*.0128
    wheel.box(offsetX,.035,.027,.0101,.0063,.003,0x354252,K.black)
    wheel.box(offsetX,.035,.029,.0053,.0016,.001,i===-1&&fast?red:sky,K.labelMark)
   }
   wheel.box(q,.021,.0244,.032,.012,.006,0x151826,K.gloss)
   for(let j=0;j<9;j++)wheel.box(q+(j-4)*.00336,.021,.028,.0012,.008,.003,alloy,K.alloy)
   for(let j=0;j<2;j++){
    const xx=q+(j-.5)*.023
    const front:V=[xx,.002,.028]
    wheel.tube(offset(front,0,0,-.01),front,.0106,alloy,K.alloy,13)
    wheel.tube(front,offset(front,0,0,.0013),.00887,j?0xaf1b13:0x151b23,K.gloss,13)
    wheel.box(xx,.002,.03,.006,.0014,.0009,daylight,K.labelMark)
    if(j)wheel.box(xx,.002,.03,.0014,.006,.0009,daylight,K.labelMark)
   }
   for(let j=0;j<3;j++){
    const a=-.319+.321*j
    const xx=s*(.052+.011*sin(a)),h=.042*sin(a)
    wheel.tube([xx,h,.034],[xx,h,.036],.00236,alloy,K.alloy,6)
   }
   pipe(wheel,t=>[s*(.042+.099*t),.01+.024*t,.023-.011*t],9,.00176,alloy,K.alloy,4)
  }
  const top=(t:number)=>hoop(.153+.194*t)
  pipe(wheel,t=>offset(top(t),0,0,.0182),22,.00584,carbon,K.carbon,6)
  for(let i=0;i<19;i++){
   const t=(i+.5)/19
   const p=offset(top(t),0,0,.0231)
   const ink=i<9?(fast?0xff542e:0x53d6ff):i<14?0xffbb31:0xff1809
   wheel.box(...p,.00531,.0047,.00183,ink,K.tracer)
  }
 }
 wheel.oval(0,0,.013,.083,.061,.023,0x2d2f35,K.leather,32,16)
 if(hero){
  const airbag=(u:number,depth:number,r:number):V=>[.079*r*sgn(cos(u*TAU),.875),.056*r*sgn(sin(u*TAU),.875),depth]
  pipe(wheel,t=>airbag(t,.0216,1.02),48,.00163,0x727889,K.alloy,6)
  pipe(wheel,t=>airbag(t,.0234,.949),48,.00188,coal,K.leather,6)
  pipe(wheel,t=>airbag(t,.0352,.443),32,.00154,alloy,K.alloy,6)
  pipe(wheel,t=>airbag(t,.0353,.392),32,.00127,0x393b43,K.gloss,6)
  for(let i=0;i<58;i++){
   const u=(i+.091)/58
   wheel.tube(airbag(u,.025,.877),airbag(u+.011,.025,.877),.000633,0x74767c,K.leather,3)
  }
 }
 for(const s of [-1,1])wheel.beam([s*.022,.014,.037],[0,-.011,.037],.006,alloy,K.silver)
}

export function pedals(b:Batch,x:number,z:number,floor:number,ahead:number){
 for(let j=0;j<3;j++){
  const xx=x+[-.104,.007,.104][j],a=[.172,.364,.224][j],w=[.083,.087,.063][j]
  const p=(s:number,t:number):V=>[xx+s*w,floor+.127*sin(a)+.0008-t*sin(a),z-ahead+(j===1?.056:0)+t*cos(a)]
  b.beam(p(0,-.058),p(0,.048),w,alloy,K.alloy,.006)
  for(let i=-2;i<=2;i++)b.beam(p(-.414,.019*i),p(.414,.019*i),.008,black,K.rubber,.009)
  if(j===0)b.beam(p(0,-.038),offset(p(0,-.038),0,-.025,-.094),.032,black,K.black)
  else b.beam(p(0,-.064),offset(p(0,-.064),0,.153,-.129),.018,carbon,K.carbon)
 }
}
