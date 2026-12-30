import {clamp,dist,mod,type P} from '../../src/math'
import {StreetIndex} from '../../src/sg/streetIndex'
import {roadLabel} from '../../src/sg/mapInk'
import {limits,xy,cellRange} from '../../src/sg/atlas'
import {within} from '../../src/sg/access'
import {baseArrival} from '../../src/sg/cape'
import {places,metres,coordinates,modeLabel,shelves,entryFrame,landing,type Waypoint} from '../../src/sg/places'
import {doorsAround,roomLabel,placeOf,type Entrance,type Place} from '../../src/sg/doorways'
import {clearLanding} from '../../src/sg/street/landing'
import {goldenShoe} from '../../src/sg/island'
import type {Driver} from './driver'

const favourites=['merlion','sands','gardens','sentosa','uss','nus','ntu','jewel','robinson','chinatown','flyer','helix','street']
const order=(w:Waypoint)=>favourites.includes(w.id)?favourites.indexOf(w.id):9000
const catalogue=[...places].sort((a,b)=>order(a)-order(b))
export const groups=[...new Set<string>(['全岛',...shelves,...places.map(p=>p.group)])]
const select=(p:Waypoint)=>({x:p.x,z:p.z,title:p.title,en:p.en,group:p.group,mode:modeLabel[p.mode]})
const distLabel=(p:P,q:P)=>metres(dist(p,q))

export function visit(g:Driver,t:Waypoint,aspect=16/9){
 const frame=entryFrame(t,aspect)
 if(!g.enter(landing(frame)))return false
 if(frame.tilt!==undefined)g.i.follow.tilt=frame.tilt
 g.changes++
 return true
}
export class JourneyMap{
 readonly streets:StreetIndex
 group=0
 query=''
 focus=false
 x=-588;z=-5090
 scale=1
 pick=0
 rows:Waypoint[]
 private collection:Waypoint[]
 private sections:string[]
 custom?:Waypoint
 constructor(readonly g:Driver,crew:Waypoint[]=[]){
  this.rows=this.collection=crew.length?[...crew,...catalogue]:catalogue
  this.sections=crew.length?['全岛','车队',...groups.slice(1)]:groups
  this.streets=new StreetIndex(g.nav)
  const selected=this.collection.findIndex(p=>p.id===g.nav.goal?.id)
  this.pick=Math.max(0,selected)
 }
 get dest(){return this.custom??this.rows[this.pick]}
 home(){
  this.x=-588;this.z=-5090;this.scale=1
 }
 move(x:number,z:number){
  this.x=clamp(x,limits.west,limits.east)
  this.z=clamp(z,limits.north,limits.south)
 }
 zoom(k:number,x=this.x,z=this.z){
  const s=clamp(this.scale*k,1,168)
  this.move(x+(this.x-x)*this.scale/s,z+(this.z-z)*this.scale/s)
  this.scale=s
 }
 center(p:P=this.g.i.p,zoom=32){
  this.move(p.x,p.z)
  this.scale=zoom
 }
 next(step:number){
  this.group=mod(this.group+step,this.sections.length)
  this.query=''
  this.custom=undefined
  this.rows=this.group?this.collection.filter(p=>p.group===this.sections[this.group]):this.collection
  this.pick=0
  if(this.scale>2&&this.dest)this.move(this.dest.x,this.dest.z)
 }
 filter(query:string){
  this.group=0;this.custom=undefined
  this.query=query.slice(0,68)
  const q=this.query.trim().toLowerCase()
  this.rows=this.collection.filter(p=>[p.title,p.en,p.id,p.group].some(s=>s.toLowerCase().includes(q)))
  this.rows.sort((a,b)=>Number(b.id===q)-Number(a.id===q))
  if(q.length>1){
   const nums=q.split(/[,，\s]+/g).map(Number)
   if(nums.length===2&&nums.every(Number.isFinite)){
    const p=xy(Math.max(...nums),Math.min(...nums))
    if(within(p))this.rows.unshift({...p,id:'coords',title:'指定坐标',en:coordinates(p),group:'选点',mode:this.g.i.atlas.water(p.x,p.z)?'boat':'foot',...baseArrival(p)})
   }
   if(this.rows[0]?.id!==q)this.rows.push(...this.streets.find(q))
  }
  this.pick=0
  if(this.dest&&this.scale>2)this.move(this.dest.x,this.dest.z)
 }
 highlight(index:number){
  if(!this.rows.length||!Number.isInteger(index))return
  this.pick=mod(index,this.rows.length)
  this.custom=undefined
  this.focus=false
  if(this.scale>1.32)this.move(this.dest.x,this.dest.z)
 }
 pin(x:number,z:number){
  if(!within({x,z}))return '请在新加坡附近选点'
  const {atlas}=this.g.i
  const st=atlas.distanceToStreet(x,z,clamp(580/this.scale,9,122),s=>s.kind<=4&&!(s.flags&32)&&!!s.name)
  const apron=baseArrival({x,z})
  const sea=!apron&&atlas.water(x,z)&&(!st.road||st.d>13)
  this.custom={x,z,title:apron?'岬湾空军基地':!sea&&st.road?.name||'自定位置',en:coordinates({x,z}),group:'选点',id:'pin',mode:sea?'boat':'car',onLane:!sea,...apron}
  this.focus=false
  return ''
 }
 get guiding(){
  const q=this.g.nav.goal,d=this.dest
  return !!q&&!!d&&dist(q,d)<.3&&q.id===d.id
 }
 route(){
  if(this.g.career.playing||this.g.shifts.run)return '当前路线由章节目标决定'
  if(!this.dest)return '先在地图上选一个目的地'
  const target=this.guiding?undefined:this.dest
  this.g.nav.set(target)
  this.g.notify(target?'导航至  '+target.title:'已结束导航')
  return ''
 }
 travel(aspect:number){
  const {g,dest}=this
  if(g.career.live||g.shifts.run)return '任务或追捕期间不能快速移动'
  if(!dest)return '先在地图上选一个目的地'
  if(!visit(g,dest,aspect)){
   const land=dest.onLane&&(dest.id==='pin'||dest.id.startsWith('road-'))&&!g.i.atlas.water(dest.x,dest.z)
   if(!land||!visit(g,{...dest,mode:'foot',onLane:false},aspect))return '这里没有安全落点，试试附近的街道'
  }
  g.nav.set()
  g.notify(dest.title)
  return ''
 }
 private labels:{x:number,z:number,name:string,major:boolean}[]=[]
 private circle={x:0,z:0,k:0}
 private avenues(){
  if(this.scale<4.2)return []
  if(this.scale===this.circle.k&&dist(this,this.circle)<3400/this.scale)return this.labels
  const atlas=this.g.i.atlas
  const range=47100/this.scale
  this.circle={x:this.x,z:this.z,k:this.scale}
  const visited=new Set<number>()
  const list=new Map<string,{x:number,z:number,name:string,major:boolean,d:number}>()
  const limit=this.scale<9?2:this.scale<36?3:5
  cellRange(this.x-range,this.z-range,this.x+range,this.z+range,id=>{
   for(const s of atlas.cells.get(id)?.streets||[]){
    if(s.kind>limit||!s.name||s.flags&32||visited.has(s.index))continue
    visited.add(s.index)
    const pts=s.points
    for(let j=2;j<pts.length;j+=2){
     const px=(pts[j]+pts[j-2])*.5,pz=(pts[j+1]+pts[j-1])*.5
     const sq=(px-this.x)**2+(pz-this.z)**2
     if(sq>range*range)continue
     const long=Math.hypot(pts[j]-pts[j-2],pts[j+1]-pts[j-1])
     const d=sq/(range*range)+s.kind*.069-clamp(long/range*2,0,.29)
     const old=list.get(s.name)
     if(!old||d<old.d)list.set(s.name,{x:px,z:pz,d,major:s.kind<3,name:roadLabel(s.name)})
    }
   }
  })
  this.labels=[...list.values()].sort((a,b)=>a.d-b.d).slice(0,120)
  return this.labels
 }
 panel(){
  const {rows,dest,g,pick,custom}=this
  const start=clamp(pick-3,0,Math.max(0,rows.length-8))
  return {pick:custom?-1:pick,start,count:rows.length,group:this.sections[this.group],query:this.query,focus:this.focus,
   x:this.x,z:this.z,scale:this.scale,guiding:this.guiding,
   rows:rows.slice(start,start+8).map(p=>({head:p.title,note:p.en,tag:distLabel(g.i.p,p)})),
   streets:this.avenues(),marks:rows.flatMap(p=>[p.x,p.z]),
   dest:dest&&{...select(dest),d:distLabel(g.i.p,dest),coords:coordinates(dest)}}
 }
}

