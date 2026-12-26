import {Network,laneCount,cruiseRate} from './network'
import {Street,cellRange,unitHash,entropy,distanceToBox2} from './atlas'
import {P,Pose,abs,dist2,min,smooth,wrap} from '../math'

interface Series{e:number;x:number;z:number;radius:number;offset:number;phase:number;spacing:number;lane:number;rate:number;tail:number;id:number}
export type Fleck=(pose:Pose,amount:number,code:number)=>void
/** The distant visual layer has no collisions or mission vehicles.
 * Join compatible directed edges first. A car crossing a map tile, slip
 * road node or survey boundary retains its phase and colour. */
export class ThroughRoads{
 private group:Uint32Array
 private offset:Float32Array
 private totals=new Map<number,number>()
 private ranges:Series[]=[]
 private centre:P={x:Infinity,z:Infinity}
 private quality=-1
 constructor(readonly n:Network){
  const parent=new Int32Array(n.size).fill(-1),next=new Int32Array(n.size).fill(-1)
  const rank=new Float32Array(n.size)
  const ok=(e:number)=>{
   const s=n.street(e)
   return s.kind<=3&&!(s.flags&32)&&s.width>3.07&&n.publicRoad(e)
  }
  for(let i=0;i<n.size;i++){
   if(!ok(i))continue
   const a=n.street(i)
   let ix=-1,best=.221
   for(let e=n.head[n.to[i]];e!==-1;e=n.link[e]){
    if(!ok(e)||i===e)continue
    const d=abs(wrap(n.angle[e]-n.exit[i]))
    if(d>1.093)continue
    const b=n.street(e),same=a.name&&a.name===b.name
    const weight=(a===b?3.3:same?2.76:1.417)-d-abs(a.kind-b.kind)*.33-abs(laneCount(a)-laneCount(b))*.087
    if(weight<=best||weight<=rank[e])continue
    best=weight;ix=e
   }
   if(ix===-1)continue
   if(parent[ix]!==-1)next[parent[ix]]=-1
   next[i]=ix;parent[ix]=i;rank[ix]=best
  }
  this.group=new Uint32Array(n.size)
  this.offset=new Float32Array(n.size)
  for(const roots of [true,false])for(let j=0;j<n.size;j++){
   if(this.group[j]||roots&&parent[j]!==-1||!ok(j))continue
   const g=j+1
   let length=0
   for(let e=j;e!==-1&&!this.group[e];e=next[e]){
    this.offset[e]=length;this.group[e]=g
    length+=n.length[e]
   }
   this.totals.set(g,length)
  }
 }
 private collect(p:P,q:number,r:number){
  const n=this.n
  this.centre={x:p.x,z:p.z};this.quality=q
  this.ranges.length=0
  const seen=new Set<Street>()
  cellRange(p.x-r,p.z-r,p.x+r,p.z+r,id=>{
   const streets=n.r.a.cells.get(id)?.streets
   if(!streets)return
   for(const s of streets){
    if(s.kind>3||s.flags&32||seen.has(s)||distanceToBox2(s,p.x,p.z)>r*r)continue
    seen.add(s)
    for(let e=n.first[s.index];e<n.first[s.index+1];e++){
     const group=this.group[e]
     if(!group)continue
     const j=n.from[e],length=this.totals.get(group)!,offset=this.offset[e]
     if(length<51||(p.x-n.x[j])**2+(p.z-n.z[j])**2>(r+n.length[e])**2)continue
     const head=n.street(group-1),lanes=laneCount(s)
     // All points of a path of length D lie in the ellipse with its
     // endpoints as foci. Its enclosing circle has radius D / 2.
     const x=(n.x[j]+n.x[n.to[e]])*.5,z=(n.z[j]+n.z[n.to[e]])*.5
     const radius=n.length[e]*.5+s.width*.5+4.82
     for(let lane=0;lane<lanes;lane++){
      const id=entropy(group*7+lane),random=unitHash(id+37)
      const spacing=[51,68,85,93][head.kind]*(.867+.36*random)
      const rate=cruiseRate(head)*(.759+.229*random+.042*lane)
      this.ranges.push({e,x,z,radius,lane,offset,spacing,rate,id,phase:unitHash(id+81)*spacing,tail:length})
     }
    }
   }
  })
 }
 emit(p:P,t:number,q:number,draw:Fleck,visible?:(x:number,z:number,r:number)=>boolean,density=1){
  const low=[181,226,289,363][q],high=[457,718,986,1360][q]
  if(q!==this.quality||dist2(p,this.centre)>68**2)this.collect(p,q,high+76)
  const n=this.n
  let count=0,skip=false
  for(const row of this.ranges){
   if(visible){
    if(row.lane===0)skip=!visible(row.x,row.z,row.radius)
    if(skip)continue
   }
   const {e,offset,rate,spacing,phase,lane,tail,id}=row
   const scroll=t*rate+phase
   const end=n.length[e]+offset
   const first=Math.ceil((offset-scroll)/spacing)
   for(let k=first;k*spacing+scroll<end;k++){
    const d=k*spacing+scroll
    if(d<2.4||d>tail-2.4)continue
    // Thin by a stable vehicle ID, not by frame or streamed sector.
    const code=entropy((id+k*23571)|0)
    if(density<1&&unitHash(code+79229)>=density)continue
    const pose=n.position(e,d-offset,lane)
    const dx=pose.x-p.x,dz=pose.z-p.z,d2=dx*dx+dz*dz
    if(d2<low*low||d2>high*high)continue
    const near=Math.sqrt(d2)
    const size=smooth(low,low+42,near)*(1-smooth(high*.835,high,near))*smooth(2.4,10.4,min(d,tail-d))
    if(size<.09)continue
    draw(pose,size,code)
    count++
   }
  }
  return count
 }
}
