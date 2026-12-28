import test from 'node:test'
import assert from 'node:assert/strict'
import {BoleIndex} from '../Forge/clearance'

function scene(height=1,kind=1,base=0){
 const q=new BoleIndex(12)
 q.add(15.94,base,-.071,height,kind)
 return q
}
test('stairs, low eaves and horizontal panels hit the bole independently of triangle winding',()=>{
 for(const mirror of [1,-1]){
  const t=scene()
  t.test(13,3.4,-1.2*mirror,19,3.4,-1.2*mirror,16,3.4,1.54*mirror,1)
  assert.equal(t.removed,1)
  assert.ok(t.hidden(0))
 }
 const ramp=scene()
 ramp.test(12,1.2,-1,19,4.4,-1,18,4.4,2,1)
 assert.equal(ramp.removed,1)
})
test('trunk radius reaches into the adjacent cell on both sides, not the entire footpath',()=>{
 const wall=scene()
 wall.test(16.1,.5,0,16.1,4,0,16.1,.5,3,3)
 assert.equal(wall.removed,1)
 const far=scene()
 far.test(16.8,.5,0,16.8,4,0,16.8,.5,3,3)
 assert.equal(far.removed,0)
})
test('leave the ground, high decks and trees between structures intact',()=>{
 const q=scene(1.1,0,7)
 for(const y of [0,6.92,7.18,21]){
  q.test(12,y,-4,22,y,-4,16,y,4,4)
 }
 assert.equal(q.removed,0)
 q.test(15.64,7.446,-1.43,16.43,7.446,-1.43,16.43,7.446,1.43,2)
 assert.equal(q.removed,1)
 assert.equal(q.cause[1],2)
 q.test(12,9,-2,21,9,-2,16,9,3,3)
 assert.equal(q.removed,1)
 assert.equal(q.cause[1],2)
})
test('protect the valid neighbouring tree and keep very slender overpasses',()=>{
 const q=scene(1.18,3)
 q.add(19.6,0,1,1.25,1)
 q.test(15.67,8.01,.147,16.34,8.01,.147,15.76,8.01,-.161,1)
 assert.equal(q.removed,1)
 assert.equal(q.hidden(1),false)
})
