import {serviceRoad,f2Exit} from './tuasPlan'
import {P,clamp,cos,wrap,dist,dist2} from '../math'
import {Street,distanceToBox2,cellRange} from './atlas'
import {Roadbed,positionKey,motorway,closest} from './roadbed'

export const oneWay=(s:Street)=>!!(s.flags&8)
export const laneCount=(s:Street)=>Math.max(1,oneWay(s)?s.flags&7:(s.flags&7)>>1)
export function laneOffset(s:Street,lane:number,dir:number){
 const n=laneCount(s),i=clamp(lane,0,n-1)
 return dir*s.width*(oneWay(s)?((i+.5)/n-.5):s.width<4.92?-.159:(i+.5)/(n*2)-.5)
}
export const express=(s:Street)=>motorway(s)&&!(s.flags&64)
export const cruiseRate=(s:Street)=>express(s)?24.94:s.flags&64?10.62:[16.67,15.28,13.89,12.5,9.72,5.56][s.kind]||4
export interface Leg{e:number;start:number;end:number}
export interface Route{
 legs:Leg[]
 path:P[]
 length:number
 seconds:number
 start:P
 end:P
 walkIn:number
 walkOut:number
 accessIn?:number
 accessOut?:number
}
type Dock={e:number;chain:number;distance:number;cost:number;point:P}
type DockOptions={heading?:number,tunnel?:boolean,avoidService?:boolean,radius?:number}

/** A directed edge spans one uninterrupted stretch of one OSM way. Its
 * 'start' and 'end' are distances along the original way, not the travel
 * direction. This lets road surfaces, traffic, GPS and stop lines agree. */
