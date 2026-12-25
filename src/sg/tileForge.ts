import * as T from 'three'
import {Batch,unpack} from '../geometry'
import {Atlas} from './atlas'
import {siloso} from './siloso'
import {palawan} from './palawan'
import {nationalStadium} from './stadium'
import {mcCallum} from './canopy'
import {laupasat} from './laupasat'
import {gardens} from './gardens'
import {university,nanyang} from './campus'
import {merlion} from './merlion'
import {marina} from './marina'
import {skyResort} from './sands'
import {tropical} from './tropical'
import {collyer} from './collyer'
import {quay} from './quay'
import {Monuments} from './atelier'
import {Roadbed} from './roadbed'
import {buildings,reliefModel} from './buildings'
import {avenues} from './avenues'
import {shopping} from './promenade'
import {fixtures} from './fixtures'
import {jetties} from './docks'
import {skywalks} from './walkways'
import {Streams,Chunk,type TileJob} from './stream'
import {StreetLights} from './lights'
import {Fabric} from './fabric'
import {L,type Optics} from './optics'
import {Lettering} from './wordmarks'
import {orderSurfaces,type Shell} from './sight'
import type {DistrictSetup,TilePacket} from './tilePackets'

/** A render-free destination for the ordinary city builders. Placing a
 * fixture also collects its lamps. Back on the main thread this packet
 * acquires its GPU resources, lights, occluders and colliders together. */
class Capture extends Chunk{
 constructor(d:Optics,readonly ids:T.Material[],readonly packet:TilePacket){super(d)}
 override blockers(blocks:Shell[]){this.packet.walls.push(...blocks)}
 override static(b:Batch,m:T.Material,layer:number=L.solid,order=0,custom=false,range=Infinity){
  if(!b.count)return
  const material=this.ids.indexOf(m)
  if(material===-1)throw Error('Unknown surface material')
  const batch=b.pack(true)
  const sort=(layer===L.solid||layer===L.small)&&!m.transparent&&batch.indices.length>=2400
  const counts=sort?orderSurfaces(unpack(batch)):undefined
  this.packet.surfaces.push({batch,material,layer,order,custom,range,counts})
  return undefined
 }
}
// Use the original layer functions and atlas UVs. The worker never needs a
// DOM, canvas, GPU, fonts, network connection or copy of any image.
export function factory(a:Atlas,setup:Omit<DistrictSetup,'files'>){
 const d={u:{}} as Optics,stream=new Streams(d),f=new Fabric(d)
 const r=new Roadbed(a),plant=f.greens
 const words=Object.assign(Object.create(Lettering.prototype),{map:setup.plates,streets:setup.streets}) as Lettering
 const lights={put(chunk:Chunk,x:number,y:number,z:number,r:number,c:number,power=1){
  const {bulbs}=(chunk as Capture).packet
  bulbs.push({x,y,z,r,c,power})
 }} as StreetLights
 buildings(stream,f,a,words)
 const asphalt=avenues(stream,f,r)
 jetties(stream,f,a)
 fixtures(stream,r,f,words,lights,plant)
 shopping(stream,a,f,words,lights,plant)
 // The bridges depend on which building shells existed at survey time.
 reliefModel.clear()
 for(const id of setup.bridges)reliefModel.add(id)
 skywalks(stream,a,r,f,words,plant)
 for(const id of setup.custom)reliefModel.add(id)
 const city=new Monuments(r,f,words,lights,plant)
 gardens(city);marina(city);quay(city);collyer(city);tropical(city);skyResort(city);merlion(city)
 university(city);nanyang(city);palawan(city);siloso(city);nationalStadium(city);laupasat(city);mcCallum(city)
 const designs=city.designs()
 const ids=[f.standard,f.walls,plant,asphalt,f.laminate]
 const make=new Map(stream.list.map(l=>[l.group,l.build]))
 return (job:TileJob)=>{
  const packet:TilePacket={key:job.key,surfaces:[],walls:[],bulbs:[]}
  const tile=new Capture(d,ids,packet)
  if(job.group.startsWith('site/')){
   const site=designs.find(v=>v.job?.key===job.key)
   if(!site)throw Error('Missing resident landmark '+job.key)
   const room=city.stage(tile)
   site.draw(room)
   if(room.tick.length)throw Error('Animated district model '+job.key)
   room.finish()
   packet.guests=room.people
   tile.dispose()
   return packet
  }
  const draw=make.get(job.group)
  if(!draw)throw Error('Unknown district layer '+job.group)
  draw(tile,job)
  return packet
 }
}
