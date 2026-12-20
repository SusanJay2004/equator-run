import {Batch,S} from './geometry'
import {cos,sin,TAU} from './math'
import {tripwires,turntable,transducer} from './undertow'
import {jammer,lockers} from './wardens'

const obsidian=0x112130,casing=0x3d5863,mint=0x42ffe6,gold=0xffb658,red=0xff3228,ice=0xdfe8ef
// Folded X airframe, carbon ducts, coaxial fins, stabilised optic and legs.
// The motors spin as a separate mesh around each of the four hubs.
export function wardenBody(elite=false){
 const b=new Batch(),flash=elite?gold:red,paint=elite?0xe1a447:ice
 b.box(0,0,0,.791,.295,1.01,obsidian,S.machined)
 b.box(0,.148,.026,.583,.217,.96,paint,S.paint)
 b.box(0,.272,.023,.347,.047,.843,obsidian,S.grate)
 b.box(0,.298,.234,.127,.021,.38,flash,S.neon)
 for(const s of [-1,1]){
  b.box(s*.337,.139,.137,.157,.152,.755,paint,S.paint,s*.076)
  b.box(s*.401,.063,-.17,.053,.068,.627,flash,S.neon)
  b.box(s*.212,.303,-.419,.14,.164,.173,casing,S.chrome)
  b.tube([s*.215,.327,-.435],[s*.253,.55,-.387],.027,obsidian)
  b.oval(s*.253,.55,-.387,.033,.04,.033,flash,S.neon)
  for(const d of [-1,1]){
   const x=s*.814,z=d*.713
   b.beam([s*.19,-.023,d*.175],[x,.117,z],.184,obsidian,S.machined,.134)
   b.beam([s*.313,.068,d*.271],[x,.188,z],.079,paint,S.paint,.071)
   b.cyl(x,.117,z,.146,.245,casing,S.machined,10,.111)
   b.cyl(x,.186,z,.127,.061,flash,S.neon,10)
   b.cyl(x,.272,z,.067,.141,obsidian,S.chrome,8,.025)
   b.ring([x,.198,z],.457,.044,casing,S.paint,20)
   b.ring([x,.218,z],.464,.022,flash,S.neon,10,false,d>0?0:Math.PI,d>0?Math.PI:TAU)
   for(const n of [-1,1])b.beam([x,.071,z],[x+.318*n,.179,z+d*.31],.036,casing)
   b.beam([s*.298,-.052,d*.331],[s*.425,-.461,d*.382],.065,obsidian,S.machined)
  }
  b.beam([s*.425,-.461,.528],[s*.425,-.461,-.528],.077,casing,S.chrome)
  b.box(s*.425,-.46,-.517,.088,.081,.105,gold,S.neon)
 }
 b.cyl(0,-.173,-.379,.212,.162,casing,S.machined,12)
 b.oval(0,-.242,-.495,.261,.259,.235,obsidian,S.paint,12,7)
 const lens=(z:number,len:number,r:number,c:number,s:number)=>b.tube([0,-.214,z],[0,-.214,z-len],r,c,s,16)
 lens(-.524,.184,.205,casing,S.chrome)
 lens(-.696,.018,.178,flash,S.neon)
 lens(-.704,.063,.148,obsidian,S.machined)
 lens(-.749,.042,.111,flash,S.neon)
 lens(-.784,.023,.051,0xffffff,S.neon)
 if(elite){
  b.box(0,.307,.221,.212,.097,.501,gold,S.paint)
  for(const s of [-1,1]){
   b.beam([s*.161,.183,.139],[s*.592,.578,.799],.118,gold,S.paint,.273)
   b.beam([s*.164,.261,.111],[s*.58,.669,.765],.032,gold,S.neon)
  }
 }
 return b
}
export function fans(){
 const b=new Batch()
 for(let k=0;k<3;k++){
  const a=k*TAU/3,x=sin(a),z=-cos(a)
  b.beam([x*.026,.272,z*.026],[x*.423,.289,z*.423],.084,obsidian,S.machined,.022)
  b.beam([x*.355,.284,z*.355],[x*.427,.293,z*.427],.093,ice,S.chrome,.036)
 }
 return b
}
export function pulseFork(){
 const b=new Batch()
 b.box(0,.05,-.017,.087,.179,.074,obsidian,S.machined)
 b.box(0,.156,-.105,.095,.134,.401,0x18474d,S.paint)
 b.box(0,.217,-.097,.101,.028,.366,gold,S.chrome)
 b.box(0,.233,-.024,.07,.041,.148,obsidian,S.paint)
 for(const s of [-1,1]){
  b.box(s*.059,.162,-.184,.028,.091,.361,0xb68b47,S.gilt)
  b.box(s*.059,.162,-.433,.032,.063,.237,ice,S.chrome)
  b.box(s*.059,.162,-.502,.047,.066,.102,mint,S.neon)
  b.box(s*.067,.152,-.106,.029,.023,.191,mint,S.neon)
 }
 b.tube([0,.151,-.281],[0,.151,-.512],.023,mint,S.neon)
 b.box(0,.237,.051,.041,.041,.015,mint,S.neon)
 return b
}
export function projector(){
 const b=new Batch()
 for(const q of lockers){
  b.place(q.x,q.y,q.z,0,()=>{
   b.box(0,.719,0,1.14,1.418,3.815,casing,S.machined)
   b.box(0,1.38,0,1.193,.139,3.878,obsidian,S.paint)
   for(const x of [-.588,.588])for(const side of [-1,1]){
    b.box(x,.789,side*.944,.037,.957,1.493,0x38565b,S.machined)
    b.box(x*.996,.862,side*.944,.062,.684,1.28,obsidian,S.grate)
    b.box(x*1.039,1.264,side*.947,.023,.048,1.321,mint,S.neon)
    for(const d of [-1,1])b.box(x*1.01,.732,side*.968+d*.861,.062,1.43,.104,0xe6ac55,S.machined)
    for(const j of [-1,0,1]){
     const u=side*.944+j*.284
     b.beam([x*1.064,.711,u-.097],[x*1.064,.877,u],.041,gold,S.neon)
     b.beam([x*1.064,.877,u],[x*1.064,.711,u+.097],.041,gold,S.neon)
    }
   }
  })
 }
 const h=jammer.y+.091
 for(let i=0;i<38;i++){
  const x=jammer.x-1.43+i*.264
  for(const s of [-1,1])b.tile(x,h,jammer.z+s*8.06,.161,.036,mint,S.neon)
 }
 for(let i=0;i<64;i++)for(const u of [-1.4,8.26])b.tile(jammer.x+u,h,jammer.z+(i-31.5)*.252,.042,.156,mint,S.neon)
 return b
}
export function trigger(){
 const b=new Batch()
 for(const v of tripwires)for(const s of [-1,1]){
  const p=v.p,x=p.x+s*v.half
  b.cyl(x,p.y+.093,p.z,.204,.165,obsidian,S.machined)
  b.cyl(x,p.y+.817,p.z,.092,1.441,casing,S.chrome)
  b.cyl(x,p.y+v.h,p.z,.138,.169,red,S.neon)
  b.cyl(x,p.y+1.641,p.z,.151,.13,obsidian,S.paint)
  b.cyl(x,p.y+1.713,p.z,.102,.023,red,S.neon)
 }
 const q=transducer
 b.place(q.x+1.575,q.y,q.z,0,()=>{
  b.cyl(0,.517,0,.413,.987,0x153942,S.machined,16,.212)
  b.cyl(0,.987,0,.491,.226,obsidian,S.paint,16)
  b.cyl(0,1.082,0,.471,.092,gold,S.chrome,32)
  b.cyl(0,1.133,0,.432,.023,casing,S.paint,28)
  for(let i=1;i<=3;i++)b.ring([0,1.15,0],.121*i,.021,i%2?gold:mint,S.neon,32)
  b.cyl(0,1.156,0,.051,.068,mint,S.neon)
 })
 return b
}
export function gramophone(){
 const b=new Batch()
 const brass=0xcf963e
 b.box(0,.11,0,1.67,.19,1.21,obsidian,S.paint)
 b.box(0,.545,0,1.35,.89,.959,0x742422,S.teak)
 for(const s of [-1,1]){
  b.box(.534*s,.633,0,.084,.87,.991,brass,S.gilt)
  b.box(0,1.06,s*.569,1.638,.031,.024,gold,S.neon)
  for(const k of [-1,1])b.cyl(.696*s,.551,.452*k,.053,.987,brass,S.chrome,10)
 }
 b.box(0,1.021,0,1.683,.166,1.145,0x1b2835,S.paint)
 b.box(0,1.114,0,1.556,.063,1.033,brass,S.machined)
 b.cyl(-.153,1.173,0,.45,.079,obsidian,S.chrome,42)
 b.cyl(-.153,1.209,0,.421,.021,0x594332,S.machined,54)
 b.cyl(.428,1.176,-.262,.142,.091,obsidian,S.chrome,14)
 b.tube([.428,1.227,-.262],[.428,1.474,-.262],.041,brass,S.chrome)
 b.cyl(.428,1.459,-.262,.079,.08,brass,S.gilt,16)
 b.cyl(.57,1.157,.354,.071,.051,mint,S.neon)
 for(let i=0;i<27;i++)b.box((i-13)*.027,.566,.489,.014,.631,.023,brass,S.gilt)
 b.ring([0,.567,.511],.262,.039,gold,S.gilt,28,true)
 return b
}
export function stylus(){
 const b=new Batch()
 b.tube([0,0,0],[-.321,-.146,.416],.022,0xffdb89,S.gilt,12)
 b.tube([-.321,-.146,.416],[-.393,-.157,.417],.023,0xffce7b,S.chrome,12)
 b.tube([0,0,0],[.112,.013,-.09],.049,0x21253b,S.chrome,16)
 b.box(-.388,-.161,.423,.115,.066,.094,0x8d192d,S.paint,-.076)
 b.box(-.388,-.129,.423,.119,.009,.098,0xc75342,S.paint,-.076)
 b.box(-.388,-.182,.423,.119,.005,.098,0xffcb76,S.gilt,-.076)
 b.tube([-.381,-.188,.423],[-.399,-.228,.436],.008,0xe3dcc8,S.chrome,7)
 return b
}
export function master(){
 const b=new Batch()
 b.cyl(0,0,0,.432,.021,0x100e1b,S.paint,60)
 for(let i=0;i<12;i++)b.ring([0,.011,0],.147+i*.024,.004,0x392e46,S.chrome,46)
 b.cyl(0,.012,0,.136,.007,0xb5292d,S.paint,36)
 b.ring([0,.018,0],.104,.006,gold,S.neon,34)
 b.cyl(0,.017,0,.019,.016,brassPin,S.gilt,12)
 b.beam([-.04,.023,.033],[0,.023,-.068],.014,gold,S.neon)
 b.beam([0,.023,-.068],[.04,.023,.033],.014,gold,S.neon)
 return b
}
const brassPin=0xffd377
export const deckPlayer={x:turntable.x+.97,y:turntable.y,z:turntable.z}
export function buoy(){
 const b=new Batch()
 b.cyl(0,.13,0,1.653,1.042,0xdc521b,S.paint,18,1.343)
 b.cyl(0,.84,0,.887,1.56,ice,S.marine,16,.639)
 b.cyl(0,1.456,0,.789,.322,gold,S.neon,16)
 b.cyl(0,2.155,0,.163,1.417,obsidian,S.chrome)
 b.cyl(0,3.07,0,.293,.411,mint,S.neon)
 return b
}
