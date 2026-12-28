import {test} from 'node:test'
import assert from 'node:assert/strict'
import {join} from 'node:path'
import {newRun} from '../../src/sg/book'
import {goldenShoe,avatarPaint} from '../../src/sg/island'
import {cars} from '../../src/motion'
import {Salon,fleet} from '../Sim/salon'
import {Driver} from '../Sim/driver'
import {FleetFrame} from '../Sim/convoy'
import {cityMap} from '../Sim/world'

test('a fitting never moves the player, spends a credit or overwrites a finish before confirmation',()=>{
 const dir=join(process.env.EQUATOR_WORK!,'..','Equator','Content','IsleData')
 const g=new Driver(cityMap(join(dir,'Survey')),dir,newRun())
 const db=g.save.profile
 try{
  g.i.sky.weather='after'
  assert.ok(g.enter({point:goldenShoe,mode:'car',yaw:goldenShoe.yaw}))
  const room=new Salon(g,true)
  const name=db.model,sum=db.money,initial=g.i.p.pose()
  const convoy=new FleetFrame()
  const payload=room.take()
  assert.ok(payload&&payload.length>100000)
  assert.equal(room.take(),undefined)
  for(let i=0;i<fleet.length;i++){
   room.select(i)
   const a=g.step({dx:0,dy:0,dt:0,aspect:16/9,held:0})
   room.compose(a,1.34)
   const raw=convoy.pack(g,a,room)
   assert.ok(raw.every(Number.isFinite))
   assert.equal(raw[1],fleet[i])
   assert.equal(raw[9],avatarPaint(room.color))
   assert.equal(convoy.count,1)
   assert.ok(convoy.joints>0)
   assert.ok(a.hide)
   assert.ok(a.lens.every(Number.isFinite))
  }
  assert.ok(room.apply())
  assert.equal(db.model,name)
  assert.equal(db.money,sum)
  assert.deepEqual(g.i.p.pose(),initial)
  room.select(fleet.indexOf(3))
  room.change('coat',1)
  room.change('color',1)
  assert.ok(room.apply())
  assert.equal(db.money,sum)
  db.money=12000
  const original=g.i.recall
  const before=JSON.stringify(db)
  g.i.recall=()=>({message:'blocked'})
  assert.equal(room.apply(),'blocked')
  g.i.recall=original
  assert.equal(JSON.stringify(db),before)
  assert.equal(room.apply(),'')
  assert.equal(db.money,12000-cars[3].cost)
  assert.equal(db.finishes[3],1)
  assert.equal(g.i.p.model,3)
  const fashion=new Salon(g,false)
  fashion.kit=6
  fashion.select(2)
  assert.equal(fashion.apply(),'')
  assert.equal(g.i.active,2)
  assert.equal(db.kit,6)
  assert.ok(db.closet.includes(6))
 }finally{g.dispose()}
})
