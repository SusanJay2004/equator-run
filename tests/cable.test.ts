import {test} from 'node:test'
import assert from 'node:assert/strict'
import {World,water} from '../src/world'
import {cableDoor,cabins,gondola,CableRide,floorAt,spans,timetable} from '../src/cable'
import {mailboxes,visits,stampBit,bookSize,fullBook,islandEntry} from '../src/isle'
import {at,dist,dist2} from '../src/math'
import {Game} from '../src/game'
import {neutral} from '../src/vehicles'
import {readProfile} from '../src/save'

const w=new World()
const legs=[[0,1],[1,0],[1,2],[2,1]]
test('The two ropes clear the land, pylon sites, water, and raised expressway in both directions',()=>{
 for(const i of [0,1]){
  for(const k of [-1,1]){
   let length=0,last={...floorAt(i,0),x:-397+k*4.6}
   for(let j=1;j<=5000;j++){
    const p={...floorAt(i,j/5000),x:last.x}
    const h=w.ground(p)
    const allowance=water(p.x,p.z)&&h<.23?-1.73:h
    assert.ok(p.y>=allowance+.26,'Obstruction '+i+' / '+p.z+' / '+p.y+' / '+h)
    assert.ok(!w.inside(p,1.53,p.y+.046),'Cable strike at '+p.x+', '+p.z+' '+p.y)
    length+=Math.hypot(p.y-last.y,p.z-last.z);last=p
   }
   assert.ok(length>442&&length<470)
  }
  const first=spans[i][0]
  for(const p of spans[i]){
   const q=floorAt(i,(p.z-first.z)/(spans[i][4].z-first.z))
   assert.ok(Math.abs(q.y-p.y)<.00001)
  }
 }
})
test('Every phase of the timetable boards an open door within nine seconds in all four directions',()=>{
 for(const [from,to] of legs)for(let n=0;n<900;n++){
  const now=87.234+n*.103,v=timetable(from,to,now)
  assert.ok(v.wait>=0&&v.wait<9.001)
  const q=gondola(v.line,v.id,now+v.wait)
  assert.equal(q.from,from);assert.equal(q.stop,to)
  assert.ok(q.door>.999&&q.u<.001)
  const ride=new CableRide(from,to,now)
  ride.step(v.wait+.03)
  assert.equal(ride.seated,true)
  assert.ok(ride.car.door>.99)
  assert.deepEqual(ride.step(60),cableDoor(to))
  assert.ok(ride.done)
 }
})
test('Adjacent suspended cabins never intersect, including the return tracks at both ends',()=>{
 for(const line of [0,1])for(let t=0;t<9.01;t+=.0131)for(let i=0;i<10;i++){
  const a=gondola(line,i,t),b=gondola(line,(i+1)%10,t)
  assert.ok(dist2(a,b)+(a.y-b.y)**2>3.37**2)
  const next=gondola(line,i,t+.002)
  assert.ok(Math.hypot(dist(a,next),a.y-next.y)<.04,'Cabin jump '+i+' '+t)
 }
})
test('Real 90 Hz tick keeps the seat, passenger and departure clock in sync even through accelerated travel',()=>{
 const g=new Game(w)
 g.goIsland(0)
 assert.equal(g.cableStop,0)
 assert.equal(g.boardSky(2),false)
 for(const [from,to] of [[0,1],[1,2],[2,1],[1,0]]){
  assert.equal(g.cableStop,from)
  const time=g.t
  assert.ok(g.boardSky(to))
  assert.equal(g.inRun,true);assert.equal(g.boardSky(to),false)
  assert.equal(g.goIsland(5),false)
  let inMotion=0
  for(let n=0;g.cable&&n<5400;n++){
   g.update({...neutral(),gas:from===0?0:1},1/90)
   if(!g.cable)break
   const a=g.cable
   assert.ok(Math.abs(a.clock-g.ropeTime)<1e-5)
   if(!a.seated)continue
   const q=gondola(a.line,a.id,g.ropeTime)
   assert.ok(dist(q,g.p)<.731&&Math.abs(q.y-g.p.y)<.208)
   if(q.u>.01&&q.u<.99)inMotion++
  }
  assert.ok(inMotion>829)
  assert.equal(g.cable,undefined)
  assert.ok(dist2(g.p,cableDoor(to))<.001)
  assert.ok(g.t-time<(from===0?51:16))
  assert.equal(g.inRun,false)
 }
})
test('Direct arrival, cancelling a trip, and transitioning to another job release the passenger exactly once',()=>{
 const g=new Game(w)
 g.goIsland(1);g.boardSky(2);g.reset()
 assert.equal(g.cableStop,1)
 g.boardSky(0);g.use()
 assert.equal(g.cableStop,0)
 g.boardSky(1);g.toggleVehicle()
 assert.equal(g.cableStop,1)
 g.boardSky(2);g.startJob('home')
 assert.ok(g.home&&!g.cable)
})
test('Only a red box within reach awards a stamp. All nine pay once across a restore',()=>{
 let g=new Game(w)
 const initial=g.profile.money
 for(const b of mailboxes){
  assert.equal(g.goIsland(b.id),true)
  assert.equal(g.stamp(),false)
  g.p.move({...b,x:b.x+2})
  assert.ok(g.box&&g.stamp(),b.name)
  assert.ok(g.profile.passport&stampBit(b.id))
  assert.ok(!g.stamp())
  if(b.id===5)g=new Game(w,readProfile(JSON.stringify(g.profile)))
 }
 assert.equal(g.profile.passport,fullBook)
 assert.equal(bookSize(g.profile.passport),9)
 assert.equal(g.profile.money,initial+8*90+1280)
 assert.equal(readProfile('{"version":1,"chapter":0,"unlocked":[0]}').passport,0)
 assert.equal(readProfile('{"version":1,"chapter":0,"unlocked":[0],"passport":500000}').passport,511)
})
test('Every shortcut and each letterbox has a clear approach and the two new dock cars have valid models',()=>{
 const g=new Game(w)
 for(const p of g.parked)assert.ok(Number.isInteger(p.model)&&Number.isInteger(p.color))
 for(const a of visits){
  assert.ok(!w.inside(a,.691,a.y),a.name)
  assert.ok(Math.abs(w.ground(a)-a.y)<.45,a.name)
 }
 for(const a of mailboxes)assert.ok(!w.inside(at(a.x+2,a.z),.72,a.y),a.name)
 for(const [i,s] of cabins.entries())assert.ok(w.canStand(cableDoor(i)),s.name)
 assert.deepEqual(['#island','#cable','#beach','#beach','##island','#beach17'].map(islandEntry),[3,0,4,4,-1,-1])
 assert.ok(!g.goIsland(85)&&!g.goIsland(-2))
})
