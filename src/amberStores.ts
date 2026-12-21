import {Batch,S,type V} from './geometry'
import {RNG,TAU,cos,sin} from './math'
import {amSign,amBay,board,tileAt} from './amberInk'
import {amY,ends,faces,frontEdge,frontDepth,levels,openShop,shopU,unitSpan} from './amberPlan'

const ivory=0xffedcc,ink=0x1b2023,mint=0x2b7566,tea=0xcb4b22,rose=0xa62f39,red=0xfb291e
const brass=0xe2a759,white=0xfff7dd,chrome=0xbbc6c7,brown=0x75432b
const trim=[0x206079,0x54332c,0xf17c2b,0x823757,0x983025,0x306c52,0xb52f44,0x3a8599,0x34517b,0xdb5832,0xf6ac3b,0x264578]
const products=[0x6d993e,0xd53a19,0xaea58b,0xfbdb7c,0xf9a346,0x40586a,0xffebcc,0xef8c54,0x557885,0x60cac8]

export function vitrine(b:Batch,x:number,y:number,z:number,w:number,h:number,a:number,n:number){
 // New shop photographs occupy cells 48-59 of the common interior sheet.
 b.panel(x,y,z,w,h,a,(48+tileAt(n))<<16,S.shop)
}
function arcadeCabinet(b:Batch,s:number,x:number,z:number,ink2:number,r:RNG){
 b.place(x,0,z,s*.52,()=>{
  b.box(0,.932,0,.914,1.864,.813,ink)
  b.box(0,1.384,-.437,.841,.699,.114,0x110d20)
  b.box(0,1.922,-.084,.986,.24,1.041,ink2,S.strip)
  b.panel(0,1.934,-.611,.853,.18,0,white,S.poster,[0,.08,1,.127])
  b.box(0,.914,-.507,.995,.213,.521,ink2,S.enamel)
  b.box(0,1.396,-.503,.722,.51,.019,0x0a1719,S.shade)
  for(let i=-2;i<=2;i++){
   const height=r.range(.045,.314)
   b.box(i*.121,1.225+height*.5,-.515,.074,height,.014,products[r.int(10)],S.neon)
  }
  for(const side of ends){
   b.box(side*.493,1.118,-.108,.041,.468,.939,ink2,S.strip)
   b.box(side*.388,1.415,-.504,.013,.547,.015,0xf5dea0,S.neon)
  }
  b.cyl(.243,1.087,-.568,.025,.141,chrome,S.railSteel,5)
  b.oval(.243,1.171,-.568,.052,.052,.052,red,S.neon,6,4)
  for(let j=0;j<4;j++)b.cyl(-.051-j*.089,1.036,-.593+(j%2)*.075,.041,.039,j%2?0xffd038:0x6e72f9,S.neon,7)
  b.box(0,.469,-.415,.248,.382,.049,0xaab3af,S.railSteel)
  b.box(0,.502,-.446,.103,.046,.039,0xed9026,S.strip)
 })
}
export function wallClock(b:Batch,x:number,y:number,z:number,r:number,a:number,face:number,caseInk:number){
 b.place(x,y,z,a,()=>{
  b.tube([0,0,-.042],[0,0,.06],r,caseInk,S.bronze,22)
  b.tube([0,0,-.061],[0,0,-.039],r*.891,face,S.enamel,22)
  for(let i=0;i<12;i++){
   const t=TAU*i/12
   const p=(d:number):V=>[d*r*sin(t),d*r*cos(t),-.068]
   b.beam(p(.681),p(.816),r*.051,ink)
  }
  b.beam([0,0,-.079],[.473*r,.217*r,-.079],r*.065,ink)
  b.beam([0,0,-.081],[-.352*r,.553*r,-.081],r*.046,ink)
  b.beam([0,0,-.093],[.061*r,-.765*r,-.093],r*.021,rose)
 })
}
function goods(b:Batch,s:number,t:number,r:RNG){
 // Side racks, seen obliquely through the shop doors.
 b.place(4.278*s,0,4.483,-s*Math.PI/2,()=>{
  b.box(0,1.771,.272,5.975,3.542,.162,brown)
  for(const x of [-2.928,0,2.928])b.box(x,1.778,.079,.087,3.553,.602,0x714b32)
  b.box(0,.367,0,5.844,.728,.719,0x936747)
  for(let j=0;j<4;j++){
   const h=.774+.674*j
   b.box(0,h,0,5.831,.07,.493,brass,S.bronze)
   b.box(0,h-.052,-.181,5.604,.041,.035,0xffcc8b,S.neon)
   if(j===3)break
   for(let k=0;k<9;k++){
    const x=(k-4)*.641
    if(t===1){
     if(k%2)wallClock(b,x,h+.346,.011,r.range(.208,.301),0,k===3?0x8bc9c2:ivory,r.pick([brown,brass,tea]))
     else{
      b.box(x,h+.271,0,.284,.481,.329,r.pick([brown,brass,mint]),S.enamel)
      b.box(x,h+.313,-.173,.229,.178,.028,ink)
      b.box(x,h+.291,-.193,.174,.04,.009,0xee7044,S.neon)
     }
    }else if(t===10){
     b.box(x,h+.172,0,.419,.264,.317,r.chance(.61)?ink:chrome,S.railSteel)
     b.box(x,h+.329,.068,.176,.113,.198,ink)
     b.tube([x,h+.161,-.087],[x,h+.161,-.266],.12,ink,S.rubber,8)
     b.tube([x,h+.161,-.264],[x,h+.161,-.288],.081,0x4391b4,S.window,8)
    }else{
     const item=r.pick(products)
     if(r.chance(.37)){
      for(const dx of [-.121,.121]){
       b.cyl(x+dx,h+.212,0,.097,.341,item,S.enamel,6)
       b.cyl(x+dx,h+.406,0,.043,.103,0xe3a15e,S.bronze,6)
      }
     }else{
      b.box(x,h+.26,0,.449,.447,.325,item,S.enamel)
      b.box(x,h+.253,-.163,.311,.193,.016,ivory)
     }
    }
   }
  }
 })
}

