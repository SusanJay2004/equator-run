import {Batch,S,tone,type V} from './geometry'
import {at,cos,sin,TAU} from './math'
import {mansion,riverMark} from './riverPlan'
import {arch,floral,hangingLamp} from './porcelainRow'
import {marquee} from './riverRows'
import type {StreetBuilder} from './roads'

const PI=Math.PI,opal=0xfde8bd,cream=0xfff2d2,wood=0x6e3022,ginger=0xda7a52,clay=0xb75531
const mercury=0x254348,jasper=0x256768,coral=0xad3026,gold=0xf1bb5b,peach=0xfad093,frost=0xcbe5cf
const pale=0xd9b370,black=0x141f26,brass=0xcd8c40,jade=0x277b68
export const quayClock={x:mansion.x,y:12.387,z:mansion.z+mansion.d*.5+.861}
// Three stacked, slightly flared courses under a half-hipped tile roof.
function cornice(b:Batch,x:number,y:number,z:number,w:number,d:number,colour=opal){
 b.box(x,y-.153,z,w+.309,.196,d+.308,colour,S.stucco)
 b.box(x,y+.047,z,w+.563,.216,d+.533,cream,S.stucco)
 b.box(x,y+.198,z,w+.711,.098,d+.662,jasper,S.stucco)
}
function hip(b:Batch,x:number,y:number,z:number,w:number,d:number,h:number,colour=clay){
 const peak=y+h,l=x-w*.5,r=x+w*.5,v=z-d*.5,u=z+d*.5
 const i=Math.min(d*.481,w*.269),p:V=[l+i,peak,z],q:V=[r-i,peak,z]
 b.quad([l,y,v],[r,y,v],q,p,colour,S.tileRoof,[0,0,w,d*.571])
 b.quad([r,y,u],[l,y,u],p,q,colour,S.tileRoof,[0,0,w,d*.571])
 b.tri([l,y,u],[l,y,v],p,tone(colour,.92),S.stucco)
 b.tri([r,y,u],[r,y,v],q,tone(colour,.92),S.stucco)
 b.beam(p,q,.294,tone(colour,1.12),S.stucco)
 for(const k of [v,u]){
  b.beam([l,y,k],p,.233,tone(colour,1.13),S.stucco)
  b.beam([r,y,k],q,.233,tone(colour,1.13),S.stucco)
 }
}
function door(b:Batch,m:Batch,f:Batch,x:number,y:number,z:number,w:number,idx:number,entry:boolean){
 const h=entry?3.129:2.658,l=w*.5
 const colours=[0xd88042,0xe4ae5b,0xabdadc,0xe79869,0x97cdd3]
 const paint=idx%2?0x335b54:0x2d6067
 b.box(x,y+h*.5,z,w+.23,h+.219,.339,wood,S.teak)
 b.panel(x,y+h*.5,z-.178,w,h,0,colours[idx%5],S.casement)
 m.panel(x,y+h+.253,z-.184,w,.581,0,colours[idx%5],S.fanlight)
 for(let j=0;j<2;j++)arch(m,x,y+h+.065,z-.211-.024*j,w*.527+.153*j,.541+j*.143,.151,j?opal:gold)
 m.box(x,y+h+.679,z-.237,.249,.344,.244,cream,S.stucco)
 m.box(x,y-.113,z-.271,w+.619,.221,.395,cream,S.stucco)
 for(const s of [-1,1]){
  const u=x+s*(l+.06)
  m.box(u,y+h*.501,z-.206,.159,h+.251,.207,opal,S.stucco)
  if(!entry){
   const k=u+s*.291
   m.box(k,y+h*.5,z-.209,.482,h+.108,.171,paint,S.stucco)
   m.panel(k,y+h*.5,z-.3,.403,h-.117,0,jasper,S.blinds,[0,0,1,42])
   f.box(k,y+h*.46,z-.321,.467,.111,.077,wood,S.teak)
  }else{
   m.box(x+s*w*.249,y+.418,z-.296,w*.484,.823,.318,wood,S.teak)
   floral(f,x+s*w*.25,y+.439,z-.461,w*.397,.539,12,2,1)
   f.box(x+s*.167,y+1.429,z-.389,.042,.77,.297,gold,S.gilt)
   f.box(x+s*w*.444,y+h*.5,z-.227,.065,h,.088,copper,S.gilt)
  }
 }
}
const copper=0xc6965c
function portrait(b:Batch,m:Batch,f:Batch,x:number,z:number,left:number){
 const tone=left>0?0xeeb260:0xffd49d
 m.box(x,5.32,z,9.754,.454,2.448,opal,S.stucco)
 m.box(x,5.601,z,9.953,.097,2.583,jasper,S.enamel)
 m.box(x,6.626,z-1.217,9.573,.109,.166,wood,S.teak)
 m.panel(x,6.117,z-1.218,9.246,.922,0,mercury,S.grille,[0,0,24,2])
 for(let i=-3;i<=3;i++){
  const u=x+i*1.549
  m.box(u,6.128,z-1.228,.119,1.09,.167,mercury,S.enamel)
  f.oval(u,6.778,z-1.241,.099,.132,.099,gold,S.gilt,6,4)
 }
 for(const dx of [-2.279,2.279]){
  const u=x+dx
  b.cyl(u,2.844,z,.273,4.816,cream,S.stucco,9,.189)
  b.box(u,.677,z,.704,.963,.694,ginger,S.stucco)
  m.box(u,1.225,z,.743,.196,.697,opal,S.stucco)
  m.cyl(u,1.433,z,.282,.227,jasper,S.enamel)
  m.cyl(u,4.868,z,.261,.282,jasper,S.enamel,8,.381)
  m.box(u,5.069,z,.878,.183,.813,cream,S.stucco)
  for(const v of [-1,1])m.beam([u,4.271,z],[u+v*.946,5.086,z],.141,opal,S.stucco,.21)
 }
 for(let j=-1;j<=1;j++){
  const u=x+j*3.038
  door(b,m,f,u,.46,-.083,1.917,3+j,true)
  door(b,m,f,u,6.171,-.069,1.635,j+2,false)
  floral(f,u,9.947,-.064,1.627,.424,9+j,4,1)
  hangingLamp(m,u,4.389,z-.883,.335,j?0xff4524:tone)
 }
}
function dial(b:Batch,m:Batch,f:Batch,z:number){
 const y=quayClock.y
 b.tube([0,y,z+.488],[0,y,z],1.558,mercury,S.enamel,32)
 m.tube([0,y,z],[0,y,z-.064],1.418,gold,S.gilt,40)
 b.tube([0,y,z-.066],[0,y,z-.099],1.318,0xcab983,S.strip,36)
 for(let j=0;j<60;j++){
  const a=j*TAU/60,x=sin(a),h=cos(a)
  const p=(r:number):V=>[x*r,y+h*r,z-.116]
  if(!(j%5))m.beam(p(.945),p(1.223),.093,black,S.matte,.058)
  else f.beam(p(1.141),p(1.215),.046,mercury,S.matte,.027)
 }
 m.tube([0,y,z-.12],[0,y,z-.228],.143,wood,S.gilt,12)
}
export function riverHall(sc:StreetBuilder,b:Batch,m:Batch,f:Batch){
 const {x,z,w,d}=mansion,front=z+d*.5
 b.box(x,5.391,z,w,10.661,d,0xeea97b,S.stucco)
 cornice(b,x,5.144,z,w,d)
 cornice(b,x,10.638,z,w,d)
 hip(b,x,10.839,z,w+1.172,d+1.23,2.674)
 for(const s of [-1,1]){
  const u=x+s*14.629
  b.box(u,11.141,z,9.77,1.222,d-.15,0xf6c28b,S.stucco)
  cornice(b,u,11.886,z,9.72,d-.42)
  hip(b,u,12.128,z,10.818,d+.536,2.628,0xbb5932)
  for(const n of [-1,1]){
   const v=z+n*(d*.5-.369)
   b.box(x+s*(w*.5-.31),5.47,v,.666,10.781,.746,cream,S.stucco)
   m.box(x+s*(w*.5-.318),10.768,v,.896,1.639,.854,opal,S.stucco)
  }
 }
 const turn=(u:number,v:number,yaw:number,draw:()=>void)=>{
  b.place(u,0,v,yaw,()=>m.place(u,0,v,yaw,()=>f.place(u,0,v,yaw,draw)))
 }
 turn(x,front,PI,()=>{
  for(const s of [-1,1]){
   portrait(b,m,f,s*14.63,-.993,s)
   for(let j=0;j<3;j++){
    const u=s*(4.215+j*2.224)
    door(b,m,f,u,.746,-.038,1.373,j,false)
    door(b,m,f,u,5.831,-.037,1.371,j+2,false)
   }
   for(const u of [2.762,9.943,19.521]){
    b.box(u*s,5.337,-.232,.437,10.08,.484,opal,S.stucco)
    for(const y of [.887,5.647,9.905])m.box(u*s,y,-.31,.665,.581,.668,cream,S.stucco)
    m.box(u*s,2.77,-.476,.138,2.961,.119,jasper,S.enamel)
   }
   m.box(s*2.872,11.945,-.294,.661,2.373,.589,cream,S.stucco)
   m.cyl(s*2.872,13.511,-.294,.309,.893,jade,S.enamel,8,.066)
   m.oval(s*2.872,14.023,-.294,.122,.154,.122,brass,S.gilt,8,4)
  }
  door(b,m,f,0,.327,-.031,4.421,0,true)
  marquee(m,0,4.558,-.362,5.161,.928,30,mercury)
  b.box(0,.235,-.704,4.989,.043,1.288,0xfed692,S.stucco,0,false)
  b.box(0,5.251,-.832,6.167,.185,1.773,jasper,S.enamel)
  for(const s of [-1,1])hangingLamp(m,s*2.085,4.273,-1.136,.357,0xff3224)
  for(const x of [-1.54,0,1.54])door(b,m,f,x,5.931,-.021,1.218,1,true)
  b.box(0,11.748,.749,5.821,3.563,2.437,0xe9b47d,S.stucco)
  b.tri([-2.918,13.512,-.486],[2.918,13.512,-.486],[0,14.972,-.486],opal,S.stucco)
  for(const s of [-1,1])b.beam([s*3.252,13.465,-.531],[0,15.091,-.531],.442,cream,S.stucco,.35)
  dial(b,m,f,-.621)
  marquee(m,0,9.877,-.257,5.166,.84,31,wood)
 })
 turn(x,z-d*.5,0,()=>{
  for(let i=-6;i<=6;i++){
   door(b,m,f,i*2.967,i===0?.49:.834,-.061,1.695,6+i,i===0)
   door(b,m,f,i*2.967,5.972,-.061,1.7,6+i,false)
  }
  marquee(m,0,4.807,-.369,6.182,1.076,30,wood)
 })
 for(const s of [-1,1])turn(x+s*w*.5,z,s*PI*.5,()=>{
  for(let i=-1;i<=1;i++){
   door(b,m,f,i*3.749,.81,-.041,2.048,i+2,false)
   door(b,m,f,i*3.749,5.989,-.041,2.048,i+3,false)
  }
 })
 sc.shade({x,z},w+19,d+12,.756)
 for(const n of [-2,-1,0,1,2])sc.glow(at(x+n*8,front+1.419),9.841,0xffd279,.827)
}
