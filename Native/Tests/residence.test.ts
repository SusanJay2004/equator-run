import test from 'node:test'
import assert from 'node:assert/strict'
import {join} from 'node:path'
import {cityMap} from '../Sim/world'
import {Island,goldenShoe} from '../../src/sg/island'
import {Residence} from '../Sim/residence'

test('Singapore streams collision without a browser or a network connection',()=>{
 const dir=join(process.env.EQUATOR_WORK!,'..','Equator','Content','IsleData')
 const a=cityMap(join(dir,'Survey'))
 assert.ok(a.streets.length>10000)
 const i=new Island(a)
 const index=new Residence(i,dir)
 try{
  i.sky.weather='clear'
  assert.ok(i.visit({point:goldenShoe,mode:'car',yaw:goldenShoe.yaw}))
  assert.ok(index.live.size>12)
  assert.ok(index.vegetation>50)
  assert.equal(index.errors,0)
  const p=i.p
  assert.ok(Math.hypot(p.x-goldenShoe.x,p.z-goldenShoe.z)<23)
  assert.ok(Math.abs(i.mesh.surface(p.x,p.z,p.y,.52,1.5,true)-p.y)<.475)
  const calls=index.loads
  for(let k=0;k<50;k++)index.tick(p)
  assert.equal(index.loads,calls)
  index.arrive({x:0,z:-13000})
  index.arrive(goldenShoe)
  assert.ok(index.loads>calls)
  assert.ok(Math.abs(i.mesh.surface(p.x,p.z,p.y,.52,1.5,true)-p.y)<.475)
 }finally{index.close()}
 assert.equal(index.live.size,0)
 assert.equal(i.mesh.surface(i.p.x,i.p.z,i.p.y),-Infinity)
})
