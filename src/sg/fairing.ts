import {Batch,V,add,sub,unit,scale,between,tone,cross} from '../geometry'
import {smooth,sin,cos,TAU,lerp,clamp} from '../math'
import {pipe,arc,sculpt,changeY,pi,bezier,up,smoothChain,plus} from './loft'
import {Coach,sgn,sq,bell,offset,band,black,satin,carbon,chalk,alloy,red,sky,daylight,amber} from './coach'
import {K} from './lacquer'

export function ends(c:Coach){
 for(const front of [true,false])end(c,front)
}
function end(c:Coach,front:boolean){
 const {b,hero,fast,w,glass}=c
 const nose=(u:number)=>front?c.nose(u):c.stern(u)
 const dir=front?-1:1
 const seam=.823
 const crest=(u:number)=>{
  if(Math.abs(u)<=seam)return c.hood(u/seam,nose(u/seam))
  return c.rail(Math.sign(u),(Math.abs(u)-seam)/(1-seam),nose(1))
 }
 // The outer corners interpolate the actual quarter panel and return
 // around the bumper. This lets both cutout styles use the same lamp bezel.
 const point=(u:number,t:number,d=0):V=>{
  const p=crest(u),k=Math.abs(u),s=Math.sign(u)
  const z=nose(1),base=c.apron(z)
  const a=smooth(.67,1.,k)
  const mid=dir*(front?-.039:.042)*sin(pi*t)
  const val=c.waist(s,z,lerp(base,c.shoulder(z),t))
  const heel=(front?-.043:.009)*smooth(.21,.82,k)*sq(1-t)
  const x=p[0]*(.979+.021*t)+.019*u*(1.-a)*sin(pi*t)-.0265*sq(1.-t)*u
  const r=p[2]+(1.-a)*mid+(front?-.055:.021)*sq(1.-t)*(1.-a)
  return [lerp(x,val[0]+p[0]-crest(s)[0],a),lerp(base,p[1],t)+heel*(1.-a),r+dir*d]
 }
 const path=(a:number,h:number,z:number,y:number,d=0)=>(t:number)=>point(lerp(a,z,t),lerp(h,y,t),d)
 const sections=hero?56:22,height=hero?18:6
 for(const s of [-1,1]){
  sculpt(b,(u,v)=>point(s*seam*u,v),sections,height,chalk,K.coat)
  sculpt(b,(u,v)=>point(s*lerp(seam,1,u),v),hero?14:7,height,chalk,K.coat)
 }
 // Lower carbon lip and bottom return.
 const outer=(u:number,t:number)=>{
  const q=point(2*u-1,.033)
  return offset(q,(u-.5)*.03,-.037*t,dir*lerp(front?.094:.033,front?.061:-.135,t))
 }
 band(b,t=>outer(t,0),t=>point(t*2-1,.067),carbon,K.carbon,2*sections,2)
 sculpt(b,outer,2*sections,4,black,K.gloss,true)
 band(b,t=>outer(t,1),t=>offset(point(t*2-1,0),0,.008,-dir*.398),0x0a0d16,K.diffuser,2*sections,2)
 if(hero)pipe(b,t=>outer(t,.353),2*sections,.0034,alloy,K.silver,4)
 if(front){
  // Deep twin pockets flank a central ram intake. Short physical vanes
  // catch sunlight even before the emissive light signatures come on.
  for(const s of [-1,1]){
   const radiator=(u:number,t:number,d=0)=>{
    const a=.037+.063*smooth(.0,.73,t)
    const h=fast?.741-.141*t:.586-.092*t
    const k=lerp(a,h,u)
    const level=lerp(.097+.017*u,.643-.088*u+.047*sq(u),t)
    return point(s*k,level,.0078+d)
   }
   sculpt(b,radiator,20,8,0x1e2430,K.mesh)
   for(const v of [0,1]){
    pipe(b,t=>radiator(t,v,.004),23,.0128,v?black:carbon,K.carbon,6)
    pipe(b,t=>radiator(v,t,.002),13,.01347,black,K.gloss,6)
   }
   const blade=(t:number)=>radiator(.27+.48*t,.1+.644*t,.028)
   pipe(b,blade,15,.0112,chalk,K.coat,6)
   if(!fast&&hero){
    for(let i=0;i<5;i++)pipe(b,t=>radiator(t,i*.179+.126,.005),17,.0081,satin,K.gloss,5)
   }
   const vent=(u:number,t:number,d=0)=>{
    const k=lerp((fast?.768:.642)-.078*t,.936-.026*t,u)
    return point(k*s,lerp(.09+.041*u,.561+.054*u,t),.01178+d)
   }
   sculpt(b,vent,11,11,0x141924,K.mesh)
   band(b,t=>vent(.05,t,.005),t=>vent(.274,t,.048),carbon,K.carbon,13)
   pipe(b,t=>vent(.02,t,.019),15,.00839,carbon,K.gloss,6)
   for(let i=0;i<3;i++)pipe(b,t=>vent(.28+.684*t,.259+i*.233,.0115),11,.0126,black,K.carbon,6)
   headlight(c,s,point)
  }
  // Three-prong maker's mark.
  const badge=point(0,.821,.017)
  b.oval(...badge,.049,.047,.014,0x111419,K.gloss,12,6)
  for(const x of [-1,1]){
   b.beam(offset(badge,.026*x,.018,-.014),offset(badge,0,-.017,-.014),.0097,alloy,K.silver)
  }
  b.beam(offset(badge,0,-.017,-.014),offset(badge,0,.014,-.014),.0052,daylight,K.driving)
  if(!fast)plate(c,point(0,.381,.049),true)
 }else{
  const rear=(u:number,t:number,d=0)=>{
   const k=(u*2-1)*(.821+.114*t)
   return point(k,lerp(.391+.031*(1.-k*k),.86-.039*k*k,t),.007+d)
  }
  sculpt(b,rear,52,9,0x1c2030,K.mesh)
  for(const v of [0,1])pipe(b,t=>rear(t,v,.004),51,.0198,carbon,K.carbon,6)
  const trough=(u:number,t:number)=>{
   const k=.839*(u*2-1)
   return point(k,t*(.31+.067*(1-k*k)),.0094)
  }
  sculpt(b,trough,41,11,0x14141f,K.diffuser)
  // Tunnels, kick fins and stacked exhaust outlets.
  for(const k of [-.783,-.504,-.273,-.094,.094,.273,.504,.783]){
   const fin=(u:number,t:number)=>{
    const p=point(k,.264*(1.-t),.018)
    return offset(p,.054*k*t,.013,lerp(-.024,.095*t,u))
   }
   sculpt(b,fin,3,6,carbon,K.carbon)
   pipe(b,t=>fin(1,t),7,.01224,carbon,K.carbon,6)
  }
  for(const s of [-1,1]){
   tail(c,s,point)
   for(const n of [-1,1]){
    const x=fast?s*(.347+.067*n):s*(.667+.076*n)
    const p=point(x,fast?.556:.199,.082)
    const ring=(t:number,r:number)=>offset(p,r*sgn(sin(TAU*t),fast?1:.605),r*.761*sgn(cos(TAU*t),fast?1:.605),0)
    band(b,t=>ring(t,.059),t=>offset(ring(t,.069),0,0,-.16),satin,K.silver,22)
    band(b,t=>ring(t,.059),t=>ring(t,.048),0xa3adaa,K.alloy,22)
    band(b,t=>ring(t,.048),t=>offset(ring(t,.048),0,0,-.049),0x121423,K.silver,22)
    b.tube(offset(p,0,0,-.059),offset(p,0,0,-.042),.052,0x030407,K.liner,16)
   }
  }
  const text=fast?'O R C H I D':'K E S T R E L'
  const uv=w.map.get(text)
  if(uv)sculpt(b,(u,v)=>point(lerp(-.196,.196,u),.669+.083*v,.012),15,4,0xdcd9d0,K.label,false,uv)
  plate(c,point(0,fast?.365:.41,.069),false)
  if(hero)pipe(b,t=>point(.946*(2*t-1),.899-.051*sq(2*t-1),.0072),65,.0072,red,K.driving,6)
 }
}
type Point=(u:number,v:number,d?:number)=>V
function headlight(c:Coach,s:number,point:Point){
 const {b,fast,hero,glass}=c
 const lamp=(u:number,v:number,d=0)=>{
  const a=fast?.42:.339
  const q=lerp(a,.941,u)
  const level=fast?.874-.163*smooth(0,.674,u)+.143*u:.783-.159*sin(pi*u*.822)+.077*u
  const rise=(fast?.142:.249)*(.53+.47*sin(pi*u))
  return point(s*q,level+rise*v,.0126+d)
 }
 sculpt(b,lamp,25,6,0x0d131a,K.gloss)
 for(const v of [0,1]){
  pipe(b,t=>lamp(t,v,.0057),26,.0064,black,K.black,5)
  if(v===1||!fast){
   pipe(b,t=>lamp(.021+t*.96,.141+v*.72,.012),26,v?.0072:.0043,v?daylight:sky,K.driving,7)
  }
 }
 if(fast){
  pipe(b,t=>lamp(.181+t*.272,.039+t*.762,.014),16,.0095,daylight,K.driving,5)
  pipe(b,t=>point(s*(.955-.08*t),.813-.526*t,.0176),18,.00877,sky,K.head,6)
 }else{
  for(const x of [.138,.312,.509,.696]){
   const a=lamp(x,.496,.018)
   b.oval(...a,.033,.025,.022,0xa3c0c8,K.silver,8,6)
   b.oval(...offset(a,.01*s,0,-.009),.021,.017,.019,0xb5e8fa,K.head,9,5)
  }
 }
 if(hero){
  sculpt(glass,(u,v)=>lamp(u,v,.037*sin(u*pi)*sin(v*pi)+.014),19,5,0x467793,K.glass)
  pipe(b,t=>lamp(.917,.126+.666*t,.021),8,.007,amber,K.indicator,6)
 }
}
function tail(c:Coach,s:number,p:Point){
 const {b,fast}=c
 const lamp=(u:number,t:number,d=0)=>p(s*lerp(.281,.962,u),.693+.093*u+.083*t-.069*sin(u*pi),.023+d)
 sculpt(b,lamp,27,4,0x4b050f,K.gloss)
 for(const h of [0,1]){
  const path=(t:number)=>lamp(t,h,.012)
  pipe(b,path,27,h?.012:.007,red,K.tail,7)
 }
 if(fast){
  for(let i=0;i<17;i++){
   const t=.114+i*.05
   pipe(b,x=>lamp(t+.028*x,x,.012),3,.0056,0xff4200,K.tail,4)
  }
 }else for(const i of [.224,.343,.469]){
  const a=lamp(i,.273,.016)
  b.beam(a,offset(a,s*.021,-.093,.0),.016,red,K.tail,.024)
 }
 pipe(b,t=>p(s*(.759+.142*t),.601+.032*t,.031),9,.0083,amber,K.indicator,6)
 pipe(b,t=>p(s*(.729+.118*t),.154+.011*t,.017),9,.0061,red,K.tail,6)
}
function plate(c:Coach,p:V,front:boolean){
 const {b,w,fast}=c,dir=front?-1:1
 b.box(...p,.413,.132,.029,black,K.black)
 b.box(...offset(p,0,0,dir*.017),.396,.11,.009,0x161923,K.gloss)
 const uv=w.map.get(fast?'SJR 214':'SGX 2070')
 if(uv)b.panel(...offset(p,0,0,dir*.022),.355,.097,front?0:pi,0xf3ecca,K.plate,uv)
 if(!front)b.box(...offset(p,0,.061,.028),.209,.007,.011,0xfaf9ef,K.display)
}
