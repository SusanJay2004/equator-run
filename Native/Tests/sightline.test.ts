import {test} from 'node:test'
import assert from 'node:assert/strict'
import {Reaction,reply} from '../Sim/sightline'

test('eye saccades lead neck rotation, then ease off once the lens moves behind',()=>{
 const gaze=new Reaction()
 const move=(az:number,n=1)=>{
  for(let i=0;i<n;i++)gaze.follow(az,.082,1/60)
  return gaze.pose(0,.03,0)
 }
 move(0,24)
 const a=move(.72,3)
 assert.ok(a.x>.8&&a.look>0&&a.look<.19)
 const b=move(.72,70)
 assert.ok(b.look>.36&&b.look<.61)
 assert.ok(b.pitch>.02&&b.y>0)
 const c=move(-.78,120)
 assert.ok(c.look<-.35&&c.x<-.624)
 for(let i=0;i<400;i++){
  let before=gaze.pose(0,.03,0),after=move(2*Math.PI*i/113)
  assert.ok(Math.abs(after.look-before.look)<.066,'neck speed')
  assert.ok(Math.abs(after.x)<=3.5&&Math.abs(after.y)<2.34)
 }
 const d=move(Math.PI,120)
 assert.ok(Math.abs(d.look)<.02&&Math.abs(d.x)<.04)
})
test('a short reply has separated lip closures, ends at rest and avoids a mechanical loop',()=>{
 for(let i=0;i<4;i++){
  const a=Array.from({length:111},(_,k)=>reply(k/60,i))
  assert.equal(a[0],0)
  assert.equal(a.at(-1),0)
  assert.ok(Math.max(...a)>.27&&Math.max(...a)<.69)
  assert.ok(a.some((n,k)=>k>9&&k<49&&n===0))
 }
})
