import {test} from 'node:test'
import assert from 'node:assert/strict'
import {BoxGeometry,MeshBasicMaterial,Matrix4} from 'three'
import {capture} from '../Sim/capture'
import {weld} from '../Forge/coachbuild'

test('rigid hardpoints reject dangling parents and align each triangle with UE winding',()=>{
 const mesh=capture(new BoxGeometry(1,1,1),new Matrix4(),new MeshBasicMaterial())
 const joints=[{name:'deck',parent:-1,pos:[0,0,0]},{name:'wheel',parent:0,pos:[0,30,0]}]
 const pieces=[{mesh,bone:1,section:'Shell'},{mesh,bone:0,section:'Glass'}]
 const {payload,tris}=weld('Coach',joints,pieces)
 assert.equal(tris,24)
 assert.equal(payload.subarray(0,4).toString(),'EAR6')
 assert.equal(payload.readInt32LE(13),2)
 assert.equal(payload.readInt32LE(21),2)
 assert.throws(()=>weld('Coach',[joints[0]],pieces))
 assert.throws(()=>weld('Coach',[joints[0],{...joints[1],parent:1}],pieces))
 assert.throws(()=>weld('Coach',joints,[{...pieces[0],mesh:{...mesh,indices:new Uint32Array([0,1,32])}}]))
})
