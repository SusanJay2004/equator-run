import {abs,at,clamp,dist,dist2,floor,heading,lerp,max,min,mix,P,Pose,round} from './math'
import {berth,deckWidth,decks,flights,floorUnder,gang,gangHeight,Ladder,landing,position,shipPoint,stairHeight,underStairs} from './liner'

export type Step=P&{y:number}
export const storey=(p:Step)=>p.y<decks[0]+3?0:p.y<decks[1]+3?1:2
export function onFlight(p:Step){
 const u=p.x-berth.x,v=p.z-berth.z
 return flights.find(a=>underStairs(u,v,a)&&p.y>=decks[a.level]-.065)
}
export function chartY(x:number,z:number,k:number){
 const u=x-berth.x,v=z-berth.z
 if(z<gang.end+.19)return gangHeight(z)
 for(const s of flights)if((k===s.level||k===s.level+1)&&underStairs(u,v,s))
  return stairHeight(s,(u*s.sign-s.from)/(s.to-s.from))
 return decks[k]
}
const A=205,B=92,L=A*B,N=3*L
function id(u:number,v:number,k:number){return L*k+(v+66)*A+u+96}
function node(i:number):Step{
 const k=floor(i/L),u=i%A-96,v=floor(i%L/A)-66
 const p=shipPoint(u,v)
 return {...p,y:k===0&&v< -21?gangHeight(p.z):decks[k]}
}
type Link={to:number,weight:number,flight:Ladder,up:boolean}
const edges=new Map<number,Link[]>()
for(const flight of flights){
 const {sign,from,to,z,level}=flight
 const lo=id(sign*floor(from-1),round(z),level)
 const hi=id(sign*Math.ceil(to+1),round(z),level+1)
 for(const [a,b,up] of [[lo,hi,true],[hi,lo,false]] as const){
  if(!edges.has(a))edges.set(a,[])
  edges.get(a)!.push({to:b,up,flight,weight:round((dist(node(a),node(b))+2.6)*10)})
 }
}
const dirs=[1,-1,A,-A,A-1,A+1,-A+1,-A-1]
let valid:Uint8Array|undefined
function field(){
 if(valid)return valid
 valid=new Uint8Array(N)
 for(let k=0;k<3;k++)for(let u=-94;u<=104;u++){
  const beam=deckWidth(u,k)
  for(let v=-21;v<=21;v++)if(abs(v)<beam&&floorUnder(u,v,decks[k],.534)===decks[k])valid[id(u,v,k)]=1
 }
 for(let v=-64;v<=-22;v++)for(let u=-4;u<=4;u++)valid[id(u,v,0)]=1
 return valid
}
const gangStart=shipPoint(0,-64)
function nearest(q:Step){
 const u=q.x-berth.x,v=q.z-berth.z,mask=field(),k=storey(q)
 let ix=-1,best=Infinity
 const x=round(u),z=round(v)
 for(let a=x-3;a<=x+3;a++)for(let b=z-3;b<=z+3;b++){
  const i=id(a,b,k)
  if(!mask[i])continue
  const d=(a-u)**2+(b-v)**2
  if(d<best){ix=i;best=d}
 }
 return ix
}
function ramp(s:Ladder,inside:boolean){
 return position((inside?s.to+.613:s.from-.641)*s.sign,s.z,s.level+Number(inside))
}
export function spanFree(a:Step,b:Step,r=.473){
 const k=storey(a)
 if(storey(b)!==k)return false
 const n=Math.ceil(dist(a,b)/.326)
 for(let i=1;i<n;i++){
  const u=lerp(a.x,b.x,i/n)-berth.x,v=lerp(a.z,b.z,i/n)-berth.z
  if(v< -21.37){
   if(v< -64||abs(u)>gang.w*.5-r)return false
   continue
  }
  const y=floorUnder(u,v,decks[k],r)
  if(y!==decks[k])return false
 }
 return true
}
// Distance-to-destination, not a fresh search for every rendered frame.
// A reverse shortest-path tree is reused even if a player changes direction.
export class DeckRoute{
 private target?:Step
 private next=new Int32Array(N)
 private cost=new Int32Array(N)
 // Integer decimetre edges max out below 256. With that upper bound a
 // sliding sequence of buckets visits each cell in cost order exactly once.
 private first=new Int32Array(256)
 private prev=new Int32Array(N)
 private rest=new Int32Array(N)
 private plan(dest:Step){
  this.target={...dest}
  const mask=field(),cost=this.cost,goal=nearest(dest),next=this.next
  const bucket=this.first,prev=this.prev,rest=this.rest
  cost.fill(1000000);next.fill(-1)
  if(goal<0)return
  bucket.fill(0);cost[goal]=0;prev[goal]=rest[goal]=0
  bucket[0]=goal
  let count=1,current=0
  const edge=(i:number,j:number,w:number)=>{
   const old=cost[j],value=current+w
   if(old<=value)return
   if(old!==1000000){
    if(prev[j])rest[prev[j]]=rest[j]
    else bucket[old&255]=rest[j]
    if(rest[j])prev[rest[j]]=prev[j]
   }else count++
   cost[j]=value;next[j]=i
   const k=value&255,a=bucket[k]
   prev[j]=0;rest[j]=a
   if(a)prev[a]=j
   bucket[k]=j
  }
  while(count>0){
   while(!bucket[current&255])current++
   const i=bucket[current&255],a=rest[i]
   bucket[current&255]=a
   if(a)prev[a]=0
   count--
   for(let k=0;k<8;k++){
    const j=i+dirs[k]
    if(!mask[j])continue
    if(k>=4){
     const shift=k<6?A:-A
     if(!mask[i+shift]||!mask[j-shift])continue
    }
    edge(i,j,k<4?10:14)
   }
   const flights=edges.get(i)
   if(flights)for(const l of flights)edge(i,l.to,l.weight)
  }
 }
 route(start:Step,dest:Step):Step[]{
  const s={x:start.x,z:start.z,y:start.y},d={x:dest.x,z:dest.z,y:dest.y}
  const nodes:Step[]=[s]
  // The last seven metres ashore pass between the centre bollards.
  const end=dest.z<gangStart.z?{...gangStart,y:.14}:d
  if(!this.target||dist2(this.target,end)>.003||abs(this.target.y-end.y)>.075)this.plan(end)
  if(start.z<gangStart.z)nodes.push({...gangStart,y:.14})
  let ix=nearest(nodes[nodes.length-1])
  const flight=onFlight(start)
  if(flight){
   const low=ramp(flight,false),high=ramp(flight,true)
   const lo=nearest(low),hi=nearest(high)
   const up=this.cost[lo]+10*dist(s,low)>this.cost[hi]+10*dist(s,high)
   ix=up?hi:lo;nodes.push(up?high:low)
  }
  const simplify=(points:Step[])=>{
   let i=0
   while(i<points.length){
    const prev=nodes[nodes.length-1]
    let go=i
    for(let j=points.length-1;j>i;j--)if(spanFree(prev,points[j])){go=j;break}
    const next=points[go]
    if(dist2(prev,next)>.009||abs(prev.y-next.y)>.064)nodes.push(next)
    i=go+1
   }
  }
  if(ix<0||this.cost[ix]>=1000000)return []
  let row:Step[]=[node(ix)]
  while(this.next[ix]!==-1){
   const j=this.next[ix]
   const change=edges.get(ix)?.find(q=>q.to===j)
   if(change){
    const {flight,up}=change
    row.push(ramp(flight,!up));simplify(row)
    nodes.push(ramp(flight,up));row=[]
   }
   row.push(node(j))
   ix=j
  }
  row.push(end);simplify(row)
  if(d!==end)nodes.push(d)
  return nodes
 }
}
export const routeLength=(path:Step[])=>{
 let n=0
 for(let i=1;i<path.length;i++)n+=Math.hypot(dist(path[i-1],path[i]),path[i].y-path[i-1].y)
 return n
}
