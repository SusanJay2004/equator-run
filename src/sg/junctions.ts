import {cos,sin,hypot,type P} from '../math'
import {cellRange,type Street,containsXY} from './atlas'
import {arterial,motorway,type Roadbed} from './roadbed'
import {inSector,onLane,postStreet,signalized} from './avenues'
import {atPlatform} from './busLine'
import {underRoof} from './servicePads'
import type {Sector} from './stream'

type Site=P&{yaw:number;road:Street;y:number;kind:number;rank:number;owner:boolean}
export type Mast=P&{yaw:number;side:number;long:boolean}
export type Approach=Site&{poles:Mast[]}

// Choose the far and near side masts as a set. A separate, transverse
// crossing can be closer than the width of the approach. Never let its
// proximity discard all signals facing the oncoming traffic.
export function approaches(r:Roadbed,tile:Sector){
 const sites:Site[]=[],a=r.a
 const pad=35,left=tile.x-pad,top=tile.z-pad,right=tile.x+tile.side+pad,bottom=tile.z+tile.side+pad
 cellRange(left,top,right,bottom,id=>{
  const c=a.cells.get(id)
  if(!c)return
  for(const f of c.furniture){
   if(f.kind!==0&&f.kind!==1&&f.kind!==5||f.x<left||f.z<top||f.x>right||f.z>bottom)continue
   const p=postStreet(r,f.x,f.z,f.kind)
   if(!p||motorway(p.road)||f.kind===1&&p.road.kind>2)continue
   const owner=inSector(tile,f.x,f.z),kind=f.kind
   const rank=kind===5?3:kind===0?1:signalized(kind,p.road)?2:0
   sites.push({...p,owner,rank,kind})
   if(f.kind!==0||p.d>2.88)continue
   // As in Signals.get, a central junction can serve two *different*
   // carriageways. Require both proximity and the same road level.
   for(const road of a.cell(p.x,p.z).streets){
    if(road===p.road||!arterial(road)||motorway(road)||road.flags&64||!containsXY(road,p.x,p.z,1.87))continue
    const q=r.section(road,p.x,p.z)
    if(q.dist>1.87||Math.abs(q.height-p.y)>2.1||Math.abs(cos(q.yaw-p.yaw))>.859)continue
    sites.push({x:q.x,z:q.z,y:q.height,yaw:q.yaw,owner,rank,kind,road})
   }
  }
 })
 sites.sort((a,b)=>b.rank-a.rank||a.x-b.x||a.z-b.z||a.road.index-b.road.index)
 const placed:Mast[]=[],accepted:Approach[]=[]
 for(const site of sites){
  const {x,z,y,yaw:q,road,kind}=site
  if(accepted.some(p=>Math.abs(y-p.y)<2.1&&(p.x-x)**2+(p.z-z)**2<14.6**2&&
   Math.abs(cos(q-p.yaw))>.82&&Math.abs((x-p.x)*cos(q)+(z-p.z)*sin(q))<4.3))continue
  const one=!!(road.flags&8),poles:Mast[]=[]
  for(const sx of [-1,1]){
   const flip=!one&&sx===1,yaw=flip?q+Math.PI:q,side=flip?-1:sx
   const c=cos(yaw),s=sin(yaw),d=side*(road.width*.5+.629)
   const long=sx===-1&&road.kind<4&&!!site.rank
   for(const step of (kind===0?[-9.67,-13.77,-5.17,-1.22,5.93]:[-2.14,-3.13,2.37,-6.42,4.47])){
    const u=x+c*d+s*step,v=z+s*d-c*step
    if(underRoof(u,v,.11)||atPlatform(u,v,.323)||onLane(r,u,v,.312,road))continue
    if(placed.some(p=>hypot(p.x-u,p.z-v)<(Math.abs(cos(p.yaw-yaw))>.822?5.26:1.389)))continue
    const mast={x:u,z:v,yaw,side,long}
    placed.push(mast)
    poles.push(mast)
    break
   }
  }
  if(poles.length)accepted.push({...site,poles})
 }
 return accepted.filter(p=>p.owner)
}

// A slip lane parallel to our carriageway or a viaduct overhead must not
// claim the plate of the intersecting street.
export function plateAt(r:Roadbed,j:Approach,names:{has(name:string):boolean}){
 let best=24,name=''
 const {x,z,y,road,yaw}=j
 for(const s of r.a.cell(x,z).streets){
  if(s===road||s.name===road.name||!s.name||!names.has(s.name)||!arterial(s)||s.flags&64||
     !containsXY(s,x,z,23))continue
  const hit=r.section(s,x,z),align=Math.abs(cos(hit.yaw-yaw))
  if(hit.dist>=23||align>.893||Math.abs(hit.height-y)>2.08)continue
  const score=hit.dist+align*3.05+s.kind*.271
  if(score<best){best=score;name=s.name}
 }
 return name||(names.has(road.name)?road.name:'')
}
