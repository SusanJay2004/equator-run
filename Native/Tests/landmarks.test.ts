import assert from 'node:assert/strict'
import test from 'node:test'
import {loadCity} from '../../tools/sg/read'
import {Harbour} from '../Sim/harbour'

const port=new Harbour(loadCity())
function visit(i:number) {
 const site=port.city.acts[i]
 return port.draw({x:site.x,z:site.z,key:'site_'+i,group:'site',side:site.r,weight:1})
}
test('Singapore Flyer has 28 upright capsules positioned about its hub',()=>{
 const flyer=visit(187)
 const capsules=flyer.surfaces.filter(v=>v.batch.tags.length===flyer.surfaces.at(-1)?.batch.tags.length)
 assert.equal(capsules.length,28)
 const parts=capsules.map(({batch})=>[0,1,2].map(k=>{
   let l=Infinity,h=-Infinity
   for(let i=k;i<batch.coords.length;i+=5){l=Math.min(l,batch.coords[i]);h=Math.max(h,batch.coords[i])}
   return (l+h)*.5
 }))
 const y=parts.map(p=>p[1])
 assert.ok(Math.max(...y)-Math.min(...y)>135)
 assert.ok(Math.min(...y)>0)
 assert.ok(parts.every(p=>Math.hypot(p[0]-port.city.acts[187].x,p[2]-port.city.acts[187].z)<135))
 assert.equal(port.d.scene.children.length,0)
})
test('Sentosa, the retractable roof and public housing play lot are cleanly detached',()=>{
 for(const idx of [215,317,332]){
  const site=visit(idx)
  assert.ok(site.surfaces.length)
  assert.ok(site.surfaces.every(q=>q.batch.coords.every(Number.isFinite)))
  assert.equal(port.d.scene.children.length,0)
  assert.equal(port.d.covers.size,0)
 }
})
