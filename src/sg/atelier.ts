import * as T from 'three'
import {Batch} from '../geometry'
import {P} from '../math'
import type {Walker} from './parade'
import {Atlas,Tower} from './atlas'
import {Fabric} from './fabric'
import {L,Optics} from './optics'
import {Chunk,type TileJob,type Preparation} from './stream'
import {Lettering} from './wordmarks'
import {StreetLights} from './lights'
import {reliefModel} from './buildings'
import {Roadbed} from './roadbed'

import {openSites} from './interiors'
export type Painter=(q:Studio)=>void
type Design={draw:Painter;job?:TileJob}
type Alternative={design:Design,swapAt:number}
type Act=Design&{x:number,z:number,r:number,chunk?:Chunk,tick?:((elapsed:number,eye:P)=>void)[],alternative?:Alternative,distant?:boolean}

const swapDistance=(site:Act,quality:number)=>{
 const d=site.alternative!.swapAt
 const margin=!site.chunk?0:site.distant?-47:47
 return d*[.571,.78,1,1.277][quality]+margin
}
const jobFor=(name:string,x:number,z:number,side:number):TileJob=>{
 const key='site/'+name
 return {x,z,side,group:key,key,weight:1}
}
export class Studio{
 b=new Batch()
 g=new Batch()
 sign=new Batch()
 leaves=new Batch()
 a:Atlas;d:Optics;r:Roadbed;f:Fabric;w:Lettering
 tick:((time:number,eye:P)=>void)[]=[]
 people:Walker[]=[]
 constructor(readonly city:Monuments,readonly chunk:Chunk){
  this.a=city.r.a;this.d=city.d;this.r=city.r;this.w=city.w;this.f=city.f
 }
 tower(id:number){return this.city.shapes.get(id)}
 place(x:number,y:number,z:number,angle:number,fn:()=>void){
  this.b.place(x,y,z,angle,()=>this.g.place(x,y,z,angle,()=>this.sign.place(x,y,z,angle,()=>this.leaves.place(x,y,z,angle,fn))))
 }
 light(x:number,y:number,z:number,r:number,c:number,power:number){
  this.city.l.put(this.chunk,...this.b.pos([x,y,z]),r,c,power)
 }
 guest(x:number,y:number,z:number,yaw:number,seed:number,seat?:number,role?:Walker['role']){
  const [px,py,pz]=this.b.pos([x,y,z])
  const [u,,v]=this.b.pos([x+Math.sin(yaw),y,z-Math.cos(yaw)])
  this.people.push({x:px,y:py,z:pz,yaw:Math.atan2(u-px,pz-v),seed:seed>>>0,look:(seed%9)*.046-.17,
   speed:0,phase:0,seat,role})
 }
 finish(){
  if(this.people.length){
   this.city.hosts.add(this.people)
   this.chunk.cleanup(()=>this.city.hosts.delete(this.people))
  }
  this.chunk.district(this.b,this.f.standard,L.solid)
  this.chunk.static(this.g,this.f.walls,L.solid)
  this.chunk.static(this.sign,this.f.standard,L.glass,3)
  this.chunk.static(this.leaves,this.city.green,L.garden,2)
 }
}
export class Monuments{
 prints?:()=>{photos:readonly string[];archive:number}
 concert?:import('../concert').Concert
 basket?:import('../hoops').CourtSession
 routine=0
 clearSky=0
 letters?:import('../bay').BayShow
 bayLights?:import('../lightletters').LightLetters
 practice?:import('../driveLab').DriveLab
 exhibits?:import('./southTower').Exhibits
 interior=''
 roofView?:{target:P,eye:P}
 gala?:import('../tide').TideRaid
 lift?:import('./lineRide').LineRide
 album?:import('../riverFilm').Album
 machine?:import('../pinMachine').PinMachine
 concentrating=false
 badminton?:import('./venues/judge').Score
 bellAt=-100
 hour=12
 rain=0
 readonly hosts=new Set<Walker[]>()
 private crowd:Walker[]=[]
 residents(p:P,dynamic:readonly Walker[],responders:readonly Walker[]=[]){
  if(!this.hosts.size&&!responders.length)return dynamic
  const out=this.crowd
  out.length=0
  out.push(...dynamic,...responders)
  for(const company of this.hosts)for(const t of company){
   if(Math.abs(t.x-p.x)<218&&Math.abs(t.z-p.z)<218)out.push(t)
  }
  return out
 }
 readonly shapes=new Map<number,Tower>()
 readonly d:Optics
 readonly acts:Act[]=[]
 constructor(readonly r:Roadbed,readonly f:Fabric,readonly w:Lettering,readonly l:StreetLights,readonly green:T.ShaderMaterial){
  this.d=f.d
  for(const p of r.a.towers)this.shapes.set(p.id,p)
 }
 omit(ids:Iterable<number>,open=false){
  for(const id of ids){
   reliefModel.add(id)
   if(open)openSites.add(id)
  }
 }
 omitIn(fn:(p:Tower)=>boolean,open=false){
  for(const b of this.r.a.towers)if(fn(b))this.omit([b.id],open)
 }
 stage(chunk:Chunk){return new Studio(this,chunk)}
 private spreading=false
 background?:Preparation
 site(x:number,z:number,r:number,draw:Painter,model?:string,alternative?:{swapAt:number,draw:Painter}){
  const item:Act={x,z,r,draw,job:model?jobFor(model,x,z,r):undefined}
  if(alternative){
   const {swapAt,draw}=alternative
   item.alternative={swapAt,design:{draw,job:model?jobFor(model+'-distant',x,z,r):undefined}}
  }
  this.acts.push(item)
 }
 designs(){
  return this.acts.flatMap<Design>(s=>s.alternative?[s,s.alternative.design]:[s])
 }
 reserve(p:P,queue:TileJob[]){
  for(const a of this.acts){
   const {chunk,job,x,z,r,alternative,distant}=a
   if(!job||chunk&&!alternative)continue
   const d=Math.hypot(p.x-x,p.z-z),limit=r*(this.d.quality===0?.693:1)
   const queueAt=(job:TileJob,distance:number)=>{
    if(distance<174)queue.push({...job,weight:distance<=0?1:2.1+distance*.34})
   }
   if(!alternative)queueAt(job,d-limit)
   else{
    const boundary=swapDistance(a,this.d.quality)
    if(!chunk||distant)queueAt(job,d-boundary)
    if(!chunk||!distant)queueAt(alternative.design.job!,Math.max(d-limit,boundary-d))
   }
  }
 }
 update(p:P,allowDelay=false,extend=false,start=0,milliseconds=Infinity){
  const end=Number.isFinite(milliseconds)?performance.now()+milliseconds:Infinity
  const staging=allowDelay&&(this.spreading||extend)
  this.spreading=false
  let changed=false,close=false
  let at=start
  for(;at<this.acts.length;at++){
   if(changed&&end!==Infinity&&performance.now()>end)break
   const item=this.acts[at]
   const dist=(item.x-p.x)**2+(item.z-p.z)**2
   const r=item.r*(this.d.quality===0?.693:1)
   if(item.chunk&&dist>(r+161)**2){
    item.chunk.dispose();item.chunk=undefined;item.tick=undefined
    item.distant=undefined
   }
   // Choose a complete envelope before submitting any surfaces. While
   // the worker is making its replacement, keep the current one live.
   // A 94 m hysteresis band prevents churn at an intersection.
   const far=!!item.alternative&&dist>swapDistance(item,this.d.quality)**2
   const replacing=item.chunk&&far!==item.distant
   if((!item.chunk||replacing)&&dist<r*r){
    const {draw,job}=far?item.alternative!.design:item
    const postpone=staging&&!replacing&&dist>628**2&&dist>(r*.6)**2
    if(postpone&&(changed||extend)){
     this.spreading=true
     continue
    }
    const chunk=new Chunk(this.d)
    const canWait=postpone||allowDelay&&!!replacing&&dist>321**2
    const state=job&&this.background?.take(job,chunk,!canWait)
    if(state==='later'){this.spreading=true;continue}
    item.chunk?.dispose()
    item.tick=undefined
    if(state==='ready'){
     const list=chunk.guests
     if(list?.length){
      this.hosts.add(list)
      chunk.cleanup(()=>this.hosts.delete(list))
     }
    }else{
     const s=this.stage(chunk)
     draw(s)
     s.finish()
     item.tick=s.tick
    }
    item.chunk=chunk
    item.distant=far
    changed=true
    if(dist<144**2)close=true
   }
   if(item.tick)for(const f of item.tick)f(this.d.time,p)
  }
  if(changed){
   this.d.pavement?.update(p)
   // Streaming a distant landmark will naturally enter the next probe.
   // Resetting every face together is only necessary around a new set.
   if(close)this.d.invalidate()
  }
  return at
 }
 dispose(){
  for(const item of this.acts){item.chunk?.dispose();item.chunk=undefined;item.tick=undefined}
  this.bayLights?.dispose();this.bayLights=undefined
 }
}
