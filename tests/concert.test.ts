import {test} from 'node:test'
import assert from 'node:assert/strict'
import {Concert,concertChart,concertPose,inputLane,leadIn,showLength,timing} from '../src/concert'
import {Game} from '../src/game'
import {World} from '../src/world'
import {neutral} from '../src/vehicles'
import {readProfile} from '../src/save'
const w=new World()
test('Same note chart for keyboard, touch and controller. Two-key chords remain hittable.',()=>{
 const notes=concertChart()
 assert.ok(notes.length>80)
 assert.ok(notes.some((n,i)=>n.time===notes[i+1]?.time))
 for(const [lane,keys] of [['KeyD','Digit1','ArrowLeft'],['KeyF','Digit2','ArrowDown'],['KeyJ','Digit3','ArrowUp'],['KeyK','Digit4','ArrowRight']].entries()){
  for(const key of keys)assert.equal(inputLane(key),lane)
  const hits=notes.filter(n=>n.lane===lane)
  for(let i=1;i<hits.length;i++)assert.ok(hits[i].time-hits[i-1].time>=.25)
 }
 assert.equal(inputLane('KeyW'),-1)
})
test('Early, late, missed, repeated and stray inputs cannot get full credit',()=>{
 const c=new Concert()
 c.update(leadIn-.39);c.tap(2);assert.equal(c.stray,1)
 c.update(.27);assert.equal(c.tap(0),'tap0');assert.equal(c.good,1);assert.equal(c.offset,-120)
 c.tap(0);assert.equal(c.stray,1)
 c.update(.591);c.tap(1);assert.equal(c.perfect,1);assert.equal(c.combo,2)
 c.update(.9);assert.equal(c.misses,1);assert.equal(c.combo,0)
 c.update(showLength);assert.ok(c.done);assert.equal(c.pass,false)
 assert.equal(c.misses+c.hits,c.notes.length)
 const spam=new Concert()
 while(!spam.done){
  spam.update(.071);for(let i=0;i<4;i++)spam.tap(i)
 }
 assert.equal(spam.score,0)
})
test('Foot entry and two full performances. A single debut bonus, high score persists and result freezes',t=>{
 const g=new Game(w),k=neutral()
 g.setStory(false)
 g.p.mode='foot';g.p.move(concertPose)
 assert.match(g.interact,/灯光/)
 g.use()
 for(let run=0;run<2;run++){
  if(run)g.startJob('concert')
  const c=g.concert!
  for(let j=0;j<90*40&&g.concert;j++){
   for(const n of c.notes){
    if(!n.judgement&&n.time<=c.elapsed+.001)g.tap(n.lane)
   }
   g.update(k,1/90)
  }
  assert.equal(c.perfect,c.notes.length)
  assert.equal(c.score,10000)
  assert.ok(g.result.win)
  assert.equal(g.result.pay,run?1610:2470)
  assert.equal(g.pausedFor,'result')
  const money=g.profile.money
  g.update(k,.25);g.tap(0)
  assert.equal(g.profile.money,money)
  t.diagnostic(g.result.copy)
 }
 const saved=readProfile(JSON.stringify(g.profile))
 assert.equal(saved.concertBest,10000);assert.equal(saved.encores,2)
 assert.deepEqual(saved.awards,[16])
})
test('Reset, abandon, start over, and let every note pass without receiving a reward',()=>{
 const g=new Game(w)
 g.startJob('concert')
 const c=g.concert;g.reset()
 assert.notEqual(c,g.concert)
 g.stopJob()
 assert.equal(g.concert,undefined)
 g.startJob('concert')
 const money=g.profile.money
 for(let i=0;i<90*40;i++)g.update(neutral(),1/90)
 assert.ok(!g.result.win);assert.equal(g.result.pay,0);assert.equal(g.profile.money,money)
 assert.equal(g.pausedFor,'result')
})
