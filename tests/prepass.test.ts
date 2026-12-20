import {test} from 'node:test'
import assert from 'node:assert/strict'
import {Batch,S} from '../src/geometry'
import {depthMaterial,depthShell} from '../src/prepass'

test('Large opaque faces share the source vertices, with the distant triangles first',()=>{
 const batch=new Batch()
 batch.box(0,2,0,4,4,4,0xdeb785,S.wall)
 batch.box(0,20,0,12,12,12,0xffc288,S.office)
 batch.box(2,2,2,.4,.4,.4,0x222222,S.matte)
 const source=batch.geometry(true)
 const pass=depthShell(source,depthMaterial(),7)!
 assert.equal(pass.near,72)
 assert.equal(pass.far,36)
 assert.equal(pass.mesh.geometry.attributes.position,source.attributes.position)
 const ids=pass.mesh.geometry.index!.array
 assert.ok(ids.slice(0,36).every(i=>i>=24&&i<48))
 assert.ok(ids.slice(36).every(i=>i<24))
 assert.equal(pass.mesh.layers.mask,1<<7)
})
test('All alpha-cut signs, palm fronds and decorative screens remain open',()=>{
 const batch=new Batch()
 for(const id of [S.frond,S.way,S.lit,S.print,S.porcelain,S.signLight,S.festival,S.utility]){
  batch.box(0,4,0,40,8,40,0xffffff,id)
 }
 assert.equal(depthShell(batch.geometry(true),depthMaterial(),7),undefined)
})
