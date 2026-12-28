import test from 'node:test'
import assert from 'node:assert/strict'
import {loadCity} from '../../tools/sg/read'
import {Harbour} from '../Sim/harbour'
import {goldenShoe} from '../../src/sg/island'
import {encodeParcel,decodeTally} from '../Forge/parcel'

test('the street packet carries co-located visual fittings with the original solid mesh',()=>{
 const h=new Harbour(loadCity())
 const jobs=h.plan(goldenShoe,2).filter(j=>j.group==='street')
 let total=0
 const seen=new Set<number>()
 for(const job of jobs){
  const packet=h.draw(job)
  const trim=packet.fixtures||[]
  total+=trim.length
  const raw=encodeParcel(packet,trim)
  assert.equal(decodeTally(raw).trees,trim.length)
  for(const [i,p] of trim.entries()){
   seen.add(p.kind)
   assert.ok(p.kind>=0&&p.kind<12)
   assert.ok(Number.isFinite(p.x+p.y+p.z+p.height+p.yaw))
   assert.ok(p.height>=.5&&p.height<1.6)
   assert.equal(raw.readUInt32LE(raw.length-24*(trim.length-i)+20),p.kind)
   // It is detailing an existing solid object, not a detached collision proxy.
   let delta=Infinity
   for(const surface of packet.surfaces){
    const c=surface.batch.coords
    for(let j=0;j<c.length;j+=5)delta=Math.min(delta,Math.hypot(c[j]-p.x,c[j+2]-p.z))
   }
   assert.ok(delta<2.6,'orphan '+p.kind+' @ '+p.x+','+p.z+' '+delta)
  }
 }
 assert.ok(total>50,'missing instanced fixtures '+total)
 for(const id of [0,1,6,7,8,9])assert.ok(seen.has(id),'absent '+id+' in '+[...seen])
})
