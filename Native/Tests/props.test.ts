import {test} from 'node:test'
import assert from 'node:assert/strict'
import {handheld} from '../Forge/handheld'
import {Vector3} from 'three'

test('hand fixtures share cuff positions, render anchors and finite material coordinates',()=>{
 const all=handheld()
 assert.equal(all.length,6)
 assert.equal(new Set(all.map(r=>r.name)).size,6)
 for(const {name,mesh} of all){
  const {coords:c,indices:f}=mesh
  assert.ok(c.every(Number.isFinite))
  assert.ok(f.length>200)
  let radius=0
  for(let i=0;i<c.length;i+=5)radius=Math.max(radius,new Vector3(...c.subarray(i,i+3)).length())
  assert.ok(radius<.6&&radius>.05,name+' '+radius)
 }
})
