import * as T from 'three'
import {Batch,unpack,type BatchData} from '../geometry'
import {blocks} from './sectorBlocks'
import type {Shell} from './sight'
import type {P} from '../math'
import {L,Optics} from './optics'

/** An immutable collection of render layers. Instance templates and other
 * shared geometry stay owned by the layer's producer. */
export class Chunk{
 guests?:import('./parade').Walker[]
 private items:T.Object3D[]=[]
 private owned:T.BufferGeometry[]=[]
 private cleanups:(()=>void)[]=[]
 constructor(private d:Optics){}
 add<TObject extends T.Object3D>(obj:TObject,layer:number=L.solid,dispose?:()=>void){
  obj.layers.set(layer)
  this.d.scene.add(obj)
  this.items.push(obj)
  if(dispose)this.cleanups.push(dispose)
  return obj
 }
 cleanup(f:()=>void){this.cleanups.push(f)}
 static(batch:Batch,material:T.Material,layer:number=L.solid,order=0,custom=false,maxDistance=Infinity){
  if(!batch.count)return
  return this.packed(batch.pack(true),material,layer,order,custom,maxDistance)
 }
 district(batch:Batch,material:T.Material,layer:number=L.solid,order=0,custom=false,maxDistance=Infinity){
  if(!batch.count)return
  for(const part of blocks(batch.pack(true)))this.packed(part,material,layer,order,custom,maxDistance)
 }
 protected packed(batch:BatchData,material:T.Material,layer:number,order:number,custom:boolean,maxDistance:number):T.Mesh<T.BufferGeometry,T.Material>|undefined{
  return this.attach(unpack(batch),material,layer,order,custom,maxDistance)
 }
 blockers(list:Shell[]){
  const districts=this.d.visibility?.horizon.districts
  if(!districts||!list.length)return
  districts.add(list)
  this.cleanup(()=>districts.delete(list))
 }
 attach(g:T.BufferGeometry,material:T.Material,layer:number,order:number,custom:boolean,maxDistance:number,counts?:Int32Array){
  const obj=this.add(new T.Mesh(g,material),layer)
  obj.matrixAutoUpdate=false
  obj.renderOrder=order
  if(material.userData?.earlyZ&&(layer===L.solid||layer===L.small||layer===L.glass))obj.layers.enable(L.opaque)
  if(this.d.visibility)this.cleanup(this.d.visibility.register(obj,(layer===L.solid||layer===L.small)&&!material.transparent,maxDistance,counts))
  const pane=layer===L.glass&&material.userData?.pane
  if(this.d.pavement&&(pane||layer===L.solid||layer===L.small||layer===L.road||layer===L.cover)){
   this.cleanup(this.d.pavement.register(obj.geometry,layer===L.road,custom||pane))
  }
  this.owned.push(obj.geometry)
  return obj
 }
 dispose(){
  for(const i of this.items)this.d.scene.remove(i)
  for(const g of this.owned)g.dispose()
  for(const f of this.cleanups)f()
  this.items=[];this.owned=[];this.cleanups=[]
 }
}
export type Sector={x:number,z:number,side:number}
export type TileJob=Sector&{key:string;group:string;weight:number}
export type Preparation={
 plan:(jobs:TileJob[])=>void
 take:(job:TileJob,c:Chunk,force:boolean)=>'ready'|'later'|'local'
 close:()=>void
}
type Slot={x:number,z:number,id:number,weight:number;job?:TileJob}
// Let Chrome process input, paints and completed worker messages, including
// while a map transition covers the canvas. RAF is paused in a hidden tab.
export function handOver(){
 const scheduler=(globalThis as typeof globalThis&{scheduler?:{yield?:()=>Promise<void>}}).scheduler
 return scheduler?.yield?scheduler.yield():new Promise<void>(done=>setTimeout(done,0))
}
export class Streams{
 private waiting:{map:Stream,slot:Slot}[]=[]
 list:Stream[]=[]
 background?:Preparation
 reserve?:(p:P,ahead:TileJob[])=>void
 constructor(public d:Optics){}
 layer(side:number,range:number[],make:(set:Chunk,s:Sector)=>void,priority=1,group=''){
  const stream=new Stream(side,range,make,priority,group)
  this.list.push(stream)
  return stream
 }
 private plan(p:P,first=false){
  this.waiting.length=0
  const ahead=this.background?[] as TileJob[]:undefined
  for(const map of this.list)map.plan(p,this.d.quality,slot=>this.waiting.push({map,slot}),ahead)
  if(ahead){
   this.reserve?.(p,ahead)
   // Install from the near end, render on the worker from the far end.
   // Only the preparation order changes. Visibility and contact geometry
   // still attach in the original, stable order, even without a worker.
   if(first)for(const job of ahead)if(job.weight<2){
    job.weight=job.group.startsWith('site/')?-2:-job.weight
   }
   this.background!.plan(ahead)
  }
  this.waiting.sort((a,b)=>b.slot.weight-a.slot.weight)
 }
 async buildAround(p:P,pulse:(loaded:number,total:number)=>void){
  this.plan(p,true)
  const total=this.waiting.length
  let stamp=performance.now()
  while(this.waiting.length){
   const {map,slot}=this.waiting.pop()!
   const chunk=new Chunk(this.d)
   const state=slot.job&&this.background?.take(slot.job,chunk,true)
   map.load(slot,chunk,state==='ready')
   if(this.waiting.length&&performance.now()-stamp>33){
    pulse(total-this.waiting.length,total)
    await handOver()
    stamp=performance.now()
   }
  }
  pulse(total,total)
 }
 update(p:P,budget=5,force=false){
  const start=performance.now()
  if(force||this.list.some(s=>s.dirty(p,this.d.quality)))this.plan(p)
  // Far meshes may arrive out of order. Never wait for the worker when
  // a teleport, photo export or a nearby collision surface needs the data.
  for(let j=this.waiting.length-1;j>=0;j--){
   const {map,slot}=this.waiting[j]
   const task=slot.job,c=new Chunk(this.d)
   const immediate=!Number.isFinite(budget)||force||
    Math.max(Math.abs(p.x-slot.x),Math.abs(p.z-slot.z))<map.side*.5+85
   const state=task&&this.background?this.background.take(task,c,immediate):'local'
   if(state==='later')continue
   this.waiting.splice(j,1)
   map.load(slot,c,state==='ready')
   if(performance.now()-start>budget)break
  }
  this.d.pavement?.update(p)
 }
 get pending(){return this.waiting.length}
 dispose(){this.waiting.length=0;for(const s of this.list)s.dispose()}
}
class Stream{
 private live=new Map<number,{x:number,z:number,c:Chunk}>()
 private lastX=-Infinity
 private lastZ=-Infinity
 private mode=-1
 constructor(public side:number,readonly range:number[],readonly build:(set:Chunk,s:Sector)=>void,private priority:number,readonly group:string){}
 dirty(p:P,quality:number){
  const d=Math.min(48,this.side*.31)
  return quality!==this.mode||Math.abs(p.x-this.lastX)>d||Math.abs(p.z-this.lastZ)>d
 }
 plan(p:P,quality:number,push:(s:Slot)=>void,ahead?:TileJob[]){
  const reduce=this.mode>quality
  this.lastX=p.x;this.lastZ=p.z;this.mode=quality
  const width=this.side
  const r=this.range[quality]+width*.67
  const rr=reduce?r:r+width*.49
  for(const [id,s] of this.live){
   if((p.x-s.x)**2+(p.z-s.z)**2>rr*rr){
    s.c.dispose()
    this.live.delete(id)
   }
  }
  const extra=ahead&&this.group?Math.min(157,.54*width):0
  const band=r+extra
  for(let j=Math.floor((p.z-band)/width);j<=Math.floor((p.z+band)/width);j++){
   for(let i=Math.floor((p.x-band)/width);i<=Math.floor((p.x+band)/width);i++){
    const id=j*8192+i
    if(this.live.has(id))continue
    const x=(i+.5)*width,z=(j+.5)*width
    const d=(p.x-x)**2+(p.z-z)**2
    if(d>band*band)continue
    const weight=(Math.sqrt(d)/(r+1)+.008)*this.priority
    let job:TileJob|undefined
    if(extra){
     job={x:i*width,z:j*width,side:width,key:this.group+'@'+id,group:this.group,
      weight:d<=r*r?weight:3+(Math.sqrt(d)-r)+this.priority}
     ahead!.push(job)
    }
    if(d<=r*r)push({id,x,z,weight,job})
   }
  }
 }
 load(s:Slot,c:Chunk,ready=false){
  this.live.set(s.id,{x:s.x,z:s.z,c})
  if(!ready)this.build(c,{x:s.x-this.side*.5,z:s.z-this.side*.5,side:this.side})
 }
 dispose(){for(const s of this.live.values())s.c.dispose();this.live.clear();this.mode=-1}
}
