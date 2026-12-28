import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {Batch} from '../../src/geometry'
import {signalHead} from '../../src/sg/beacons'
import {F} from '../../src/sg/fabric'
import {aspect,trafficPhase} from '../../src/sg/traffic'

test('the three traffic lenses survive vertex packing as different codes from bottom to top',()=>{
 for(const axis of [true,false]){
  const b=new Batch()
  signalHead(b,0,0,0,axis)
  const {coords,tags}=b.pack()
  const lights=[]
  for(let i=0;i<tags.length;i+=16){
   if(tags[i+3]!== (axis?F.signalA:F.signalB))continue
   const indices=[0,1,2,3]
   const y=indices.reduce((s,k)=>s+coords[i/4*5+5*k+1]*.25,0)
   assert.ok(indices.every(k=>tags[i+4*k]===tags[i]))
   lights.push({y,color:tags[i]})
  }
  assert.deepEqual(lights.sort((a,b)=>a.y-b.y).map(x=>x.color),[0,128,255])
 }
})
test('a single car light is visible and pedestrians never get a green during motor entry',()=>{
 const source=readFileSync('Native/Forge/Shaders/City.ush','utf8')
 assert.match(source,/fmod\(SignalTime/)
 assert.match(source,/int cell=int\(round\(Ink.r\*2\.\)\)/)
 assert.match(source,/phase<19\.\?0:phase<21\.45\?1:2/)
 assert.match(source,/cell==active/)
 for(let f=0;f<46*120;f++)for(const off of [0,23]){
  const t=f/120,u=trafficPhase(t,off),active=aspect(t,off)
  const lamps=[0,128,255].map(n=>Math.round(n/255*2)===active)
  assert.equal(lamps.filter(Boolean).length,1)
  if(u>=22.18&&u<44.928)assert.equal(active,2)
  if(active!==2)assert.equal(aspect(t,23-off),2)
 }
})
