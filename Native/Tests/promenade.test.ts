import {test} from 'node:test'
import assert from 'node:assert/strict'
import {loadCity} from '../../tools/sg/read'
import {Harbour} from '../Sim/harbour'
import {DancingWater,rotorKeys} from '../Forge/dancingWater'
import {decodeTally} from '../Forge/parcel'

test('globe, wheel, cab and point emitters separate cleanly from static Singapore streets',()=>{
 const port=new Harbour(loadCity()),deck=new DancingWater()
 const missions=port.city.acts.map((a,i)=>({...a,i})).filter(a=>
  Math.hypot(a.x+3427,a.z-3246)<2||Math.hypot(a.x-1238,a.z+377)<2||Math.hypot(a.x-279,a.z+87)<1)
 const counts=[]
 for(const {x,z,r,i} of missions){
  const req={x,z,side:r,weight:1,key:'site_'+i,group:'site'}
  const whole=port.draw(req)
  const pack=port.draw(req,deck)
  const triangles=(o:typeof pack)=>o.surfaces.reduce((n,p)=>n+p.batch.indices.length/3,0)
  counts.push(triangles(whole)-triangles(pack))
 }
 assert.equal(deck.rigs.size,3)
 for(const key of rotorKeys)assert.ok(decodeTally(deck.rigs.get(key)!.bytes).indices>89)
 const rig=[...deck.rigs.entries()].reduce((a,[k,v])=>a+decodeTally(v.bytes).indices/3*(k==='Pod'?28:1),0)
 assert.equal(counts.reduce((a,b)=>a+b,0),rig)
 assert.ok(deck.springs.some(j=>j.count===1442&&Math.abs(j.x-279)<1))
 assert.ok(deck.springs.some(j=>j.count>=3200&&j.x< -3400))
 const bytes=deck.encode()
 assert.equal(bytes.toString('ascii',0,4),'EAM6')
 assert.equal(bytes.readUInt32LE(4),deck.springs.length)
 assert.equal(bytes.readUInt32LE(8),3)
 assert.ok(bytes.length>170000)
 assert.equal(port.d.scene.children.length,0)
})
