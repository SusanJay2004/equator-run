import assert from 'node:assert/strict'
import {test} from 'node:test'
import {loadCity} from '../tools/sg/read'
import {Island} from '../src/sg/island'
import {ThroughRoads} from '../src/sg/through'
import {neutral} from '../src/motion'
import {dist,wrap} from '../src/math'

const sim=new Island(loadCity()),dt=1/60

test('street traffic / the same density multiplier thins local and distant traffic, stable across frames',()=>{
 assert.equal(sim.trafficScale,.6)
 const grid=new ThroughRoads(sim.n)
 const sample=(at:number,density:number)=>{
  const ids=new Set<number>()
  grid.emit(sim.p,at,2,(_,__,id)=>ids.add(id),undefined,density)
  return ids
 }
 const all=sample(720,1),now=sample(720,sim.trafficScale),later=sample(720.033,sim.trafficScale)
 assert.ok(all.size>300)
 const ratio=now.size/all.size
 assert.ok(Math.abs(ratio-.6)<.051,'distant fraction '+ratio)
 assert.ok([...now].filter(c=>later.has(c)).length>now.size*.97,'cars do not blink in and out')
})
test('street traffic / cars at cruising speed advance on every player tick, including mid-frame samples',()=>{
 sim.quality=2
 sim.populate()
 assert.ok(sim.traffic.cars.length>0&&sim.traffic.cars.length<=40,'city density '+sim.traffic.cars.length)
 let measured=0
 for(let j=0;j<98;j++){
  const last=new Map(sim.traffic.cars.map(c=>[c.id,{x:c.x,z:c.z,yaw:c.yaw,speed:c.speed}]))
  sim.advance(neutral(),dt)
  for(const car of sim.traffic.cars){
   const old=last.get(car.id)
   if(!old||old.speed<4.2||car.speed<4.2)continue
   const d=dist(old,car)
   assert.ok(d>.013&&d<.72,'zero or doubled tick at '+[car.speed,d])
   const live={x:car.x,z:car.z,yaw:car.yaw,wheel:car.wheel}
   const mid=car.samplePose(.5)
   assert.ok(Math.abs(dist(mid,car)-d/2)<1e-6)
   assert.ok(Math.abs(wrap(mid.yaw-old.yaw)-wrap(car.yaw-old.yaw)*.5)<1e-6)
   assert.deepEqual({x:car.x,z:car.z,yaw:car.yaw,wheel:car.wheel},live,'render samples never change collision coordinates')
   measured++
  }
 }
 assert.ok(measured>240)
})
test('street traffic / player camera and suspension use the same in-between time without moving physics',()=>{
 const p=sim.p
 const old=p.pose()
 sim.advance({...neutral(),gas:1},dt)
 const here=p.pose(),mid=sim.sampleDriver(.5)
 assert.ok(dist(old,here)>0)
 assert.ok(dist(mid,here)>0&&Math.abs(dist(mid,old)-dist(here,old)/2)<1e-6)
 assert.equal(mid.mode,p.mode)
 assert.equal(mid.body().x,mid.x)
 assert.deepEqual(p.pose(),here)
 p.place({...old,x:old.x+114})
 assert.equal(sim.sampleDriver(.5).x,p.x,'no interpolation across a teleport')
})
