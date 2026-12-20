import {test} from 'node:test'
import assert from 'node:assert/strict'
import {Batch,S} from '../src/geometry'
import {cityFragment} from '../src/shaders'
import {detailPass,groupSurfaces,mixedPass,shorePass,streetPass,surfacePass} from '../src/surfacePass'

test('Every city surface routes to the matching branch of its shader',()=>{
 const start=cityFragment.indexOf('switch(id)')
 const end=cityFragment.indexOf('default: rgb',start)
 assert.ok(start>0&&end>start)
 const [sea,detail,main]=cityFragment.slice(start,end).split(/#elif defined\(ER_DETAIL\)|^ #else$/m)
 const coverage=new Set<number>([S.matte,S.flag,S.buoy])
 for(const [body,pass] of [[sea,shorePass],[detail,detailPass],[main,streetPass]] as const){
  const ids=[...body.matchAll(/case (\d+):/g)].map(m=>Number(m[1]))
  assert.ok(ids.length)
  for(const id of ids){
   assert.equal(surfacePass[id],pass,'Wrong pass for surface '+id)
   assert.ok(!coverage.has(id),'Duplicate surface '+id)
   coverage.add(id)
  }
 }
 assert.deepEqual(coverage,new Set(Object.values(S)))
})

function strip(ids:readonly number[],packed=true){
 const b=new Batch()
 for(let i=0;i<ids.length;i++)b.tile(i,.52,0,1,1,0xcdac87,ids[i])
 return b.geometry(packed)
}

test('Single-pass and simple matte models need no new group, index upload or draw',()=>{
 for(const packed of [false,true])for(const [id,pass] of [[S.matte,streetPass],[S.porcelain,streetPass],[S.blinds,detailPass],[S.sea,shorePass],[S.swell,shorePass]]){
  const g=strip([id,S.matte,id],packed)
  const before=g.index!.array.slice()
  assert.equal(groupSurfaces(g),pass)
  assert.equal(g.groups.length,0)
  assert.equal(g.index!.version,0)
  assert.deepEqual(g.index!.array,before)
 }
})

test('Mixed 16-bit and 32-bit batches keep every triangle, shared vertices and stable order per pass',()=>{
 for(const n of [4,16386])for(const compact of [true,false]){
  const ids=Array.from({length:n},(_,j)=>[S.pool,S.grille,S.hdb,S.matte,S.parlour,S.forest,S.fanlight][j%7])
  const g=strip(ids,compact)
  const before=g.index!.array.slice(),tag=g.attributes.surface,vertices=g.attributes.position
  const expected=[[],[],[]] as number[][]
  for(let j=0;j<before.length;j+=3){
   const pass=surfacePass[tag.getX(before[j])]
   expected[pass].push(before[j],before[j+1],before[j+2])
  }
  assert.equal(groupSurfaces(g),mixedPass)
  assert.equal(groupSurfaces(g),mixedPass)
  assert.equal(g.attributes.position,vertices)
  assert.equal(g.index!.version,1)
  assert.equal(g.groups.length,3)
  assert.equal(before.constructor,g.index!.array.constructor)
  let done=0
  for(const {start,count,materialIndex} of g.groups){
   assert.equal(start,done)
   assert.deepEqual([...g.index!.array.subarray(start,start+count)],expected[materialIndex!])
   done+=count
  }
  assert.equal(done,before.length)
 }
 const g=strip([S.sea,S.matte,S.onyx])
 assert.equal(groupSurfaces(g),mixedPass)
 assert.deepEqual(g.groups.map(a=>[a.materialIndex,a.count]),[[shorePass,12],[detailPass,6]])
})
