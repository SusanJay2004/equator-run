import * as T from 'three'
import {Cut} from '../cut'
import {jacket,setPalette} from '../jacket'
import type {Lettering} from '../wordmarks'
import {headForm} from '../portrait'
import {tailoring} from '../attire'
import {trousers} from '../trousers'
import type {Faces} from '../facialMesh'
import {seating,wardrobe,clerkIndex} from './seating'
import type {Passenger} from '../attire'
import type {Kit} from './kit'
import type {FloorPlan} from './plan'
import {shopModel} from './shopModel'

// Keep the renderer's interleaved layout and the full skin weights. Memory
// moves to the drawing thread exactly once per buffer, even when position,
// normal, tint, finish and UV all reference one slice.
type Channel={
 name:string;data:T.TypedArray;size:number;normal:boolean;stride:number;offset:number
}
type Form={index:T.TypedArray;attributes:Channel[]}
function cut(g:T.BufferGeometry):Form{
 const attributes:Channel[]=[]
 for(const [name,a] of Object.entries(g.attributes)){
  const stride='data' in a?a.data.stride:0,offset='offset' in a?a.offset:0
  attributes.push({name,data:a.array,size:a.itemSize,normal:a.normalized,stride,offset})
 }
 return {index:g.index!.array,attributes}
}
function join(f:Form){
 const g=new T.BufferGeometry(),sets=new Map<T.TypedArray,T.InterleavedBuffer>()
 for(const {name,data,size,normal,stride,offset} of f.attributes){
  if(!stride)g.setAttribute(name,new T.BufferAttribute(data,size,normal))
  else{
   let row=sets.get(data)
   if(!row)sets.set(data,row=new T.InterleavedBuffer(data,stride))
   g.setAttribute(name,new T.InterleavedBufferAttribute(row,size,offset,normal))
  }
 }
 g.setIndex(new T.BufferAttribute(f.index,1))
 return g
}
export function staffStyle(kit:Kit){
 const n=kit.p.door.seed%6,id=clerkIndex(kit.p.door.seed)
 const skin=[0xc29171,0xb47750,0x995d39,0xba8864][id]
 const style={n,skin,hair:[0x2f211c,0x211b1c,0x241b1b,0x524239][id],age:n===3?.48:0,
  palette:[kit.dye,kit.ink,kit.wall,kit.metal,kit.wood,0xb29b84,0x231f1d,skin,kit.dye,kit.light]}
 return {id,style}
}
function dress({id,style}:{id:number;style:Passenger},data:Faces){
 const c=new Cut(id,true)
 tailoring(c,data,style)
 trousers(c,false)
 return {body:cut(c.bind()),head:headForm(id,data,true,style).map(cut)}
}
export function makeDisplay(plan:FloorPlan,data:Faces){
 const kit=shopModel(plan)
 return {
  body:cut(kit.geometry()),pane:cut(kit.glass.geometry()),start:kit.furnitureStart,
  glow:kit.glow,pips:kit.pips,host:plan.host?dress(staffStyle(kit),data):undefined,
  patrons:seating(plan).map(s=>dress(wardrobe(plan,s),data))
 }
}
export type Parcel=ReturnType<typeof makeDisplay>
export function displayBuffers(q:Parcel){
 return streams([q.body,q.pane,...q.host?[q.host.body,...q.host.head]:[],...q.patrons.flatMap(f=>[f.body,...f.head])])
}
function streams(parts:Form[]){
 const list=new Set<ArrayBuffer>()
 for(const g of parts){
  list.add(g.index.buffer as ArrayBuffer)
  for(const a of g.attributes)list.add(a.data.buffer as ArrayBuffer)
 }
 return Array.from(list)
}
export function assemble(q:Parcel){
 return {
  body:join(q.body),pane:join(q.pane),start:q.start,glow:q.glow,pips:q.pips,
  host:q.host?{body:join(q.host.body),head:q.host.head.map(join)}:undefined,
  patrons:q.patrons.map(f=>({body:join(f.body),head:f.head.map(join)}))
 }
}
export type Fittings=ReturnType<typeof assemble>
// Only immutable vertex streams are shared across players. Every caller
// receives a separate geometry, skeleton, expression and shader uniforms.
export type CastOrder=Pick<Lettering,'map'>&{order:number[];kit:number}
export function prepareLead(id:number,kit:number,signs:Pick<Lettering,'map'>,data:Faces){
 const c=new Cut(id,true)
 setPalette(c,kit)
 jacket(c,signs,data)
 trousers(c)
 return {id,kit,body:cut(c.bind()),head:headForm(id,data,true).map(cut)}
}
export type Lead=ReturnType<typeof prepareLead>
export function dressLead(part:Lead){
 return {kit:part.kit,body:join(part.body),head:part.head.map(join)}
}
export const transferLead=(p:Lead)=>streams([p.body,...p.head])
