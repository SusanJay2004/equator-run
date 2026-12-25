import * as T from 'three'
import {Batch} from '../geometry'
import type {P} from '../math'
import {L,Optics} from './optics'

/** An immutable collection of render layers. Instance templates and other
 * shared geometry stay owned by the layer's producer. */
export class Chunk{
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
  const obj=this.add(batch.mesh(material,true),layer)
  obj.matrixAutoUpdate=false
  obj.renderOrder=order
  if(this.d.visibility)this.cleanup(this.d.visibility.register(obj,(layer===L.solid||layer===L.small)&&!material.transparent,maxDistance))
  if(this.d.pavement&&(layer===L.solid||layer===L.small||layer===L.road||layer===L.cover))this.cleanup(this.d.pavement.register(obj.geometry,layer===L.road,custom))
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
type Slot={x:number,z:number,id:number,weight:number}
export class Streams{
 private waiting:{map:Stream,slot:Slot}[]=[]
 list:Stream[]=[]
 constructor(public d:Optics){}
 layer(side:number,range:number[],make:(set:Chunk,s:Sector)=>void,priority=1){
  const stream=new Stream(side,range,make,priority)
  this.list.push(stream)
  return stream
 }
 update(p:P,budget=5,force=false){
  const start=performance.now()
  let moved=force
  for(const s of this.list){
   if(s.dirty(p,this.d.quality))moved=true
  }
  if(moved){
   this.waiting.length=0
   for(const map of this.list)map.plan(p,this.d.quality,slot=>this.waiting.push({map,slot}))
   this.waiting.sort((a,b)=>b.slot.weight-a.slot.weight)
  }
  while(this.waiting.length){
   const {map,slot}=this.waiting.pop()!
   const c=new Chunk(this.d)
   map.load(slot,c)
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
 constructor(public side:number,private range:number[],private build:(set:Chunk,s:Sector)=>void,private priority:number){}
 dirty(p:P,quality:number){
  const d=Math.min(48,this.side*.31)
  return quality!==this.mode||Math.abs(p.x-this.lastX)>d||Math.abs(p.z-this.lastZ)>d
 }
 plan(p:P,quality:number,push:(s:Slot)=>void){
  this.lastX=p.x;this.lastZ=p.z;this.mode=quality
  const width=this.side
  const r=this.range[quality]+width*.67
  const rr=r+width*.49
  for(const [id,s] of this.live){
   if((p.x-s.x)**2+(p.z-s.z)**2>rr*rr){
    s.c.dispose()
    this.live.delete(id)
   }
  }
  for(let j=Math.floor((p.z-r)/width);j<=Math.floor((p.z+r)/width);j++){
   for(let i=Math.floor((p.x-r)/width);i<=Math.floor((p.x+r)/width);i++){
    const id=j*8192+i
    if(this.live.has(id))continue
    const x=(i+.5)*width,z=(j+.5)*width
    const d=(p.x-x)**2+(p.z-z)**2
    if(d<=r*r)push({id,x,z,weight:(Math.sqrt(d)/(r+1)+.008)*this.priority})
   }
  }
 }
 load(s:Slot,c:Chunk){
  this.live.set(s.id,{x:s.x,z:s.z,c})
  this.build(c,{x:s.x-this.side*.5,z:s.z-this.side*.5,side:this.side})
 }
 dispose(){for(const s of this.live.values())s.c.dispose();this.live.clear();this.mode=-1}
}
