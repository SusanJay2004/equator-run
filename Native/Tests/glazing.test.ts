import test from 'node:test'
import assert from 'node:assert/strict'
import {Batch} from '../../src/geometry'
import {trafficShell} from '../Forge/glazing'
import {prop} from '../Forge/prop'

test('each traffic face belongs to one layer, even when the distant window is opaque',()=>{
 const b=new Batch()
 b.box(0,1,0,2,1,3,0x814322,1)
 b.box(0,1.7,0,1.8,.5,2,0x232831,21)
 b.box(0,1.5,1,.6,.2,.3,0x161922,23)
 const full=b.pack(),p=trafficShell(8,full)
 assert.deepEqual(p.map(t=>t.name),['Bodywork','Windscreen'])
 assert.equal(p[0].mesh.indices.length+p[1].mesh.indices.length,full.indices.length)
 assert.ok(p[1].mesh.indices.length>0)
 for(const [i,x] of p.entries())for(const j of x.mesh.indices)
  assert.equal(x.mesh.tags[4*j+3]===21,!!i)
 b.box(0,1,0,1,1,1,0x181829,2)
 const far=trafficShell(8,b.pack())
 assert.equal(far[1].mesh.indices.length,0)
 assert.equal(far[1].mesh.coords.length,0)
 assert.ok(prop('Cab8',[{screen:1,parts:p},{screen:.1,parts:far}]).raw.length)
})
