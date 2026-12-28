import test from 'node:test'
import assert from 'node:assert/strict'
import {outfit} from '../Forge/outfit'
import {graded,ready} from '../Forge/grade'

test('distance versions retain the exact outfit, accessories and rig while shedding hidden detail',async()=>{
 await ready
 for(const who of [0,1,4,6,9,10,13,15]){
  const source=outfit(who,2)
  const {mesh}=source.parts[0]
  let limit=mesh.indices.length
  for(const level of [1,0]){
   const dst=graded(source,who,level)
   const {mesh:{tags,indices,dirs,coords},binding}=dst.parts[0]
   assert.deepEqual(source.bones,dst.bones)
   assert.equal(dst.key,'Walker'+(16*level+who))
   assert.ok(indices.length<limit*.686)
   limit=indices.length
   const n=coords.length/5
   assert.ok(n>480&&dirs.length===n*3&&tags.length===n*4&&indices.every(i=>i<n))
   assert.equal(binding!.weights.length,n*4)
   const materials=new Map<number,number>()
   let h0=2,h1=-1
   for(let i=0;i<indices.length;i+=3){
    const id=tags[4*indices[i]+3]
    assert.equal(tags[4*indices[i+1]+3],id)
    assert.equal(tags[4*indices[i+2]+3],id)
    materials.set(id,(materials.get(id)??0)+1)
    const y=coords[indices[i]*5+1]
    h0=Math.min(h0,y);h1=Math.max(h1,y)
   }
   assert.ok(h0<.04&&h1>1.55,[who,level,h0,h1].join(' '))
   assert.ok((materials.get(2)??0)>40,'lost the hair on '+who)
   if([0,13].includes(who))assert.ok((materials.get(45)??0)>12,'lost bag strap')
   if(who===10)assert.ok((materials.get(3)??0)>32,'lost headset')
  }
 }
})
