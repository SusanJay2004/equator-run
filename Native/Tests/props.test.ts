import {test} from 'node:test'
import assert from 'node:assert/strict'
import {handheld} from '../Forge/handheld'
import {Vector3} from 'three'

test('hand fixtures share cuff positions, render anchors and finite material coordinates',()=>{
 const all=handheld()
 const reach:Record<string,[number,number]>={
  Kestrel:[.64,.72],Hurricane:[.353,.417],Spindle:[.488,.566],
  GuardL:[.115,.15],GuardR:[.115,.15],GraspL:[.14,.182],GraspR:[.14,.182]
 }
 assert.deepEqual(all.map(r=>r.name).sort(),Object.keys(reach).sort())
 for(const {name,mesh} of all){
  const {coords:c,indices:f}=mesh
  assert.ok(c.every(Number.isFinite))
  assert.ok(f.length>200)
  let radius=0
  for(let i=0;i<c.length;i+=5)radius=Math.max(radius,new Vector3(...c.subarray(i,i+3)).length())
  const [near,far]=reach[name]
  assert.ok(radius>=near&&radius<=far,name+' '+radius)
 }
})