export interface Store{kind:Place;doors:Entrance[];title:string;note:string;d:number}
export function nearby(g:Driver){
 const {atlas,p}=g.i
 const shops=new Map<Place,Store>()
 const kinds=Object.keys(roomLabel) as Place[]
 const add=(e:Entrance)=>{
  const kind=placeOf(e),d=dist(p,e)
  if(!shops.has(kind))shops.set(kind,{kind,doors:[],title:roomLabel[kind],note:e.title,d})
  const store=shops.get(kind)!
  if(store.doors.length<12&&!store.doors.some(t=>t.id===e.id))store.doors.push(e)
 }
 for(const d of doorsAround(atlas,p,274))add(d)
 if(shops.size<kinds.length)for(const d of doorsAround(atlas,p,932))add(d)
 if(shops.size<kinds.length)for(const d of doorsAround(atlas,goldenShoe,968))add(d)
 return [...shops.values()].sort((a,b)=>a.d-b.d)
}
export function walkIn(g:Driver,store:Store){
 if(g.career.live||g.shifts.run)return '任务或追捕期间不能快速移动'
 const {i}=g,p=i.p
 const previous={point:{x:p.x,z:p.z},yaw:p.yaw,y:p.y,mode:p.mode,model:p.model}
 for(const d of store.doors){
  if(!g.enter({point:d,y:d.y,yaw:d.yaw+Math.PI,mode:'foot'}))continue
  const pos=clearLanding(i,d)
  if(!pos)continue
  i.p.place(pos);i.follow.set(pos.yaw);i.sync(false)
  if(g.threshold()?.id!==d.id)continue
  g.key('E')
  if(g.room){g.changes++;g.nav.set();return ''}
 }
 g.enter(previous)
 return '这家店暂时无法进入'
}
