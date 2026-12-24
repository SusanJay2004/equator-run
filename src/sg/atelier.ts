import * as T from 'three'
import {Batch} from '../geometry'
import {P} from '../math'
import {Atlas,Tower} from './atlas'
import {Fabric} from './fabric'
import {L,Optics} from './optics'
import {Chunk} from './stream'
import {Lettering} from './wordmarks'
import {StreetLights} from './lights'
import {reliefModel} from './buildings'
import {Roadbed} from './roadbed'

export const openSites=new Set<number>()
export type Painter=(q:Studio)=>void
type Act={x:number,z:number,r:number,draw:Painter,chunk?:Chunk,tick?:((elapsed:number,eye:P)=>void)[]}
export class Studio{
 b=new Batch()
 g=new Batch()
 sign=new Batch()
 leaves=new Batch()
 a:Atlas;d:Optics;r:Roadbed;f:Fabric;w:Lettering
 tick:((time:number,eye:P)=>void)[]=[]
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
 finish(){
  this.chunk.static(this.b,this.f.standard,L.solid)
  this.chunk.static(this.g,this.f.walls,L.solid)
  this.chunk.static(this.sign,this.f.standard,L.glass,3)
  this.chunk.static(this.leaves,this.city.green,L.garden,2)
 }
}
export class Monuments{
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
 site(x:number,z:number,r:number,draw:Painter){
  this.acts.push({x,z,r,draw})
 }
 update(p:P){
  let changed=false
  for(const item of this.acts){
   const dist=(item.x-p.x)**2+(item.z-p.z)**2
   const r=item.r*(this.d.quality===0?.693:1)
   if(item.chunk&&dist>(r+161)**2){
    item.chunk.dispose();item.chunk=undefined;item.tick=undefined
   }
   if(!item.chunk&&dist<r*r){
    const chunk=new Chunk(this.d)
    const s=new Studio(this,chunk)
    item.draw(s)
    s.finish()
    item.tick=s.tick
    item.chunk=chunk
    changed=true
   }
   if(item.tick)for(const f of item.tick)f(this.d.time,p)
  }
  if(changed){
   this.d.pavement?.update(p)
   this.d.invalidate()
  }
 }
 dispose(){
  for(const item of this.acts){item.chunk?.dispose();item.chunk=undefined;item.tick=undefined}
 }
}
