import {test} from 'node:test'
import assert from 'node:assert/strict'
import {dist,offset,wrap} from '../src/math'
import {loadCity} from '../tools/sg/read'
import {Island} from '../src/sg/island'
import {platforms} from '../src/sg/busLine'
import {orchardLine,UpperDeck} from '../src/sg/upperDeck'
import {aspect,overlapVehicles} from '../src/sg/traffic'

const i=new Island(loadCity())
const line=orchardLine(i)
test('Line 36. Eight platforms, left-hand lane, return from a borrowed coach',()=>{
 assert.equal(line.stations.length,8)
 assert.ok(Math.abs(line.length-line.stations[0]-3187.85)<1)
 const saved=i.p.pose(),model=i.p.model
 for(let j=0;j<8;j++){
  const r=new UpperDeck(i,j)
  const p=i.p
  assert.equal(p.model,8)
  assert.equal(r.index,j)
  assert.ok(dist(platforms[j],p)<.09)
  assert.ok(Math.abs(wrap(platforms[j].yaw-p.yaw))<.041)
  assert.ok(Math.abs(platforms[j].y-p.y)<.09)
  assert.ok(i.traffic.closure?.(p.x,p.y,p.z,2.4,true,p.yaw))
  const q=offset(p,p.yaw,0,3.73)
  assert.equal(i.traffic.closure?.(q.x,p.y,q.z,2.4,false,p.yaw),false)
  assert.equal(i.traffic.closure?.(q.x,p.y,q.z,2.4,false,p.yaw+Math.PI/2),true)
  assert.equal(i.traffic.closure?.(p.x,p.y+6,p.z,2.4,true,p.yaw),false)
  if(j<7){
   assert.equal(r.skip(),false)
   assert.equal(r.index,j+1)
   assert.ok(dist(platforms[j+1],p)<.09)
   r.request=true
   for(let n=0;n<52;n++)assert.equal(r.step(1/60),false)
   assert.equal(r.step(1/60),true)
  }else assert.equal(r.skip(),true)
  r.leave()
  assert.equal(i.traffic.closure,undefined)
  assert.equal(i.busIndex,-1)
  assert.equal(i.door,0)
  assert.equal(p.model,model)
  assert.deepEqual(p.pose(),saved)
 }
})
test('Line 36. Signal approaches, full route, boarding, door interlock and traffic clearance',()=>{
 const dense=!!process.env.SG_DENSE
 const levels=dense?[0,1,2,3]:[0]
 for(const quality of levels){
  i.quality=quality
  i.clock=2.73+quality*4
  i.sky.hour=15
  const r=new UpperDeck(i)
  const visits=new Set<number>()
  let turns=0,brakes=0,finished=false
  for(let j=0;j<60*850;j++){
   const dt=1/60
   if(j%2===0)i.traffic.update(2*dt,i.clock,i.p,[i.p.body()],quality,1)
   i.clock+=dt
   if(r.standing)visits.add(r.index)
   const was=r.at
   finished=r.step(dt)
   if(r.red&&r.speed<.05)brakes++
   assert.ok(r.at>=was&&r.at-was<.252)
   assert.ok(i.door===0||r.speed===0)
   assert.ok(r.speed<15&&Number.isFinite(i.p.yaw))
   for(const t of r.signals)if(was<=t.d&&r.at>t.d){
    if(aspect(i.clock,t.phase)===2)assert.fail('red light at '+r.at)
    turns++
   }
   const body=i.p.body()
   for(const car of i.traffic.cars)if(overlapVehicles(car,body))assert.fail('overlap with '+car.id+' at '+r.at)
   if(finished)break
  }
  assert.equal(visits.size,8)
  assert.ok(finished&&r.complete&&turns>=16&&brakes>200)
  r.leave()
 }
})
