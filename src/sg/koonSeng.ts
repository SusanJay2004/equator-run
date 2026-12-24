import {Batch,type V} from '../geometry'
import {garden,spray} from './trees'
import {RNG} from '../math'
import type {Monuments,Studio} from './atelier'
import {F} from './fabric'

// Each conserved property has one narrow street frontage in the OSM ring.
// The two rows face one another and differ in their front yard setbacks.
export const terraceRows=[
 [310640057,310640117,310640100,310640066,310640048,310640111,310640091,310640074,310640058,310640118,310640102,310640068,310640049],
 [310643501,310643491,310643453,310643509,310643474,310643464,310643426,310643516]
]
const white=0xfff5db,glaze=0x147474,cast=0x2a4241,gold=0xb7823f
const pink=0xf8aba6,mint=0x72dcc1,teal=0x269693,blue=0x76cbea,pistachio=0xbcd883
const colours=[0xddd3bd,0xf3c095,0x87c8c6,0x80aab7,pink,mint,0xf6d097,0x97d6cf,0xf1a2b2,blue,pistachio,0xdc8f9a,0x86d9bd]
const dark=[0x604d3d,0x075257,0x377f78,0x272732,0x772f25,0x006258,0x545969]
const pi=Math.PI
function shutter(b:Batch,x:number,sill:number,width:number,h:number,wood:number,tint:number,fine:boolean){
 const cy=sill+h*.483
 b.box(x,cy,-.091,width+.209,h+.106,.21,white,F.stone)
 b.box(x,cy,-.186,width+.047,h,.137,wood,F.paint)
 b.panel(x,cy,-.264,width-.068,h-.127,0,0x2c373a,F.darkGlass)
 for(const s of [-1,1]){
  const u=x+s*width*.238
  b.box(u,cy,-.281,width*.413,h-.141,.048,tint,F.paint)
  b.panel(u,cy+.141,-.31,width*.337,h-.617,0,wood,F.shutter,[0,0,width*.32,h-.57])
  b.box(u,sill+.207,-.324,width*.322,.218,.058,wood,F.wood)
  if(fine)for(const v of [.417,h*.537,h-.214])
   b.box(u,sill+v,-.333,width*.419,.052,.06,tint,F.paint)
 }
 b.box(x,sill-.081,-.163,width+.307,.123,.471,white,F.stone)
 b.box(x,sill+h+.044,-.178,width+.253,.13,.358,white,F.stone)
}
function vent(b:Batch,x:number,y:number,w:number,h:number,tint:number,dim:boolean){
 const arc=(v:number,u:number):V=>[x+Math.cos(v)*w*(.5+u),y+Math.sin(v)*h*(1+u),-.21]
 const at:V=[x,y,-.21]
 for(let i=0;i<10;i++){
  const a=i*pi/10,k=a+pi/10
  b.tri(at,arc(k,0),arc(a,0),i%3?0x234646:tint,F.darkGlass)
  b.beam(arc(a,.03),arc(k,.03),.081,white,F.stone)
  if(dim)b.beam([x,y,-.279],[x+Math.cos(a)*w*.491,y+Math.sin(a)*h,-.266],.027,tint,F.paint)
 }
}
function ornament(b:Batch,x:number,y:number,s:number,tint:number){
 for(let i=0;i<5;i++){
  const v=pi*i*.4
  b.oval(x+s*.62*Math.cos(v),y+s*.62*Math.sin(v),-.243,s*.531,s*.597,.054,tint,F.ceramicWall,5,2)
 }
 b.oval(x,y,-.286,.42*s,.42*s,.043,gold,F.brass,6,3)
}
function frontYard(q:Studio,w:number,depth:number,colour:number,r:RNG,workshop:boolean){
 const {b}=q
 b.tile(0,.069,-depth*.5,w-.057,depth,0xebe2ce,F.mosaic)
 b.box(0,.089,-.648,w,.145,1.331,white,F.slab)
 b.box(0,.158,-.479,1.841,.112,.992,colour,F.mosaic)
 for(const a of [-1,1]){
  const pos=w*.5-.113,k=Math.max(.53,w*.5-1.033)
  b.box(a*pos,.309,-depth*.5,.119,.743,depth,colour,F.stone)
  b.box(a*pos,.741,-depth*.5,.187,.081,depth,white,F.stone)
  const x=a*(1.01+k*.5)
  b.box(x,.274,-depth,k,.675,.223,colour,F.stone)
  b.box(x,.586,-depth,k,.087,.317,white,F.paint)
  b.box(x,1.044,-depth,k,.04,.051,cast,F.steel)
  for(let j=0;j<8;j++){
   const u=a*(1.014+(j+.21)*k/8)
   b.box(u,.848,-depth,.033,.606,.04,cast,F.steel)
  }
  b.box(a*.945,.572,-depth,.231,1.224,.276,white,F.stone)
  b.box(a*.945,.703,-depth-.162,.169,.73,.084,colour,F.paint)
  b.box(a*.945,1.236,-depth,.33,.116,.371,white,F.stone)
  b.box(a*.945,1.342,-depth,.224,.098,.261,workshop?0xffcc81:cast,workshop?F.bulb:F.steel)
  if(!workshop&&r.chance(.151))continue
  const plant=w*r.range(.284,.363)*a,zi=-depth*r.range(.439,.676)
  const pot=r.pick([0x912e17,0x466976,0xf2d699,0x8a4030,0xc85a32])
  const flare=r.range(.223,.358),h=r.range(.339,.559)
  b.cyl(plant,.071+h*.5,zi,.193,h,pot,F.clay,16,flare)
  b.cyl(plant,.054+h,zi,flare+.028,.075,pot,F.paint,16)
  b.cyl(plant,.099+h,zi,flare-.015,.016,0x4e301b,F.stone,16)
  const scale=r.range(.707,1.443)
  garden(q.leaves,plant,.087+h,zi,scale,r,workshop?11:r.pick([4,10,11,12,13]))
  if(workshop||r.chance(.364)){
   const col=r.pick([0xffdae5,0xf8537e,0xfab538,0xf8612d,0xefb5fe])
   for(let j=0;j<5;j++){
    const angle=j*2*pi/5
    const m=plant+.283*Math.sin(angle),n=zi+.318*Math.cos(angle)
    const v=scale*r.range(.55,.919)+h
    b.beam([plant,.081+h,zi],[m,v,n],.012,0x587b2c)
    b.oval(m,v,n,.031,.031,.035,0xffcf42,F.paint,5,3)
    for(let u=0;u<5;u++){
     const f=u*2*pi/5
     b.oval(m+.051*Math.cos(f),v+.047*Math.sin(f),n-.018,.037,.032,.024,col,F.paint,5,2)
    }
   }
  }
  if(r.chance(.476)){
   const x=(w*.47-.163)*a
   spray(q.leaves,[x,.169,-.573],-1.47,.87,2.23,.254,5,0xa7dba9,r.chance(.47),true)
  }
 }
}
function shell(b:Batch,w:number,d:number,h:number,facade:number){
 b.box(0,h*.5-.208,d*.501,w,h+.379,d,facade,F.stone,0,false)
 b.box(0,h-.145,d*.502,w,.291,d+.785,white,F.stone)
 const tile=0xa5452e
 const y=h+.08
 for(const [lo,hi] of [[-.757,6.432],[6.432,13.658],[13.658,d]]){
  const peak=(lo+hi)*.5
  const rise=(hi-lo)*.162
  b.quad([-w*.52,y,lo],[-w*.52,y+rise,peak],[w*.52,y+rise,peak],[w*.52,y,lo],tile,F.clay)
  b.quad([-w*.52,y+rise,peak],[-w*.52,y,hi],[w*.52,y,hi],[w*.52,y+rise,peak],tile,F.clay)
  b.box(0,y+rise,peak,w+.14,.146,.184,0xe4864a,F.clay)
  for(const s of [-1,1]){
   const a=w*.5*s
   b.tri([a,y-.16,lo],[a,y+rise,peak],[a,y-.16,hi],facade,F.stone)
   b.beam([a,y,lo],[a,y+rise,peak],.137,white,F.stone)
   b.beam([a,y+rise,peak],[a,y,hi],.137,white,F.stone)
  }
 }
 b.box(0,h-.027,-.689,w+.124,.237,.241,0x84472d,F.wood)
}
function heritage(q:Studio,w:number,h:number,colour:number,index:number,side:number,seed:number){
 const r=new RNG(seed),{b}=q
 const trim=dark[(index+2*side)%dark.length]
 const no=(index+1)*2+(side===0?-1:0)
 const workshop=no===15
 const height=3.694
 const edge=w*.5-.174
 const ornamentColor=workshop?0xf0909c:colour
 for(const dir of [-1,1]){
  const pos=edge*dir
  b.box(pos,h*.5,-.146,.275,h,.287,white,F.stone)
  b.box(pos,1.517,-.278,.168,2.842,.079,trim,F.flute)
  for(const y of [.332,1.194,2.931,3.604,h-.731,h-.216])b.box(pos,y,-.151,.373,.115,.412,y===2.931?trim:white,F.stone)
  b.cyl(pos,h*.5+1.437,-.249,.133,h-4.279,white,F.stone,10)
  const u=dir*w*.269
  const span=w*.224
  shutter(b,u,1.178,span,1.661,trim,white,false)
  b.box(u,.615,-.121,span+.242,1.039,.146,white,F.paint)
  b.panel(u,.641,-.203,span+.114,.905,0,trim,F.porcelain,[0,0,4,3])
  b.box(u,3.08,-.096,span+.137,.342,.169,trim,F.wood)
  for(let j=-2;j<=2;j++)b.box(u+j*span*.184,3.08,-.227,.073,.258,.081,white,F.wood)
 }
 const leaf=Math.min(1.294,w*.262)
 b.box(0,1.623,-.107,leaf+.233,3.003,.233,trim,F.wood)
 for(const dir of [-1,1]){
  const u=dir*leaf*.251
  b.box(u,1.556,-.265,leaf*.461,2.696,.091,0x574136,F.wood)
  for(const y of [.729,1.743,2.574]){
   b.box(u,y,-.337,leaf*.351,y===2.574?.431:.883,.067,trim,F.paint)
   b.box(u,y,-.383,leaf*.296,y===2.574?.323:.741,.031,dir<0?0x494435:0x50382d,F.wood)
  }
  b.oval(dir*.085,1.451,-.457,.045,.057,.043,gold,F.brass)
 }
 vent(b,0,3.117,leaf+.172,.42,white,true)
 b.box(0,3.655,-.122,w,.134,.414,white,F.stone)
 b.box(0,3.811,-.146,w-.078,.174,.489,colour,F.stone)
 b.panel(0,4.105,-.107,w-.498,.47,0,trim,F.porcelain,[0,0,15,2])
 b.box(0,4.379,-.167,w-.238,.093,.463,white,F.stone)
 const span=(w-.739)/3
 for(let i=-1;i<=1;i++){
  const x=i*span,width=span*.756
  shutter(b,x,4.55,width,h-5.811,trim,colour,true)
  vent(b,x,h-1.132,width+.133,.509,trim,true)
  b.box(x,h-.498,-.19,width+.333,.107,.396,white,F.stone)
  for(const a of [-1,1])b.box(x+a*width*.598,h-.952,-.174,.113,.572,.19,white,F.stone)
 }
 for(const a of [-1.5,-.5,.5,1.5]){
  const x=a*span
  b.box(x,h-2.658,-.154,.118,2.506,.317,white,F.stone)
  b.cyl(x,h-2.101,-.217,.11,1.929,white,F.stone,9)
  ornament(b,x,h-1.103,.165,white)
  ornament(b,x,4.091,.153,ornamentColor)
 }
 for(let i=-12;i<=12;i++)b.box(i*w/26,h-.263,-.415,w/46,.227,.599,white,F.paint)
 if(workshop){
  b.box(0,3.281,-.415,1.728,.512,.146,0x172c29,F.wood)
  q.w.name(b,'南屏雅苑',0,3.311,-.501,1.487,.362,0,0xffda86)
  for(const a of [-1,1]){
   b.cyl(a*.961,3.332,-.522,.029,.584,gold,F.brass,7)
   b.oval(a*.961,2.981,-.522,.132,.197,.129,0xff4a28,F.lantern,9,5)
   b.cyl(a*.961,2.738,-.522,.042,.207,0xbd1d17,F.silk,6)
  }
  q.light(0,2.62,-1.137,3.073,0xffbe64,.757)
 }
 const yard=side?3.192:4.797
 frontYard(q,w,yard,colour,r,workshop)
 b.box(.988,1.08,-yard-.198,.363,.206,.054,trim,F.paint)
 q.w.name(b,no+'',.988,1.085,-yard-.237,.216,.171,0,white)
 if(no%3===1)q.light(-1.486,2.751,-.691,3.473,0xffbe9a,.343)
}
export function koonSeng(m:Monuments){
 m.omit(terraceRows.flat())
 const assemble=(q:Studio,details:boolean)=>{
  for(const [side,row] of terraceRows.entries())for(const [j,id] of row.entries()){
   const t=q.tower(id)
   if(!t)continue
   const p=t.points,x=(p[0]+p[2])*.5,z=(p[1]+p[3])*.5
   const base=q.a.height.y(x,z),w=Math.hypot(p[2]-p[0],p[3]-p[1])
   const d=Math.hypot(p[4]-p[2],p[5]-p[3]),angle=Math.atan2(p[3]-p[1],p[2]-p[0])
   const col=colours[(j+side*3)%colours.length]
   const high=(side?7.667:7.891)+Math.floor(j/5)*.112
   q.place(x,base,z,angle,()=>{
    if(details)heritage(q,w,high,col,j,side,t.seed)
    else shell(q.b,w,d,high,col)
   })
  }
 }
 m.site(5614,-2680,1209,q=>assemble(q,false))
 m.site(5614,-2680,328,q=>assemble(q,true))
}
