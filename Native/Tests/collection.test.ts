import {test} from 'node:test'
import assert from 'node:assert/strict'
import {garb,aliases,joints} from '../Forge/tailor'
import {collection} from '../../src/wardrobe'

test('each wardrobe keeps its 27 control joints, cloth pivots, distinct pattern and readable name',()=>{
 for(const id of process.env.EQUATOR_LONG?[0,1,2,3]:[0]){
  const cuts=new Set<string>(),numbers=new Set<number>()
  let before=''
  for(let j=0;j<collection.length;j++){
   const r=garb(id,j)
   const name=r.payload.subarray(8,8+r.payload.readUInt32LE(4)).toString('ascii')
   assert.equal(name,'Suit'+aliases[id]+(j?'K'+j:''))
   const s=JSON.stringify(r.bones)
   if(before)assert.equal(s,before)
   before=s
   assert.deepEqual(r.bones.slice(0,27),joints(id))
   assert.equal(r.bones.length,id===2?42:40)
   assert.equal(r.bones.filter(b=>b.name.startsWith("air_")).length,13)
   assert.ok(r.labels>25)
   assert.ok(r.bounds[0]>-5&&r.bounds[1]<226)
   cuts.add(name);numbers.add(r.tris)
  }
  assert.equal(cuts.size,8)
  assert.ok(numbers.size>=6)
 }
})
