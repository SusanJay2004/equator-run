import {abs,at,clamp,dist,P} from './math'
import type {CarPose} from './vehicles'
import type {World} from './world'
import {Eye,walkway} from './urbanSight'

type Visit=Eye&{id:number,prior?:Visit,g:number,f:number}
const directions=[[1,0],[0,1],[-1,0],[0,-1],[1,-1],[1,1],[-1,1],[-1,-1]]
class Frontier{
 list:Visit[]=[]
 push(v:Visit){
  const a=this.list
  let i=a.length
  while(i>0){
   const k=(i-1)>>1
   if(a[k].f<=v.f)break
   a[i]=a[k];i=k
  }
  a[i]=v
 }
 pull(){
  const a=this.list,v=a[0],node=a.pop()!
  if(a.length){
   let i=0
   while(i*2+1<a.length){
    let k=i*2+1
    if(k+1<a.length&&a[k+1].f<a[k].f)k++
    if(a[k].f>=node.f)break
    a[i]=a[k];i=k
   }
   a[i]=node
  }
  return v
 }
}
export function surface(w:World,p:P){return {x:p.x,z:p.z,y:w.ground(p)}}

// The road graph ends at the curb. Local A* handles alleys, the voids below
// apartment blocks and walks around parked vehicles. Bound work per replan,
// and keep the best reachable point if the destination is behind a gate.
export function footRoute(w:World,start:Eye,dest:P,cars:readonly CarPose[],budget=372){
 const goal=surface(w,dest)
 if(walkway(w,start,goal,cars))return [goal]
 const size=clamp(dist(start,goal)*.04,.88,1.68),span=65,middle=(span-1)>>1
 const queue=new Frontier(),cost=new Float32Array(span*span).fill(Infinity)
 const begin=middle*span+middle
 let nearest=dist(start,goal),found:Visit={x:start.x,y:start.y,z:start.z,id:begin,g:0,f:nearest}
 queue.push(found);cost[begin]=0
 while(queue.list.length&&--budget>=0){
  const v=queue.pull()
  if(v.g>cost[v.id]+.0001)continue
  const ix=v.id%span,iz=(v.id/span)|0
  const remain=dist(v,goal)
  if(remain<nearest){nearest=remain;found=v}
  if((remain<size*.46||budget%4===0)&&walkway(w,v,goal,cars)){
   found={...goal,id:-1,prior:v,g:v.g+remain,f:0};break
  }
  for(let j=0;j<directions.length;j++){
   const [dx,dz]=directions[j],x=ix+dx,z=iz+dz
   if(x<0||z<0||x>=span||z>=span)continue
   const id=x+z*span,g=v.g+size*(j<4?1:Math.SQRT2)
   if(cost[id]-g<.001)continue
   const p=at(start.x+(x-middle)*size,start.z+(z-middle)*size)
   if(!w.canStand(p,.36)){cost[id]=0;continue}
   const q=surface(w,p)
   if(abs(q.y-v.y)>1.13||!walkway(w,v,q,cars))continue
   cost[id]=g
   queue.push({...q,g,f:g+dist(p,goal)*1.115,id,prior:v})
  }
 }
 const route:Eye[]=[]
 let v:Visit|undefined=found
 while(v?.prior){
  const {x,y,z}=v
  route.push({x,y,z})
  let from:Visit=v.prior
  while(from.prior&&walkway(w,v,from.prior,cars))from=from.prior
  v=from
 }
 return route.reverse()
}
