import {test} from 'node:test'
import assert from 'node:assert/strict'
import {Traffic} from '../src/traffic'
import {World,district} from '../src/world'
import {Driver,neutral} from '../src/vehicles'
import {amber,amberPlot,amAt,amY,amPose,belts,beltPose,landing,laneU,rails,well,bridgeWidth,counters,levels,liftPosition,ends,conveyor} from '../src/amberPlan'
import {amberLife,crowdPeriods,shopper} from '../src/amberLife'
import type {Walker} from '../src/promenade'
import {visitSky,deckOf,skyPath,deckDoor,terraceY,terraceZ} from '../src/amberPlan'
import {amFirm,amBay,shopIndex,tileAt} from '../src/amberInk'
import {dist,heading,Pose} from '../src/math'

const w=new World(),dt=1/90
const foot=(p:Pose)=>{const d=new Driver(p);d.mode='foot';return d}
test('Beach Road replaces exactly one block, four street doors and all three public decks connect',()=>{
 assert.equal(w.buildings.filter(amberPlot).length,0)
 assert.equal(district(amber.x,amber.z),'beach')
 for(const q of [...counters.map(t=>t.visit),...levels.flatMap(l=>ends.map(s=>liftPosition(s,l)))]){
  assert.equal(w.ground(q),q.y)
  assert.equal(w.inside(q,.52,q.y),false)
 }
 for(const l of levels)for(const s of ends)for(const axis of [0,1]){
  const r=axis?(l?53:72):(l?22:62)
  const p=amPose(axis?r*s:.807,axis?-.891:r*s,l)
  const target=amAt(axis?-r*s:.807,axis?-.891:-r*s)
  const d=foot(p),k={...neutral(),gas:1,boost:true,view:heading(p,target)}
  // Upper east-west galleries run parallel to the atrium instead.
  if(l&&axis)d.z=p.z=target.z=amber.z+14.036
  for(let i=0;i<90*r/3.4&&dist(d,target)>.134;i++){
   d.update(w,k,0,dt)
   assert.equal(d.y,amY(l))
  }
  assert.ok(dist(d,target)<.134,JSON.stringify({p,target,end:d.pose()}))
 }
})
test('Changing the block name preserves the street crowd and seeded vehicle routes of earlier saves',()=>{
 const current=new Traffic(w)
 const beach=w.blocks.filter(b=>b.zone==='beach')
 assert.equal(beach.length,1)
 assert.equal(current.people.filter(p=>p.block===beach[0]).length,16)
 const old=new World()
 for(const b of old.blocks)if(b.zone==='beach')b.zone='india'
 const prior=new Traffic(old)
 const roster=(t:Traffic)=>t.vehicles.map(v=>[v.id,v.x,v.z,v.lane,v.next.a.id,v.next.b.id,v.speed,v.model])
 assert.deepEqual(roster(current),roster(prior))
 for(let i=0;i<8;i++)assert.equal(current.rng.next(),prior.rng.next())
})
test('All eight lanes carry a stationary rider between the correct concourses and release at the comb',()=>{
 for(const b of belts)for(const up of [true,false])for(const hz of [30,60,90,120]){
  const p=beltPose(b,up),d=foot(p),k=neutral()
  for(let i=0;i<hz*15;i++){
   const last=d.y
   d.update(w,k,.9,1/hz)
   assert.ok(Math.abs(d.y-last)<conveyor*.56/hz+1e-6)
   assert.ok(up?d.y>=last-1e-8:d.y<=last+1e-8)
   assert.equal(d.x,p.x)
  }
  assert.ok(dist(d,beltPose(b,up,2*landing+.42))<.048)
  assert.equal(d.y,amY(b.base+(up?1:0)))
  assert.ok(!d.air&&d.impact===0)
 }
})
test('A running jump on the moving flight never changes to the deck below',()=>{
 for(const b of belts)for(const up of [true,false])for(const phase of [0,2,3.9,6.7,9.2,12,15]){
  const p=beltPose(b,up,-1.38),d=foot(p)
  const k={...neutral(),view:p.yaw,boost:true,gas:1}
  let jumped=false
  for(let i=0;i<366;i++){
   const last=d.y
   k.jump=!jumped&&dist(d,p)>=phase+1.38
   if(k.jump)jumped=true
   d.update(w,k,.22,dt)
   assert.ok(Math.abs(d.y-last)<.177,JSON.stringify({b,up,phase,last,end:d.pose()}))
   if(dist(d,p)>21.5&&!d.air)break
  }
  assert.ok(jumped)
  assert.ok(dist(d,p)>21.25)
  assert.equal(d.y,amY(b.base+(up?1:0)))
 }
})
test('Protective railings keep sprint jumps and diagonal entry out of the void',()=>{
 for(const rail of rails){
  const s=Math.sign(rail.v)||Math.sign(rail.u)*(Math.abs(rail.u)===well?1:-1)
  const p=amPose(rail.u+(rail.v?0:2.27*s),rail.v+(rail.v?2.27*s:0),rail.l)
  const d=foot(p),k={...neutral(),gas:1,boost:true,view:heading(p,amAt(rail.u,rail.v))}
  for(let i=0;i<124;i++){
   k.jump=i===1
   d.update(w,k,1,dt)
   assert.ok(d.y>=amY(rail.l)-.001)
   const u=Math.abs(d.x-amber.x),v=Math.abs(d.z-amber.z)
   assert.ok(u<bridgeWidth||u>well||v>landing)
  }
 }
})
test('Three-floor circuits stay continuous through 50,105 samples, including all eight moving lanes',()=>{
 const seen=new Set<number>()
 for(const [id,period] of crowdPeriods.entries()){
  let prior=shopper(id,-period/10021)
  for(let i=0;i<10021;i++){
   const a=shopper(id,i*period/10021)
   if(!a.speed)seen.add(a.x)
   assert.ok(dist(a,prior)<.046&&Math.abs(a.y-prior.y)<.026)
   assert.ok(Math.abs(w.ground(a)-a.y)<1e-6)
   assert.equal(w.inside(a,.325,a.y),false)
   prior=a
  }
 }
 assert.equal(seen.size,8)
 const guest=(a:Walker)=>{
  if(a.sit)return
  assert.ok(!w.inside(a,.271,a.y),JSON.stringify(a))
 }
 for(const hour of [3,14,21])for(let t=0;t<300;t+=3.1)amberLife(amber,t,hour,guest)
})
test('Seventy-two storefronts have unique unit numbers, matching window subjects and four walk-in tills',()=>{
 const names=new Set<string>(),numbers=new Set<string>()
 for(const l of levels)for(const s of ends){
  const ids=Array.from({length:12},(_,n)=>amBay(l,s,n<6?n-6:n-5))
  const tiles=ids.map(tileAt)
  assert.equal(new Set(tiles).size,12)
  for(const id of ids){
   names.add(amFirm(id)[0])
   numbers.add(shopIndex(id))
   assert.ok(id>=0&&id<72&&tileAt(id)>=0&&tileAt(id)<12)
  }
 }
 assert.equal(names.size,72)
 assert.equal(numbers.size,72)
 assert.deepEqual(counters.map(c=>tileAt(amBay(c.l,c.s,c.i))),[9,10,1,3])
 for(const c of counters){
  const d=foot(amPose(c.visit.x-amber.x,c.s*20.97,c.l,c.visit.yaw))
  for(let j=0;j<153;j++)d.update(w,{...neutral(),gas:1,view:c.visit.yaw},0,dt)
  assert.ok(dist(d,c.visit)<.841)
  assert.ok(!w.inside(d,.372,d.y))
 }
})
test('The express lift lands on accessible decks. The sky garden is separated from the indoor bridge',()=>{
 for(const s of ends){
  for(let l=0;l<=3;l++){
   const p=visitSky(l,s)
   assert.equal(w.ground(p),p.y)
   assert.equal(deckOf(p.y),l)
   assert.ok(!w.inside(p,.495,p.y))
  }
  const q=deckDoor(s),p=foot(q)
  for(let j=0;j<90*17;j++){
   p.update(w,{...neutral(),gas:1,view:q.yaw,jump:j===1138,boost:true},0,dt)
   assert.ok(p.y>=terraceY-.001)
  }
  assert.ok(dist(p,deckDoor(-s))<2&&p.y===terraceY)
  const v=foot(skyPath(0,terraceZ,s===1?Math.PI:0))
  for(let j=0;j<250;j++)v.update(w,{...neutral(),gas:1,boost:true,view:v.yaw,jump:j===75},0,dt)
  assert.equal(v.y,terraceY)
  assert.ok(Math.abs(v.z-amber.z-terraceZ)<9.4)
 }
})
test('The two inner moving stairs can be walked under at street level',()=>{
 for(const b of belts.filter(b=>b.base===1))for(const up of [true,false]){
  const p=amPose(laneU(b,up),7.72),d=foot(p)
  for(let i=0;i<351;i++){
   d.update(w,{...neutral(),view:0,gas:1},0,dt)
   assert.equal(d.y,p.y)
  }
  assert.ok(d.z<amber.z-8.36)
 }
})
