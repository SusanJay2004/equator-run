import {Batch,type V} from '../geometry'
import {garden} from './trees'
import {RNG} from '../math'
import {F} from './fabric'
import type {Entrance} from './doorways'
import type {Lettering} from './wordmarks'

const ink=0x18252e,satin=0xa3a19b,ivory=0xf5eddd,gold=0xc99e59
const tea=0x77f8df
function sign(b:Batch,t:Batch,w:Lettering,label:string,x:number,y:number,z:number,size:number,light=tea){
 b.box(x,y,z,size*2.846,size*1.004,.043,ink,F.silver)
 b.panel(x,y-size*.483,z-.025,size*2.846,size*.047,0,light,F.strip)
 b.panel(x-size*1.132,y,z-.026,size*.138,size*.126,0,light,F.strip)
 w.name(t,label,x+size*.162,y,z-.028,size*2.011,size*.57,0,light)
}
function plate(b:Batch,t:Batch,w:Lettering,d:Entrance,x:number,y:number,z:number,scale:number,c:number){
 const [name,number]=d.title.split('  ')
 const width=scale*.728
 b.box(x,y,z,width,scale*.889,.083,ink,F.silver,0,false)
 b.panel(x,y+scale*.407,z-.044,width*.861,scale*.018,0,c,F.strip)
 for(let i=0;i<number.length;i++)w.name(t,number[i],x+(number.length-1-i*2)*scale*.137,y+scale*.051,z-.048,scale*.246,scale*.443,0,c)
 w.name(t,name,x,y-.287*scale,z-.049,width*.878,.14*scale,0,ivory)
}

const woods=[0x91583c,0x472c20,0x926643,0x6c3927]
const walls=[0xb0b2a6,0xeeead6,0xded2ad,0x7b8780,0xcfb389]
const enamel=[0x78462e,0x19524b,0x252d33,0x4c3f33]
function porch(b:Batch,t:Batch,w:Lettering,d:Entrance,leaves?:Batch){
 const painted=d.style==='terracotta',timber=d.style==='verandah'
 const broad=d.style==='villa'
 const wood=woods[(d.seed>>>6)%4]
 const edge=timber?0x32282a:painted?enamel[d.seed%4]:ink
 const paint=timber?0xefe7cf:painted?walls[d.seed%5]:0xe6e6df
 const colour=painted?0xffcd7a:timber?0xffe4ab:0xabffed
 const width=timber?.739:broad?.814:.681
 const lintel=timber?2.475:painted?2.225:2.583
 const depth=painted?.445:broad?.832:.614
 const cap=painted?2.863:2.956
 const wall=Math.min(d.span*.42,2.114)
 b.box(0,1.396,.116,2*wall,3.032,.339,paint,painted?F.stone:F.slab)
 b.box(0,cap,-depth*.371,2*wall+.151,.176,depth*1.32,edge,broad?F.silver:F.wood)
 b.tile(0,cap-.095,-depth*.769,width*1.574,.051,0xffefda,F.whitebar)
 b.box(0,lintel*.5,-.034,2*width+.273,lintel+.112,.148,edge,F.wood)
 b.box(0,.029,-.076,width*2.31,.121,.334,0x666262,F.stone)
 for(const sign of [-1,1]){
  const x=sign*width*.5
  b.box(x,lintel*.506,-.105,width-.011,lintel-.096,.092,painted?edge:wood,broad?F.heatScreen:F.wood)
  if(timber||painted){
   for(const y of [.467,1.158,1.851]){
    b.box(x,y,-.159,width-.146,.591,.066,edge,F.wood,0,false)
    if(y>1.74){
     const start=1.604
     b.panel(x,y,-.192,width-.198,.506,0,0x37424b,F.darkGlass)
     for(let i=1;i<=3;i++)b.box(x,start+i*.123,-.201,width-.201,.024,.031,paint,F.wood,0,false)
    }else b.panel(x,y,-.201,width-.22,.476,0,painted?edge:wood,F.wood,[0,0,width-.22,.476])
   }
   b.oval(sign*.081,1.117,-.211,.045,.037,.053,gold,F.brass,8,5)
  }else{
   b.box(sign*(width-.137),1.293,-.159,.149,2.323,.063,0x2a3b46,F.glass,0,false)
   b.box(sign*.109,1.23,-.211,.029,.803,.061,broad?gold:satin,F.silver,0,false)
  }
  const p=sign*(width+.143)
  b.box(p,1.38,-.071,.173,2.874,.292,edge,timber?F.wood:F.stone)
  const extra=wall-width-.258
  if(extra>.41){
   const at=sign*(width+.213+extra*.5)
   if(timber||broad){
    b.box(at,1.352,-.029,extra-.094,2.713,.191,edge,F.wood)
    b.panel(at,1.66,-.126,extra-.166,1.887,0,broad?0x33414c:0xb9c5af,broad?F.darkGlass:F.breeze,[0,0,extra-.166,1.887])
    if(timber)b.box(at,2.008,-.155,extra,.049,.044,paint,F.wood,0,false)
   }else{
    b.panel(at,1.752,-.07,extra-.181,1.367,0,painted?0xe9d3ab:wood,painted?F.breeze:F.heatScreen,[0,0,extra-.181,1.367])
    if(sign>0)b.box(at,.416,-.093,extra-.177,.572,.172,edge,F.wood,0,false)
   }
   if(sign>0)plate(b,t,w,d,at,1.708,-.194,Math.min(.72,extra),colour)
   if(sign<0){
    b.box(at,1.957,-.177,.244,.503,.157,edge,F.silver,0,false)
    b.panel(at,1.952,-.261,.118,.377,0,colour,F.strip)
    if(leaves&&extra>.741){
     b.cyl(at,.246,-.298,.248,.47,painted?0xa15b42:ink,F.stone,9,.304,false)
     b.cyl(at,.469,-.298,.321,.067,edge,F.silver,9,.321,false)
     const p=b.pos([at,.504,-.298])
     garden(leaves,...p,.783,new RNG(d.seed),d.seed%2?13:11)
    }
   }
  }
 }
 if(painted){
  for(let j=0;j<12;j++){
   const step=(k:number):V=>[(width+.021)*Math.cos(Math.PI*k/12),lintel+.526*Math.sin(Math.PI*k/12),-.154]
   const a=step(j),q=step(j+1)
   b.tri([0,lintel,-.154],a,q,j%2?0x495960:0x28393c,F.darkGlass,[0,0,-1])
   b.beam(a,q,.081,edge,F.wood)
   if(j%2===0)b.beam([0,lintel,-.173],a,.021,gold,F.brass)
  }
 }else b.panel(0,(lintel+cap)*.5,-.083,width*1.99,cap-lintel-.128,0,edge,F.breeze,[0,0,width*2,cap-lintel])
 b.box(-width-.149,1.273,-.245,.129,.216,.099,ink,F.silver)
 b.panel(-width-.149,1.297,-.303,.058,.091,0,colour,F.strip)
 sign(b,t,w,'LOBBY',0,timber?1.416:1.56,-.221,.158,colour)
}

