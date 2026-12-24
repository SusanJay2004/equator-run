import * as T from 'three'
import type {P} from '../../math'
import {Batch} from '../../geometry'
import {works,type Works} from '../../estates'
import {L} from '../optics'
import type {Studio} from '../atelier'
import type {StreetBuilder} from '../../roads'

export type Lighting=Pick<StreetBuilder,'glow'|'shade'>
export interface RoomDisplay{
 scene:T.Object3D
 camera:T.PerspectiveCamera
 mat:T.ShaderMaterial
 copies:(g:T.BufferGeometry,n:number)=>T.InstancedMesh
 model:(b:Batch,compact?:boolean)=>T.Mesh
}
export type Anchor=P&{y:number}
// Author each kit in its own coordinate system. Bake its translation
// into the static render/collision chunk so the facade is also seen on
// foot, in reflections and from the air when the venue is unoccupied.
export function attach(q:Studio,t:Anchor,base:P,build:(w:Works,sc:Lighting)=>void){
 const kit=works(),all=Object.values(kit) as Batch[]
 const dx=t.x-base.x,dz=t.z-base.z
 function place(i:number){
  if(i<all.length)all[i].place(dx,t.y,dz,0,()=>place(i+1))
  else build(kit,{
   glow(p,r,c,strength){
    if(typeof c==='number')q.light(p.x+dx,t.y+3.34,p.z+dz,r,c,strength*.711)
   },
   shade(p,w,d,power){
    // Inlaid dark stone beneath the furniture remains visible at night.
    if(w<8&&d<2)q.b.tile(p.x+dx,t.y+.205,p.z+dz,w,d,0x694a38,7)
   }
  })
 }
 place(0)
 for(const b of [kit.base,kit.style,kit.mid,kit.near,kit.roots])q.chunk.static(b,q.f.standard)
 for(const b of [kit.leaf,kit.beds])q.chunk.static(b,q.city.green,L.garden)
}
