import test from 'node:test'
import assert from 'node:assert/strict'
import {guides,uncovered} from '../Forge/barber'

test('civilians keep the sewn brim and exposed locks except under a sealed hood',()=>{
 assert.deepEqual(uncovered,[0,1,2,3,4,5,6,8,9,10,11,12,13,14,15])
 for(let i=0;i<16;i++){
  const cut=guides(i)
  if(!uncovered.includes(i)){assert.deepEqual(cut,[]);continue}
  assert.ok(cut.length>([6,8,9,15].includes(i)?42:110)&&cut.length<1000,String(i))
  for(const g of cut){
   assert.ok(g.p.length>=3&&g.p.every(a=>a.every(Number.isFinite)))
   assert.ok(g.spread>.12&&g.spread<26)
   assert.ok(g.depth>.1&&g.depth<26)
  }
  assert.ok(cut.some(a=>a.spread>6.))
  assert.deepEqual(guides(i),cut)
 }
})
