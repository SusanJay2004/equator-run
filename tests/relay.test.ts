import {test} from 'node:test'
import assert from 'node:assert/strict'
import {World} from '../src/world'
import {Game} from '../src/game'
import {Driver,neutral} from '../src/vehicles'
import {readProfile} from '../src/save'
import {Relay,express,handOff,lastJump,maintenanceY,relayStart,sweepers} from '../src/relay'

const w=new World()
const tick=1/90
test('Parallel running covers every legal launch and the full landing arc',()=>{
 for(let t=-3;t<=78;t+=tick){
  const a=express(t),b=express(t,true)
  for(const train of [a,b]){
   assert.ok(Number.isFinite(train.x))
   if(t>=0&&train.x>=-908)assert.ok(!w.inside(train,.26,maintenanceY+3.7))
  }
  if(t>=handOff&&t<=lastJump+1.1){
   assert.ok(Math.abs(a.x-b.x)<.58)
   assert.ok(Math.abs(b.z-a.z-4.52)<1e-6)
  }
 }
})
test('Each signal has one attempt, a timing window and a finite focus bonus',()=>{
 const p=new Driver(relayStart),r=new Relay()
 assert.equal(r.counter(),false)
 const attempted:number[]=[]
 for(let i=0;i<7000;i++){
  const n=r.window
  if(n===0||n===1&&r.offset<.19||n===2&&r.offset<.06){
   const score=r.total
   assert.equal(r.counter(),n>0)
   assert.equal(r.counter(),false)
   assert.equal(r.total-score,[0,440,700][n])
   attempted.push(n)
  }
  if(r.ready)r.request()
  r.update(p,commands(r),tick)
  if(r.win)break
 }
 assert.deepEqual(attempted,[0,1,2])
 assert.equal(r.jam,2);assert.ok(r.perfect)
})
function commands(q:Relay,ignored=-1){
 const k=neutral(),a=q.avoid
 k.gas=q.close?0:Math.sign(q.dx)
 if(a&&a.x!==ignored&&q.eta<.524){
  if(a.type===2)k.steer=-1
  if(a.type===3)k.steer=1
  if(a.type===0&&!q.jump)k.jump=true
  if(a.type===1&&!q.slide)q.crouch()
 }
 return k
}
test('Full run on controls alone, helicopter handoff, payout and persistent medals',()=>{
 const g=new Game(w),budget=g.profile.money
 g.startJob('relay')
 const q=g.relay!
 let jump=0,swing=0
 for(let i=0;i<90*90&&g.relay;i++){
  if(q.ready)g.use()
  g.update(commands(q),tick)
  if(q.leap)jump=Math.max(jump,g.p.y-maintenanceY)
  if(q.lift)swing=Math.max(swing,g.p.y-maintenanceY)
 }
 assert.ok(jump>1.37&&swing>12)
 assert.ok(q.perfect&&q.score>7200&&q.evaded===sweepers.length)
 assert.equal(g.p.mode,'heli')
 assert.equal(g.pausedFor,'result')
 assert.match(g.result.copy,/9\/9/)
 assert.ok(g.result.pay>2000&&g.profile.money-budget===g.result.pay+400)
 assert.equal(g.profile.relayBest,q.total)
 const save=readProfile(JSON.stringify(g.profile))
 assert.ok(save.awards.includes(24)&&save.awards.includes(25))
 assert.equal(save.relayClean,1)
 assert.ok(!w.inside(g.p,2,g.p.y))
 g.pausedFor=null
 const x=g.p.x,y=g.p.y
 for(let i=0;i<135;i++)g.update({...neutral(),gas:1,lift:1},tick)
 assert.ok(g.p.y>y+1&&g.p.x>x+8)
})
test('Breach, missed connection, checkpoint and cancellation do not duplicate rewards',()=>{
 const g=new Game(w),money=g.profile.money
 g.startJob('relay')
 const q=g.relay!
 for(let i=0;i<3231&&!q.retries;i++)g.update(neutral(),tick)
 assert.equal(q.retries,1)
 assert.equal(q.index,0);assert.equal(q.score,0);assert.equal(q.alerts,0)
 for(let i=0;i<5280&&q.retries<2;i++){
  if(q.ready&&q.index<2)g.use()
  g.update(commands(q),tick)
 }
 assert.equal(q.retries,2)
 assert.equal(q.index,2)
 assert.ok(q.t>=30&&q.t<34)
 const score=q.score
 g.reset();g.reset()
 assert.equal(q.score,score)
 g.stopJob()
 assert.equal(g.profile.money,money)
 assert.equal(g.profile.relayRuns,0)
 assert.equal(g.p.mode,'car')
 assert.equal(g.relay,undefined)
})
test('One missed beam, slow motion and late window are all survivable at several frame rates',()=>{
 for(const dt of [1/30,1/48,tick,1/120]){
  const q=new Relay(),p=new Driver(relayStart)
  let late=false
  for(let i=0;i<89/dt&&!q.win;i++){
   const k=commands(q,sweepers[1].x)
   if(q.ready&&(q.index!==2||q.t>lastJump-.244))q.request()
   if(q.leap&&q.t>lastJump)late=true
   k.boost=q.t>19&&q.t<23
   q.update(p,k,dt)
  }
  assert.ok(q.win&&late,dt+' connection')
  assert.equal(q.retries,0)
  assert.equal(q.missed,1)
  assert.ok(!q.perfect&&q.focus===0)
 }
})
