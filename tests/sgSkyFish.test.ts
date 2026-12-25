import {test} from 'node:test'
import assert from 'node:assert/strict'
import {school} from '../src/sg/skyFish'
import {fleetSize,type LED} from '../src/constellations'

test('Both colours of the ambient aerial fleet fit the bay and move continuously',()=>{
 const p:LED=[0,0,0,0,0],q:LED=[0,0,0,0,0]
 assert.equal(fleetSize,2400)
 const points=new Set<string>()
 let bound=0
 for(let t=48;t<=67;t+=.174)for(let i=0;i<fleetSize;i++){
  school(t,i,p)
  school(t+1/60,i,q)
  assert.ok(p.every(Number.isFinite)&&p[4]>.2)
  assert.ok(Math.abs(p[0])<79&&Math.abs(p[1])<46&&Math.abs(p[2])<46)
  if(t===48){
   assert.ok(i<fleetSize/2?(p[3]>>16)==255:(p[3]&255)>189)
   points.add(p.slice(0,3).map(n=>Math.round(100*n)).join(','))
  }
  bound=Math.max(bound,Math.hypot(p[0]-q[0],p[1]-q[1],p[2]-q[2]))
 }
 assert.equal(points.size,fleetSize)
 assert.ok(bound>.12&&bound<.793)
})
