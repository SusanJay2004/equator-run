import {test} from 'node:test'
import assert from 'node:assert/strict'
import {Batch,unpack,type BatchData} from '../src/geometry'
import {blocks} from '../src/sg/sectorBlocks'

function street(n:number,pitch:number){
 const b=new Batch()
 for(let j=0;j<n;j++)for(let i=0;i<n;i++){
  const x=pitch*i,z=pitch*j,tag=21+(i+j)%10
  b.box(x,1,z,1.021,.705,.22,0xf98472,tag,.331*i)
  b.tri([x,2,z],[x+.42,1.83,z],[x-.42,1.83,z],0xfffff1,tag+3)
  b.tube([x,.713,z],[x,1.804,z],.05,0x10201f,tag,6)
 }
 return b.pack(true)
}
function records(b:BatchData){
 const out:string[]=[],s=b.indices
 for(let i=0;i<s.length;){
  const a=s[i],last=s[i+3]===a&&s[i+2]===s[i+4]?6:3
  let line=''
  for(let j=i;j<i+last;j++){
   const n=s[j]
   assert.ok(n<b.coords.length/5)
   line+=b.coords.subarray(5*n,5*n+5)+'|'+b.dirs.subarray(3*n,3*n+3)+'|'+b.tags.subarray(4*n,4*n+4)+';'
  }
  out.push(line)
  i+=last
 }
 return out
}
test('dense blocks keep every complete face, winding, normal, atlas coordinate and material',()=>{
 const original=street(23,4.28),before=records(original).sort()
 const parts=blocks(original)
 assert.ok(parts.length>=3&&parts.length<=16)
 assert.deepEqual(parts.flatMap(records).sort(),before)
 assert.ok(parts.every(p=>p.coords.length<original.coords.length*.55))
 const transfer=new Set<ArrayBufferLike>()
 for(const part of parts){
  const g=unpack(part),a=g.boundingBox!.clone()
  g.computeBoundingBox()
  assert.ok(g.boundingBox!.equals(a))
  for(const b of [part.coords,part.dirs,part.tags,part.indices])transfer.add(b.buffer)
  g.dispose()
 }
 assert.equal(transfer.size,parts.length*4)
})
test('small fixtures and dense but compact objects remain one unmodified draw',()=>{
 for(const data of [street(3,36),street(23,.4)]){
  const parts=blocks(data)
  assert.equal(parts.length,1)
  assert.equal(parts[0],data)
 }
})