function voidDeck(b:Batch,t:Batch,w:Lettering,d:Entrance){
 const gallery=d.style==='gallery'
 const accent=gallery?0x9a4d36:0x265967
 const pale=gallery?0xe8d3ab:0xe8ece4
 const light=gallery?0xfddca5:0x93f4ee
 const width=Math.min(2.873,.437*d.span)
 const span=width-1.217
 const left=1.094+span*.5
 b.box(0,1.588,.148,width*2,3.673,.358,pale,F.stone)
 b.box(0,2.962,-.381,2*width+.271,.316,1.445,pale,F.slab)
 b.box(0,2.962,-1.117,2*width+.273,.256,.067,accent,F.paint,0,false)
 b.tile(0,2.798,-.806,1.593,.091,0xffeedc,F.whitebar)
 b.box(0,1.268,-.044,2.071,2.682,.128,ink,F.silver)
 b.box(0,.047,-.117,2.129,.14,.42,satin,F.stone)
 b.box(0,2.592,-.119,2.006,.384,.126,accent,F.paint)
 const name=d.title.split('  ')[0]
 w.name(t,name,0,2.597,-.189,1.613,.262,0,ivory)
 for(const k of [-1,1]){
  const pos=k*width
  b.box(pos,1.381,.01,.286,3.227,.536,pale,F.stone)
  b.box(pos,.46,-.059,.292,1.21,.497,accent,F.ceramicWall,0,false)
  b.box(pos,1.174,-.069,.307,.122,.532,pale,F.wall)
  b.box(k*.476,1.241,-.117,.937,2.388,.087,0x32464a,F.darkGlass)
  b.box(k*.944,1.249,-.137,.067,2.472,.104,satin,F.silver)
  b.box(k*.027,1.249,-.159,.05,2.467,.073,satin,F.silver)
  for(const y of [.213,.964,1.892,2.353])b.box(k*.477,y,-.179,.89,.047,.032,satin,F.silver,0,false)
  b.box(k*.143,1.368,-.228,.047,.457,.078,ink,F.silver,0,false)
  b.box(k*left,1.367,-.047,span,2.861,.092,accent,gallery?F.ceramicWall:F.slab)
  b.panel(k*left,2.259,-.108,span,.916,0,pale,F.breeze,[0,0,span,.916])
 }
 // Array of stainless post boxes and the entrance directory.
 b.box(-left,1.236,-.172,span*.881,1.079,.183,ink,F.silver)
 const columns=span>1.2?4:2
 const step=span*.82/columns
 for(let j=0;j<5;j++)for(let k=0;k<columns;k++){
  const x=-left+(k+.5-columns*.5)*step,y=.838+j*.196
  b.box(x,y,-.269,step-.013,.184,.035,j===2?0xbcbaae:satin,F.silver,0,false)
  b.panel(x,y+.047,-.291,step*.721,.021,0,ink,F.dark)
  b.panel(x+.041,y-.03,-.296,.058,.033,0,ivory,F.paint)
 }
 plate(b,t,w,d,left,1.371,-.138,Math.min(.908,span),light)
 b.box(1.151,1.198,-.22,.164,.317,.112,ink,F.silver)
 b.panel(1.151,1.232,-.285,.121,.105,0,light,F.strip)
 sign(b,t,w,'LOBBY',-.455,1.66,-.204,.214,light)
}

