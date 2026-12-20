import {test} from 'node:test'
import assert from 'node:assert/strict'
import {clamp,dist,heading,offset,wrap} from '../src/math'
import {Game} from '../src/game'
import {World} from '../src/world'
import {neutral} from '../src/vehicles'
import {stuntPeriod,WakeRace,wakeRecords} from '../src/wakeline'
import {courses,skiPort} from '../src/regatta'
import {readLine} from '../src/raceTrace'
import {readProfile} from '../src/save'
import {Waterbike} from '../src/waterbike'
import {Swell} from '../src/swell'

const dt=1/90
test('Instructor, riders, acceleration and lap timing run through every course in dry weather and rain',()=>{
 for(const c of courses)for(const wet of [0,1]){
  const a=new WakeRace(c.id),k={...neutral(),gas:1,boost:wet===1}
  assert.ok(!a.go&&a.ready)
  let changes=0
  for(let i=0;i<186/dt&&!a.finished;i++){
   const e=a.update(k,dt,wet)
   if(e==='gate'||e==='lap'||e==='finish')changes++
   assert.ok(!a.resuming)
   assert.ok(Number.isFinite(a.bike.yaw)&&Number.isFinite(a.bike.y))
  }
  assert.ok(a.finished&&a.assisted&&a.time>93)
  assert.equal(changes,c.gates.length*c.def.laps)
  assert.equal(a.rider.gate,a.total)
  assert.equal(a.rider.jumps,c.def.ramps.length*c.def.laps)
  assert.equal(a.laps.length,c.def.laps)
  assert.ok(Math.abs(a.now-a.laps.reduce((x,y)=>x+y,0))<1e-6)
  for(const r of a.racers){
   assert.equal(r.recovered,0)
   assert.ok(r.gate>=a.total-6&&r.top<=40)
   assert.equal(r.wipeouts,0)
  }
  if(wet)assert.equal(a.rank,1)
  const book=wakeRecords()[c.id]
  assert.ok(a.settle(book)>0&&a.record)
  const record=readLine(a.reel)
  assert.ok(record&&record.track===c.id&&!record.manual,'Missing line, course '+c.id)
  assert.equal(book.trace,record.code)
  assert.equal(record.seconds,book.time)
  assert.ok(book.time>0&&book.solo===0)
  assert.ok(Math.abs(book.lap-Math.min(...a.laps))<.0006)
  assert.equal(a.settle(book),0)
 }
})
test('Manual steering at 13 updates/s: three circuits and three wave heights without recovery',()=>{
 for(const id of [0,1,2])for(const rain of [0,.746,1]){
  const a=new WakeRace(id,true)
  const k={...neutral(),gas:1},c=a.c!
  for(let j=0;j<192/dt&&!a.finished;j++){
   const p=a.bike
   if(j%7===0){
    const q=c.at(a.rider.s+Math.max(8,p.speed*.593))
    const err=wrap(heading(p,q)-p.yaw)
    k.steer=clamp(err*2.76-p.turn*.137,-1,1)
    k.gas=Math.abs(err)>.567?.291:1
    k.boost=Math.abs(err)<.21
    k.brake=p.speed>24&&Math.abs(err)>.667
   }
   const event=a.update(k,dt,rain)
   assert.notEqual(event,'miss')
   assert.notEqual(event,'shoal')
   assert.ok(a.rider.error<6)
  }
  const record=wakeRecords()[id]
  assert.equal(a.rank,1)
  assert.equal(a.rider.gate,a.total)
  assert.ok(!a.assisted&&a.finished&&a.settle(record)>0)
  assert.equal(a.rider.recovered,0)
  const tape=readLine(a.reel)
  assert.ok(tape&&tape.track===id&&tape.manual,'Missing manual line, course '+id)
  assert.equal(record.manualTrace,tape.code)
  assert.equal(tape.seconds,record.solo)
  assert.ok(record.solo>0&&record.time===0&&record.manualLap>0)
 }
})
test('Missed buoys cannot advance a sector. A reset re-enters behind the target and costs time.',()=>{
 const a=new WakeRace(1,true),c=a.c!
 const k={...neutral(),gas:1}
 a.start()
 for(let i=0;i<18/dt&&!a.resuming;i++)a.update(k,dt)
 assert.ok(a.go&&a.resuming)
 const gate=a.rider.gate,then=a.now
 assert.ok(gate<=1)
 assert.ok(a.recover())
 assert.ok(!a.recover())
 assert.equal(a.rider.gate,gate)
 assert.ok(dist(c.gates[gate],a.bike)>49)
 assert.ok(Math.abs(a.now-then-2.5)<1e-6)
 a.switchMode();a.switchMode()
 assert.ok(a.manual&&a.assisted)
})
test('Wipeouts, buffered stunts, trick timing, the 90 s cap and combo scoring',()=>{
 for(const kind of ['飞鱼','左旋','右旋','后空翻','失手']){
  const a=new WakeRace(3),k={...neutral(),gas:1}
  let wipe=0,score=0,touches=0
  for(let j=0;j<95/dt&&!a.finished;j++){
   const b=a.bike
   k.fire=b.airborne&&(kind==='失手'||b.air<.499)
   k.gas=k.fire&&kind==='后空翻'?-1:1
   k.steer=k.fire?(kind==='左旋'?-1:kind==='右旋'?1:0):0
   const event=a.update(k,dt,.3)
   if(event==='touch'){
    assert.ok(a.note.includes(kind),a.note)
    touches++
   }
   if(event==='wipeout'){
    wipe++
    assert.ok(b.speed<11&&a.combo===0)
   }
   if(j===50/dt)score=a.score
  }
  assert.equal(a.time,stuntPeriod)
  assert.ok(a.finished)
  assert.equal(a.rider.touches,touches)
  assert.equal(a.rider.wipeouts,wipe)
  if(kind==='失手'){
   assert.ok(wipe>6&&a.longest===0&&a.score===0)
  }else{
   assert.ok(touches>=14&&a.longest>=10&&a.score>score)
   assert.ok(a.far>35&&a.peak>6&&a.hang>20)
   assert.equal(wipe,0)
  }
 }
 const c=courses[0],r=c.jumps[0],p=offset(r,r.yaw,-r.run-1)
 const b=new Waterbike(),sea=new Swell()
 b.spawn({...p,y:0,yaw:r.yaw},sea);b.speed=31
 let trick=''
 for(let i=0;i<125;i++){
  b.step({...neutral(),gas:1,fire:i===7},sea,c.jumps,dt)
  if(b.trick)trick=b.trick
 }
 assert.equal(trick,'飞鱼')
})
test('Settlement, personal bests and replay do not double-award or leak into a room',()=>{
 const g=new Game(new World())
 const v=g.profile.money
 assert.ok(!g.skiLaunch(7)&&!g.skiLaunch(-1)&&g.skiLaunch(1))
 assert.ok(g.wake&&g.p.ski&&g.p.mode==='boat')
 assert.ok(!g.launchWing(0)&&!g.goIsland(3))
 const a=g.wake
 for(let i=0;i<145/dt&&!g.pausedFor;i++)g.update({...neutral(),gas:1,boost:true},dt)
 assert.ok(a.finished&&a.assisted&&a.pay>0)
 assert.equal(g.pausedFor,'wake')
 assert.equal(g.profile.money,v+a.pay)
 assert.equal(a.settle(g.profile.wakes[1]),0)
 const loaded=readProfile(JSON.stringify(g.profile))
 assert.equal(loaded.wakes[1].wins,1)
 assert.ok(Math.abs(loaded.wakes[1].time-a.now)<.0006)
 assert.ok(loaded.wakes[1].lap>0&&loaded.wakes[1].manualLap===0)
 g.reset()
 assert.ok(g.wake?.ready)
 g.toggleVehicle()
 assert.ok(!g.wake&&!g.inRun&&!g.p.ski&&g.waterClub&&dist(g.p,skiPort)<1)
 g.use()
 assert.equal(g.pausedFor,'wake')
 g.online=true
 assert.ok(!g.skiLaunch(2)&&!g.skiLaunch(4))
})
test('Legacy and out-of-range wake records cannot create ghost victories',()=>{
 const a=wakeRecords([{time:2,solo:'8',wins:Infinity},undefined,{lap:12,manualLap:NaN},null])
 const b=readProfile('{"version":1,"chapter":0,"unlocked":[0]}')
 assert.deepEqual(a,wakeRecords())
 assert.deepEqual(b.wakes,a)
})
