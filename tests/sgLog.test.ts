import {test} from 'node:test'
import assert from 'node:assert/strict'
import {loadCity} from '../tools/sg/read'
import {Island} from '../src/sg/island'
import {cleanProfile} from '../src/save'
import {restoreJourney,newRun} from '../src/sg/book'
import {Guidance} from '../src/sg/guidance'
import {landing} from '../src/sg/places'
import {awards,DriveLog} from '../src/sg/life/driveLog'
import {pits,bay,driveIn} from '../src/sg/servicePads'
import {cameras,reels} from '../src/sg/life/radioSites'
import {challenges,tapes} from '../src/content'
import {dist} from '../src/math'
import {waitingLine} from '../src/sg/boarding'
import {platforms} from '../src/sg/busLine'
import type {Walker} from '../src/sg/parade'

const db=cleanProfile(),i=new Island(loadCity(),db),p=i.p,nav=new Guidance(i)
const log=new DriveLog(i,db,nav,()=>{})
test('2070 / all fragments land on a mapped plaza or open water, survive saving and pay just once',()=>{
 assert.equal(reels.length,tapes.length)
 assert.equal(awards(db).length,challenges.length)
 for(const t of reels){
  assert.ok(i.visit(landing(t)),t.en)
  assert.ok(dist(t,p)<5)
  nav.set(t)
  log.step(1/60,0)
  assert.ok(!nav.goal)
  assert.ok(db.found.includes(t.key),t.title)
  const paid=db.money
  log.step(.21,0)
  assert.equal(db.money,paid)
 }
 log.check()
 assert.equal(db.found.length,18)
 const again=restoreJourney(JSON.stringify({...newRun(),profile:db})).profile
 assert.deepEqual(again.found,db.found)
 assert.ok(again.awards.includes(5))
})
test('2070 / speed signs distinguish upper decks from roads below',()=>{
 for(const t of cameras){
  assert.ok(i.visit(landing(t)),t.title)
  log.reset()
  p.vx=60
  p.y-=6.5;log.step(1/60,.923)
  assert.equal(db.traps[t.key],0)
  p.y=t.y
  log.step(1/60,.923)
  assert.equal(db.traps[t.key],216)
  const before=db.money
  log.step(.141,1)
  assert.equal(before,db.money)
 }
 log.check()
 assert.ok(db.awards.includes(10))
 assert.ok(db.top>=216&&db.distance>8)
})
test('2070 / flat roadside service bays replenish the parked vehicle only',()=>{
 for(const s of pits){
  assert.ok(i.visit(landing(driveIn(s))))
  assert.ok(!bay(p))
  const start=landing(s)
  assert.ok(i.visit(start))
  assert.ok(bay(p),s.title)
  log.reset()
  p.durability=33;p.boost=17
  for(let j=0;j<150;j++)log.step(1/60,0,false,false)
  assert.equal(p.durability,33)
  for(let j=0;j<99;j++)log.step(1/60,0)
  assert.equal(p.durability,100)
  assert.equal(p.boost,100)
 }
})
test('2070 / queues at all eight stops move to the left-hand doors, then clear',()=>{
 const guests:Walker[]=[]
 for(const s of platforms){
  assert.ok(i.visit({mode:'car',model:8,point:s,y:s.y,yaw:s.yaw}))
  i.busIndex=s.number;i.boarding=0
  waitingLine(guests,p,i)
  const count=guests.length
  assert.ok(count>=7)
  const start=guests.filter(v=>v.seat===undefined)
  for(const q of start)assert.ok((q.x-s.x)*Math.cos(s.yaw)+(q.z-s.z)*Math.sin(s.yaw)<-2)
  i.boarding=1.195;waitingLine(guests,p,i)
  assert.ok(guests.some(q=>q.speed>1))
  i.boarding=3.379;waitingLine(guests,p,i)
  assert.equal(guests.length,count-5)
 }
})
