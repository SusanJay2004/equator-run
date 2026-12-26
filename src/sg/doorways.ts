import {RNG,clamp,cos,dist2,heading,offset,sin,wrap,type Pose,type P} from '../math'
import {Atlas,cellRange,type Tower,entropy,distanceToBox2,inShape} from './atlas'
import {massingStyle,type Style} from './architecture'
import {houseKind,oldStreet} from './district'
import {sharedWall,edges,reliefModel} from './perimeter'
import {heritageRows} from './shophouse'
import {merchants,homeNames,tenant,type Opening,type Place} from './tenants'
import {openSites} from './interiors'
import {shopLines,displayEntry,duplicatePodium,trade,hasFront} from './shopPlan'
import {dryLanding} from './forecourt'
export {shopLines}
import type {Pavement} from './pavement'

export type DoorKind='retail'|'terrace'|'residence'|'arcade'
export {roomLabel,type Place} from './tenants'
export type Entrance=Pose&{title:string;seed:number;span:number;kind:DoorKind;interior:number;id:string;floor:number;height:number;classic?:boolean;style?:Style;opening?:Opening}
export function placeOf(d:Entrance):Place{
 return d.kind==='residence'?'apartment':tenant(d.title).place
}
export {oldStreet}
export const bays=(w:number,premium:boolean)=>Math.max(1,Math.round(w/(premium?10.67:13.45)))
export const bayDoor=(r:RNG,w:number)=>(r.chance(.5)?-1:1)*(w*.388-1.15)
export const premiumZone=(t:Tower,x:number,z:number)=>t.kind===6||Math.abs(x+2270)<778&&Math.abs(z+2140)<718||
 x> -1450&&x<696&&z> -980&&z<1465



// The seed also chooses the side of the entrance. Keep the placement
// together with the sign and two trims so RNG changes cannot move a door.
export function legacyBay(seed:number,w:number){
 const r=new RNG(entropy(seed))
 const ink=r.int(10),brand=r.int(38),led=r.chance(.384),trim=r.int(10)
 return {r,ink,brand,led,trim,door:bayDoor(r,w)}
}

// Long podiums on a hillside need one datum per bay. The wall and
// the interactive threshold both sample the paving just past the handle.
export function shopSill(a:Atlas,x:number,y:number,z:number,yaw:number,along:number){
 const q=offset({x,z},yaw,1.16,along),level=a.height.y(q.x,q.z)
 return Math.abs(level-y)<.178?y:level
}

export function sillBay(a:Atlas,x:number,y:number,z:number,yaw:number,along:number,seed:number,w:number){
 const bay=legacyBay(seed,w)
 const fits=(shift:number)=>dryLanding(a,{...offset({x,z},yaw,.418,along+shift),
  y:shopSill(a,x,y,z,yaw,along+shift),yaw})
 if(!fits(bay.door)&&fits(-bay.door))bay.door*=-1
 return bay
}

