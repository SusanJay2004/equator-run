import {test} from 'node:test'
import assert from 'node:assert/strict'
import {World} from '../src/world'
import {Game} from '../src/game'
import {neutral} from '../src/vehicles'
import {arrival,activeTrains,coachDoor,dwell,exits,goesFrom,headway,incoming,nearStation,platformHeight,services,stations,trainAt} from '../src/rail'
const w=new World()
test('Both lifts, a fast trip and a pedestrian approach to every station',()=>{
 const g=new Game(w)
 g.setStory(false)
 for(const s of stations){
  assert.ok(g.travel(s.id))
  assert.ok(w.canStand(g.p,1.24))
  assert.match(g.interact,/地铁/)
  for(const e of exits.filter(e=>e.id===s.id)){
   g.p.z=e.z;g.p.x=s.x
   assert.equal(nearStation(g.p),s.id)
   assert.ok(!w.canStand(e))
   assert.ok(w.canStand(g.p,1.25))
   assert.ok(w.road.nearest(e).d>12.8)
   g.use();assert.equal(g.pausedFor,'metro');g.pausedFor=null
  }
 }
})
test('Twenty minutes on both lines. Doors open only during dwell and simultaneous trains stay at least two trains apart',()=>{
 let count=0,gap=Infinity
 for(let j=0;j<1200*8;j++){
  let previous:ReturnType<typeof trainAt>|null=null
  activeTrains(j/8,q=>{
   const a=q.service
   if(previous&&previous.service===a)gap=Math.min(gap,(q.x-previous.x)*a.dir)
   if(q.door>0){
    assert.equal(q.speed,0);assert.equal(q.x,stations[q.stop].cx);assert.ok(q.door<=1)
   }
   assert.ok(q.speed<=25.551&&Number.isFinite(q.x))
   previous=q;count++
  })
 }
 assert.ok(count>150000)
 assert.ok(gap>118)
})
test('Trains stop at the published times, do not teleport or brake too late, and doors seal before departure',()=>{
 for(const r of services){
  for(const id of r.order){
   const t=arrival(r,0,id)
   for(const offset of [-.11,0,.28,1.23,5,7.5,dwell+1]){
    const q=trainAt(r,0,t+offset)
    assert.equal(coachDoor(q,id),offset===1.23||offset===5)
    assert.equal(q.stop,offset<0||offset>dwell?-1:id)
    const f=incoming(r,id,t+offset)
    assert.ok(f.wait<=headway)
   }
  }
  let q=trainAt(r,0,r.phase)
  for(let j=1;j<r.end*90;j++){
   const u=trainAt(r,0,r.phase+j/90)
   assert.ok(Math.abs(u.x-q.x)<.285)
   assert.ok(Math.abs(u.speed-q.speed)<.0346)
   assert.ok((u.x-q.x)*r.dir>=-.0001)
   q=u
  }
 }
})
test('Board by waiting and ride to both termini on each line. The signal at the end prevents entry to the depot',()=>{
 for(const r of services){
  const g=new Game(w),k=neutral()
  g.setStory(false)
  assert.ok(g.platform(r.order[0],r.dir))
  assert.equal(g.travel(r.order[2]),false)
  g.use()
  let entered=false
  const visited=new Set<number>()
  for(let j=0;j<90*235;j++){
   g.update(k,1/90)
   assert.ok(!g.p.drowned)
   const a=g.rail!
   assert.ok(a)
   assert.equal(g.p.y,platformHeight)
   visited.add(a.id)
   if(a.aboard){entered=true;assert.equal(g.p.x,a.train.x)}
   else if(entered)break
  }
  assert.deepEqual([...visited],r.order)
  assert.ok(!g.rail!.aboard)
  assert.equal(g.rail!.dir,-r.dir)
  assert.ok(goesFrom(g.rail!.id,g.rail!.dir))
  g.reset();assert.ok(!g.inRun);assert.ok(w.canStand(g.p))
 }
})
test('Walking, switching direction, boarding immediately, requesting a stop and changing to a road job',()=>{
 const g=new Game(w),k=neutral()
 g.setStory(false)
 assert.ok(g.platform(1))
 for(const view of [0,Math.PI/2,Math.PI,-Math.PI/2]){
  for(let i=0;i<90*9;i++){
   g.update({...k,gas:1,view,boost:true,jump:i%46===0},1/90)
   assert.ok(g.p.y>=platformHeight&&Math.abs(g.p.x-200)<33.4)
   const z=-290-g.p.z
   assert.ok(z>4.6&&z<9.9)
  }
 }
 g.toggleVehicle();assert.equal(g.rail?.dir,-1)
 g.waitForTrain();assert.ok(g.rail?.aboard)
 for(let i=0;i<90*9;i++)g.update(k,1/90)
 assert.ok(g.p.kmh>0)
 g.use();assert.ok(g.rail?.request)
 for(let j=0;j<90*45&&g.rail?.aboard;j++)g.update(k,1/90)
 assert.equal(g.rail?.id,6);assert.ok(!g.rail?.aboard)
 g.waitForTrain();assert.ok(g.rail?.aboard)
 g.startJob('race');assert.ok(!g.rail);assert.equal(g.p.mode,'car')
})
