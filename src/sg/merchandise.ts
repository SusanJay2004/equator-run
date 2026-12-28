// Fittings live behind the glass, inside a surveyed building's footprint.
// Keep them off the pavement collision index. A coarser building tile
// carries the inner walls independently of these small displays.
import {Batch,type UV} from '../geometry'
import {dressForm} from './dressForm'
import {RNG,cos,sin,TAU} from '../math'
import {F} from './fabric'
import {displaySide,type Unit,type Front} from './shopPlan'
import {displayCell} from './tenants'
import {garden} from './trees'

const white=0xeee5ce,amber=0xffca7a,ice=0xa8eeff,onyx=0x24222a,brass=0xc69151
const dark=0x131618,copper=0xbb7343,oak=0x805832,silver=0xbac2c4,ivory=0xf9edbe
const shirts=[0x974032,0xebe4d4,0x465763,0xb8b946,0x393346,0x425965,0x339781,0xe57b43]
const scent=[0xe28c52,0x7ea9ae,0xe7c2ce,0xeae0b8,0x7b6a52,0x90b391,0x52417d,0xeb9c9c]
function lamp(b:Batch,x:number,y:number,r:number,colour:number,top:number){
 b.beam([x,y,0],[x,top,0],.023,onyx,F.silver)
 b.cyl(x,y,0,r,.238,colour,F.silver,10,.38*r,false)
 b.cyl(x,y-.129,0,r*.844,.041,amber,F.strip,9)
}
function plinth(b:Batch,width:number,h:number,d:number,colour:number,rim:number,lit:number){
 const front=-d*.5
 b.box(0,.163+h*.5,0,width,h,d,colour,F.wood)
 b.box(0,h+.217,0,width+.056,.122,d+.064,rim,F.silver)
 b.panel(0,h+.091,front-.02,width-.079,.047,0,lit,F.strip)
 b.panel(0,.246,front-.013,width-.065,.075,0,rim,F.silver)
 return h+.278
}
// Gallery and the shop displays use the same sheet of sixteen local
// photographs. The gutter keeps the neighbouring photo out of the mip.
function gallery(id:number):UV{
 const k=id&15,u=(k%4)*.25,v=.75-(k>>2)*.25
 return [u+.003,v+.003,u+.247,v+.247]
}
function counter(b:Batch,top:number,size:number,h:number,r:RNG){
 for(const x of [-size*.291,size*.291])lamp(b,x,h-.963,.248,copper,h)
 // Coffee press and cups. The articulated spout catches the edge light.
 const x=-size*.172
 b.box(x,top+.213,0,.737,.426,.461,0x722022,F.paint)
 b.box(x,top+.391,-.115,.786,.151,.425,onyx,F.silver)
 b.box(x,top+.044,-.269,.68,.059,.199,silver,F.silver)
 b.panel(x,top+.397,-.331,.743,.064,0,copper,F.brass)
 for(const s of [-1,1]){
  const cx=x+.181*s
  b.tube([cx,top+.399,-.321],[cx,top+.399,-.347],.046,brass,F.brass,8)
  b.tube([cx,top+.399,-.342],[cx,top+.399,-.35],.036,ivory,F.porcelain,8)
  b.beam([cx,top+.399,-.355],[cx+.022*s,top+.415,-.355],.007,dark,F.paint)
  b.tube([cx,top+.239,-.268],[cx,top+.217,-.27],.02,brass,F.brass,6,.013,false)
  b.tube([cx-.03*s,top+.264,-.306],[cx-.141*s,top+.274,-.352],.016,dark,F.rubber,6,.022)
  for(let j=0;j<3;j++)b.panel(cx+s*(.092+.025*j),top+.398,-.334,.013,.012,0,j===0?ice:amber,F.strip)
  b.cyl(cx,top+.182,-.269,.068,.003,0x874724,F.paint,8)
  b.tube([cx+.069*s,top+.16,-.277],[cx+.105*s,top+.151,-.277],.011,white,F.porcelain,5,.009,false)
  b.tube([cx+.105*s,top+.151,-.277],[cx+.067*s,top+.102,-.277],.009,white,F.porcelain,5,.012,false)
  b.cyl(x+.181*s,top+.284,-.261,.069,.118,silver,F.silver,6)
  b.cyl(x+.181*s,top+.123,-.269,.059,.114,white,F.porcelain,7,.083)
 }
 for(let k=0;k<4;k++){
  const m=size*(.132+k*.084),y=r.range(.156,.309)
  b.cyl(m,top+y*.5,0,.081,y,r.pick([white,onyx,0x336c61]),F.ceramic,6,.099)
  b.cyl(m,top+y+.025,0,.113,.057,copper,F.brass,6)
 }
}
function tech(b:Batch,y:number,w:number,k:number,seed:number){
 if(k===1||k===11){
  const radius=.456
  for(const s of [-1,1]){
   const x=w*.23*s
   b.tube([x,y+radius,-.151],[x,y+radius,.176],radius,onyx,F.rubber,14)
   b.tube([x,y+radius,-.151],[x,y+radius,-.186],radius*.769,silver,F.silver,14)
   b.tube([x,y+radius,-.18],[x,y+radius,-.199],radius*.687,dark,F.silver,14)
   for(let j=0;j<6;j++){
    const a=TAU*j/6
    b.beam([x,y+radius,-.211],[x+cos(a)*radius*.661,y+radius+sin(a)*radius*.661,-.216],.047,silver,F.silver)
   }
  }
  return
 }
 for(const s of [-1,0,1])b.place(s*w*.314,y,.068,-s*.187,()=>{
  const span=w*.276,cy=span*.279+.316+(s===0?.056:0)
  b.box(0,.024,0,.35,.048,.264,silver,F.steel)
  b.box(0,(cy+.04)*.5,.069,.078,cy-.04,.063,onyx,F.silver)
  b.box(0,cy,0,span,span*.579,.052,dark,F.steel)
  b.panel(0,cy,-.027,span-.021,span*.559-.008,0,white,205,gallery(seed+5*s))
  b.panel(0,cy-span*.289,-.03,span*.995,.014,0,silver,F.silver)
  b.panel(-span*.386,cy-span*.289,-.033,.058,.009,0,ice,F.strip)
  if(k===18){
   const co=s===1?silver:onyx
   b.box(0,.118,-.223,.256,.145,.092,co,F.silver)
   b.box(.098,.127,-.259,.061,.143,.087,dark,F.rubber)
   b.box(-.02,.199,-.204,.083,.059,.091,dark,F.silver)
   b.cyl(.081,.207,-.248,.021,.024,copper,F.brass,7)
   const lens=(a:number,d:number,rad:number,col:number,surface:number)=>
      b.tube([-.019,.119,a],[-.019,.119,a-d],rad,col,surface,10)
   lens(-.263,.083,.072,onyx,F.rubber)
   lens(-.314,.012,.074,brass,F.brass)
   lens(-.344,.015,.067,dark,F.silver)
   lens(-.358,.009,.051,0x183545,F.glass)
   lens(-.366,.005,.034,0x111b28,F.glass)
  }else{
   b.box(0,.014,-.226,Math.min(.417,span*.742),.028,.143,onyx,F.silver)
   for(let row=0;row<4;row++){
    b.tile(0,.03,-.273+row*.031,Math.min(.383,span*.653),.021,row===0?0x82aac1:0x646479,F.paint)
   }
  }
 })
}

