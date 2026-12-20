import {test} from 'node:test'
import assert from 'node:assert/strict'
import {fleet,touchesSailboat} from '../src/roadstead'
import {World,water} from '../src/world'
import {Driver,neutral} from '../src/vehicles'
import {heading,offset} from '../src/math'
const world=new World()
test('All three moored sailing vessels stop a launch and have an unobstructed fairway',()=>{
 let contacts=0
 for(const k of fleet){
  assert.ok(water(k.x,k.z)&&touchesSailboat(k))
  assert.ok(world.inside(k,1,1))
  for(let i=0;i<12;i++){
   const angle=k.yaw+i*Math.PI/6
   const q=offset(k,angle,32*k.k)
   assert.ok(!touchesSailboat(q),'Approach must begin in open water')
   const yaw=heading(q,k)
   const p=new Driver({...q,yaw,y:-1.71})
   p.mode='boat'
   let hit=false
   for(let j=0;j<90*6;j++){
    p.update(world,{...neutral(),gas:1},0,1/90)
    assert.ok(!touchesSailboat(p)&&!p.drowned)
    if(p.impact){hit=true;contacts++;break}
   }
   assert.ok(hit,'No contact from direction '+i+' at '+k.x)
  }
  for(const side of [-1,1]){
   for(let n=-25;n<25;n+=.21){
    const q=offset(k,k.yaw,n*k.k,side*(5.28*k.k+3))
    assert.ok(!touchesSailboat(q))
   }
  }
 }
 assert.equal(contacts,36)
})
