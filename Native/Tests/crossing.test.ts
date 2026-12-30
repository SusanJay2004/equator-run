import {test} from 'node:test'
import assert from 'node:assert/strict'
import {tracking,trackList} from '../Sim/crossing'
test('tracking lenses do not roll or cut between the takeoff, swim and running marks',()=>{
 for(const take of trackList){
  let last=tracking(take,0)
  for(let t=1;t<700;t++){
   const v=tracking(take,t)
   assert.ok(v.every(Number.isFinite))
   assert.ok(v[1]>.9&&v[4]>=26&&v[4]<64)
   assert.ok(v.every((x,i)=>Math.abs(x-last[i])<.12))
   last=v
  }
 }
})