function bottle(b:Batch,x:number,y:number,z:number,c:number,id:number){
 const h=.179+.079*sin(id*1.761)
 const round=id%3===0
 if(round)b.cyl(x,y+h*.5,z,.071,h,c,F.glass,7,.053)
 else b.box(x,y+h*.5,z,.137,h,.119,c,F.glass)
 b.cyl(x,y+h+.012,z,.037,.024,copper,F.brass,7)
 b.cyl(x,y+h+.049,z,.046,.055,id%2===0?brass:onyx,F.silver,7,.049)
 b.panel(x,y+h*.479,z-.077,.051,.011,0,onyx,F.paint)
 b.panel(x,y+h*.404,z-.077,.029,.008,0,copper,F.brass)
 b.panel(x,y+h*.476,z-.074,.08,.066,0,porcelainColour[id%3],F.ceramic)
}
const porcelainColour=[white,ivory,onyx]
function display(b:Batch,leaves:Batch,p:Front,u:Unit){
 const h=p.height-.168,k=displayCell(u.brand,u.title),r=new RNG(u.seed+124)
 const w=Math.min(4.178,u.width*.37)
 const cd=k===12||k===14||k===15||k===3
 const d=Math.min(.91,p.depth*.474)
 const anchor=displaySide(u)*u.width*.184
 const front=Math.max(-u.width*.5+u.left*.82+w*.5+.186,Math.min(anchor,u.width*.5-u.right*.82-w*.5-.186))
 // A horizontal seam, mounting rails and the store's access panel.
 b.box(-front*.65,h-.182,p.depth*.5,.079,.128,p.depth*.876,onyx,F.silver)
 const access=-anchor*1.23+(anchor>0?1:-1)*Math.min(1.28,Math.max(.94,.117*u.width))
 b.box(access,1.43,-.117,.198,.351,.057,onyx,F.silver)
 b.panel(access,1.484,-.154,.156,.157,0,ice,F.strip)
 const pos=p.depth*.524
 b.place(front,0,pos,0,()=>{
  if(k===14||k===15||k===2){
   plinth(b,w,.183,d,0xd2bdad,brass,amber)
   if(w<1.698)dressForm(b,0,k,u.seed,false)
   else for(const right of [false,true])dressForm(b,(right?.226:-.226)*w,k,u.seed,right)
   return
  }
  const high=k===1||k===11?.225:k===12?.926:.689
  const tint=k===12?brass:k===4?0xf3e8cd:k===3?0x432120:r.pick([oak,dark,0x192b34,white])
  const y=plinth(b,w,high,d,tint,cd?brass:silver,k===13?ice:amber)
  if(k===0||k===6||k===16||k===19||k===23||k===7||k===20||k===21)counter(b,y,w,h,r)
  else if(k===1||k===11||k===13||k===5||k===18)tech(b,y,w,k,u.seed)
  else if(k===12){
   lamp(b,0,h-.91,.414,brass,h)
   b.box(-w*.19,y+.166,0,.551,.338,.188,onyx,F.silver)
   b.panel(-w*.19,y+.169,-.099,.495,.279,0,0x90cfd4,F.strip)
   b.cyl(w*.327,y+.188,0,.126,.372,silver,F.silver,7,.203)
   garden(leaves,front+w*.327,y+.336,pos,.604,r,12)
   for(let i=0;i<=8;i++)b.box(-w*.451+w*i*.113,y*.543,-d*.51,.041,high*.688,.037,brass,F.brass)
  }else if(k===22){
   for(const s of [-1,0,1]){
    const x=w*s*.296,width=Math.min(.533,w*.257)
    const cover=r.pick(shirts)
    b.box(x,y+.236,.15,width,.472,.049,cover,F.cloth)
    b.panel(x,y+.257,.124,width*.934,width*.534,0,ivory,204,gallery(u.seed+3*s))
    b.panel(x,y+.088,.124,width*.69,.018,0,ivory,F.porcelain)
    b.panel(x,y+.059,.124,width*.461,.012,0,brass,F.brass)
    for(let j=0;j<2;j++)for(let i=0;i<2+j;i++){
     const height=y+.021+.043*i
     b.place(x+width*.267*(j*2-1),height,-.119,r.range(-.078,.078),()=>{
      b.box(0,0,0,width*.469,.042,.307,r.pick(shirts),F.cloth)
      b.panel(0,0,-.155,width*.441,.029,0,0xece5cd,F.porcelain)
     })
    }
   }
  }else{
   for(const s of [-1,1]){
    const x=s*w*.286
    b.box(x,y+.146,0,w*.276,.286,.422,ivory,F.stone)
    for(let j=0;j<3;j++)bottle(b,x+(j-1)*w*.081,y+.291,0,r.pick(scent),j)
    if(k===3)lamp(b,x,h-1.119,.186,brass,h)
   }
   b.cyl(0,y+.261,0,.311,.47,onyx,F.silver,8,.311)
   b.cyl(0,y+.527,0,.319,.062,amber,F.strip,8)
   b.cyl(0,y+.671,0,.159,.23,0x77c2b8,F.glass,7,.097)
  }
 })
}
export function merchandise(b:Batch,leaves:Batch,p:Front,unit:Unit){
 const x=p.x+cos(p.yaw)*unit.x,z=p.z+sin(p.yaw)*unit.x
 b.place(x,p.y,z,p.yaw,()=>leaves.place(x,p.y,z,p.yaw,()=>display(b,leaves,p,unit)))
}
