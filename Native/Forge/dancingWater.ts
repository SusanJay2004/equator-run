import type * as T from 'three'
import {RailArchive} from './railCurve'
import {encodeParcel} from './parcel'
import type {Clockwork} from '../Sim/harbour'
import type {TilePacket} from '../../src/sg/tilePackets'

export const rotorKeys=['Flyer','Pod','Globe'] as const
type Part={x:number,y:number,z:number,bytes:Buffer}
type Emitter={x:number,z:number,count:number,particles:Float32Array}
export class DancingWater implements Clockwork{
 readonly rail=new RailArchive()
 readonly rigs=new Map<string,Part>()
 readonly springs:Emitter[]=[]
 rotate(name:string,m:T.Matrix4,surface:TilePacket['surfaces'][number]){
  const key=name.slice(5)
  if(this.rigs.has(key)){
   if(key==='Pod')return
   throw Error('Duplicate dynamic feature '+name)
  }
  const [x,y,z]=m.elements.slice(12,15)
  const bytes=encodeParcel({key,surfaces:[surface],bulbs:[],walls:[]})
  this.rigs.set(key,{x,y,z,bytes})
 }
 spring(x:number,z:number,g:T.BufferGeometry){
  const source=g.getAttribute('position'),flight=g.getAttribute('impulse'),seed=g.getAttribute('seed')
  const n=source.count
  if(!n||n!==flight.count||n!==seed.count||n>100000)throw Error('Invalid jet shape')
  const payload=new Float32Array(n*10)
  // Kept in survey metres. Interleave each emitter so reduced-detail
  // displays can skip samples without dropping a whole fountain.
  for(let j=0;j<n;j++){
   const i=g.index?.getX(j)??j
   payload.set([source.getX(i),source.getY(i),source.getZ(i),
    flight.getX(i),flight.getY(i),flight.getZ(i),
    seed.getX(i),seed.getY(i),seed.getZ(i),seed.getW(i)],j*10)
   if(seed.getY(i)<.001)throw Error('Flight time')
  }
  if(!payload.every(Number.isFinite))throw Error('Nonfinite water path')
  this.springs.push({x,z,count:n,particles:payload})
 }
 encode(){
  if(this.rigs.size!==rotorKeys.length||!this.springs.length)throw Error('Incomplete waterfront')
  const intro=Buffer.alloc(12)
  intro.write('EAM6',0,'ascii')
  intro.writeUInt32LE(this.springs.length,4)
  intro.writeUInt32LE(this.rigs.size,8)
  const bins:Buffer[]=[intro]
  for(const name of rotorKeys){
   const {x,y,z,bytes}=this.rigs.get(name)!,head=Buffer.alloc(16)
   head.writeFloatLE(x);head.writeFloatLE(y,4);head.writeFloatLE(z,8)
   head.writeUInt32LE(bytes.length,12)
   bins.push(head,bytes)
  }
  for(const {x,z,count,particles} of this.springs){
   const head=Buffer.alloc(12)
   head.writeFloatLE(x);head.writeFloatLE(z,4);head.writeUInt32LE(count,8)
   bins.push(head,Buffer.from(particles.buffer))
  }
  return Buffer.concat(bins)
 }
}
