import {test} from 'node:test'
import assert from 'node:assert/strict'
import {devicePreset,adapt} from '../src/sg/adapter'

test('An ordinary desktop does not hide a weak adapter behind lots of RAM',()=>{
 const deck=devicePreset(false,false,'ANGLE (Intel, Intel(R) UHD Graphics 770 Direct3D11 vs_5_0)')
 assert.equal(deck.q,0)
 assert.ok(deck.scale>=.74&&deck.scale<=.87)
 for(const name of ['Apple M3','Intel(R) Arc(TM) A770','NVIDIA GeForce RTX 4060 Laptop GPU','AMD Radeon RX 7600','']){
  assert.deepEqual(devicePreset(false,false,name),{q:2,scale:1})
 }
 assert.equal(devicePreset(false,true,'').q,1)
 assert.equal(devicePreset(true,true,'').q,0)
 assert.equal(devicePreset(false,false,'ANGLE (Google, Vulkan SwiftShader Device)').q,0)
})

test('Frame pacing recovers on sustained headroom and ignores a single hitch',()=>{
 const p=devicePreset(false,false,'Intel(R) UHD Graphics')
 const r={low:0,high:0,fps:15}
 assert.equal(adapt(p,r),false)
 r.fps=44
 assert.equal(adapt(p,r),false)
 const start=p.scale
 r.fps=27
 for(let j=0;j<12;j++)adapt(p,r)
 assert.equal(p.q,0)
 assert.ok(p.scale<start&&p.scale>=.58)
 const bottom=p.scale
 r.fps=60
 for(let j=0;j<12;j++)assert.equal(adapt(p,r),false)
 assert.equal(adapt(p,r),true)
 assert.ok(p.scale>bottom)
 for(let j=0;j<80;j++)adapt(p,r)
 assert.equal(p.scale,1)
})
