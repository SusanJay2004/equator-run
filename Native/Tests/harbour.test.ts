import test from 'node:test'
import assert from 'node:assert/strict'
import {loadCity} from '../../tools/sg/read'
import {Harbour} from '../Sim/harbour'
import {goldenShoe} from '../../src/sg/island'

const a=loadCity()
const port=new Harbour(a)
test('native catalogue includes cross-island roads, shopfronts and landmark meshes',()=>{
 const gs=port.layers.map(v=>v.group)
 assert.equal(new Set(gs).size,gs.length)
 for (const name of ['tower1','tower2','tower3','road0','road1','road2','shop','roofs','lobby','street','plaza','pier','display','bridge'])assert.ok(gs.includes(name),name)
 assert.ok(port.city.acts.length>=50)
 assert.ok(port.words.streets.has('Robinson Road'))
 assert.ok(port.words.map.has('KOPI LAB'))
 assert.ok(port.words.map.has('OPEN'))
})
test('Robinson Road has road bed, scale, glass, fixtures, signs and building shells',()=>{
 const work=port.plan(goldenShoe,1)
 assert.ok(new Set(work.map(x=>x.key)).size===work.length)
 let total=0
 const counts:Record<string,number>={}
 const lights=[]
 for(const group of ['road0','tower3','street','lobby','shop','display','plaza']){
  const jobs=work.filter(j=>j.group===group)
  assert.ok(jobs.length,group)
  for (const job of jobs.slice(0,4)){
   const item=port.draw(job)
   assert.equal(item.key,job.key)
   lights.push(...item.bulbs)
   for(const surface of item.surfaces){
    const {coords,dirs,tags,indices}=surface.batch
    assert.equal(coords.length/5,dirs.length/3)
    assert.equal(tags.length/4,dirs.length/3)
    assert.equal(indices.length%3,0)
    assert.ok(coords.every(Number.isFinite))
    assert.ok(indices.every(k=>k>=0&&k<coords.length/5))
    total+=indices.length/3
    counts[job.group]=(counts[job.group]||0)+indices.length/3
   }
   if(counts[group])break
  }
  assert.ok(counts[group]>5,group)
 }
 assert.ok(total>20000)
 assert.ok(lights.length>0)
 console.log('Downtown atlas',work.length,counts,lights.length,'bulbs')
})