function foyer(b:Batch,t:Batch,w:Lettering,d:Entrance,leaves?:Batch){
 if(d.style==='breeze'||d.style==='gallery')return voidDeck(b,t,w,d)
 const gardenCourt=d.style==='planter'
 const bay=d.style==='bay'
 const variant=gardenCourt?4:bay?0:d.style==='ribbon'?3:d.seed%5
 const grey=[0xb9b3aa,0x565757,0x594638,0x273545,0x495c56][variant]
 const trim=variant%2?gold:satin
 const scale=Math.min(gardenCourt?3.295:2.58,d.span*.424)
 const [name,number]=d.title.split('  ')
 b.box(0,1.569,.157,scale*2,3.511,.272,grey,F.slab)
 b.box(0,1.581,.004,scale*2-.173,3.136,.113,ink,F.darkGlass)
 b.box(0,2.979,-.276,scale*2+.146,.171,.938,grey,F.silver)
 b.panel(0,2.967,-.753,scale*2,.06,0,trim,F.silver)
 b.tile(0,2.879,-.442,scale*1.594,.067,ivory,F.whitebar)
 if(gardenCourt){
  b.box(0,3.192,-.361,scale*2+.349,.344,.993,0x56635a,F.slab)
  b.panel(0,3.061,-.871,scale*2+.312,.055,0,tea,F.strip)
  if(leaves){
   const r=new RNG(d.seed)
   for(let j=-5;j<=5;j++)garden(leaves,...b.pos([scale*.181*j,3.286,-.54]),r.range(.318,.638),r,j%3?10:4)
   for(const k of [-1,1]){
    b.box((scale-.418)*k,.264,-.279,.768,.564,.453,0x57554c,F.stone)
    garden(leaves,...b.pos([(scale-.418)*k,.514,-.274]),.857,r,4)
   }
  }
 }else if(bay){
  b.box(0,2.947,-.697,scale*2+.286,.271,1.202,0xe6dbc7,F.stone)
  b.panel(0,2.862,-1.306,scale*2+.206,.065,0,0xe3ede7,F.strip)
  for(const k of [-1,1]){
   b.box(k*scale,1.416,-.112,.369,3.148,.76,0xdecfb4,F.stone)
   b.box(k*scale,1.253,-.511,.163,2.478,.079,0x394b4b,F.heatScreen)
   b.panel(k*scale,1.716,-.551,.077,.879,0,0xffd079,F.strip)
  }
 }
 for(const k of [-1,1]){
  const x=scale*k
  b.box(x,1.374,.041,.211,3.37,.463,grey,variant===4?F.brick:F.stone)
  b.panel(x,1.546,-.199,.069,2.461,0,trim,F.silver)
  b.box(k*.793,1.28,-.08,.096,2.7,.109,trim,F.silver)
  b.box(k*.395,1.244,-.07,.749,2.489,.057,variant%2?0x465153:0x36515a,F.glass)
  b.box(k*.019,1.244,-.109,.038,2.489,.06,trim,F.brass)
  b.box(k*.237,1.441,-.186,.036,.724,.054,trim,F.brass)
  for(const y of [1.156,1.719])b.box(k*.237,y,-.126,.026,.026,.112,trim,F.brass)
  const w0=scale-.997
  if(w0>.4){
   const v=k*(.816+w0*.526)
   if(variant===1||variant===3){
    b.panel(v,1.299,-.083,w0,2.48,0,variant===1?0x736052:0x675444,F.flute)
    for(let j=0;j<5;j++)b.box(v+w0*(j*.2-.4),1.286,-.126,.047,2.489,.118,trim,F.wood)
   }else{
    b.panel(v,1.537,-.069,w0,2.776,0,0x33444b,F.darkGlass)
    for(let j=0;j<4;j++)b.panel(v,.21+j*.586,-.083,w0,.089,0,grey,F.stone)
   }
  }
 }
 b.box(0,2.702,-.096,scale*1.465,.412,.187,ink,F.silver)
 w.name(t,name,-.211,2.685,-.195,Math.min(scale*1.012,name.length*.227),.296,0,ivory)
 for(let j=0;j<number.length;j++)w.name(t,number[j],scale*.437+(.5*(number.length-1)-j)*.199,2.686,-.195,.204,.303,0,0xffc470)
 b.box(0,.048,-.097,1.859,.167,.465,grey,F.stone)
 b.box(.891,1.26,-.222,.157,.297,.158,ink,F.silver)
 b.panel(.891,1.29,-.307,.088,.129,0,tea,F.strip)
 sign(b,t,w,'LOBBY',-.419,1.923,-.16,.185)
}

