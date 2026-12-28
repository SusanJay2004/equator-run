import {test} from 'node:test'
import assert from 'node:assert/strict'
import {L} from '../../src/sg/optics'
import {Batch} from '../../src/geometry'
import {encodeParcel} from '../Forge/parcel'
import {partsOf,span} from '../Forge/decks'
import {decodeSolid} from '../Sim/decode'
import {Pavement} from '../../src/sg/pavement'
import type {TilePacket} from '../../src/sg/tilePackets'

function make(){
 const face=(layer:number,y:number,material=0,tag=1,custom=false)=>{
  const b=new Batch()
  b.quad([-3,y,-3],[-3,y,3],[3,y,3],[3,y,-3],0xfffaf3,tag)
  return {batch:b.pack(true),layer,material,order:0,custom,range:20}
 }
 return {key:'test',bulbs:[],walls:[],surfaces:[
  face(L.garden,3),face(L.road,1,3),face(L.glass,1.6,4,144),face(L.small,2,0,144),
  face(L.cover,1.23),face(L.shade,2.4),face(L.solid,2.2,1,14,true),
 ]} satisfies TilePacket
}
test('surface spans keep true centimetre grades while ignoring decorative planes',()=>{
 const packet=make(), meta=partsOf(packet,4)
 assert.equal(meta.length,5)
 assert.deepEqual(meta.map(q=>q.first),[6,12,18,24,36])
 assert.deepEqual(meta.map(q=>q.kind),[1,2,0,0,2])
 const zones=meta.map(m=>span(m))
 const data=decodeSolid(encodeParcel(packet),Buffer.concat(zones))
 assert.equal(data.length,zones.length)
 const world=new Pavement()
 const remove=data.map(v=>world.packed(v))
 world.update({x:0,z:0})
 assert.ok(Math.abs(world.surface(0,0,1.95,.5)!-2.2)<1e-6)
 assert.ok(Math.abs(world.surface(0,0,1.53,.2)!-1.6)<1e-6)
 assert.equal(world.surface(0,0,1.53,.2,4,true),1)
 remove.forEach(f=>f())
 assert.equal(world.surface(0,0,1),-Infinity)
})
test('a mismatched index must not install partial walls',()=>{
 const p=make(), row=partsOf(p,0)[0]
 assert.throws(()=>decodeSolid(encodeParcel(p),span({...row,first:736})),/range/)
})