function inside(b:Batch,f:Batch,n:number,offset:number,r:RNG){
 const tile=tileAt(n),mark=tile===1?29:tile===9?24:tile===10?28:30
 const c=trim[tile]
 b.box(0,2.631,9.54,unitSpan,5.262,1.647,c,S.enamel)
 b.box(0,4.529,4.361,unitSpan,.272,8.851,ivory,S.soffit)
 b.tile(0,.012,4.42,unitSpan-.67,8.82,tile===3?0x432544:tile===9?0x5c7868:0xbb7954,tile===3?S.teak:S.tiles)
 vitrine(b,0,2.136,8.702,8.463,4.221,0,n)
 for(const side of ends){
  b.box(side*(unitSpan/2-.122),2.45,4.568,.241,4.9,8.874,ivory,S.enamel)
  b.box(side*1.925,4.319,4.617,.123,.102,5.604,white,S.neon)
  if(tile!==3)goods(f,side,tile,r)
  else for(const v of [1.73,4.172,6.603])arcadeCabinet(f,side,3.878*side,v,side<0?0x256d84:0x882357,r)
 }
 const counter=6.48
 b.place(offset,0,counter,0,()=>{
  b.box(0,.521,0,5.94,1.031,1.32,c,S.enamel)
  b.box(0,1.025,0,6.04,.121,1.371,tile===9?chrome:0x503829,tile===9?S.railSteel:S.teak)
  b.box(0,.147,-.667,5.867,.109,.047,ink)
  b.box(0,.907,-.685,5.977,.036,.048,brass,S.bronze)
  b.label(0,.56,-.674,2.104,.578,0,board+mark)
  for(const x of [-2.624,-2.318,-2.012,-1.706,-1.4,1.4,1.706,2.012,2.318,2.624])
   b.box(x,.538,-.661,.055,.625,.044,0xeabe89,S.bronze)
  if(tile===9){
   for(let j=0;j<2;j++){
    const x=j?.781:1.875
    b.cyl(x,1.392,0,.386,.615,chrome,S.railSteel,16)
    b.cyl(x,1.702,0,.429,.074,chrome,S.railSteel,16,.392)
    b.cyl(x,1.747,0,.372,.019,0x90432b,S.enamel,16)
    b.tube([x-.21,1.612,.02],[x+.188,1.988,.14],.027,ivory,S.railSteel,6)
    for(let k=0;k<4;k++)f.cyl(-.361-j*.488,1.169+k*.08,0,.156,.138,j?white:0xfd7283,S.enamel,9,.206)
   }
   for(let j=0;j<4;j++)f.cyl(-1.496-j*.341,1.236,0,.133,.286,[0xe12817,0x651325,0xf29a24,0xd1b878][j],S.enamel,7)
  }else{
   b.box(2,1.251,0,.687,.357,.52,ink,S.enamel)
   b.box(2,1.471,-.084,.56,.143,.247,chrome,S.railSteel)
   b.box(2,1.476,-.214,.438,.076,.012,0x45cb95,S.neon)
   for(let j=0;j<9;j++){
    const x=-2.231+j*.382,h=r.range(.07,.178)
    f.cyl(x,1.136+h,0,.137,h*2,j%2?ink:brass,S.railSteel,8)
    f.cyl(x,1.15+h*2,0,.094,.05,tile===3?red:0x5e9a8f,S.window,8)
   }
  }
 })
 for(let j=-1;j<=1;j++){
  const x=2.689*j
  b.box(x,3.45,6.82,2.579,.742,.149,ink,S.enamel)
  b.box(x,4.118,6.81,.051,.614,.051,brown)
  b.label(x,3.45,6.732,2.542,.669,0,j?tile===9?board+25+(j<0?0:2):j<0?amSign+n:board+mark:board+mark)
  b.cyl(x,3.884,3.026,.023,.996,brown,S.rubber,5)
  b.cyl(x,3.392,3.026,.438,.247,c,S.enamel,12,.091)
  b.cyl(x,3.255,3.026,.359,.04,white,S.neon,12)
 }
}
function unit(b:Batch,f:Batch,i:number,l:number,s:number,r:RNG){
 const n=amBay(l,s,i),tile=tileAt(n),open=!!openShop(l,s,i),w=unitSpan,h=6.4
 const c=trim[tile],off=.81*Math.sign(i)*s
 if(open)inside(b,f,n,off,r)
 else{
  b.box(0,h/2,frontDepth/2+.501,w-.007,h,frontDepth-1.002,0x574440)
  vitrine(b,0,1.946,.984,w-.537,3.631,0,n)
  // Recessed plate glass, centre sliding doors and a third rail for the shutter.
  for(const j of ends){
   const x=j*1.19
   b.box(x,1.91,.107,.084,3.72,.105,0x8c8b79,S.railSteel)
   b.box(j*.035,1.718,.107,.039,3.26,.063,0x8c8b79,S.railSteel)
   b.box(j*3.998,1.935,.192,.112,3.741,.151,brass,S.bronze)
   b.box(j*2.871,.241,.45,3.481,.319,.826,c,S.enamel)
   f.box(j*.184,1.34,.008,.058,.619,.061,brass,S.bronze)
   f.box(j*.11,1.34,.079,.156,.071,.158,brass,S.bronze)
   f.box(j*2.771,1.218,.219,3.032,.051,.037,0xe0a84b,S.bronze)
  }
  b.box(0,3.281,.116,2.397,.092,.137,chrome,S.railSteel)
  b.tile(0,.035,.704,w-.411,1.466,ink,S.rubber)
 }
 for(const j of ends){
  b.box(j*(w*.5-.184),2.371,.507,.36,4.742,1.244,ivory,S.enamel)
  b.box(j*(w*.5-.19),1.857,-.121,.181,3.711,.073,c,S.enamel)
 }
 b.box(0,5.383,frontDepth*.5,w-.018,2.034,frontDepth,c,S.enamel)
 b.box(0,4.342,.074,w-.312,1.442,.892,ink)
 const width=w-(n%3?.563:.961)
 b.label(0,4.333,-.384,width,1.329,0,amSign+n)
 b.box(0,3.594,.124,w-.214,.155,1.039,brass,S.bronze)
 b.box(0,3.504,.174,w-.774,.032,.094,white,S.neon)
 if(n%4===3||open){
  b.box(4.538,3.703,-.967,.126,.842,1.761,c,S.enamel)
  for(const j of ends)b.label(4.539+.069*j,3.705,-.971,1.724,.764,Math.PI*.5*j,amSign+n)
  b.box(4.54,4.286,-1.521,.055,.684,.09,brass,S.bronze)
 }
 for(let j=0;j<4;j++)b.box(0,5.169+j*.155,-.051,w-.114,.075,.131,0x57342a,S.teak)
}
export function amberStores(b:Batch,f:Batch){
 const r=new RNG(197605)
 for(const l of levels)for(const s of ends)for(const i of faces){
  const x=shopU(i),y=amY(l),z=s*frontEdge,yaw=s===1?0:Math.PI
  b.place(x,y,z,yaw,()=>f.place(x,y,z,yaw,()=>unit(b,f,i,l,s,r)))
 }
}
