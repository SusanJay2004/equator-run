import {Batch,V} from '../geometry'
import {clamp,lerp,RNG,type Pose} from '../math'
import {Atlas,entropy,inShape,Tower} from './atlas'
import {F} from './fabric'
import {dryLanding} from './forecourt'
import {edges,sharedWall,reliefModel} from './perimeter'
import {displayCell} from './tenants'
import {backWall} from './boutique'
import {houseKind,oldStreet} from './district'
import {arterial} from './roadbed'
import {louvers} from './robinsonPlan'
import {scheme} from './spires'

// Retail in each actual footprint has to agree across the shell,
// pedestrian and detail tiles, even when built in a different thread.
export interface Front{
 x:number;z:number;y:number;yaw:number;span:number;depth:number
 height:number;soffit:number;seed:number;overhang:number;clearance:number
 units:Unit[];shared?:boolean
}
export interface Unit{
 x:number;width:number;left:number;right:number;clearance:number;seed:number;brand:number;interior:number;title?:string;reverse?:boolean
}
export const displaySide=(u:Unit)=>(u.seed%3?1:-1)*(u.reverse?-1:1)
export const displayEntry=(u:Unit)=>-u.width*.226*displaySide(u)
const cache=new WeakMap<Tower,Map<number,Front|null>>()

