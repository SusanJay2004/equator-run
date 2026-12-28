import {test} from 'node:test'
import assert from 'node:assert/strict'
import {join} from 'node:path'
import {newRun} from '../../src/sg/book'
import {goldenShoe} from '../../src/sg/island'
import {cityMap} from '../Sim/world'
import {Driver,Keys} from '../Sim/driver'
import {FleetFrame,STRIDE,registration} from '../Sim/convoy'

test('the visual tag and all finish bits survive a single float round-trip',()=>{
 for(const id of [0,1,403,8191,8192,700127,8223011,-13])
  for(const paint of [0,1,1024,1256,2047]){
   const value=Math.fround(registration(paint,id))
   assert.equal(value&2047,paint)
   assert.equal(value>>>11,id&8191)
  }
})

test('consistent road poses across traffic and enter/exit, no two streams can share an ID',()=>{
 const dir=join(process.env.EQUATOR_WORK!,'..','Equator','Content','IsleData')
 const g=new Driver(cityMap(join(dir,'Survey')),dir,newRun())
 const cars=new FleetFrame()
 const {i}=g
 try{
  i.sky.weather='after';i.sky.setTime('hold',16.75)
  assert.ok(g.enter({point:goldenShoe,mode:'car',model:3,yaw:goldenShoe.yaw}))
  const step=(held=0)=>{
   const a=g.step({held,dt:1/60,dx:0,dy:0,aspect:16/9})
   const q=cars.pack(g,a)
   assert.ok(q.every(Number.isFinite))
   const before=STRIDE*cars.count
   assert.equal(q.length,before+cars.joints*7)
   const ids=new Set<number>()
   for(let n=0;n<before;n+=STRIDE){
    assert.ok(!ids.has(q[n]));ids.add(q[n])
    assert.ok(Math.abs(Math.hypot(...q.subarray(n+5,n+9))-1)<.00001)
   }
   assert.ok(a.place.every(Number.isFinite)&&a.place[7]>.61)
   return {a,q}
  }
  const initial=step()
  assert.equal(initial.q[0],0);assert.equal(initial.q[1],3)
  assert.ok(cars.joints>0)
  const tag=initial.q[10]>>>11
  assert.equal(tag,8191)
  const back=i.borrow()
  i.currentPlate=1234
  back()
  assert.equal(i.currentPlate,tag)
  g.key('F')
  const parked=step()
  assert.ok(parked.a.foot)
  const labels=Array.from({length:cars.count},(_,j)=>({vehicle:parked.q[j*STRIDE],serial:parked.q[j*STRIDE+10]>>>11}))
  assert.equal(labels.find(l=>l.vehicle<0)?.serial,tag)
  for(const l of labels.filter(l=>l.vehicle>0))assert.equal(l.serial,l.vehicle&8191)
  assert.equal(cars.joints,0)
  assert.ok(cars.parked>=1)
  assert.ok(cars.count>2)
  g.key('F');assert.ok(!step().a.foot)
  assert.equal(cars.parked,0)
  assert.equal(step().q[10]>>>11,tag)
  g.key('V');g.key('V')
  for(let j=0;j<12;j++)step(Keys.Forward)
  assert.ok(step().a.cockpit)
  g.key('V')
  g.key('B');assert.ok(step().a.helmet)
  for(let t=0;t<12;t++)step(Keys.Right|Keys.Forward)
  console.log(cars.count,'vehicles in range')
 }finally{g.dispose()}
})