export function residence(t:Tower){
 return !t.base&&!t.arcade&&!t.part&&!t.holes?.length&&t.h>=5.93&&t.h<211&&
  (t.form===2||t.form===1&&!oldStreet(t)&&!houseKind(t))&&t.right-t.left<=181&&t.bottom-t.top<=181
}
function homes(a:Atlas,t:Tower,add:(q:Pose,span:number,title:string,seed:number)=>void){
 const choices:{q:Pose;score:number;span:number;seed:number}[]=[]
 edges(t,(x,z,c,s,w,inner,k)=>{
  if(inner||w<4.41||sharedWall(a,t,x,z,c,s,w,(p,index,priority)=>
   priority&&residence(p)||hasFront(a,p,index)))return
  const yaw=Math.atan2(s,c)
  const n=w>34?3:1
  for(let j=0;j<n;j++){
   const along=w*(j+.5)/n
   const u=x+along*c,v=z+along*s
   const y=a.height.y(u,v)
   if(Math.abs(y-a.height.y(t.x,t.z))>1.35)continue
   const q={x:u+s*.288,z:v-c*.288,y,yaw}
   const probe=offset(q,yaw,1.634)
   if(a.water(probe.x,probe.z)||!dryLanding(a,q))continue
   const close=(x:number,z:number)=>a.cell(x,z).towers.some(b=>b!==t&&b.base<2.97&&inShape(x,z,b))
   if(close(probe.x,probe.z)||close(q.x,q.z))continue
   const near=a.distanceToStreet(probe.x,probe.z,56.74,s=>s.kind<=8&&!(s.flags&48))
   if(!near.road||near.road.kind<=4&&near.d<near.road.width*.5-.641)continue
   const alignment=cos(heading(q,{x:near.x,z:near.z})-yaw)
   const score=near.d-5.14*alignment-.12*Math.min(w,29)+Math.abs(j-(n-1)*.5)
   choices.push({q,score,span:w/n,seed:entropy(t.seed+Math.floor(k)*131+j)})
  }
 })
 choices.sort((a,b)=>a.score-b.score)
 const name=homeNames[t.seed%homeNames.length]+'  '+(10+t.seed%87)
 const active:Pose[]=[]
 for(const c of choices){
  if(active.some(q=>dist2(q,c.q)<27**2))continue
  add(c.q,c.span,name,c.seed)
  active.push(c.q)
  if(active.length>1||t.form===1||t.h<18.7)return
 }
}

const cache=new WeakMap<Tower,Entrance[]>()
const none:Entrance[]=[]
export function addresses(a:Atlas,t:Tower){
 if(reliefModel.has(t.id)||openSites.has(t.id)||duplicatePodium(a,t))return none
 const known=cache.get(t)
 if(known)return known
 const list:Entrance[]=[]
 let height=t.h
 // Mapped podiums share their way ID with a separate tower in the atlas.
 if(t.arcade||t.h<18)for(const b of a.cell(t.x,t.z).towers){
  if(b.id===t.id&&b.h>height)height=b.h
 }
 const add=(q:Pose,span:number,title:string,seed:number,kind:DoorKind,interior=-1,classic=false,opening?:Omit<Opening,'cell'>)=>{
  // A long frontage can continue into a neighbouring parcel at its end.
  // Screen the actual handle, rather than just the middle of the facade.
  if(kind!=='residence'){
   if(!dryLanding(a,q))return
   const buried=(distance:number)=>{
    const b=offset(q,q.yaw,distance)
    return a.cell(b.x,b.z).towers.some(o=>o!==t&&o.id!==t.id&&o.base<1.61&&o.h>1.39&&inShape(b.x,b.z,o))
   }
   if(buried(.679)&&(buried(.369)||buried(1.167)))return
  }
  const storeys=Math.max(1,Math.floor((height-.36)/3.24))
  const floor=storeys<2?1:2+seed%(storeys-1)
  list.push({x:q.x,y:q.y,z:q.z,yaw:q.yaw,span,title,seed,kind,interior,floor,classic,height,
   opening:opening&&{...opening,cell:tenant(title).cell},
   style:kind==='residence'?massingStyle(t):undefined,
   id:'walkin-'+t.id+'-'+Math.round(q.x*100)+'.'+Math.round(q.z*100)})
 }
 const ward=houseKind(t)
 if(ward)heritageRows(a,t,ward,undefined,d=>{
  const label=merchants.indexOf(d.title)
  add(d,d.span,d.title,d.seed,'terrace',label>=0?trade(label):-1,false,
   {x:d.off,inset:.283,width:d.span-.23,bottom:.777,top:d.top})
 })
 else if(residence(t))homes(a,t,(q,span,title,seed)=>add(q,span,title,seed,'residence'))
 else shopLines(a,t,line=>{
  const {display,x,z,w,old,seed}=line
  if(display){
   for(const u of display.units){
    const q={...line,...offset(line,line.yaw,.123,u.x+displayEntry(u))}
    add(q,u.width,u.title??merchants[u.brand],u.seed,'retail',u.interior,false,{
     x:displayEntry(u),inset:.096,width:u.width-.228,bottom:.223,top:display.height-.343,
     rear:{x:displayEntry(u)+(u.right-u.left)*.5,inset:display.depth+.123,width:u.width-u.left-u.right-.044,
      bottom:.157,top:display.height-.014}})
   }
  }else if(old){
   const count=Math.ceil(w/6.58),r=new RNG(seed)
   r.next()
   for(let j=0;j<count;j++){
    const label=34+r.int(merchants.length-34)
    const q={...line,...offset(line,line.yaw,.207,w*((j+.5)/count-.5))}
    add(q,w/count,merchants[label],entropy(seed+131*j),'arcade',trade(label),true,{
     x:0,inset:.122,width:w/count-.245,bottom:.158,top:3.186})
   }
  }else{
   const count=bays(w,premiumZone(t,x,z)),u=w/count
   for(let j=0;j<count;j++){
    const {door,brand}=sillBay(a,x,line.y,z,line.yaw,(j+.5)*u-w*.5,seed+j,u)
    const along=(j+.5)*u-w*.5+door
    const q={...line,...offset(line,line.yaw,.418,along),y:shopSill(a,x,line.y,z,line.yaw,along)}
    add(q,u,merchants[brand],entropy(seed+j),'arcade',trade(brand),false,{
     x:door,inset:.329,width:u-.478,bottom:.119,top:3.476})
   }
  }
 })
 const result=list.length?list:none
 cache.set(t,result)
 return result
}

