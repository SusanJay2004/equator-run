import {buildEasternQuarter} from './eastDistrict'
import {precincts} from './katong'
import {LandLayer,layerOrder} from './cityPlan'
import {buildBlock,buildCentre,buildGardens,buildHarbour} from './architecture'
import {DepthCut,packDepth} from './prepass'
import {buildCoast,buildRoads,metro,solidLayer} from './roads'
import {strandParks} from './strandParks'
import {coastalVillage} from './coastalVillage'
import {hotels} from './resort'
import {shellVillage} from './starMarket'
import {shorefront} from './shorefront'
import type {BatchData} from './geometry'
import type {LightingMap,StreetBuilder,StreetRole,Seat} from './roads'
import type {World} from './world'
import type {Garment} from './silhouette'

type Piece={data:BatchData,cut:DepthCut,layer:number,range:number,x:number,z:number,role?:StreetRole}
export type BlockData={
 id:number
 meshes:Piece[]
 benches:Seat[]
 costume?:[number,Garment]
 lights:Parameters<LightingMap['glow']>[]
 shades:Parameters<LightingMap['shade']>[]
}
// Global static layers precede neighbourhoods regardless of worker order.
// They also go through this path when the browser disables blob workers.
const builders:Record<LandLayer,(world:World,sc:StreetBuilder)=>void>={
 coast:buildCoast,roads:buildRoads,metro:(_,sc)=>metro(sc),gardens:(_,sc)=>buildGardens(sc),
 centre:(_,sc)=>buildCentre(sc),harbour:buildHarbour,shore:(_,sc)=>shorefront(sc),
 hotels:(_,sc)=>hotels(sc),village:(_,sc)=>coastalVillage(sc),
 parks:(_,sc)=>strandParks(sc),market:(_,sc)=>shellVillage(sc)
}
export const landmarks=layerOrder.map(key=>builders[key])
export function bakeBlock(world:World,id:number):BlockData{
 const out:BlockData={id,meshes:[],lights:[],shades:[],benches:[]}
 const build:StreetBuilder={
  placeBench(a){out.benches.push(a)},
  attach(b,layer=0,range=Infinity,x=0,z=0,role){
   if(!b.count)return
   const data=b.pack(true)
   const opaque=role!=='leaf'&&role!=='skyGlass'&&isFinite(range)&&solidLayer(layer)
   out.meshes.push({data,cut:opaque?packDepth(data):null,layer,range,x,z,role})
  },
  glow(p,r,c,s){out.lights.push([{x:p.x,z:p.z},r,c,s])},
  shade(p,w,d,s){out.shades.push([{x:p.x,z:p.z},w,d,s])}
 }
 const n=id-landmarks.length
 if(n<0)landmarks[id](world,build)
 else if(n<world.blocks.length)buildBlock(world,world.blocks[n],build)
 else buildEasternQuarter(world,precincts[n-world.blocks.length],build)
 return out
}
