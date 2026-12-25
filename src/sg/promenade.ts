import * as T from 'three'
import {shopWindows} from './displayCase'
import {roofPlanting} from './robinson'
import {agency,louvers} from './robinsonPlan'
import {merchandise} from './merchandise'
import {arcadePlan,retailSite} from './shopPlan'
import {houseKind} from './district'
import {shopFronts} from './shophouse'
import {Batch,V,tone} from '../geometry'
import {P,TAU,cos,sin,RNG,dist2,clamp,lerp} from '../math'
import {Atlas,cellId,cellSide,entropy,unitHash,Tower,inShape} from './atlas'
import {Fabric,F} from './fabric'
import {Streams,Sector,Chunk} from './stream'
import {L} from './optics'
import {StreetLights} from './lights'
import {merchants,marques,Lettering} from './wordmarks'
import {edges,reliefModel,rims} from './buildings'
import {garden,spray} from './trees'
import {Roadbed,arterial} from './roadbed'
import {planter,bollard} from './fixtures'

const nightSteel=0x171c21,seal=0x252b2f,gun=0x49504e,silver=0x979996,white=0xe8e6da
const gilt=0xbda678
const tones=[0xffedc1,0xffbb78,0xff7257,0x93e7ff,0xffdaa3,0xffedd3,0xfff9ee,0xccfdfd,0xe7e7e3,0x64f8d1]
const shell=[0x171a1c,0x363332,0x3a3330,0x292d34,0x151d2a,0x61676b,0x292928,0x192a36,0x14181e]
class Plaza{
 b=new Batch()
 t=new Batch()
 panes=new Batch()
 leaves=new Batch()
 constructor(public a:Atlas,public room:Chunk,public words:Lettering,public lights:StreetLights){}
 storefront(tower:Tower,x:number,z:number,yaw:number,w:number,height:number,index:number,seed:number){
  const r=new RNG(entropy(seed)),id=tower.seed
  const {b,t,leaves,words}=this
  const primary=shell[id%shell.length],ink=r.pick(tones)
  const brand=r.int(38)
  const name=merchants[brand]
  const fn=()=>words.name(t,name,0,4.731,-.969,Math.min(w*.71,1.19+name.length*.466),.769,0,ink)
  const led=r.chance(.384)
  const spacer=height>=21?5.15:3.52
  b.box(0,4.783,-.253,w+.028,1.694,1.331,primary,F.fascia)
  b.box(0,5.619,-.68,w+.112,.157,.803,gun,F.steel)
  b.box(0,4.035,-.783,w+.041,.13,.74,0x222523,F.silver)
  if(led)b.panel(0,4.072,-1.173,w*.983,.049,0,ink,F.led)
  b.box(0,3.537,-.718,w,.096,1.912,tone(primary,.93),F.silver)
  b.panel(0,3.557,-1.68,w,.059,0,r.pick(tones),F.led)
  b.tile(.0,3.456,-1.128,w*.85,.108,0xffebc1,F.whitebar)
  const edge=w*.5-.137
  for(const side of [-1,1]){
   const u=edge*side
   b.box(u,1.749,-.32,.292,3.533,.513,primary,F.fascia)
   b.box(u,.327,-.322,.374,.68,.606,gun,F.stone)
   b.box(u,1.966,-.604,.062,2.514,.091,silver,F.silver)
   if(led)b.panel(u,2.331,-.659,.043,1.586,0,ink,F.led)
  }
  fn()
  const door=(r.chance(.5)?-1:1)*(w*.388-1.15)
  b.box(door,1.591,-.253,2.252,3.093,.157,seal,F.silver)
  for(const s of [-1,1]){
   b.box(door+s*.541,1.516,-.353,1.032,2.805,.044,0x284251,F.glass)
   b.box(door+s*.067,1.455,-.433,.044,.791,.061,gilt,F.brass)
  }
  b.box(door,.127,-.586,2.782,.166,.641,0x8c8c82,F.stone)
  if(r.chance(.42)&&w>7.12){
   const sign=door<0?1:-1
   const x=sign*edge
   b.box(x,4.43,-1.035,.169,2.037,1.783,nightSteel,F.silver)
   for(const k of [-1,1])words.billboard(t,r.int(8),x+k*.093,4.43,-1.035,1.666,1.961,k*1.571,false)
  }
  if(r.chance(.48)&&w>5.3){
   const q=door>.0?-1:1
   b.cyl(q*(edge-.673),.448,-.822,.308,.841,gun,F.silver,9,.426)
   const pos=b.pos([q*(edge-.673),.849,-.822])
   garden(leaves,...pos,r.range(.743,1.126),r)
  }
  const lightPos=b.pos([0,3.336,-1.385])
  this.lights.put(this.room,...lightPos,7.4,ink,.624)
 }
 arcade(tower:Tower,x:number,y:number,z:number,yaw:number,w:number,seed:number,recessed=false){
  const {b,t,words,leaves}=this
  const r=new RNG(seed),h=tower.h
  const frontage=tower.kind===6||Math.abs(x+2270)<778&&Math.abs(z+2140)<718
  const streetCentre=x> -1450&&x<696&&z> -980&&z<1465
  const tone1=tones[seed%tones.length]
  const shellColour=shell[(tower.seed>>3>>>0)%shell.length]
  const premium=frontage||streetCentre
  const ledge=(h>26&&w>13)
  const R=Math.min(w*.49,12.5)
  const left=w*.491
  const many=Math.max(1,Math.round(w/(premium?10.67:13.45)))
  const unit=w/many
  const vertical=ledge&&r.chance(.39)
  const wall=ledge&&r.chance(frontage?.813:streetCentre?.609:.232)
  b.place(x,y,z,yaw,()=>t.place(x,y,z,yaw,()=>{
   if(!recessed)for(let i=0;i<many;i++){
    const u=(i+.5)*unit-w*.5
    b.place(u,0,0,0,()=>t.place(u,0,0,0,()=>this.storefront(tower,x,z,yaw,unit,h,i,seed+i)))
   }
   if(h>14){
    const frame=r.pick([0x5b534c,0x70777c,0x636565,0x181c21,0x292e31])
    const soffit=r.chance(.5)?0x9a8976:gun
    const deck=seed%3===2?10.98:8.264
    const steel=r.pick([gilt,tone1,silver])
    const depth=r.range(1.239,2.314)
    b.box(0,deck,-depth*.37,w,.667,depth*1.12,shellColour,F.fascia)
    b.box(0,deck+.827,-depth*.881,w,1.076,.123,0x344750,F.darkGlass)
    b.box(0,deck+.317,-depth*.94,w,.078,.186,steel,F.silver)
    b.box(0,deck+1.423,-depth*.94,w,.084,.186,silver,F.steel)
    b.box(0,deck-.262,-depth*.923,w,.053,.151,tone1,F.led)
    // Alternating bronze and graphite fins wrap part of the retail podium.
    if((tower.seed%3===1||tower.seed%5===0)&&w>9.7){
     const n=Math.min(140,Math.ceil(w/.723))
     for(let j=0;j<n;j++){
      const p=(j+.5)*w/n-w*.5
      b.box(p,(5.715+deck)*.5,-.337,.175,deck-5.56,.886,frame,F.silver,.13)
     }
    }
    if(premium&&h>16&&r.chance(.737)){
     for(let j=0;j<w;j+=r.range(1.11,2.164)){
      const pos=b.pos([j-w*.5,deck+.802,-depth*.73])
      garden(leaves,...pos,r.range(.796,1.971),r,r.int(2)?4:11)
      const ivy=b.pos([j-w*.5,deck-.773,-depth*1.04])
      if(r.chance(.47))spray(leaves,ivy,yaw-1.571,r.range(1.116,2.441),1.913,.152,5,0xc1d2aa,false)
     }
    }
    if(ledge&&premium&&h>26&&(tower.seed%4===1||seed%5===0)){
     const title=marques[tower.seed%marques.length]
     const width=Math.min(18.12,w*.696)
     const level=wall&&h>42?33.74:13.015
     b.box(0,level,-.361,w*.975,3.731,1.192,shellColour,F.fascia)
     words.name(t,title,0,level,-1.071,width,2.226,0,tone1)
     b.panel(0,level-1.74,-1.073,w*.968,.081,0,tone1,F.led)
    }
   }
   if(wall){
    const scale=Math.min(w*.52,h*.319,17.5)
    const shift=(r.chance(.5)?-1:1)*(left-scale*.62)
    const v=12.355+scale*.5
    b.box(shift,v,-.72,scale+.456,scale+.595,1.986,nightSteel,F.silver)
    b.box(shift,v,-1.738,scale+.114,scale+.133,.122,0x636660,F.steel)
    words.billboard(t,seed%8,shift,v,-1.806,scale,scale)
    for(const k of [-1,1]){
     b.panel(shift+k*(scale*.5+.137),v,-1.766,.084,scale-.115,0,tone1,F.led)
     b.box(shift,v+k*scale*.546,-.629,scale+.156,.324,1.562,gun,F.silver)
    }
   }
   if(vertical&&h>32){
    const s=r.pick([-1,1]),length=Math.min(7.183,w*.277)
    const mid=17.696,ux=s*(left-.728)
    b.box(ux,mid,-2.014,.463,12.584,4.454,seal,F.silver)
    for(const k of [-1,1]){
     const X=ux+k*.244,Q=-2.014
     words.billboard(t,(seed>>>5)%8,X,mid+1.584,Q,4.209,8.37,k*1.571,false)
     words.name(t,marques[seed%16],X,mid-3.134,Q,3.666,.739,k*1.571,tone1)
     b.panel(X,mid-5.157,Q,3.932,.118,k*1.571,tone1,F.led)
    }
    b.panel(ux,mid,-4.255,.143,12.521,0,tone1,F.led)
   }
  }))
 }

