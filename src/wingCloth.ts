import {Batch,between,tone,S,type V} from './geometry'
import {abs,cos,lerp,min,sin,TAU} from './math'
import type {WingFlight} from './aerodynamics'

export const wingColors=[0xff531f,0x16c5b8,0x4263fb]
const PI=Math.PI,ink=0x101d36,reef=0x01395c,melon=0xff4017,mango=0xffb51f,white=0xfff6d8,ice=0x36ffdd
const panels=23
// Double-surface ram air wing. At each rib the two skins are joined by
// a web, with the intake held open and the trailing edge sewn shut.
function sailPoint(span:number,t:number,top:boolean):V{
 const v=abs(span),alpha=span*1.065
 const arc=sin(alpha)/sin(1.065)
 const chord=3.11-.94*v**2.3
 const z=(t-.44)*chord+.82*arc*arc
 const y=7.93-3.051*(1-cos(alpha))/(1-cos(1.065))+.29*sin((t+.04)*PI)-.341*t
 const inflation=.094*abs(sin((span+1)*panels*PI*.5))
 const bulge=(1-t)**.56*(.165+.135*sin(PI*t)+inflation)
 return [5.764*arc+sin(alpha)*bulge*(top?1:-1),y+cos(alpha)*bulge*(top?1:-1),z]
}
export function cloth(id:number){
 const b=new Batch(),hue=wingColors[id],flame=[0xf92142,0x0065b1,0x9603a8][id],sun=[mango,0x8cffd4,0xff7053][id]
 const colors=[ink,sun,hue,hue,white,flame,hue,sun,hue,white,ink]
 // A pair of sweeping chevrons and a broken edge stripe, continuous
 // across the pleats, remains legible in silhouette from the ground.
 const marks=(x:number)=>{
  const u=abs(x),s=.235*u+.074*sin(7*u)
  return [0,.058,.122,.246+.131*u,.331+s,.422+s,.492+s,.585+s,.823,.895,.965,1]
 }
 for(let i=0;i<panels;i++){
  const lo=2*i/panels-1,hi=2*(i+1)/panels-1,k=abs(i-11)
  for(let j=0;j<4;j++){
   const x=lerp(lo,hi,j/4),y=lerp(lo,hi,(j+1)/4),l=marks(x),r=marks(y)
   for(let z=0;z<colors.length;z++){
    let col=colors[z]
    if(z===5&&k%4===0)col=ink
    if(z===7&&k%2===1)col=hue
    if(k===0||k===10)col=z===4||z===9?sun:ink
    if(k===11)col=z%3===0?ink:hue
    if(k===1&&z===2||z===6&&k%3===1)col=white
    const upper=(x:number,t:number)=>sailPoint(x,t,true)
    const lower=(x:number,t:number)=>sailPoint(x,t,false)
    b.quad(upper(x,l[z]),upper(x,l[z+1]),upper(y,r[z+1]),upper(y,r[z]),col,S.cloth)
    b.quad(lower(x,l[z]),lower(y,r[z]),lower(y,r[z+1]),lower(x,l[z+1]),tone(col,1.04),z===9?S.strip:S.cloth)
    if(j===0||i===panels-1&&j===3){
     const rib=(u:number,t:number,v:number)=>b.quad(upper(u,t),upper(u,v),lower(u,v),lower(u,t),k===11?flame:ink,S.cloth)
     if(j===0)rib(x,l[z],l[z+1])
     if(i===panels-1&&j===3)rib(y,r[z],r[z+1])
    }
   }
   b.quad(sailPoint(x,0,true),sailPoint(y,0,true),sailPoint(y,0,false),sailPoint(x,0,false),0x100f21,S.rubber)
  }
  b.beam(sailPoint(lo,0,true),sailPoint(lo,0,false),.024,white,S.cloth)
  for(const t of [0,1])b.beam(sailPoint(lo,t,!!t),sailPoint(hi,t,!!t),.032,t?sun:hue,S.strip)
 }
 for(const s of [-1,1]){
  for(const row of [0,1,2]){
   const t=[.15,.51,.915][row],c=row===2?hue:row===1?0xe1d49d:0xffffff
   const link:V=[s*.267,1.64,-.117+.087*row]
   b.beam([s*.211,.939,.025],link,.042,ink,S.cloth)
   for(let l=0;l<3;l++){
    const split:V=between(link,sailPoint(s*(.155+l*.328),t,false),.441)
    b.beam(link,split,.0134,c)
    for(let k=0;k<3;k++){
     const a=(l*4+k*1.5+.5)*2/panels
     b.beam(split,sailPoint(s*min(1,a),t,false),.0083,c)
    }
   }
  }
  b.box(.265*s,1.614,-.021,.093,.079,.253,white,S.chrome)
 }
 return b
}
export function beacon(up:boolean,next:boolean){
 const b=new Batch(),c=up?0xffbd31:next?ice:0x61ccff
 const r=(a:number,d:number):V=>[cos(a)*d,sin(a)*d,0]
 b.ring([0,0,0],1,next?.016:.012,c,S.strip,84,true)
 for(let i=0;i<(next?20:8);i++){
  const a=i*TAU/(next?20:8)
  b.ring([0,0,0],next?1.031:1.013,next?.031:.021,i%5===0?white:c,S.guide,5,true,a-.074,a+.074)
  if(next){
   b.ring([0,0,0],.324,.005,white,S.strip,3,true,a-.053,a+.053)
   if(i%5===0)b.tri(r(a+.062,.976),r(a-.062,.976),r(a,.874),white,S.guide)
  }
 }
 if(up)for(let j=0;j<2;j++)for(const s of [-1,1])b.beam([s*.139,.738-j*.07,0],[0,.83-j*.07,0],.044,c,S.guide)
 return b
}
export function column(){
 const b=new Batch()
 // Three continuous helices of rising dashes with staggered phases.
 for(let i=0;i<75;i++){
  const a=i*2.39996,r=1.02+.331*sin(i*.127),h=i/75-1
  const p=(t:number):V=>[cos(a+t)*r,h+.12*t,sin(a+t)*r]
  b.beam(p(0),p(.096),.0078,i%3?mango:white,S.strip,.0038)
 }
 return b
}
export function bullseye<W>(a:WingFlight<W>,ground:(x:number,z:number)=>number){
 // A horizontal surface at each triangle follows the real beach so the
 // target doesn't clip through sand at the sloped edge of the bay.
  const b=new Batch(),q=a.zone
  const p=(u:number,r:number):V=>{
   const x=q.x+q.r*cos(u)*r,z=q.z+q.r*sin(u)*r
   return [x,ground(x,z)+.141,z]
  }
  for(let j=0;j<80;j++){
   const a=j*TAU/80,t=(j+1)*TAU/80
   const band=(r:number,s:number,c:number)=>b.quad(p(a,r),p(t,r),p(t,s),p(a,s),c,S.strip)
   band(.956,1,j%4<2?white:melon)
   if(j%4<3)band(.615,.643,mango)
   band(.151,.217,ice);band(.002,.078,white)
   if(j%10===0){
    const [x,y,z]=p(a,1.027)
    b.cyl(x,y+.481,z,.088,1.12,ink,S.rubber)
    b.cyl(x,y+1.136,z,.109,.311,ice,S.guide)
    for(let k=0;k<3;k++)b.cyl(x,y+1.74+k*.52,z,.053,.302,white,S.strip)
   }
  }
  return b
}
export function runway(c:number,id:number){
 const b=new Batch()
 const r=id===2?1.316:1.846
 b.cyl(0,.022,0,r,.056,reef,S.cloth,56)
 b.cyl(0,.057,0,r*.913,.02,c,S.cloth,56)
 b.cyl(0,.07,0,r*.839,.021,ink,S.cloth,56)
 for(let j=0;j<20;j++)b.ring([0,.074,0],r*.958,.071,j%5===0?white:c,S.strip,4,false,j*TAU/20,j*TAU/20+.21)
 for(const s of [-1,1]){
  b.beam([0,.086,-r*.46],[s*r*.551,.086,-r*.048],.104,white,S.strip,.014)
  b.beam([0,.086,-r*.152],[s*r*.514,.086,r*.221],.104,c,S.strip,.014)
 }
 for(let k=0;k<=id;k++)b.tile((k-id*.5)*.173,.091,r*.458,.084,.265,white,S.strip)
 return b
}
export function vane(){
 const b=new Batch()
 const poles=[0,.427,.876,1.26,1.71,2.078]
 for(let j=1;j<poles.length;j++){
  const p=(k:number):V=>[poles[k]+.32,-.013*k*k,0]
  b.tube(p(j-1),p(j),.252-.024*(j-1),j%2?melon:white,S.cloth,14,.252-.024*j,false)
 }
 for(let j=0;j<4;j++)b.beam([0,0,0],[.318,.234*cos(j*PI/2),.234*sin(j*PI/2)],.012,ink)
 return b
}
