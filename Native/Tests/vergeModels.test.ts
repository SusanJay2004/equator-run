import test from 'node:test'
import assert from 'node:assert/strict'
import {fitting,Paint} from '../Forge/streetDetail'
import {prop} from '../Forge/prop'
import {Trim} from '../../src/sg/fixtures'

test('both street detailing distances and the last silhouette share one stable material table',()=>{
 assert.deepEqual(Object.values(Trim),Array.from({length:12},(_,i)=>i))
 for(const [name,kind] of Object.entries(Trim)){
  const lods=fitting(kind)
  const first=prop('Verge'+kind,lods)
  assert.equal(lods.length,3)
  assert.ok(first.raw.equals(prop('Verge'+kind,fitting(kind)).raw))
  const [close,mid,far]=first.faces
  assert.ok(close>mid&&mid>far&&far>0&&close<18500,name+': '+first.faces)
  for(const lod of lods){
   assert.equal(lod.parts[0].name,'Verge')
   assert.equal(lod.parts.length,kind>=2&&kind<=5?2:1)
   for(const {mesh} of lod.parts){
    assert.ok(mesh.coords.length>0&&mesh.coords.every(Number.isFinite))
    assert.ok(mesh.indices.every(i=>i*5<mesh.coords.length))
    const allowed=new Set<number>(mesh===lod.parts[0].mesh?Object.values(Paint):[3,4])
    assert.ok(mesh.tags.every((v,i)=>i%4!==3||allowed.has(v)))
    const {coords:c}=mesh
    for(let i=0;i<c.length;i+=5){
     assert.ok(Math.abs(c[i])<4.6&&Math.abs(c[i+2])<2.05&&c[i+1]>-.21&&c[i+1]<10.89,name+' envelope')
    }
   }
  }
 }
 assert.throws(()=>fitting(12))
})
