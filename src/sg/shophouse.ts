import {Batch,V} from '../geometry'
import {clamp,cos,sin,RNG} from '../math'
import {Atlas,Tower,entropy,inShape} from './atlas'
import {ladderSites} from './gelamCourse'
import {edges} from './buildings'
import {F} from './fabric'
import {garden} from './trees'
import {Lettering} from './wordmarks'
import {CHINATOWN,KATONG,KAMPONG,QUAYS,LITTLE_INDIA,houseKind} from './district'

interface ShopBuilder{b:Batch;t:Batch;leaves:Batch;a:Atlas;words:Lettering}
const stucco=[
 [],
 [0xf1dfc0,0xe3ad76,0xafa6a5,0xf7d688,0xccc49d,0xf8f0cd,0xc6886e,0xc7d0b9],
 [0x98cbbe,0xffde9d,0xffebc1,0xc55c52,0x8587a1,0x77b3b7,0xf69a62,0xead59d],
 [0xf39387,0x7ab8bd,0xf2c7e4,0xc5b0ce,0x9acbc6,0x9cb2c7,0xd49081,0xf1de9e],
 [0xf8b83b,0xff8159,0x6bb9d7,0xe485ac,0x72cbaa,0xf3da57,0xb1d569,0x7ca0ce],
 [0xa94c44,0xe0b36b,0xbccdd5,0xcd896c,0x87abbc,0x587e77,0xf4e6d4,0xe0bd83]
]
const timber=[
 [],
 [0x2a5849,0x633725,0x7a2720,0x283b3d,0x5f3c22],
 [0x184653,0x653444,0x365457,0x602d1b,0x184939],
 [0x5e3954,0x134b51,0x7a513f,0xabcfc4,0x314256],
 [0x146e77,0xab333c,0x6c3789,0x10539a,0x09725c],
 [0x352724,0x23534e,0x1a343b,0x601c18,0x2b3028]
]
const names=[
 [],
 ['金海阁','照相馆','远洋书局','南洋百货','香叶茶室','福建面','海南鸡饭','冰豆花','瑞丰行','同兴茶庄','永安堂','南洋饼家'],
 ['NAMI','PALM & CO.','MERIDIAN','KAIROS','RASA','OUD','SURI','KAYA TOAST','ARCHIPEL','GROUND','KAIN'],
 ['PERANAKAN','KAYA TOAST','七里香','SIXTY NINE','KOPI','香叶茶室','NAMI','THE ORCHID','NONYA','CERAMICS'],
 ['DEEPAM','ROTI PRATA','LOTUS','MEENA','VEERAS','RASA','SPICE & CO.','MALA','SURI'],
 ['NAMI','VOLT / SG','SIXTY NINE','VELUM','TIDELINE','COVE','KOLEKTIF','SOLA','南洋百货','暮光百货']
]
const alabaster=0xfff3db,ochre=0xe9bd70,teak=0x532f24,iron=0x343434

// Allocate signs once in parcel order. The same camera move in reverse,
// or unloading a block and coming back, must give the same tenants.
const register=new WeakMap<Atlas,Map<number,number>>()
function tenants(a:Atlas){
 const known=register.get(a)
 if(known)return known
 const ids=new Map<number,number>()
 const bins=new Map<number,{x:number,z:number,s:number,n:number}[]>()
 const key=(i:number,j:number)=>i+65536*j
 for(const t of a.towers){
  const s=houseKind(t)
  if(!s||ids.has(t.id))continue
  const x=t.x,z=t.z
  const i=Math.floor(x/26),j=Math.floor(z/26),l=names[s].length
  const score=new Float32Array(l).fill(26*26)
  for(let a0=i-1;a0<=i+1;a0++)for(let b0=j-1;b0<=j+1;b0++){
   const near=bins.get(key(a0,b0))
   if(!near)continue
   for(const p of near)if(p.s===s){
    const d=(x-p.x)**2+(z-p.z)**2
    score[p.n]=Math.min(score[p.n],d)
   }
  }
  let best=t.seed%l
  for(let k=1;k<l;k++){
   const n=(t.seed+k)%l
   if(score[best]<score[n])best=n
  }
  ids.set(t.id,best)
  const v=key(i,j)
  if(!bins.has(v))bins.set(v,[])
  bins.get(v)!.push({x,z,s,n:best})
 }
 register.set(a,ids)
 return ids
}

