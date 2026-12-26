import {Batch,tone,V} from '../geometry'
import {clamp,cos,sin,lerp,RNG} from '../math'
import {F} from './fabric'
import {garden} from './trees'
import type {Lettering} from './wordmarks'
import {displayCell} from './tenants'
import {merchants} from './wordmarks'
import {type Front,type Unit,signSpace,displayEntry,displaySide} from './shopPlan'
import type {Chunk} from './stream'
import type {StreetLights} from './lights'

type Row={
 b:Batch; t:Batch; panes:Batch; leaves:Batch; words:Lettering; room:Chunk; lights:StreetLights
}
const graphite=0x181b22,onyx=0x232731,black=0x0f151c,gun=0x505862,satin=0xa9b1b4,bronze=0xaa7544
const porcelain=0xeadab7,gold=0xf9c894,ice=0xcaf7ff,amber=0xff9d64,copper=0xc58453
const cosmetics=[2,3,10,14,20,21],digital=[1,5,11,13,15,17,18],culinary=[0,6,7,16,19,23]
const theme=(k:number)=>k===12?0:digital.includes(k)?1:cosmetics.includes(k)?2:culinary.includes(k)?3:4
const palettes=[
 [graphite,0x302a29,0x1b2328],
 [0x1a2531,0x293135,0x191f28],
 [0x421d21,0x323237,0x392d23,0x352531],
 [0x5c3421,0x432f28,0x492427,0x15332a],
 [0x20382d,0x49392e,0x38464b],
]
const neons=[
 [0xffe5b7,0xffedc9,gold],
 [0x71ebff,0xa9ffd4,0xff6954,0xa4b9ff,0xefe6e4],
 [0xffa6a6,0xffe7a3,0xfed9bf,0xfff5dc],
 [amber,0xffc582,0xffd0a4,0xffb5aa,0xffcf77],
 [0xaceedd,0xf8dc99,0xc1f8ff],
]
const chosen=(d:Unit)=>{
 const h=theme(displayCell(d.brand,d.title)),r=new RNG(d.seed+323)
 return {h,ink:r.pick(neons[h]),colour:r.pick(palettes[h]),trim:h===1?satin:h===3?copper:0xc9a778}
}
// A chamfered light box with ribs on both sides. Readable without the
// lettering when seen from an extreme angle along a covered pavement.
function marquee(b:Batch,t:Batch,words:Lettering,unit:Unit,p:Front){
 const {h,ink,colour,trim}=chosen(unit)
 const H=p.height,w=unit.width
 const name=unit.title??merchants[unit.brand],lobby=h===0
 const r=new RNG(unit.seed)
 const at=p.soffit,depth=signSpace(unit.clearance)
 const height=at-H
 const flush=height<1.413
 const barrel=clamp(depth*(flush?.92:.712),.277,1.468)
 const top=at-.081
 const middle=(top+H)*.5+.046
 const faceWidth=w-.063
 b.box(0,middle-.046,-barrel*.36,faceWidth,top-H+.032,barrel*1.28,colour,F.fascia)
 b.box(0,top-.071,-barrel*.432,w,.212,barrel*1.193,gun,F.silver)
 const folding=unit.seed%3===2&&w>7
 const length=Math.min(w*(folding?.579:.753),name.length*(flush?.353:.518)+1.042)
 const border=flush?.083:.189
 for(const s of [-1,1]){
  const z=-barrel-.016
  const end=s*(w*.5-border*.56)
  b.panel(end,middle,z,border,top-H-.042,0,trim,F.brass)
  if(folding){
   const u=w*.364
   for(const k of [0,1,2,3]){
    b.panel(s*(u+k*w*.024),middle,z,.042,Math.min(height*.862,.327+.413*k),0,k===1?ink:trim,k===1?F.strip:F.silver)
   }
  }else if(lobby||r.chance(.213))b.panel(s*(w*.5-.392),middle,z,.056,height*.741,0,ink,F.strip)
 }
 const em=lobby?0xffefd2:h===3?0xffe4b1:ink
 const font=Math.min(flush?.667:lobby?1.011:.895,height*.703)
 const x=folding?0:(r.chance(.72)||lobby?0:r.pick([-1,1])*Math.max(0,w*.36-length*.534))
 words.name(t,name,x,middle,-barrel-.041,length,font,0,em)
 b.panel(0,H+.074,-barrel-.022,faceWidth,.07,0,trim,F.brass)
 // The rain shelter is kept above the clear height of the through path.
 const beam=H-.094,front=depth+.063
 b.box(0,beam,-depth*.462,w,.206,depth*1.077,colour,F.silver)
 b.panel(0,beam+.027,-front,w-.046,.114,0,trim,F.silver)
 b.panel(0,beam-.073,-front,w-.052,lobby?.091:.048,0,ink,F.strip)
 b.tile(0,beam-.122,-.745*depth,w-.712,.108,h===1?ice:gold,F.led)
 if(lobby&&depth>.96){
  for(const k of [-2,-1,0,1,2]){
   const x=w*.164*k
   b.box(x,beam-.142,-depth*.529,.086,.161,depth,bronze,F.brass)
   b.tile(x,beam-.226,-depth*.561,.065,depth*.76,0xffe8af,F.strip)
  }
 }
 if(unit.clearance>1.655&&unit.seed%4===0&&w>6.54){
  const x=(unit.seed%3===1?1:-1)*(w*.5-.51)
  const reach=Math.min(unit.clearance-.162,depth+1.338)
  const y=H+.113,d=reach*.726
  const u=Math.min(reach*.548,1.777),v=flush?1.088:1.624
  b.box(x,H+.413,-d*.456,.089,.12,d*.948,trim,F.silver)
  b.box(x,y,-d,.153,v,u,colour,F.fascia)
  b.panel(x,y,-d-u*.5-.021,.071,v-.147,0,ink,F.strip)
  for(const k of [-1,1]){
   const a=1.570796*k
   t.panel(x+k*.078,y,-d,u-.073,v-.092,a,trim,F.silver)
   t.panel(x+k*.083,y,-d,u-.151,v-.157,a,colour,F.wall)
   words.name(t,name,x+k*.093,y,-d,u-.228,.334,a,em)
   t.panel(x+k*.091,y+v*.32,-d,.318,.054,a,ink,F.led)
  }
 }
}
function windowFrame(row:Row,p:Front,u:Unit){
 const {b,t,leaves,panes}=row,{h,ink,colour,trim}=chosen(u)
 const H=p.height-.213,w=u.width,edge=w*.5-.124
 const dir=displaySide(u),door=displayEntry(u),opening=clamp(.114*w,.883,1.206)
 const d=p.depth
 const lintel=Math.min(2.997,H-.113)
 const accent=h===1?ice:gold
 panes.panel(0,(H+.163)*.5,-.027,w-.228,H-.166,0,h===1?0x80bcdb:0xbbcee2,h===1?12:8)
 b.box(0,.151,-.016,w,.163,.207,gun,F.stone)
 b.box(0,H-.126,.172,w,.257,.47,black,F.steel)
 for(const s of [-1,1]){
  const x=edge*s
  b.box(x,(H+.09)*.5,-.044,.224,H-.063,.313,colour,h===3?F.wood:F.silver)
  b.panel(x,H*.51,-.207,.117,H-.244,0,trim,F.silver)
  b.box(door+s*opening,(lintel+.217)*.5,-.026,.096,lintel-.169,.166,trim,F.silver)
  b.box(door+s*.133,1.557,-.134,.044,.982,.061,trim,F.brass)
  b.panel(door+s*.133,1.562,-.168,.028,.613,0,accent,F.strip)
  if(h===1||h===2)b.panel(x-.089*s,H*.587,-.209,.049,H*.595,0,ink,F.strip)
 }
 b.box(door,lintel,-.089,opening*2+.108,.107,.156,trim,F.silver)
 b.panel(door,1.573,-.06,.049,lintel-.187,0,satin,F.silver)
 b.panel(door,lintel-.391,-.213,opening*1.927,.09,0,0x999895,F.silver)
 b.panel(w*.28*dir,(H+.214)*.5,-.054,.054,H-.19,0,gun,F.silver)
 // Vertical light slots inside the reveals remain visible from head on.
 for(const x of [-edge+.19+u.left*.647,edge-.19-u.right*.647]){
  b.box(x,H*.548,d*.64,.061,H*.821,.087,accent,F.strip)
 }
 b.tile((u.left-u.right)*.383,H-.079,d*.762,w-.914-(u.left+u.right)*.773,.132,accent,F.strip)
 if(u.seed%4===0&&d>1.246&&(dir<0?u.left:u.right)<.15){
  const a=edge*dir-dir*.476
  b.cyl(a,.589,.729,.251,.829,trim,F.silver,7,.39)
  garden(leaves,a,.992,.729,.988,new RNG(u.seed))
 }
 if(h===0)row.words.name(t,'ENTRY   ›',door,lintel+.269,-.098,1.414,.265,0,ink)
 const bulb=b.pos([0,H-.387,-Math.max(.285,signSpace(u.clearance)*.878)])
 row.lights.put(row.room,...bulb,h===0?8.718:6.641,ink,h===0?1.446:.913)
}
export function shopWindows(row:Row,p:Front){
 const {b,t,panes,leaves}=row
 for(const u of p.units){
  const x=p.x+cos(p.yaw)*u.x,z=p.z+sin(p.yaw)*u.x
  b.place(x,p.y,z,p.yaw,()=>t.place(x,p.y,z,p.yaw,()=>panes.place(x,p.y,z,p.yaw,()=>leaves.place(x,p.y,z,p.yaw,()=>{
   marquee(b,t,row.words,u,p)
   windowFrame(row,p,u)
  }))))
 }
}
