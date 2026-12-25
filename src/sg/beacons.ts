import {Batch,type V} from '../geometry'
import {sin,cos} from '../math'
import {F} from './fabric'

const graphite=0x11181d,housing=0x28323a,lead=0x545f64,rim=0x98a9ac,silver=0xc1c9bc,brass=0xfbb54f
const pi=Math.PI,steel=0x222a31,amber=0xffd952
// Octagonal backing, rubber gasket and deep folded visors. Side rails
// glow at the same time as the appropriate lens in the front stack.
function casework(b:Batch,w:number,h:number,c:number,start:number,end:number,code:number){
 const side=w*.5,up=h*.5
 const shell=[[-side,-up+c],[-side+c,-up],[side-c,-up],[side,-up+c],[side,up-c],[side-c,up],[-side+c,up],[-side,up-c]]
 for(let i=0;i<8;i++){
  const [x,y]=shell[i],[u,v]=shell[(i+1)%8]
  b.quad([x,y,end],[u,v,end],[u,v,start],[x,y,start],code,F.silver)
  b.tri([x,y,end],[u,v,end],[0,0,end],graphite,F.fascia,[0,0,-1])
  b.tri([x,y,start],[u,v,start],[0,0,start],housing,F.steel,[0,0,1])
 }
}
export function signalHead(b:Batch,x:number,y:number,z:number,axis:boolean,scale=1){
 b.place(x,y,z,0,()=>{
  const r=scale
  casework(b,.648*r,1.55*r,.108*r,.122*r,-.141*r,rim)
  b.box(0,0,.148*r,.37*r,1.285*r,.093*r,housing,F.steel)
  b.panel(0,0,.196*r,.313*r,.796*r,pi,graphite,F.grate)
  for(const k of [-1,1]){
   b.box(0,k*.504*r,.178*r,.51*r,.069*r,.19*r,lead,F.silver)
   b.panel(k*.239*r,.006,.127*r,.041*r,1.085*r,pi,rim,F.silver)
  }
  casework(b,.597*r,1.512*r,.091*r,-.14*r,-.204*r,lead)
  for(const side of [-1,1]){
   b.box(side*.329*r,0,-.013*r,.03*r,1.18*r,.064*r,silver,F.silver)
   b.panel(side*.348*r,0,-.01*r,.075*r,1.14*r,side*pi*.5,silver,axis?F.ringA:F.ringB)
   b.panel(side*.299*r,0,-.199*r,.016*r,1.232*r,0,rim,F.silver)
   for(const j of [-1,1])b.panel(side*.201*r,j*.704*r,-.212*r,.047,.031,0,0xdddfe1,F.silver)
  }
  for(const k of [-1,0,1]){
   const y=k*.467*r
   const pick=k===1?0xff0000:k===0?0x800000:0x000000
   b.panel(0,y,-.216*r,.469*r,.469*r,0,pick,axis?F.signalA:F.signalB)
   const at=(i:number,forward:boolean):V=>{
    const a=(i/8-.5)*3.327
    return [sin(a)*.217*r,y+cos(a)*.217*r,-r*(forward?.328+.125*cos(a):.202)]
   }
   for(let i=0;i<8;i++){
    const a=at(i,false),c=at(i+1,false),d=at(i+1,true),e=at(i,true)
    b.quad(a,c,d,e,graphite,F.silver)
   }
  }
 })
}
export function pedestrianConsole(b:Batch,axis:boolean,side:number){
 // A contactless reader in a high-contrast button housing. The road
 // signal and this screen face different directions, as on site.
 b.box(0,1.441,-.102,.265,.69,.18,housing,F.silver)
 b.box(0,1.338,-.202,.234,.407,.074,brass,F.paint)
 b.panel(0,1.596,-.204,.222,.144,0,graphite,F.fascia)
 for(const j of [-1,1])b.panel(j*.036,1.599,-.212,.054,.045,0,j>0?amber:rim,F.strip)
 b.tube([0,1.32,-.23],[0,1.32,-.25],.085,steel,F.dark,10)
 b.panel(0,1.323,-.256,.129,.129,0,0x6aeea1,F.transitTap)
 b.box(0,1.772,-.148,.296,.066,.197,lead,F.silver)
 const dir=side*pi*.5
 b.place(.203*side,2.331,0,dir,()=>{
  casework(b,.526,.883,.074,.152,-.138,lead)
  b.box(0,.413,-.202,.493,.049,.239,graphite,F.silver)
  b.panel(0,0,-.149,.474,.768,0,silver,axis?F.walkA:F.walkB)
  b.panel(0,.392,-.157,.393,.017,0,lead,F.silver)
 })
}

// Five narrow modules adjoining the tactile pad. Follow the slope between
// its ends, rather than projecting a flat luminous rectangle on a ramp.
export function curbStrip(b:Batch,axis:boolean,sign:number,start:number,end:number){
 const main=axis?F.curbA:F.curbB
 const floor=(q:number)=>start*(1-q)+end*q
 for(let j=0;j<5;j++){
  const lo=j*.2+.003,hi=(j+1)*.2-.003
  const line=(width:number,lift:number,c:number,k:number)=>{
   const p=(s:number,q:number):V=>[s*width-.468*sign,floor(q)+lift,1.652-3.304*q]
   b.quad(p(-1,lo),p(1,lo),p(1,hi),p(-1,hi),c,k,[0,0,1,.672],[0,1,0])
  }
  line(.082,.194,lead,F.steel)
  line(.047,.202,0xffffff,main)
 }
}

// Box channel section and retaining cleats on the reverse of the
// suspended street name plate. The face is supplied by Lettering.
export function plateFrame(b:Batch,x:number,y:number,z:number,w:number,h:number,drop:number){
 b.box(x,y,z,w,h,.107,lead,F.silver)
 b.panel(x,y,z-.055,w-.012,h-.008,0,0xdce5df,F.paint)
 b.panel(x,y,z+.057,w-.083,h-.06,pi,0x36454b,F.steel)
 for(const k of [-1,1]){
  b.box(x,y+k*(h*.5-.088),z+.076,w-.1,.032,.052,rim,F.silver)
  b.box(x+k*w*.358,y+drop*.5,z+.103,.073,h+drop-.048,.061,steel,F.steel)
  b.box(x+k*w*.358,y+h*.5+drop-.064,z,.116,.093,.271,lead,F.silver)
 }
}
export function mastSensor(b:Batch,side:number){
 b.cyl(0,6.503,0,.153,.32,lead,F.silver,8,.127)
 b.cyl(0,6.674,0,.118,.071,graphite,F.steel,8)
 b.cyl(0,6.735,0,.119,.049,0xbccccc,F.silver,8,.102)
 b.box(.244*side,6.482,0,.296,.071,.103,lead,F.silver)
 b.box(.396*side,6.511,-.107,.203,.204,.42,rim,F.silver)
 b.panel(.396*side,6.511,-.321,.168,.17,0,graphite,F.dark)
 b.tube([.396*side,6.511,-.31],[.396*side,6.511,-.357],.07,0x152531,F.darkGlass,7)
 b.panel(.432*side,6.569,-.363,.017,.017,0,0x6beed4,F.led)
 b.box(.396*side,6.628,-.108,.259,.044,.522,housing,F.silver)
}
