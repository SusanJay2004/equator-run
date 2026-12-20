import {test} from 'node:test'
import assert from 'node:assert/strict'
import {Sight} from '../src/sight'
import type {World,Building} from '../src/world'
import {RNG,TAU,sin,cos} from '../src/math'

function box(x:number,z:number,w:number,d:number,h:number):Building{
 return {style:'mall',x,z,w,d,h,seed:1,side:1}
}
function horizon(buildings:Building[]){
 const world={buildings} as World
 const s=new Sight(world)
 s.update({x:0,y:2,z:0})
 return s
}
test('Hides a distant object behind sufficiently tall walls in each quadrant, keeping the foreground and skyline',()=>{
 for(let i=0;i<64;i++){
  const x=cos(i*TAU/64),z=sin(i*TAU/64)
  const sight=horizon([box(x*21,z*21,8,8,9)])
  assert.ok(sight.object(x*57,z*57,6,1.44),'Behind wall '+i)
  assert.ok(!sight.object(x*57,z*57,33,1))
  assert.ok(!sight.object(x*9,z*9,1,.5))
  assert.ok(!sight.object(-x*26,-z*26,2,1))
  assert.ok(!sight.object(0,0,8,4))
  sight.update({x:0,z:0,y:22})
  assert.ok(!sight.object(x*57,z*57,2,1))
 }
})
test('A gap as narrow as the width of a person leaves the far object visible',()=>{
 for(const width of [.27,.5,1.7,3.5]){
  const s=horizon([box(-7-width,17,14,7,14),box(7+width,17,14,7,14)])
  assert.ok(s.object(13,61,9,1))
  assert.ok(!s.object(0,61,9,3))
 }
})
test('Independent ray tests of 3D bounds across cached eye positions. Never hide partially visible boxes',t=>{
 const rng=new RNG(78191)
 const solids=Array.from({length:39},()=>box(rng.range(-138,138),rng.range(-138,138),rng.range(7,26),rng.range(6,29),rng.range(4,45)))
 const s=horizon(solids)
 let culled=0
 for(let i=0;i<3400;i++){
  const x=rng.range(-245,245),z=rng.range(-245,245),y=rng.range(.5,74)
  const eye={x:rng.range(-.111,.111),z:rng.range(-.111,.111),y:2+rng.range(-.111,.111)}
  s.update(eye)
  const x1=x+rng.range(1,38),z1=z+rng.range(1,38)
  if(!s.blocks(x,z,x1,z1,y))continue
  culled++
  for(const X of [x,x1,(x+x1)*.5])for(const Z of [z,z1,(z+z1)*.5]){
   let covered=false
   for(const w of solids){
    const a=(w.x-w.w*.5-eye.x)/(X-eye.x),b=(w.x+w.w*.5-eye.x)/(X-eye.x)
    const c=(w.z-w.d*.5-eye.z)/(Z-eye.z),d=(w.z+w.d*.5-eye.z)/(Z-eye.z)
    const start=Math.max(Math.min(a,b),Math.min(c,d),0)
    const end=Math.min(Math.max(a,b),Math.max(c,d),1)
    if(start<end&&eye.y+start*(y-eye.y)<w.h){covered=true;break}
   }
   assert.ok(covered,'False positive '+i)
  }
 }
 assert.ok(culled>400)
 t.diagnostic('culled '+culled+' of 3400')
})
