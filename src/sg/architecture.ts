import {type Batch,tone,unit,type V} from '../geometry'
import {clamp} from '../math'
import {type Tower,entropy} from './atlas'
import {houseKind,oldStreet} from './district'
import {F} from './fabric'
import {scheme} from './spires'
import {isExchange} from './robinsonPlan'
import {houses,apartments} from './estate'
import {offices,commercial,industrial,institutions} from './upperStoreys'

const housesLow=['verandah','terracotta','patio','villa'] as const
const housing=['breeze','gallery','planter','bay','ribbon'] as const
const officesHigh=['diagrid','bronze','stepped','terraces','fin'] as const
const yards=['workshop','clerestory','wharf'] as const
const campus=['college','cloister'] as const
const retail=['pleated','canopy'] as const
export const styles=['plain',...housesLow,...housing,...officesHigh,...yards,...campus,...retail] as const
export type Style=typeof styles[number]

// Keep neighbouring homes related without painting whole districts in
// identical colours. Selection depends on the parcel, never the load order.
export function massingStyle(t:Tower):Style{
 const {id,form,base,h,x,z,seed}=t
 if(t.arcade===1||h-base<5.45||base>67.9||t.terrace!==undefined||
    id===103626737||id===44348658||isExchange(id)||houseKind(t)||scheme(t))return 'plain'
 const block=entropy(Math.floor((x+.288*z)/213)+8192*Math.floor((z-.288*x)/213))
 const zone=(seed>>>19)%5<3?block:seed
 if(form===1){
  if(oldStreet(t)||t.arcade||t.part||base||h>17.4)return 'plain'
  if(x< -2050&&x> -7980&&z< -1176&&z> -5305&&zone%6===0)return 'verandah'
  return housesLow[zone%4]
 }
 if(form===2){
  const newer=z< -10830&&x> -2500||x< -7120&&z> -6900||h>79
  return newer&&zone%7<3?(zone%2?'planter':'bay'):housing[zone%5]
 }
 if(form===3)return officesHigh[seed%5]
 if(form===4)return yards[seed%3]
 if(form===5)return campus[zone%2]
 if(form===6)return retail[seed%2]
 return 'plain'
}

const pastels=[0xeee3d3,0xdfd6bb,0xdce3dd,0xe2cbc1,0xe3e1db,0xd8dee1]
const cement=[0xe7e5d9,0xe5d9c3,0xc9d5d5,0xdfd0bf,0xcfd4c9,0xd5dbe3]
const towers=[0x536475,0x557681,0x535667,0x556069,0x4b6471,0x49545f]
export function cladding(t:Tower,style:Style,original:number){
 const {form,seed,base}=t
 const variant=seed%12
 const slot=(seed>>>13)%6
 let paint=original
 let kind=form===2?160+variant+(base>1?12:0):
  form===3?184+variant+(base>1?12:0):(base>1?130:120)+form
 if(style!=='plain'){
  if(form===1){
   paint=style==='verandah'?0xf6f0e1:style==='villa'?cement[slot]:pastels[slot]
   kind=140+housesLow.indexOf(style as typeof housesLow[number])
  }else if(form===2){
   paint=cement[slot]
   const family=style==='gallery'?0:style==='breeze'?1:style==='planter'?2:3
   kind=160+family+4*(seed%3)+(base>1?12:0)
  }else if(form===3){
   paint=style==='bronze'?[0x7f7062,0x9e9083,0x6e635c][slot%3]:towers[slot]
  }else if(form===4)paint=[0x819396,0x707378,0xb2bdbe,0xa0abae,0x87939a,0x7d8989][slot]
  else if(form===5)paint=pastels[slot]
 }
 return {paint,kind}
}

// Model spaces have the same origin as the long edge. Front always points
// along negative Z. Skip the short, fragmented edges of curved footprints.
export function streetWall(b:Batch,g:Batch,t:Tower,style:Style,w:number,h:number){
 if(style==='plain'||w<4.214||h<5.45)return false
 const seed=t.seed
 if(t.form===1)houses(b,g,style,w,h,seed)
 else if(t.form===2)apartments(b,g,style,w,h,seed)
 else if(t.form===3)offices(b,g,style,w,h,seed,t.base)
 else if(t.form===4)industrial(b,style,w,h,seed)
 else if(t.form===5)institutions(b,g,style,w,h,seed)
 else if(t.form===6)commercial(b,style,w,h,seed)
 return true
}

