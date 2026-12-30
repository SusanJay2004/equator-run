import test from 'node:test'
import assert from 'node:assert/strict'
import {CrownIndex} from '../Forge/crownRoom'
function stand(x=0,y=0,z=0,k=0,s=1){
 const a=new CrownIndex(1)
 a.plant(x,y,z,k,s)
 return a
}
test('a bridge above the stem still cuts the crown when the trunk test passes',()=>{
 for(const sign of [-1,1]){
  const a=stand(15.99,0,15.96)
  a.slab(14,9,13,17,9.5,13,16,9.5,19,1.18)
  assert.ok(a.size(0)<.56&&a.size(0)>.4)
  const same=stand(15.99,0,15.96,0,a.size(0))
  same.slab(14,9,13,16,9.5,19,17,9.5,13,1.18)
  assert.equal(same.size(0),a.size(0))
  const b=stand(0)
  b.slab(7*sign,7,-5,7*sign,7,5,13*sign,7,1,1.18)
  assert.ok(b.size(0)>.64&&b.size(0)<.75)
 }
})
test('retain ground avenues, tall viaducts, distant palms and clearance over a sloping deck',()=>{
 const g=stand(0,3)
 for(const y of [0,3.15,23.8])g.slab(-9,y,-8,9,y,-8,0,y,9,1.18)
 assert.equal(g.size(0),1)
 const palm=stand(15.1,0,0,3)
 palm.slab(0,4,-5,9,6,-5,9,7,2,.48)
 assert.equal(palm.size(0),1)
 const cut=stand()
 cut.slab(-1,2,-1,1,2,-1,0,2,2,.48)
 assert.equal(cut.size(0),0)
})