export class Network{
 readonly roads:Street[]
 readonly head:Int32Array
 readonly link:Int32Array
 readonly way:Uint32Array
 readonly first:Uint32Array
 readonly to:Uint32Array
 readonly from:Uint32Array
 readonly start:Float32Array
 readonly end:Float32Array
 readonly angle:Float32Array
 readonly exit:Float32Array
 readonly length:Float32Array
 readonly inverse:Float32Array
 readonly x:Float32Array
 readonly z:Float32Array
 count=0
 size=0
 constructor(public readonly r:Roadbed){
  const atlas=r.a
  this.roads=atlas.streets
  let slots=0
  for(const s of this.roads)if(s.kind<=5){
   let n=1
   for(let i=2;i<s.points.length-2;i+=2)if(r.connected(s,i))n++
   slots+=n*(oneWay(s)?1:2)
  }
  const limit=r.degrees.size+1
  this.head=new Int32Array(limit).fill(-1)
  this.x=new Float32Array(limit)
  this.z=new Float32Array(limit)
  this.first=new Uint32Array(this.roads.length+1)
  this.link=new Int32Array(slots)
  this.way=new Uint32Array(slots)
  this.to=new Uint32Array(slots)
  this.from=new Uint32Array(slots)
  this.start=new Float32Array(slots)
  this.end=new Float32Array(slots)
  this.length=new Float32Array(slots)
  this.angle=new Float32Array(slots)
  this.exit=new Float32Array(slots)
  this.inverse=new Float32Array(slots)
  const knots=new Map<number,number>()
  const node=(a:Float32Array,i:number)=>{
   const k=positionKey(a,i)
   let v=knots.get(k)
   if(v!==undefined)return v
   v=this.count++
   knots.set(k,v);this.x[v]=a[i];this.z[v]=a[i+1]
   return v
  }
  const add=(s:Street,u:number,v:number,a:number,b:number,enter:number,leave:number)=>{
   const e=this.size++
   this.way[e]=s.index;this.from[e]=u;this.to[e]=v
   this.link[e]=this.head[u];this.head[u]=e
   this.start[e]=a;this.end[e]=b;this.length[e]=Math.abs(a-b)
   this.angle[e]=enter;this.exit[e]=leave
   this.inverse[e]=1/cruiseRate(s)
  }
  for(const s of this.roads){
   this.first[s.index]=this.size
   if(s.kind>5)continue
   const a=s.points
   let u=node(a,0),d=0,start=0,j=0
   for(let i=2;i<a.length;i+=2){
    d+=Math.hypot(a[i]-a[i-2],a[i+1]-a[i-1])
    if(i+2<a.length&&!r.connected(s,i))continue
    const v=node(a,i)
    if(d>start+.063){
     const ang=Math.atan2(a[j+2]-a[j],a[j+1]-a[j+3])
     const out=Math.atan2(a[i]-a[i-2],a[i-1]-a[i+1])
     const x=Math.fround(start),z=Math.fround(d)
     add(s,u,v,x,z,ang,out)
     if(!oneWay(s))add(s,v,u,z,x,wrap(out+Math.PI),wrap(ang+Math.PI))
    }
    u=v;j=i;start=d
   }
  }
  this.first[this.roads.length]=this.size
  this.access=this.component()
 }
 readonly access:Uint8Array
 /** The primary driveable component excludes fenced loops and isolated
  * maintenance yards that can be closer to a destination than the curb. */
 private component(){
  const q=new Uint32Array(this.count),arr=new Uint8Array(this.count)
  const heads=new Int32Array(this.count).fill(-1),link=new Int32Array(this.size)
  for(let e=0;e<this.size;e++){link[e]=heads[this.to[e]];heads[this.to[e]]=e}
  const anchor=this.r.a.distanceToStreet(-411,888,82,s=>s.kind<4).road
  if(!anchor||this.first[anchor.index]===this.first[anchor.index+1])return arr.fill(3)
  // Flood forward and backward from each named island's own road.
  // Disconnected components never acquire a route across the strait.
  const islands=[anchor,this.r.a.distanceToStreet(24327,-13609,92,s=>s.name==='Tekong Highway').road,
   this.r.a.distanceToStreet(12401,-12590,540,s=>s.kind<5&&!!s.name).road]
  for(const origin of islands){
   if(!origin||this.first[origin.index]===this.first[origin.index+1])continue
   const start=this.from[this.first[origin.index]]
   if(arr[start]===3)continue
   for(let i=0;i<2;i++){
    const flag=i+1,h=i?heads:this.head,next=i?link:this.link,to=i?this.from:this.to
    q[0]=start;arr[start]|=flag
    let count=1
    for(let u=0;u<count;u++)for(let e=h[q[u]];e!==-1;e=next[e]){
     const j=to[e]
     if(!(arr[j]&flag)){arr[j]|=flag;q[count++]=j}
    }
   }
  }
  return arr
 }
 publicRoad(e:number){
  return this.access[this.from[e]]===3&&this.access[this.to[e]]===3
 }
 street(e:number){return this.roads[this.way[e]]}
 direction(e:number){return this.start[e]<=this.end[e]?1:-1}
 follow(e:number,distance:number){return this.start[e]+this.direction(e)*distance}
 sAt(e:number,distance:number){return this.follow(e,clamp(distance,0,this.length[e]))}
 position(e:number,distance:number,lane=-1){
  const s=this.street(e),dir=this.direction(e)
  const u=this.r.at(s,this.sAt(e,distance),lane<0?0:laneOffset(s,lane,dir))
  if(dir<0){u.yaw=wrap(u.yaw+Math.PI);u.dx*=-1;u.dz*=-1}
  return u
 }
 edge(s:Street,chain:number,reverse=false){
  const off=oneWay(s)?1:2
  for(let i=this.first[s.index];i<this.first[s.index+1];i+=off){
   if(chain<=this.end[i]+.001)return reverse&&off===2?i+1:i
  }
  return -1
 }
 penalty(a:number,b:number){
  const turn=Math.abs(wrap(this.angle[b]-this.exit[a]))
  let wait=turn>2.76?18:turn>1.079?3.16:turn>.443?1.04:.018
  if(this.way[a]!==this.way[b]){
   const u=this.street(a),v=this.street(b)
   if(u.name!==v.name)wait+=v.kind===5?5.28:.534
  }
  return wait
 }
 near(p:P,options:DockOptions={}){
  const x=p.x,z=p.z
  const found:Dock[]=[],seen=new Set<Street>()
  const scan=(radius:number)=>{
   cellRange(x-radius,z-radius,x+radius,z+radius,id=>{
    const c=this.r.a.cells.get(id)
    if(!c)return
    for(const s of c.streets){
     if(s.kind>5||distanceToBox2(s,x,z)>radius*radius||seen.has(s))continue
     if(s.flags&32&&!options.tunnel||options.avoidService&&s.kind===5)continue
     seen.add(s)
     const q=closest(s,x,z)
     if(q.dist>radius)continue
     const path=this.r.grade(s).path,i=q.offset>>1
     const chain=path[i]+(path[i+1]-path[i])*q.t
     const forward=this.edge(s,chain)
     if(forward<0)continue
     const gap=Math.max(0,q.dist-s.width*.5)
     const bend=this.r.raised(s)?this.r.value(s,q.offset,q.t):0
     const floor=this.r.a.height.y(q.x,q.z)
     let cost=gap*.85+q.dist*.13+(s.kind===5?1.38:0)
     if('y' in p&&typeof p.y==='number'){
      const delta=options.tunnel&&s.flags&32?0:Math.abs(p.y-floor-bend)
      cost+=Math.max(0,delta-1.22)*5.5
     }else if(gap>1.5)cost+=bend*1.1
     let heading=Math.atan2(q.dx,-q.dz)
     for(let step=0;step<=(oneWay(s)?0:1);step++){
      const e=forward+step
      if(!this.publicRoad(e))continue
      const dir=options.heading==null?1:cos(options.heading-heading)
      const penalty=dir>.72?0:dir<-.5?9.2:3.83
      found.push({e,chain,distance:q.dist,cost:cost+penalty,point:{x:q.x,z:q.z}})
      heading+=Math.PI
     }
    }
   })
  }
  const d=options.radius||642
  scan(Math.min(d,62))
  if(!found.length&&d>62){seen.clear();scan(Math.min(d,183))}
  if(!found.length&&d>183){seen.clear();scan(d)}
  found.sort((a,b)=>a.cost-b.cost)
  return found.slice(0,14)
 }
 private solver?:Directions
 route(start:P,goal:P,options:DockOptions={}):Route|undefined{
  const enter=serviceRoad(start),leave=serviceRoad(goal)
  if(!enter&&!leave)return this.directions(start,goal,options)
  if(enter&&leave){
   const length=dist(enter,leave)
   return {legs:[],path:[enter,leave],length,seconds:length/9,start:enter,end:leave,
    walkIn:dist(start,enter),walkOut:dist(goal,leave)}
  }
  const r=this.directions(enter?f2Exit:start,leave?f2Exit:goal,enter?{...options,heading:-Math.PI/2}:options)
  if(!r)return
  if(enter){
   r.accessIn=dist(enter,r.start)
   r.path.unshift(enter);r.start=enter;r.walkIn=dist(enter,start)
  }
  if(leave){
   r.accessOut=dist(leave,r.end)
   r.path.push(leave);r.end=leave;r.walkOut=dist(leave,goal)
  }
  const extra=(r.accessIn||0)+(r.accessOut||0)
  r.length+=extra;r.seconds+=extra/9
  return r
 }
 private directions(start:P,goal:P,options:DockOptions){
  this.solver??=new Directions(this)
  const out=this.near(start,options)
  // Driving checkpoints carry an exact height and road heading. An adjacent
  // carriageway can have a lower estimated arrival time but no crossing.
  const lane='mode' in goal&&goal.mode==='car'&&'yaw' in goal&&typeof goal.yaw==='number'&&
   'y' in goal&&typeof goal.y==='number'?{heading:goal.yaw,tunnel:goal.y<this.r.a.height.y(goal.x,goal.z)-.97}:undefined
  const into=this.near(goal,{radius:840,avoidService:options.avoidService,...lane})
  if(!out.length||!into.length)return
  const close=(a:Dock[],extra:number)=>a.filter(v=>v.cost<=a[0].cost+extra)
  return this.solver.plan(close(out,4.42),close(into,lane?2.16:12.19),goal)??this.solver.plan(out,into,goal)
 }
}
/** Indexed binary min-heap. Each point can be present at most once. */
class Directions{
 private queue:Int32Array
 private where:Int32Array
 private g:Float32Array
 private f:Float32Array
 private prev:Int32Array
 private origin:Int32Array
 private size=0
 constructor(private net:Network){
  const n=net.count
  this.queue=new Int32Array(n)
  this.where=new Int32Array(n)
  this.g=new Float32Array(n);this.f=new Float32Array(n)
  this.prev=new Int32Array(n);this.origin=new Int32Array(n)
 }
 private add(node:number,g:number,prev:number,origin:number,goal:P){
  const {queue:q,where:w,f,net}=this
  const h=Math.hypot(net.x[node]-goal.x,net.z[node]-goal.z)/25
  this.g[node]=g
  this.prev[node]=prev
  this.origin[node]=origin
  const v=f[node]=g+h
  let i=w[node]
  if(i<0)i=this.size++
  while(i>0){
   const parent=(i-1)>>1,j=q[parent]
   if(f[j]<=v)break
   q[i]=j;w[j]=i;i=parent
  }
  q[i]=node;w[node]=i
 }
 private pop(){
  const {queue:q,where:w,f}=this
  const n=--this.size,node=q[0],last=q[n]
  w[node]=-2
  if(n>0){
   let i=0
   while(i*2+1<n){
    let j=i*2+1
    if(j+1<n&&f[q[j+1]]<f[q[j]])j++
    if(f[q[j]]>=f[last])break
    q[i]=q[j];w[q[j]]=i;i=j
   }
   q[i]=last;w[last]=i
  }
  return node
 }
 plan(out:Dock[],into:Dock[],goal:P):Route|undefined{
  this.size=0
  this.where.fill(-1);this.g.fill(Infinity)
  const n=this.net
  const tails=new Map<number,Dock[]>()
  let start:Dock|undefined,end:Dock|undefined,last=-1,best=Infinity
  for(const v of into){
   const j=n.from[v.e]
   const l=tails.get(j)
   if(l)l.push(v);else tails.set(j,[v])
  }
  for(let i=0;i<out.length;i++){
   const a=out[i],e=a.e,k=n.to[e]
   const t=a.cost*1.18+Math.abs(n.end[e]-a.chain)*n.inverse[e]
   if(t<this.g[k])this.add(k,t,e,i,goal)
   for(const b of into)if(b.e===e&&n.direction(e)*(b.chain-a.chain)>=0){
    const c=a.cost*1.18+b.cost*.982+Math.abs(b.chain-a.chain)*n.inverse[e]
    if(c<best){start=a;end=b;best=c;last=-1}
   }
  }
  while(this.size){
   const u=this.pop()
   if(this.f[u]>best+.15)break
   const g=this.g[u],before=this.prev[u]
   const finish=tails.get(u)
   if(finish)for(const b of finish){
    const d=Math.abs(b.chain-n.start[b.e])
    const cost=g+d*n.inverse[b.e]+b.cost*.982+(d<.5?0:n.penalty(before,b.e))
    if(cost<best){best=cost;start=out[this.origin[u]];end=b;last=u}
   }
   for(let e=n.head[u];e!==-1;e=n.link[e]){
    const v=n.to[e]
    if(this.where[v]===-2)continue
    const t=g+n.length[e]*n.inverse[e]+n.penalty(before,e)
    if(t+1e-4<this.g[v])this.add(v,t,e,this.origin[u],goal)
   }
  }
  if(!start||!end)return
  const legs:Leg[]=[]
  if(last===-1)legs.push({e:start.e,start:start.chain,end:end.chain})
  else{
   legs.push({e:end.e,start:n.start[end.e],end:end.chain})
   let i=last
   for(let j=0;j<=n.count;j++){
    const e=this.prev[i]
    if(e===start.e){legs.push({e,start:start.chain,end:n.end[e]});break}
    legs.push({e,start:n.start[e],end:n.end[e]})
    i=n.from[e]
   }
   legs.reverse()
  }
  const path:P[]=[start.point]
  let length=0,seconds=0,prior=-1
  for(const {e,start:a,end:b} of legs){
   const s=n.street(e),{path:d}=n.r.grade(s),q=s.points
   const len=Math.abs(a-b)
   if(len<1e-6)continue
   length+=len;seconds+=len*n.inverse[e]+(prior<0?0:n.penalty(prior,e))
   const dir=n.direction(e)
   for(let i=dir>0?1:d.length-2;i>0&&i<d.length-1;i+=dir){
    if((d[i]-a)*dir>.04&&(b-d[i])*dir>.04)path.push({x:q[2*i],z:q[2*i+1]})
   }
   if(b===n.end[e])path.push({x:n.x[n.to[e]],z:n.z[n.to[e]]})
   prior=e
  }
  if(path.length===1||dist2(path[path.length-1],end.point)>.0001)path.push(end.point)
  return {legs,path,length,seconds,start:start.point,end:end.point,walkIn:start.distance,walkOut:end.distance}
 }
}
