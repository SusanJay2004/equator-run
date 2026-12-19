import {buildBlock} from './architecture'
import type {BatchData} from './geometry'
import type {LightingMap,StreetBuilder,StreetRole} from './roads'
import type {World} from './world'

type Piece={data:BatchData,layer:number,range:number,x:number,z:number,role?:StreetRole}
export type BlockData={
 id:number
 meshes:Piece[]
 lights:Parameters<LightingMap['glow']>[]
 shades:Parameters<LightingMap['shade']>[]
}
export function bakeBlock(world:World,id:number):BlockData{
 const out:BlockData={id,meshes:[],lights:[],shades:[]}
 const build:StreetBuilder={
  attach(b,layer,range,x,z,role){
   if(b.count)out.meshes.push({data:b.pack(),layer,range,x,z,role})
  },
  glow(p,r,c,s){out.lights.push([{x:p.x,z:p.z},r,c,s])},
  shade(p,w,d,s){out.shades.push([{x:p.x,z:p.z},w,d,s])}
 }
 buildBlock(world,world.blocks[id],build)
 return out
}
