import {test} from 'node:test'
import assert from 'node:assert/strict'
import {Batch,type V} from '../../src/geometry'
import {lights} from '../../src/sg/vehicleLamps'
import {crest} from '../../src/sg/carDetails'

test('optical assemblies sit on the bumper and preserve both beam and turn signals',()=>{
 for(const id of [0,1,2,3,4,5,6,7,14,15,16,17]){
  for(const sign of [-1,1]){
   for(const lod of [0,1,2]){
    const b=new Batch()
    const surface=(x:number,y:number,out=0):V=>[.916*x,.249+y*.753,sign*(1.99-.137*x*x+out)]
    lights(b,id,lod,sign<0,surface)
    const g=b.pack()
    const tags=new Set<number>()
    let lenses=0
    for(let i=0;i<g.tags.length/4;i++){
     const k=g.tags[4*i+3]
     tags.add(k)
     const x=g.coords[i*5],y=g.coords[i*5+1],z=g.coords[i*5+2]
     assert.ok(Number.isFinite(x+y+z))
     if(k===253||k===254){
      const v=z*sign-1.99+.137*(x/.916)**2
      assert.ok(v>-.027&&v<.148)
      lenses++
     }
    }
    assert.ok(tags.has(sign<0?6:7)&&tags.has(8))
    if(lod===0)assert.ok(lenses>12)
    if(lod===2)assert.equal(lenses,0)
    assert.ok(g.indices.length<3*24000)
   }
  }
 }
})

test('inlaid badges attach to the body and stay inside their chrome bezel',()=>{
 const b=new Batch()
 for(const side of [-1,1])for(let i=0;i<4;i++)crest(b,0,.718,side*2.235,side,i)
 const g=b.pack()
 let near=0,far=0
 for(let j=0;j<g.coords.length;j+=5){
  const x=g.coords[j],y=g.coords[j+1]-.718,z=g.coords[j+2]
  assert.ok(Math.abs(x)<.068&&Math.abs(y)<.053)
  const d=Math.abs(z)-2.235
  if(d<-.006)near++
  if(d>.006)far++
  assert.ok(d>-.099&&d<.035)
 }
 assert.ok(near>24&&far>24)
})