const tiles=[0x7b3c2d,0x944931,0x9e4932,0x864029,0xbf653d,0x82523b]
function pitched(b:Batch,w:number,d:number,rise:number,hip:number,paint:number,frame:number){
 const x=w*.5,z=d*.5,y=.11,left=-x+hip,right=x-hip
 const a:V=[-x,y,-z],q:V=[x,y,-z],u:V=[x,y,z],v:V=[-x,y,z],lo:V=[left,rise,0],hi:V=[right,rise,0]
 const length=Math.hypot(z,rise-y)
 b.quad(a,q,hi,lo,paint,F.clay,[0,0,w,length],unit([0,z,y-rise]))
 b.quad(u,v,lo,hi,tone(paint,.947),F.clay,[0,0,w,length],unit([0,z,rise-y]))
 b.tri(q,u,hi,hip?paint:frame,hip?F.clay:F.wall,unit([rise-y,hip,0]))
 b.tri(v,a,lo,hip?paint:frame,hip?F.clay:F.wall,unit([y-rise,hip,0]))
 b.box(0,.081,0,w+.13,.169,d+.13,frame,F.wood,0,false)
 b.box(0,rise-.015,0,right-left+.27,.168,.179,tone(paint,.82),F.clay,0,false)
 if(hip)for(const [start,end] of [[a,lo],[q,hi],[v,lo],[u,hi]])b.beam(start,end,.103,tone(paint,.82),F.clay)
}
// Fit a self-contained cap inside a terrace already clipped to the mapped
// roof. Never bridge a courtyard, even on a U-shaped industrial footprint.
export function roofLine(b:Batch,t:Tower,style:Style,w:number,d:number){
 if(style==='plain'||w<4.45||d<3.25)return false
 const s=t.seed
 if(t.form===1){
  if(w>45)return false
  const frame=style==='verandah'?0x3a3230:0xe8e0c8
  if(style==='villa'){
   const x=w*.073
   b.box(x,.594,0,w*.68,1.187,d*.621,0x595752,F.flute,0,false)
   b.box(x,1.181,0,w*.709,.178,d*.691,frame,F.slab,0,false)
   b.tile(x,1.274,0,w*.53,d*.524,0x26394e,F.solar)
  }else{
   const paint=style==='patio'?0x4e595a:tiles[s%6]
   const rise=clamp(d*(style==='patio'?.185:.317),1.207,4.272)
   if(style==='terracotta'&&w>11.6){
    for(const side of [-1,1])b.place(side*w*.25,0,0,0,()=>pitched(b,w*.497,d,rise,0,paint,frame))
   }else pitched(b,w,d,rise,Math.min(d*.319,w*.361),paint,frame)
  }
  return true
 }
 if(style==='clerestory'&&w>16.26&&d>6.52){
  const bays=Math.min(9,Math.max(2,Math.floor(w/6.268))),u=w/bays
  const rise=Math.min(2.454,u*.383)
  for(let k=0;k<bays;k++){
   const l=u*k-w*.5,r=l+u,a=-d*.473,q=-a
   b.quad([l,.03,a],[r,rise,a],[r,rise,q],[l,.03,q],0x254769,F.solar,[0,0,u,d],unit([.03-rise,u,0]))
   b.quad([r,.02,q],[r,.02,a],[r,rise,a],[r,rise,q],0x6d979b,F.glass,[0,0,d,rise],[1,0,0])
   for(const z of [a,q])b.tri([l,.015,z],[r,.015,z],[r,rise,z],0xadb2ac,F.steel,[0,0,Math.sign(z)])
   b.box(r,rise,0,.128,.159,d*.948,0xb8c3c1,F.silver,0,false)
  }
  return true
 }
 return false
}
