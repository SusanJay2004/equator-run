import {buildBlock} from './architecture'
import type {BatchData} from './geometry'
import type {LightingMap,StreetBuilder,StreetRole,Seat} from './roads'
import type {World} from './world'
import type {Garment} from './silhouette'

type Piece={data:BatchData,layer:number,range:number,x:number,z:number,role?:StreetRole}
export type BlockData={
 id:number
 meshes:Piece[]
 benches:Seat[]
 costume?:[number,Garment]
 lights:Parameters<LightingMap['glow']>[]
 shades:Parameters<LightingMap['shade']>[]
}
export function bakeBlock(world:World,id:number):BlockData{
 const out:BlockData={id,meshes:[],lights:[],shades:[],benches:[]}
 const build:StreetBuilder={
  placeBench(a){out.benches.push(a)},
  attach(b,layer,range,x,z,role){
   if(b.count)out.meshes.push({data:b.pack(),layer,range,x,z,role})
  },
  glow(p,r,c,s){out.lights.push([{x:p.x,z:p.z},r,c,s])},
  shade(p,w,d,s){out.shades.push([{x:p.x,z:p.z},w,d,s])}
 }
 buildBlock(world,world.blocks[id],build)
 return out
}