function wallPrint(p:ShopBuilder,x:number,w:number,h:number,r:RNG,i:number){
 const {b,leaves}=p
 const u=i%3/3,v=i>2?0:.5
 const tint=r.pick([0x344145,0xa55940,0x1d5447,0xa97249])
 b.panel(x,h*.5,-.043,w,h,0,0xffffff,F.mural,[u+.003,v+.005,u+1/3-.003,v+.495])
 b.box(x,.036,-.097,w,.216,.199,tint,F.stone)
 b.box(x,h-.133,-.086,w,.283,.287,tint,F.stone)
 b.box(x,h+.028,-.038,w,.091,.548,alabaster,F.stone)
 b.cyl(x+w*.466,h*.5,-.119,.057,h,tint,F.steel,8)
 for(const u of [x-w*.321,x+w*.321]){
  b.box(u,h-.337,-.278,.061,.065,.48,iron,F.steel)
  b.box(u,h-.394,-.465,.593,.124,.167,iron,F.paint)
  b.tile(u,h-.457,-.474,.51,.084,0xffedc9,F.bulb)
 }
 if(r.chance(.444)){
  b.cyl(x-w*.397,.28,-.331,.158,.564,teak,F.ceramic,8,.245)
  garden(leaves,x-w*.397,.52,-.331,r.range(.638,1.045),r)
 }
}

/** Search for exposed walls first, then test actual road and covered
 * walkway widths rather than extruding a colonnade through a traffic lane. */
export function shopFronts(p:ShopBuilder,t:Tower,style:number){
 const {a}=p
 const h=t.h,shop=tenants(a).get(t.id)??0
 let done=0
 edges(t,(x1,z1,c,s,w,hole,along)=>{
  if(done>=4||w<(style===KAMPONG?2.71:3.14)||w>(style===CHINATOWN?48:32)||hole)return
  const x=x1+c*w*.5,z=z1+s*w*.5
  const front=(d:number)=>({x:x+s*d,z:z-c*d})
  const screen=front(.779)
  const next=a.cell(screen.x,screen.z)
  if(next.towers.some(n=>n!==t&&n.id!==t.id&&n.base<5.95&&inShape(screen.x,screen.z,n)))return
  const road=a.distanceToStreet(x,z,17.3,v=>v.kind<=8&&!(v.flags&48))
  if(!road.road&&w>10.21)return
  const gap=road.road&&road.road.kind<=5?road.d-road.road.width*.5:Math.max(1.821,road.d-1.48)
  const r=new RNG(entropy(t.seed+Math.floor(along)))
  const covered=t.arcade===3||t.arcade===2
  const slim=style===KAMPONG&&x>691&&x<856&&z> -1753&&z< -1547&&Math.abs((x-749)*.795-(z+1684)*.625)<9.4
  const awning=covered?.131:slim?clamp(gap-.13,.126,.77):clamp(gap-.21,.26,1.714)
  const back=covered?t.arcade===2?.927:2.131:0
  const base=covered?t.base:h<5.317?h-.51:clamp(h*.432,3.524,4.068)
  const high=h-base
  const pc=front(-back-.151)
  // Leave cross passages walkable, especially where a continuous arcade
  // and a short service road cross a single building's footprint.
  const space=covered?a.distanceToStreet(pc.x,pc.z,6.38,v=>v.kind<=8&&!(v.flags&48)):undefined
  const voidBelow=covered&&(!inShape(pc.x,pc.z,t)||!!(space?.road&&space.road.kind<6&&space.d<space.road.width*.5+.97))
  const count=Math.max(1,Math.round(w/5.729))
  const width=w/count,face=stucco[style][t.seed%8],frame=timber[style][(t.seed>>4>>>0)%5]
  const edge=style===LITTLE_INDIA?r.pick([0x095397,0xfce477,0xee8543,0xf4f3e6]):alabaster
  const angle=Math.atan2(s,c),grade=a.height.y(x,z)
  p.b.place(x,grade,z,angle,()=>p.t.place(x,grade,z,angle,()=>p.leaves.place(x,grade,z,angle,()=>{
   for(let k=0;k<count;k++){
    const centre=width*(k+.5)-w*.5
    if(style===KAMPONG&&c<-.68&&s>.39&&ladderSites.some(p=>Math.hypot(x+centre*c-p.x,z+centre*s-p.z)<4.16)){
     // A ladder bay replaces the projecting fascia, even at a party wall.
     const b=p.b
     b.box(centre,h*.5,-.019,width+.012,h+.2,.14,0x254447,F.flute)
     b.panel(centre,h+high*.5,-.036,width+.013,high,0,face,F.stone)
     for(const j of [-1,1]){
      b.box(centre+j*(width*.5-.176),t.h*.5,-.059,.38,t.h,.287,edge,F.stone)
      b.box(centre+j*(width*.5-.176),h*.5,-.24,.261,.912,.42,frame,F.ceramic)
     }
     continue
    }
    const at=Math.floor(((x-749)*.625+(z+1684)*.795+83)/3.769)
    const guild=c<-.71&&s<-.3&&w<7&&(t.id===172769358||t.id===172769340)
    const paint=slim&&base<3.69&&at%4!==0&&width<5.72
    if(paint)wallPrint(p,centre,width,h,r,(at+18)%6)
    else frontage(p,style,r,centre,width,base,high,back,awning,face,frame,edge,slim,voidBelow,names[style][(shop+k)%names[style].length],guild?(t.id===172769358?1:-1):0)
   }
  })))
  done++
 })
}