 arcadeShop(x:number,y:number,z:number,yaw:number,w:number,seed:number,h:number){
  const {b,t,words}=this
  const r=new RNG(seed)
  const fascia=r.pick([0x254138,0x783226,0x4f413d,0x465052,0x936539,0x976055,0x30675d]),cream=0xffebcb
  const count=Math.ceil(w/6.58),u=w/count
  b.place(x,y,z,yaw,()=>t.place(x,y,z,yaw,()=>{
   for(let i=0;i<count;i++){
    const a=-w*.5+(i+.5)*u
    const L=a-u*.5
    b.box(L,1.59,-1.551,.342,3.291,.353,0xe3d3bc,F.stone)
    b.box(L,.461,-1.551,.508,.921,.504,fascia,F.slab)
    b.box(L,3.165,-1.551,.556,.263,.55,cream,F.stone)
    b.box(a,3.447,-1.161,u+.036,.474,2.05,fascia,F.wood)
    b.box(a,3.579,-2.199,u+.078,.349,.214,cream,F.stone)
    b.box(a,4.131,-.593,u-.106,.854,.237,fascia,F.wood)
    words.name(t,r.pick(merchants.slice(34)),a,4.157,-.731,Math.min(3.86,u*.864),.619,0,cream)
    b.tile(a,3.193,-1.669,u*.595,.053,cream,F.bulb)
    if(h>7.635){
     for(const s of [-1,1]){
      const v=a+u*.22*s
      b.box(v,5.954,-.103,u*.401,2.16,.091,fascia,F.grate)
      b.box(v,5.954,-.176,u*.27,2.311,.069,0x3c4a4b,F.glass)
      b.box(v,4.851,-.182,u*.414,.149,.487,cream,F.stone)
      b.box(v,7.126,-.164,u*.366,.106,.423,cream,F.stone)
      b.box(v,5.972,-.211,.062,2.235,.062,cream,F.wood)
      b.box(v,6.365,-.211,u*.272,.068,.071,cream,F.wood)
     }
    }
   }
  }))
 }
 shells(s:Sector){
  const a=this.a,id=cellId(s.x,s.z)
  for(const t of a.cells.get(id)?.towers||[]){
   if(reliefModel.has(t.id)||cellId(t.x,t.z)!==id)continue
   if(t.arcade===2&&(t.id===agency||t.id===louvers)){
    const y=a.height.y(t.x,t.z)
    edges(t,(x,z,c,s,w,inner)=>{
     if(!inner)roofPlanting(this,t,x+c*w*.5,z+s*w*.5,y,Math.atan2(s,c),w)
    })
    continue
   }
   const ward=houseKind(t)
   if(ward){shopFronts(this,t,ward);continue}
   if(t.arcade&&t.arcade!==1||t.base||!t.arcade&&t.h<6.18)continue
   const old=t.form===1
   if(old&&!((t.x< -461&&t.x> -1550&&t.z> -380&&t.z<951)||(t.x>33&&t.x<1715&&t.z< -943&&t.z> -3404)||(t.x>3940&&t.x<7100&&t.z< -1220&&t.z> -3390)))continue
   if(!old&&t.form!==3&&t.form!==6)continue
   let count=0
   edges(t,(u,v,c,d,w,inside,k)=>{
    if(inside||w<(old?3.551:5.914))return
    const retail=arcadePlan(a,t,u,v,c,d,w,inside,k)
    if(retail){
     shopWindows(this,retail)
     if(!t.arcade)this.arcade(t,retail.x,retail.y,retail.z,retail.yaw,w,entropy(t.seed+Math.floor(k)),true)
     count++
     return
    }
    if(t.arcade||count>(old?3:11))return
    const x=u+c*w*.5,z=v+d*w*.5,probeX=x+d*3.1,probeZ=z-c*3.1
    const behind=a.cell(probeX,probeZ).towers.some(o=>o!==t&&o.base<4.2&&inShape(probeX,probeZ,o))
    if(behind)return
    const road=a.distanceToStreet(x+d*11,z-c*11,39,arterial)
    const foot=a.distanceToStreet(x+d*4,z-c*4,9.4,s=>s.kind===6||s.kind===7)
    if(!road.road&&!foot.road)return
    const ang=Math.atan2(d,c),y=a.height.y(x,z)
    const seed=entropy(t.seed+Math.floor(k))
    count++
    if(old)this.arcadeShop(x,y,z,ang,w,seed,t.h)
    else this.arcade(t,x,y,z,ang,w,seed)
   })
  }
 }
}
export function shopping(stream:Streams,a:Atlas,f:Fabric,w:Lettering,l:StreetLights,plant:T.ShaderMaterial){
 stream.layer(cellSide,[89,146,232,328],(chunk,s)=>{
  const p=new Plaza(a,chunk,w,l)
  p.shells(s)
  chunk.static(p.b,f.standard,L.small)
  chunk.static(p.t,f.standard,L.glass,4)
  chunk.static(p.panes,f.laminate,L.glass,8,false,168)
  chunk.static(p.leaves,plant,L.garden,2)
 },1.1,'plaza')
 // Select by the centre of each display, not the centroid of its tower.
 // A long mall may span more than one display tile. Visiting only its
 // owning cell here would leave the nearest row empty on approach.
 stream.layer(cellSide*.5,[26,49,66,91],(chunk,s)=>{
  const b=new Batch(),leaves=new Batch()
  for(const t of a.cell(s.x,s.z).towers){
   if(reliefModel.has(t.id)||!retailSite(t))continue
   edges(t,(u,v,c,d,w,inside,k)=>{
    const p=arcadePlan(a,t,u,v,c,d,w,inside,k)
    if(!p)return
    for(const unit of p.units){
     const x=p.x+c*unit.x,z=p.z+d*unit.x
     if(x>=s.x&&z>=s.z&&x<s.x+s.side&&z<s.z+s.side)merchandise(b,leaves,p,unit)
    }
   })
  }
  chunk.static(b,f.standard,L.glass,1,false,63)
  chunk.static(leaves,plant,L.garden,2,false,63)
 },1.63,'display')
}