// Stable palette slots for the row generator. Keep these independent
// of the products on display so a new collection cannot move tenants.
const interiors=[
 14,10,13,5,2,3,22,15,10,0,1,6,13,3,14,11,
 15,10,16,3,11,2,18,14,16,22,1,13,17,15,12,1,
 10,5,6,19,0,6,4,7,12,19,14,20,4,7,18,22,
]
export const trade=(brand:number)=>interiors[brand]??12
const officeAddress=new Map([[47345028,'ROBINSON 77'],[47345029,'71 ROBINSON'],[172270428,'TAHIR BUILDING'],[172270415,'SIF BUILDING'],[47345018,'ROBINSON POINT']])
const banks=[0,1,2,3,4,5,6,8,10,11,12,13,14,17,18,19,21,22,23,24,25,26,27,29,30,31,32,34,36,40,42,46,47]
const precincts=[0,1,2,3,5,6,7,8,9,10,12,13,15,16,17,19,20,21,22,23,24,25,27,29,32,33,34,35,36,37,39,40,41,42,43,45,46,47]
const local=[3,4,6,7,9,11,15,16,20,25,27,28,29,31,33,34,35,36,37,38,39,41,43,44,45,46,47]
const flavours=[banks,precincts,local]
function market(x:number,z:number){
 if(x> -1477&&x<851&&z> -876&&z<1552)return 0
 if(x> -3921&&x<1991&&z> -3325&&z< -195)return 1
 if(x> -4668&&x< -2775&&z>2556&&z<4559)return 1
 if(x>2359&&x<7350&&z> -3526&&z< -682)return 2
 if(x> -4985&&x< -1451&&z> -1486&&z<1291)return 2
 return -1
}
const style=(t:Tower)=>market(t.x,t.z)
export function retailSite(t:Tower){
 if(t.base!==0||t.h<3.728||t.form!==3&&t.form!==6||t.arcade&&t.arcade!==1)return false
 if(t.h<6.18&&!t.arcade||t.part&&t.h<8.4||t.form===3&&style(t)===-1&&t.arcade!==1)return false
 if(t.right-t.left>245||t.bottom-t.top>245||t.holes?.length)return false
 return !houseKind(t)&&!scheme(t)
}
// At a convex corner two shop bays share one mitre. Intersect the two
// walls offset inwards by a metre, along the internal angle bisector.
// This works at a chamfered junction and at a square corner alike.
function setback(t:Tower,x:number,z:number,c:number,s:number,dir:number){
 const ring=t.points,n=ring.length
 for(let j=0;j<n;j+=2){
  if(Math.abs(ring[j]-x)>.014||Math.abs(ring[j+1]-z)>.014)continue
  for(const k of [(j+n-2)%n,(j+2)%n]){
   const u=ring[k]-x,v=ring[k+1]-z,d=Math.hypot(u,v)
   const inward=c*v-s*u
   if(inward<=.001)continue
   const along=(u*c+v*s)*dir
   return along<0?inward/(d-along):(d+along)/inward
  }
 }
 return 0
}
export function signSpace(clearance:number){
 return clamp(clearance-.183,.204,1.979)
}
function create(a:Atlas,t:Tower,x:number,z:number,c:number,s:number,span:number,offset:number):Front|null{
 const u=x+span*c*.5,v=z+span*s*.5
 const y=a.height.y(t.x,t.z)
 if(Math.abs(a.height.y(x,z)-y)>.361||Math.abs(a.height.y(x+span*c,z+span*s)-y)>.361)return null
 const px=u+s*2.928,pz=v-c*2.928
 for(const p of a.cell(px,pz).towers){
  if(t!==p&&p.base<3.42&&inShape(px,pz,p))return null
 }
 const road=a.distanceToStreet(u+s*8.2,v-c*8.2,34,arterial)
 const pass=a.distanceToStreet(u+s*2.714,v-c*2.714,9,p=>p.kind===6||p.kind===7)
 if(!pass.road&&!road.road)return null
 let clearance=8
 if(road.road){
  const space=a.distanceToStreet(u,v,27,arterial)
  if(space.road)clearance=space.d-space.road.width*.5
 }
 const seed=entropy(t.seed+Math.round(offset*44.96)),r=new RNG(seed)
 const theme=style(t),main=theme===0
 const width=main?9.991:theme===1?8.675:10.843
 const count=Math.min(14,Math.max(1,Math.round(span/width)))
 const unit=span/count,near=t.arcade===1
 const inside=(at:number,depth:number)=>inShape(x+c*at-s*depth,z+s*at+c*depth,t)
 // Pay particular attention to the mitres where adjacent recesses meet.
 // Only allow a rear panel when the entire bay fits inside the parcel.
 const f=setback(t,x,z,c,s,1),g=setback(t,x+c*span,z+s*span,c,s,-1)
 let depth=Math.min(unit*.211,r.range(1.651,2.149),unit*.281/Math.max(.01,f,g))
 let left,right
 const divisions=Math.ceil(span/1.283)
 for(;;){
  if(depth<.827)return null
  left=f*depth+.056
  right=g*depth+.056
  let safe=true
  for(let i=0;i<=divisions;i++){
   const q=i/divisions
   if(!inside(lerp(left,span-right,q),depth+.014)||
      !inside(lerp(left*.5,span-right*.5,q),depth*.5)){
    safe=false;break
   }
  }
  if(safe)break
  depth-=.361
 }
 const roadGap=(at:number)=>{
  const p=a.distanceToStreet(x+c*at,z+s*at,18,arterial)
  return p.road?p.d-p.road.width*.5:8
 }
 let startGap=roadGap(.098)
 const units:Unit[]=[],used=new Set<number>()
 const house=flavours[theme<0?2:theme]
 const title=span>=18.763?officeAddress.get(t.id):undefined
 const office=main&&t.form===3&&(!!title||span>38&&seed%4!==3)
 for(let i=0;i<count;i++){
  let brand=r.pick(house)
  const central=office&&i===Math.floor(count*.5)
  if(central)brand=seed%2?40:30
  else{
   const valid=(id:number)=>units[i-1]?.interior!==trade(id)&&!used.has(trade(id))&&!(trade(id)===12&&(office||seed%3===0))
   for(let k=0;k<12&&!valid(brand);k++)brand=r.pick(house)
   if(!valid(brand))brand=house.find(valid)??34
  }
  if(used.size>12)used.clear()
  used.add(trade(brand))
  const endGap=roadGap((i+1)*unit-.098)
  const space=Math.min(startGap,roadGap((i+.5)*unit),endGap)
  startGap=endGap
  const bay:Unit={x:(i+.5)*unit-span*.5,width:unit,clearance:space,left:i===0?left:0,right:i===count-1?right:0,seed:entropy(seed+i*7713),brand,interior:trade(brand),title:central?title:undefined}
  const fits=(along:number)=>dryLanding(a,{x:u+c*along+s*.123,z:v+s*along-c*.123,y,yaw:Math.atan2(s,c)})
  if(!fits(bay.x+displayEntry(bay))&&fits(bay.x-displayEntry(bay)))bay.reverse=true
  units.push(bay)
 }
 const height=near?Math.min(3.829,t.h-.876):3.771
 const soffit=t.id===louvers?5.003:near?t.h:5.669
 const overhang=signSpace(clearance)
 return {x:u,y,z:v,yaw:Math.atan2(s,c),span,depth,height,soffit,overhang,seed,clearance,units}
}
function layout(a:Atlas,t:Tower,x:number,z:number,c:number,s:number,w:number,inner:boolean,offset:number){
 if(inner||w<5.915||w>176||!retailSite(t)||duplicatePodium(a,t))return
 // Some mapped arcades split the ground floor from the shophouse
 // whose original doors and signs extend all the way to street level.
 if(t.arcade===1&&t.ceilingIndex!=null&&houseKind(a.towers[t.ceilingIndex]))return
 let byEdge=cache.get(t)
 if(!byEdge){byEdge=new Map();cache.set(t,byEdge)}
 if(!byEdge.has(offset))byEdge.set(offset,create(a,t,x,z,c,s,w,offset))
 return byEdge.get(offset)??undefined
}
export function arcadePlan(a:Atlas,t:Tower,x:number,z:number,c:number,s:number,w:number,inner:boolean,offset:number){
 const row=layout(a,t,x,z,c,s,w,inner,offset)
 if(row&&row.shared===undefined)row.shared=sharedWall(a,t,x,z,c,s,w,(p,k,priority,u,v,f,g,width)=>
  priority&&!!layout(a,p,u,v,f,g,width,false,k))
 return row
}
const bronze=0x5b4837,brass=0xc7a87d,wall=0x332d29
export function recess(b:Batch,g:Batch,p:Front,low:number){
 const {x,y,z,span,yaw,height:h,depth}=p
 b.place(x,y,z,yaw,()=>g.place(x,y,z,yaw,()=>{
  const below=low-y
  b.panel(0,(.187+below)*.5,.005,span,.187-below,0,0x45423c,F.stone)
  for(const {x:u,width:w,brand,title,left,right} of p.units){
   const k=displayCell(brand,title)
   const a=u-w*.5,d=u+w*.5,l=a+left,r=d-right
   // The rear image is not painted on the street wall. Window returns,
   // the floor, ceiling and the shop's own display occupy the near volume.
   const pale=k===12||k===10||k===14||k===13
   backWall(g,k,(l+r)*.5,(h+.145)*.5,depth,r-l-.044,h-.138,true,pale?0xebdbc1:0xf7ead9)
   const p=(x:number,z:number,y:number):V=>[x,y,z]
   b.quad(p(a,0,.174),p(l,depth,.174),p(r,depth,.174),p(d,0,.174),pale?0xa29478:0x70553b,F.tiles)
   b.quad(p(a,0,h),p(d,0,h),p(r,depth,h),p(l,depth,h),wall,F.wood)
   for(const sign of [-1,1]){
    const edge=u+sign*(w*.5-.024)
    const cut=sign<0?left:right
    const u1=edge-sign*cut,length=Math.hypot(cut,depth)
    const start=p(edge,0,.152),back=p(u1,depth,.152)
    const rear=p(u1,depth,h),lip=p(edge,0,h)
    b.quad(start,back,rear,lip,bronze,F.wood,[0,0,length,h],[-sign*depth/length,0,-cut/length])
    b.panel(edge-sign*.025,h*.5,.046,.093,h,0,brass,F.silver)
   }
  }
 }))
}
// OpenStreetMap building parts can contain a second copy of the podium.
// Compare the actual rings, not the bounding boxes shared by passage
// fragments. A nearly coincident edge may differ by one survey quantum.
const enclosed=new WeakMap<Tower,boolean>()
function coveredBy(t:Tower,p:Tower){
 const a=t.points,b=p.points
 for(let i=0,k=a.length-2;i<a.length;k=i,i+=2)for(const part of [0,.333,.667]){
  const x=lerp(a[k],a[i],part),z=lerp(a[k+1],a[i+1],part)
  if(inShape(x,z,p))continue
  let close=false
  for(let j=0,last=b.length-2;j<b.length;last=j,j+=2){
   const u=x-b[last],v=z-b[last+1],c=b[j]-b[last],s=b[j+1]-b[last+1]
   const f=clamp((c*u+s*v)/(c*c+s*s||1))
   if((u-c*f)**2+(v-s*f)**2<=.169**2){close=true;break}
  }
  if(!close)return false
 }
 return true
}
function area(t:Tower){
 const a=t.points
 let n=0
 for(let i=0,j=a.length-2;i<a.length;j=i,i+=2)n+=a[i]*a[j+1]-a[i+1]*a[j]
 return Math.abs(n)
}
export function duplicatePodium(a:Atlas,t:Tower){
 if(t.arcade!==1)return false
 const known=enclosed.get(t)
 if(known!==undefined)return known
 const value=a.cell(t.x,t.z).towers.some(p=>{
  if(p===t||p.id===t.id||p.arcade!==1||p.h!==t.h||p.holes?.length)return false
  if(p.right<t.right-.19||p.left>t.left+.19||p.bottom<t.bottom-.19||p.top>t.top+.19)return false
  const d=area(p)-area(t)
  return (d>.01||Math.abs(d)<=.01&&p.id<t.id)&&coveredBy(t,p)
 })
 enclosed.set(t,value)
 return value
}
// The renderer and entry test visit exactly the same edges, including
// chamfered corners and gaps left for walk-through public arcades.
type Row=Pose&{edge:number;w:number;seed:number;display?:Front;old:boolean}
function surveyRows(a:Atlas,t:Tower,visit:(r:Row)=>void){
 if(t.arcade&&t.arcade!==1||t.base||!t.arcade&&t.h<6.18)return
 const old=oldStreet(t)
 if(!old&&t.form!==3&&t.form!==6)return
 let count=0
 edges(t,(u,v,c,d,w,inside,k)=>{
  if(inside||w<(old?3.551:5.914))return
  const display=arcadePlan(a,t,u,v,c,d,w,inside,k)
  const seed=entropy(t.seed+Math.floor(k))
  if(display){
   if(display.shared)return
   visit({edge:k,x:display.x,y:display.y,z:display.z,yaw:display.yaw,w,seed,display,old})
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
  if(sharedWall(a,t,u,v,c,d,w,(p,k,priority,x0,z0,f,g,width)=>{
   if(arcadePlan(a,p,x0,z0,f,g,width,false,k))return true
   return priority&&!p.arcade&&p.h>=6.18&&p.form===t.form&&!houseKind(p)&&!reliefModel.has(p.id)
  },true))return
  visit({edge:k,x,y:a.height.y(x,z),z,yaw:Math.atan2(d,c),seed,w,old})
  count++
 })
}
const rowCache=new WeakMap<Tower,Row[]>()
const empty:Row[]=[]
function fronts(a:Atlas,t:Tower){
 const cached=rowCache.get(t)
 if(cached)return cached
 const rows:Row[]=[]
 surveyRows(a,t,r=>rows.push(r))
 const value=rows.length?rows:empty
 rowCache.set(t,value)
 return value
}
export function hasFront(a:Atlas,t:Tower,k:number){return fronts(a,t).some(r=>r.edge===k)}
export function shopLines(a:Atlas,t:Tower,visit:(r:Row)=>void){
 for(const r of fronts(a,t))visit(r)
}
