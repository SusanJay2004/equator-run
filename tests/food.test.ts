import {test} from 'node:test'
import assert from 'node:assert/strict'
import {Game} from '../src/game'
import {World} from '../src/world'
import {counter,stalls,Shift,stallNear} from '../src/food'
import {readProfile} from '../src/save'
import {offset} from '../src/math'
import {neutral} from '../src/vehicles'

const w=new World()
function visit(g:Game,i:number){
 const a=stalls[i]
 g.p.mode='foot';g.p.move({...a,y:w.ground(a)})
 g.use()
 assert.equal(g.pausedFor,'stall')
 assert.equal(g.kitchen?.id,i)
 return g.kitchen!
}
test('All six counters have a clear approach, a solid back wall, and unique paid meals',()=>{
 const g=new Game(w);g.setStory(false)
 let cash=g.profile.money
 for(const [i,s] of stalls.entries()){
  assert.ok(w.inside(counter(s)))
  for(let j=0;j<10;j++)assert.ok(w.canStand(offset(s,s.yaw,j),.4),s.name)
  assert.equal(stallNear(s),i)
  visit(g,i)
  assert.equal(g.meal(),true)
  assert.equal(g.meal(),false)
  cash-=s.price
 }
 assert.equal(g.nourished,180)
 assert.equal(g.profile.money,cash+600)
 assert.deepEqual(readProfile(JSON.stringify(g.profile)).tasted,[1,1,1,1,1,1])
})
test('A driver can fast travel, exit towards each counter and reach it using only forward movement',()=>{
 const g=new Game(w);g.setStory(false)
 for(const [i,s] of stalls.entries()){
  g.routeTo(s)
  assert.ok(g.arrive(s))
  assert.equal(g.current?.radius,7)
  g.toggleVehicle()
  assert.equal(g.p.mode,'foot')
  const view=g.p.yaw
  for(let tick=0;g.waypoint&&tick<400;tick++)g.update({...neutral(),gas:1,view},1/90)
  assert.equal(g.waypoint,null,s.name)
  g.use();assert.equal(g.kitchen?.id,i)
  assert.ok(g.meal())
 }
})
test('Consecutive correct orders pay tips and one-time completion bonuses',()=>{
 const g=new Game(w);g.setStory(false)
 let cash=g.profile.money
 for(let i=0;i<=6;i++){
  const h=visit(g,i%6)
  h.start()
  assert.equal(h.press((h.recipe[0]+1)%4),'wrong')
  assert.equal(h.time,36.5)
  for(let j=0;j<8;j++){
   const keys=h.recipe.slice()
   for(const k of keys)h.press(k)
   assert.equal(h.served,j+1)
   assert.equal(g.runShift(2),false)
  }
  assert.equal(h.longest,8)
  assert.equal(g.runShift(30),true)
  assert.equal(h.phase,'result')
  assert.equal(h.bonus,i===6?0:i===5?1440:240)
  assert.equal(g.runShift(30),false)
  assert.equal(h.press(0),'idle')
  cash+=h.pay+h.bonus
  assert.equal(g.profile.money,cash)
  g.pausedFor=null
 }
 assert.deepEqual(readProfile(JSON.stringify(g.profile)).servings,Array(6).fill(8))
})
test('Neither interrupted shifts nor unaffordable meals take money',()=>{
 const g=new Game(w);g.profile.money=0
 const h=visit(g,4)
 assert.equal(g.meal(),false)
 h.start()
 assert.equal(g.meal(),false)
 g.pausedFor=null
 assert.equal(g.runShift(90),false)
 assert.equal(g.profile.money,0)
})
