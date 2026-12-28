import test from 'node:test'
import assert from 'node:assert/strict'
import {coachDistance} from '../../src/sg/couplers'

test('coupled carriages keep their chord spacing on tight curves and gradients',()=>{
 for(const scale of [.88,1,1.12]){
  const point=(s:number):[number,number,number]=>[13*Math.sin(s*scale/13),.102*s,13*Math.cos(s*scale/13)]
  for(const offset of [-13,7,85])for(const spacing of [12.6,-12.6]){
   const s=coachDistance(point,offset,spacing)
   const a=point(offset),b=point(s)
   assert.ok(Math.abs(Math.hypot(...a.map((x,i)=>x-b[i]))-12.6)<.005)
   assert.equal(Math.sign(s-offset),Math.sign(spacing))
   const c=point(coachDistance(point,offset,spacing,true))
   const d=point(coachDistance(point,offset,-spacing,true))
   assert.ok(Math.abs(Math.hypot(...c.map((x,i)=>x-d[i]))-12.6)<.005)
  }
 }
})
test('tram stop still has exactly one central coach',()=>{
 assert.equal(coachDistance(t=>[t,0,0],17,0),17)
})
