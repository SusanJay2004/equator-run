import {clamp,dist,dist2,P,wrap} from '../math'
import {Island} from './island'
import {Waypoint,metres} from './places'
import type {Route} from './network'

export type Marker=P&{title:string,id:string,icon?:string,color?:string,direct?:boolean,fan?:()=>P[],walk?:()=>P[]}
export const bearing=(from:P,to:P)=>Math.atan2(to.x-from.x,from.z-to.z)
export function visualDistance(i:Island,at:P){
 const d=dist(i.p,at)
 return d>500?metres(d):Math.max(0,Math.round(d))+' m'
}
// Follow the directed path by distance along it. Skip short curves when
// looking for the next turn so a divided boulevard reads as one direction.
export class Guidance{
 goal?:Marker
 route?:Route
 left=0
 course=0
 cue=0
 turn=0
 next=''
 final=false
 index=0
 progress=0
 foot=false
 snap:P={x:0,z:0}
 private stage=0
 private leg=0
 private timeout=0
 private revision=-1
 private last=''
 private lengths:number[]=[]
 constructor(readonly i:Island){}
 plan(goal:Marker,p:Pick<Island['p'],'x'|'z'|'mode'|'yaw'|'y'>=this.i.p){
  if(goal.direct||p.mode==='boat'||p.mode==='heli'||p.mode==='plane')return
  return this.i.n.route(p,goal,{heading:p.mode==='car'?p.yaw:undefined,tunnel:p.y<this.i.atlas.height.y(p.x,p.z)-1.2,radius:670})
 }
 set(goal?:Marker,route?:Route){
  this.goal=goal
  this.create(goal?route??this.plan(goal):undefined)
  this.update(0)
 }
 private create(route?:Route){
  const i=this.i
  this.revision=i.revision
  this.last=i.p.mode
  this.route=route
  this.index=this.leg=this.stage=this.progress=0
  this.foot=this.final=false
  this.lengths.length=0
  this.timeout=4
  if(!route)return
  let d=0
  const a=route.path
  this.lengths.push(0)
  for(let j=1;j<a.length;j++){
   d+=dist(a[j-1],a[j]);this.lengths.push(d)
  }
 }
 update(dt:number){
  const i=this.i,p=i.p,goal=this.goal
  if(!goal)return
  const direct=dist(p,goal)
  this.timeout-=dt
  if(i.revision!==this.revision||p.mode!==this.last)this.create(this.plan(goal))
  const r=this.route
  this.course=bearing(p,goal)
  this.cue=0;this.turn=0;this.next=''
  this.left=direct
  this.final=!r
  this.foot=false
  if(!r){
   if(this.timeout<=-6&&p.mode==='car')this.create(this.plan(goal))
   return
  }
  const path=r.path
  let closest=Infinity,cur=0
  for(let j=Math.max(0,this.index-6);j<path.length-1;j++){
   if(j>this.index+34&&closest<6400)break
   const a=path[j],b=path[j+1],x=b.x-a.x,z=b.z-a.z
   const t=clamp(((p.x-a.x)*x+(p.z-a.z)*z)/(x*x+z*z||1))
   const u=a.x+t*x,v=a.z+t*z,d=(u-p.x)**2+(v-p.z)**2
   if(d>=closest)continue
   closest=d;cur=this.lengths[j]+t*(this.lengths[j+1]-this.lengths[j])
   this.index=j;this.snap.x=u;this.snap.z=v
  }
  this.progress=cur
  if(direct<12||p.mode==='foot'&&direct<Math.max(111,r.walkOut+12)||r.length-cur<17&&closest<28**2){
   this.final=true;this.foot=direct>=12&&r.walkOut>25
   return
  }
  if(closest>Math.max(29,r.walkIn+6)**2&&this.timeout<=0){
   this.create(this.plan(goal));return
  }
  if(!isFinite(closest)){this.final=true;return}
  this.left=Math.round(Math.max(direct,Math.sqrt(closest)+r.length-cur+r.walkOut))
  for(let j=this.index+1;j<path.length;j++){
   if(dist2(p,path[j])>11.2**2){this.course=bearing(p,path[j]);break}
  }
  const n=i.n,legs=r.legs,len=(j:number)=>Math.abs(legs[j].end-legs[j].start)
  const entry=r.accessIn??0,exit=r.length-(r.accessOut??0)
  if(cur<entry-.4){this.cue=entry-cur;this.turn=-Math.PI/2;this.next='Tuas F2 Avenue';return}
  if(this.stage<entry||this.stage>cur+.4){this.leg=0;this.stage=entry}
  while(this.leg<legs.length&&cur+.4>this.stage+len(this.leg))this.stage+=len(this.leg++)
  let d=this.stage-cur
  for(let j=this.leg;j<legs.length-1&&d<1300;j++){
   const e=legs[j].e,other=legs[j+1].e
   d+=len(j)
   if(d<.49)continue
   const a=n.street(e),b=n.street(other)
   const entry=n.position(e,Math.max(0,n.length[e]-Math.min(len(j),8.7)))
   const exit=n.position(other,Math.min(len(j+1),12))
   const angle=wrap(exit.yaw-entry.yaw)
   if(Math.abs(angle)<.49||(a===b||a.name&&a.name===b.name)&&Math.abs(angle)<1.179)continue
   this.turn=angle;this.cue=d
   this.next=b.name||'前方路口'
   return
  }
  if(r.accessOut&&exit>cur+.5&&exit-cur<1300){
   const e=legs.at(-1)?.e
   const approach=e===undefined?-Math.PI/2:n.exit[e]
   this.cue=exit-cur;this.turn=wrap(Math.PI-approach);this.next='Tuas Port · 东门'
  }
 }
}