function frontage(p:ShopBuilder,style:number,r:RNG,x:number,w:number,h:number,top:number,back:number,
 out:number,colour:number,shutter:number,edge:number,narrow:boolean,pass:boolean,shop:string,split:number){
 const {b,t,words,leaves}=p
 const cyan=0x74ffff,lit=style===QUAYS?r.pick([cyan,0xff4a55,0xff9952]):r.pick([0xffb978,0xffddb3,0xffbc72])
 const upright=clamp(w*.067,.186,.367)
 const flush=-out
 const arch=style===KATONG||r.chance(.424)
 const support=out>1.091||back>1.5
 const left=x-w/2,right=x+w/2
 const marquee=narrow||style===QUAYS
 const band=style===CHINATOWN&&r.chance(.579)?0x832e21:shutter
 const fascia=back>0?h:.22+h
 const front=back>0?-.143:flush
 // Ground floor. Recessed door and transverse transom behind a colonnade.
 if(!pass){
  const y=h-.954
  if(back){
   b.box(x,h*.5,back+.241,w,h,.369,shutter,F.wood,0,false)
   for(const side of [-1,1])b.box(x+side*w*.495,h*.5,back+1.14,.087,h,2.288,shutter,F.wood,0,false)
  }
  const id=r.int(8)
  b.panel(x,y*.5+.21,back-.029,w-.23,y,0,0xffffff,F.store,[id%2*.5,Math.floor(id/2)*.25,(id%2+1)*.5,(Math.floor(id/2)+1)*.25])
  b.box(x,.351,back-.081,w,.811,.22,band,F.paint)
  b.panel(x,.436,back-.192,w-.183,.548,0,colour,F.ceramicWall,[0,0,w-.183,.548])
  const entry=x+w*.157
  b.box(entry,1.389,back-.189,w*.286,2.768,.217,shutter,F.wood)
  b.panel(entry,1.59,back-.312,w*.231,1.955,0,iron,F.darkGlass)
  for(const dx of [-.143,.143])b.box(entry+dx*w,1.44,back-.302,.081,2.88,.112,edge,F.wood,0,false)
  b.box(entry+.078*w,1.217,back-.383,.037,.464,.089,ochre,F.brass,0,false)
  b.box(x,y+.106,back-.143,w,.142,.312,shutter,F.wood)
  for(const mul of [-.465,-.213,.468])b.box(x+mul*w,y*.5,back-.081,.129,y+.01,.157,shutter,F.wood,0,false)
  if(!narrow&&w>4.461&&r.chance(.306)){
   const px=left+.832,d=back-.581
   b.cyl(px,.31,d,.192,.602,band,F.paint,7,.297)
   garden(leaves,px,.58,d,r.range(.606,1.03),r)
  }
 }
 if(support){
  const at=back>0?.136:front+.233
  for(const px of [left+upright*.562,right-upright*.562]){
   b.box(px,h*.5,at,upright,h+.095,.336,edge,F.stone,0,false)
   b.box(px,.486,at,upright+.107,.936,.505,shutter,F.stone,0,false)
   b.box(px,h-.709,at,upright+.151,.306,.487,edge,F.stone,0,false)
  }
  if(arch){
   for(let k=0;k<8;k++){
    const pt=(a:number):V=>[x+w*.462*cos(a),h-1.452+.716*sin(a),at-.202]
    const a=pt(k*Math.PI/8),g=pt((k+1)*Math.PI/8)
    b.quad(a,g,[g[0],h-.116,g[2]],[a[0],h-.116,a[2]],colour,F.paint,undefined,[0,0,-1])
    b.beam(a,g,.081,edge,F.paint)
   }
  }
  if(back)b.tile(x,.027,back*.5,w,back+.082,colour,F.mosaic)
 }
 const span=Math.max(.36,back+out)
 b.box(x,h-.242,front+span*.5,w+.021,.418,span+.212,colour,F.paint)
 b.box(x,h-.466,front+.039,w,.102,.344,edge,F.stone)
 b.tile(x,h-.471,front+span*.56,w*.553,.125,lit,F.strip)
 // Porcelain sign plaques and projecting blade signs alternate by parcel.
 const plaque=split?w*.437:w*.844,cx=x+w*split*.221
 b.box(cx,fascia-.026,front-.148,plaque,.768,.208,band,F.wood,0,false)
 b.box(x,fascia+.423,front-.146,w+.085,.151,.403,edge,F.stone,0,false)
 words.name(t,shop,cx,fascia-.046,front-.264,Math.min(plaque*.908,shop.length<4?2.33:4.33),split?.394:.517,0,0xffe2b9)
 if((narrow?w>3.931:w>4.951)&&top>1.711&&r.chance(marquee?.706:.352)){
  const px=left+upright+.184,high=fascia+1.302
  b.box(px,high+.644,-.845,.054,.068,1.568,iron,F.steel)
  b.box(px,high,-1.103,.216,1.152,1.147,band,F.silver)
  for(const dir of [-1,1])words.name(t,shop,px+dir*.123,high,-1.103,1.054,.387,dir*1.571,lit)
  b.box(px,high,-1.692,.216,1.071,.032,lit,F.led)
 }
 // French windows. Mouldings, plaster piers, shutter leaves, tiled sill
 // and a fanlight with radial glazing bars stand proud of the stucco.
 const levels=Math.max(1,Math.floor((top+.38)/2.893)),storey=top/levels
 if(top<1.922)return
 b.panel(x,h+top*.5,-.047,w,top,0,colour,F.stone)
 const count=w<4.67?2:w<7.671?3:4
 const unit=(w-.627)/count
 for(let j=0;j<levels;j++){
  const sill=h+j*storey+Math.min(.763,storey*.213),ht=Math.max(.8,storey-1.184)
  for(let k=0;k<count;k++){
   const center=x+(k-(count-1)*.5)*unit,panes=Math.min(unit*.777,1.855),u=panes*.345
   const hinge=sill+ht-.217
   b.box(center,sill+ht*.5,-.068,panes,ht,.143,edge,F.stone,0,false)
   b.panel(center,sill+ht*.502,-.147,u*1.935,ht-.194,0,0x37362e,F.darkGlass)
   for(const s of [-1,1]){
    b.panel(center+s*u*.829,sill+ht*.435,-.207,panes*.337,ht*.751,s*.207,shutter,F.shutter,[0,0,panes*.331,ht*.72])
   }
   b.box(center,sill+ht*.46,-.193,.053,ht*.846,.059,shutter,F.paint,0,false)
   b.box(center,hinge-.196,-.195,panes*.94,.078,.083,shutter,F.paint,0,false)
   if(arch){
    const q=(a:number):V=>[center+panes*.483*cos(a),hinge+.091+sin(a)*.288,-.209]
    for(let i=0;i<6;i++){
     const m=q(i*Math.PI/6),f=q((i+1)*Math.PI/6)
     b.tri(m,f,[center,hinge+.067,-.209],i%2?shutter:edge,F.paint,[0,0,-1])
     b.quad(m,f,[f[0],f[1]+.086,-.209],[m[0],m[1]+.086,-.209],edge,F.paint,undefined,[0,0,-1])
    }
   }
  }
  b.box(x,sill-.067,-.152,w,.139,.391,edge,F.paint,0,false)
  if(style===KATONG||style===LITTLE_INDIA)b.panel(x,sill-.286,-.062,w*.87,.294,0,shutter,F.ceramicWall,[0,0,w*.87,.294])
 }
 for(const dir of [-1,1]){
  const u=x+(w*.5-.133)*dir
  b.box(u,h+.5*top,-.137,.223,top,.18,edge,F.stone,0,false)
  b.box(u,h+top-.391,-.192,.329,.193,.274,shutter,F.paint,0,false)
 }
 b.box(x,h+top-.093,-.223,w+.106,.294,.521,edge,F.paint,0,false)
 b.box(x,h+top+.084,-.033,w+.12,.117,1.071,0x984932,F.clay,0,false)
 if(style===KATONG||style===KAMPONG){
  b.box(x,h+top+.081,-.282,w*.766,.436,.236,colour,F.stone,0,false)
  b.box(x,h+top+.33,-.299,w*.827,.107,.313,edge,F.paint,0,false)
 }
}
