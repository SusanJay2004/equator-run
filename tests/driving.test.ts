import assert from 'node:assert/strict'
import {test} from 'node:test'
import {Game} from '../src/game'
import {World,spawn} from '../src/world'
import {neutral} from '../src/vehicles'
import {pilotControls,racePath} from '../src/pilot'
import {dist} from '../src/math'

const w=new World(),dt=1/90

for (const track of [0,1,2]) {
 test('Continuous road trial '+(track+1)+' uses steering and pedals, traffic and the real finish line',()=>{
  const g=new Game(w)
  g.prefs.weather=track===1?1:3
  g.startJob('race',track)
  const j=g.job!
  assert.equal(j.rivals.length,2)
  let input=neutral()
  for(let n=0;g.job&&n<(j.limit+4)*90;n++){
   if(n%4===0)input=pilotControls(g.p,racePath(w,g.p,j.points,j.index),39,-4.95)
   const before=g.p.pose()
   g.update(input,dt)
   assert.ok(dist(before,g.p)<5,'A tick should never reset or skip along the route')
  }
  assert.equal(j.index,j.points.length)
  assert.equal(g.result.win,true)
  assert.match(g.result.copy,/第 [1-3] 名/)
  assert.ok(g.profile.records[track]>45&&g.profile.records[track]<j.limit)
  for(const r of j.rivals){
   while(!r.finish&&r.time<j.limit)r.update(g.wet,dt)
   assert.equal(r.index,j.points.length)
   assert.ok(r.finish>45&&r.finish<j.limit)
   assert.ok(!r.car.drowned)
  }
 })
}
test('A group race never fields local opponents',()=>{
 const g=new Game(w)
 g.startJob('race',0,true)
 assert.deepEqual(g.job!.rivals,[])
})
test('Parked cars keep their condition across walking and re-entering',()=>{
 const g=new Game(w)
 const q=spawn(w)
 g.p.durability=38;g.p.boost=47
 g.toggleVehicle()
 assert.equal(g.p.mode,'foot')
 g.toggleVehicle()
 assert.equal(g.p.mode,'car')
 assert.equal(g.p.durability,38);assert.equal(g.p.boost,47)
 assert.equal(dist(q,g.p),0)
})
