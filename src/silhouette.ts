import * as T from 'three'
import {Batch} from './geometry'
import {Variant,material as M,lining,piping,belt} from './seams'
import {collection,cuts,selection} from './wardrobe'
import {portrait} from './portrait'
import {tailoring} from './tailor'
import {streetwear} from './streetwear'
import {guestLook,personal} from './guests'

// One indexed buffer per silhouette and level. A single row of a floating-
// point texture holds all twelve affine transforms and ten palette slots.
// Crowd density therefore has no effect on draw calls for a given cut.
export function tailorBuffers(q:Variant){
 const {body,legs,arms,head}=q.level===2?{...tailoring(q),head:portrait(q)}:streetwear(q)
 if(q.design>=24&&q.design<30)personal(body,head,q.design-24)
 if(q.design===18){
  body.box(0,.129,-.14,.294,.53,.026,lining,M.textile)
  body.box(0,.067,-.157,.191,.13,.013,belt,M.textile)
  body.box(0,.124,-.166,.191,.012,.012,piping,M.thread)
  for(const s of [-1,1])body.beam([s*.116,.385,-.139],[s*.111,.474,-.029],.023,lining,M.textile)
 }
 const pieces:Batch[]=[body,head,legs[0][0],legs[0][1],arms[0][0],arms[0][1],legs[1][0],legs[1][1],arms[1][0],arms[1][1],legs[0][2],legs[1][2]]
 const arrays=pieces.map(b=>b.pack())
 const vertices=arrays.reduce((n,a)=>n+a.coords.length/5,0)
 const total=arrays.reduce((n,a)=>n+a.indices.length,0)
 const coords=new Float32Array(vertices*5),tags=new Uint8Array(vertices*4),dirs=new Int8Array(vertices*3),ids=new Uint8Array(vertices)
 const indices=vertices>65535?new Uint32Array(total):new Uint16Array(total)
 let offset=0,k=0
 for(let i=0;i<arrays.length;i++){
  const a=arrays[i],size=a.coords.length/5
  coords.set(a.coords,offset*5);tags.set(a.tags,offset*4);dirs.set(a.dirs,offset*3)
  ids.fill(i,offset,offset+size)
  for(let j=0;j<a.indices.length;j++)indices[k++]=a.indices[j]+offset
  offset+=size
 }
 return {coords,dirs,tags,ids,indices}
}
export type Garment=ReturnType<typeof tailorBuffers>
export function design(q:Variant,packed?:Garment){
 const {coords,tags,dirs,ids,indices}=packed??tailorBuffers(q)
 const geometry=new T.InstancedBufferGeometry()
 const data=new T.InterleavedBuffer(coords,5),palette=new T.InterleavedBuffer(tags,4)
 geometry.setAttribute('position',new T.InterleavedBufferAttribute(data,3,0))
 geometry.setAttribute('uv',new T.InterleavedBufferAttribute(data,2,3))
 geometry.setAttribute('tint',new T.InterleavedBufferAttribute(palette,3,0,true))
 geometry.setAttribute('surface',new T.InterleavedBufferAttribute(palette,1,3))
 geometry.setAttribute('normal',new T.BufferAttribute(dirs,3,true))
 geometry.setAttribute('joint',new T.BufferAttribute(ids,1))
 geometry.setIndex(new T.BufferAttribute(indices,1))
 return geometry
}
export const npcLook=(index:number,level:number):Variant=>{
 const [top,style,femme]=cuts[index]
 return {top,style,femme:!!femme,level,player:false,fight:false,design:index}
}
export function mainLook(kit:number,foe:number):Variant{
 const a=selection(kit)
 return {top:foe?6:a.top,style:foe?[0,0,2,10][foe]:a.hair,femme:!foe||foe===2,level:2,player:true,fight:foe>0,design:foe}
}
export const staffLook=(femme:boolean,level:number):Variant=>({design:18,top:1,style:4,player:false,fight:false,level,femme})
// Spread this work over the same workers as the road blocks. A numeric ID
// names each reusable cut, independent of the tint or animation of a person.
export function castPattern(index:number):[number,Variant]|undefined{
 const i=index%cuts.length,l=Math.floor(index/cuts.length)
 if(l<3)return [i+l*32,npcLook(i,l)]
 index-=cuts.length*3
 if(index<collection.length)return [1200+index,mainLook(index,0)]
 index-=collection.length
 if(index<6)return [400+index,staffLook(!!(index%2),Math.floor(index/2))]
 if(index<9)return [1456+index-5,mainLook(0,index-5)]
 if(index<15)return [1500+index-9,guestLook(index-9)]
}
