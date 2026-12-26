// Fittings live behind the glass, inside a surveyed building's footprint.
// Keep them off the pavement collision index. A coarser building tile
// carries the inner walls independently of these small displays.
import {Batch,V} from '../geometry'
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
function frock(b:Batch,x:number,r:RNG){
 b.place(x,.441,0,r.range(-.451,.451),()=>{
  const dress=r.pick(shirts)
  const top=r.pick([ivory,onyx,white,dress])
  b.cyl(0,.04,0,.247,.079,onyx,F.silver,8)
  b.cyl(0,1.461,0,.082,.231,white,F.stone,6)
  b.oval(0,1.648,-.022,.116,.159,.115,white,F.cloth,7,5)
  b.cyl(0,1.287,0,.152,.354,dress,F.cloth,8,.242,true)
  b.cyl(0,1.013,0,.176,.207,dress,F.cloth,8,.151,false)
  b.cyl(0,1.028,0,.163,.057,brass,F.silver,8,.179)
  b.cyl(0,.837,0,.254,.247,top,F.cloth,8,.179,false)
  for(const s of [-1,1]){
   const a:V=[s*.213,1.409,0],p:V=[s*.309,1.071,.026]
   b.tube(a,p,.085,dress,F.cloth,6,.07,false)
   b.tube(p,[s*.327,.813,-.152],.054,white,F.cloth,5,.032)
   b.tube([s*.101,.785,0],[s*.134,.105,-.031*s],.092,top,F.cloth,6,.059,false)
   b.box(s*.128,.117,-.073,.12,.126,.239,white,F.cloth)
  }
 })
}
function counter(b:Batch,top:number,size:number,h:number,r:RNG){
 for(const x of [-size*.291,size*.291])lamp(b,x,h-.963,.248,copper,h)
 // Coffee press and cups. The articulated spout catches the edge light.
 const x=-size*.172
 b.box(x,top+.213,0,.737,.426,.461,0x722022,F.paint)
 b.box(x,top+.391,-.115,.786,.151,.425,onyx,F.silver)
 b.box(x,top+.044,-.269,.68,.059,.199,silver,F.silver)
 for(const s of [-1,1]){
  b.cyl(x+.181*s,top+.284,-.261,.069,.118,silver,F.silver,6)
  b.cyl(x+.181*s,top+.123,-.269,.059,.114,white,F.porcelain,7,.083)
 }
 for(let k=0;k<4;k++){
  const m=size*(.132+k*.084),y=r.range(.156,.309)
  b.cyl(m,top+y*.5,0,.081,y,r.pick([white,onyx,0x336c61]),F.ceramic,6,.099)
  b.cyl(m,top+y+.025,0,.113,.057,copper,F.brass,6)
 }
}
function tech(b:Batch,y:number,w:number,k:number){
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
 for(const s of [-1,0,1])b.place(s*w*.314,y,0,-s*.267,()=>{
  const span=w*.253
  b.box(0,.052,0,.35,.043,.264,silver,F.steel)
  b.box(0,.237,.017,.127,.362,.087,onyx,F.silver)
  b.box(0,.53,0,span,span*.715,.082,dark,F.steel)
  b.panel(0,.53,-.043,span*.935,span*.65,0,s===0?0x59e9f9:0xf2856d,F.strip)
  b.panel(0,.472,-.045,span*.731,.076,0,dark,F.steel)
 })
}

function bottle(b:Batch,x:number,y:number,z:number,c:number,id:number){
 const h=.179+.079*sin(id*1.761)
 const round=id%3===0
 if(round)b.cyl(x,y+h*.5,z,.071,h,c,F.glass,7,.053)
 else b.box(x,y+h*.5,z,.137,h,.119,c,F.glass)
 b.cyl(x,y+h+.029,z,.042,.076,id%2===0?brass:onyx,F.silver,5)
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
   frock(b,-w*.226,r)
   frock(b,w*.22,r)
   return
  }
  const high=k===1||k===11?.225:k===12?.926:.689
  const tint=k===12?brass:k===4?0xf3e8cd:k===3?0x432120:r.pick([oak,dark,0x192b34,white])
  const y=plinth(b,w,high,d,tint,cd?brass:silver,k===13?ice:amber)
  if(k===0||k===6||k===16||k===19||k===23||k===7||k===20||k===21)counter(b,y,w,h,r)
  else if(k===1||k===11||k===13||k===5||k===18)tech(b,y,w,k)
  else if(k===12){
   lamp(b,0,h-.91,.414,brass,h)
   b.box(-w*.19,y+.166,0,.551,.338,.188,onyx,F.silver)
   b.panel(-w*.19,y+.169,-.099,.495,.279,0,0x90cfd4,F.strip)
   b.cyl(w*.327,y+.188,0,.126,.372,silver,F.silver,7,.203)
   garden(leaves,front+w*.327,y+.336,pos,.604,r,12)
   for(let i=0;i<=8;i++)b.box(-w*.451+w*i*.113,y*.543,-d*.51,.041,high*.688,.037,brass,F.brass)
  }else if(k===22){
   for(let j=0;j<6;j++)for(let i=0;i<3+j%2;i++)
    b.box((j-2.5)*w*.149,y+.03+.067*i,0,w*.131,.058,.459,r.pick(shirts),F.cloth,r.range(-.182,.182))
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
