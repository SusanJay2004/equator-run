import {test} from 'node:test'
import assert from 'node:assert/strict'
import {join} from 'node:path'
import {newRun} from '../../src/sg/book'
import {goldenShoe} from '../../src/sg/island'
import {byId} from '../../src/sg/places'
import {Driver} from '../Sim/driver'
import {cityMap} from '../Sim/world'
import {Dials,outline} from '../Sim/dials'

test('navigation compression preserves end points and junctions without repeating a straight avenue',()=>{
 const road=Array.from({length:5000},(_,i)=>({x:i<2419?i:2419,z:i<2419?0:i-2419}))
 const line=outline(road,80)
 assert.deepEqual(line,[80,0,2419,0,2419,2580])
})
test('dashboard includes the local street, valid sight line, active route and patrol feedback',()=>{
 const dir=join(process.env.EQUATOR_WORK!,'..','Equator','Content','IsleData')
 const g=new Driver(cityMap(join(dir,'Survey')),dir,newRun())
 try{
  const d=new Dials()
  assert.ok(g.enter({point:goldenShoe,mode:'car',yaw:goldenShoe.yaw}))
  g.step({dt:1/60,held:0,dx:0,dy:0,aspect:16/9})
  const a=d.frame(g)
  assert.ok(a.road.length>1)
  assert.equal(a.heat,0)
  assert.equal(a.vehicle,'Kestrel GT')
  const p=byId('nus')!
  assert.ok(p)
  g.nav.set(p)
  const route=d.frame(g)
  assert.equal(route.nav?.title,p.title)
  assert.ok(route.nav?.path.every(Number.isFinite))
  g.career.patrol.alert(3,'patrol')
  const pursuit=d.frame(g)
  assert.equal(pursuit.heat,3)
  assert.ok(pursuit.task.label)
  assert.ok(pursuit.task.detail)
 }finally{g.dispose()}
})