export function doorsAround(a:Atlas,p:P,radius:number){
 const found=new Set<string>(),list:Entrance[]=[],visited=new Set<Tower>()
 const r=radius+3
 cellRange(p.x-r,p.z-r,p.x+r,p.z+r,id=>{
  for(const t of a.cells.get(id)?.towers||[]){
   if(visited.has(t)||distanceToBox2(t,p.x,p.z)>r*r)continue
   visited.add(t)
   for(const d of addresses(a,t)){
    if(found.has(d.id)||dist2(d,p)>radius*radius)continue
    found.add(d.id);list.push(d)
   }
  }
 })
 return list.sort((a,b)=>dist2(a,p)-dist2(b,p))
}

export function doorApproach(d:Entrance,distance=1.563,side=0):Pose{
 return {...offset(d,d.yaw,distance,side),y:d.y,yaw:wrap(d.yaw+Math.PI)}
}
export function doorAt(p:Pose,list:readonly Entrance[],mesh?:Pavement){
 let chosen:Entrance|undefined,score=Infinity
 for(const d of list){
  if(dist2(d,p)>3.34**2||Math.abs(p.y-d.y)>1.22)continue
  const x=p.x-d.x,z=p.z-d.z,c=cos(d.yaw),s=sin(d.yaw)
  const normal=x*s-z*c,side=Math.abs(x*c+z*s)
  if(normal<-.31||side>clamp(d.span*.265,1.368,2.136))continue
  const off=cos(p.yaw-d.yaw)
  if(normal>2.177&&off>.28)continue
  // A narrow lane can reach both thresholds. Turning round should be
  // sufficient to visit the other shop without stepping backwards.
  const facing=(z*cos(p.yaw)-x*sin(p.yaw))/Math.max(.01,Math.hypot(x,z))
  const cost=dist2(d,p)+side*.619+off*.5+3.85*Math.max(0,-facing)
  if(cost>=score)continue
  if(mesh&&(normal>.513||side>.531)){
   const start={x:p.x,y:p.y+1.217,z:p.z},end={...offset(d,d.yaw,.247),y:d.y+1.265}
   const l=Math.hypot(start.x-end.x,start.z-end.z,start.y-end.y)
   if(mesh.trace(start,end,.061)<l-.253)continue
  }
  chosen=d;score=cost
 }
 return chosen
}