export function thresholds(b:Batch,t:Batch,w:Lettering,d:Entrance,leaves?:Batch){
 b.place(d.x,d.y,d.z,d.yaw,()=>t.place(d.x,d.y,d.z,d.yaw,()=>{
  if(d.kind==='residence'){
   if(d.style==='verandah'||d.style==='terracotta'||d.style==='patio'||d.style==='villa')porch(b,t,w,d,leaves)
   else foyer(b,t,w,d,leaves)
   return
  }
  const narrow=d.kind==='terrace',classic=d.classic
  if(classic){
   const width=Math.min(1.57,d.span*.612)
   b.box(0,1.278,.076,width,2.654,.237,0x53372c,F.wood)
   b.panel(0,1.724,-.057,width*.794,1.379,0,0x2f3a44,F.darkGlass)
   b.box(width*.341,1.318,-.111,.043,.433,.057,gold,F.brass)
  }
  nameplate(b,t,w,d)
 }))
}
// A small illuminated transom is still in view when the large fascia
// has disappeared above the third-person camera. Mount close to the pane.
function nameplate(b:Batch,t:Batch,w:Lettering,d:Entrance){
 const narrow=d.kind==='terrace',classic=d.classic
 const lobby=d.opening?.cell===12,label=lobby?'LOBBY':'OPEN'
 const size=narrow?Math.min(1.29,d.span*.207):classic?Math.min(1.254,d.span*.361):1.576
 const y=narrow?2.237:classic?2.148:2.236
 const z=narrow?-.044:classic?-.103:d.kind==='retail'?-.027:-.034
 const light=narrow||classic?0xffcf8d:lobby?0xffdeaf:tea
 const scale=Math.min(1,size/1.27),h=.437*scale
 const metal=narrow||classic?gold:satin
 b.box(0,y,z,size,h,.052,metal,F.brass,0,false)
 b.panel(0,y,z-.029,size-.024,h-.025,0,ink,F.fascia)
 const length=Array.from(d.title).reduce((s,c)=>s+(c.charCodeAt(0)>255?1.31:c===' '?.367:.858),0)
 const width=Math.min(size*.917,length*.183*scale)
 w.name(t,d.title,0,y+.066*scale,z-.034,width,.185*scale,0,ivory)
 w.name(t,label,-.033*scale,y-.114*scale,z-.035,(lobby?.406:.338)*scale,.098*scale,0,light)
 b.panel(.182*scale,y-.113*scale,z-.036,.049*scale,.047*scale,0,light,F.strip)
 for(const s of [-1,1]){
  b.panel(s*size*.336,y-.115*scale,z-.035,size*.192,.009,0,metal,F.brass)
  b.panel(s*size*.479,y,z-.032,.017,h-.092,0,light,F.strip)
 }
}
