import {test} from 'node:test'
import assert from 'node:assert/strict'
import {join} from 'node:path'
import {newRun} from '../../src/sg/book'
import {cityMap} from '../Sim/world'
import {Driver} from '../Sim/driver'
import {FleetFrame,STRIDE} from '../Sim/convoy'
import {goldenShoe} from '../../src/sg/island'
import {recordGlass,type CabinDamage} from '../../src/sg/trafficSeats'

test('only distinct fractures occupy the four glass marks',()=>{
 const cabin:CabinDamage={wounded:1,killed:2,empty:3}
 for(const along of [-.5,-.2,.1,.14,.42,.7])recordGlass(cabin,{side:1,along,height:1.05})
 assert.deepEqual(cabin.chips?.map(a=>a.along),[-.2,.14,.42,.7])
 recordGlass(cabin,{side:-1,along:.7,height:1.05})
 assert.equal(cabin.glass?.side,-1)
 assert.deepEqual(cabin.chips?.map(a=>a.side),[1,1,1,-1])
 assert.deepEqual([cabin.wounded,cabin.killed,cabin.empty],[1,2,3])
})
test('a shot into a parked window follows its plate without consuming gear, rpm or panel wear',()=>{
 const dir=join(process.env.EQUATOR_WORK!,'..','Equator','Content','IsleData')
 const g=new Driver(cityMap(join(dir,'Survey')),dir,newRun()),i=g.i,p=i.p
 try{
  assert.ok(g.enter({point:goldenShoe,mode:'car',model:5,yaw:goldenShoe.yaw}))
  i.population=i.trafficScale=0
  p.dents[2]=.5
  assert.equal(i.toggle().effect,'exit')
  const shell=i.blockers.find(b=>b.parkedOwner===i.parked[0])!
  assert.ok(shell.damage)
  recordGlass(shell.damage,{side:-1,along:.2,height:1.09})
  const fleet=new FleetFrame(),sample=()=>{
   fleet.pack(g,g.step({held:0,dt:1/60,dx:0,dy:0,aspect:16/9}))
   assert.equal(fleet.windows.length,19)
   assert.deepEqual(fleet.windows.slice(1,4),[-1,.2,1.09])
   assert.equal(fleet.windows[13]>0,true)
   assert.equal(fleet.windows[14]<0,true)
   assert.ok(fleet.windows[15]>.34)
   assert.deepEqual(fleet.windows.slice(16),[0,0,0])
   const at=fleet.windows[0]*STRIDE
   assert.equal(fleet.raw[at+22],.5)
   return fleet.raw[at]
  }
  assert.ok(sample()<0)
  assert.equal(i.toggle().effect,'enter')
  assert.equal(sample(),0)
  assert.ok(fleet.raw[19]>=0)
  const restore=i.borrow()
  i.applyCar(1)
  assert.equal(i.currentDamage,undefined)
  restore()
  assert.equal(sample(),0)
  assert.equal(i.toggle().effect,'exit')
  assert.ok(sample()<0)
  i.parked.length=0
  i.sync()
  fleet.pack(g,g.step({held:0,dt:1/60,dx:0,dy:0,aspect:16/9}))
  assert.equal(fleet.windows.length,0)
 }finally{g.dispose()}
})
