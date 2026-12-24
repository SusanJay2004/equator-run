import {test} from 'node:test'
import assert from 'node:assert/strict'
import {loadCity} from '../tools/sg/read'
import {dist} from '../src/math'
import {postcards,bazaarMenus,islandStart,filled,mailStop,nearMarket,imprint,supper} from '../src/sg/islandGuide'
import {newRun,restoreJourney} from '../src/sg/book'
import {byId,landing} from '../src/sg/places'
import {Island} from '../src/sg/island'

test('2070 / Sentosa mailboxes, all eight kiosks and the courtyard land on dry, walkable ground',()=>{
 const a=loadCity(),i=new Island(a),f=i.pavement
 const ground=(x:number,z:number)=>a.height.y(x,z)
 for(const t of [islandStart,...postcards.map(q=>q.spot),...bazaarMenus.map(q=>q.spot)]){
  assert.equal(t,byId(t.id))
  assert.ok(i.visit(landing(t)),t.id)
  assert.ok(dist(t,i.p)<2.4,t.id)
  assert.ok(!f.wet(i.p.x,i.p.z,i.p.y),t.id)
  const box=mailStop(i.p,ground),kitchen=nearMarket(i.p)
  if(t.id.startsWith('post=')){
   assert.equal(box?.spot.id,t.id)
   assert.equal(kitchen,undefined)
  }else if(t.id.startsWith('taste=')){
   assert.equal(kitchen?.spot.id,t.id)
   assert.equal(box,undefined)
  }else assert.ok(!box&&!kitchen)
  assert.ok(!mailStop({...i.p,y:i.p.y+8},ground))
  assert.ok(!nearMarket({...i.p,y:i.p.y+8}))
 }
})
test('2070 / each of the nine different stamps pays once and persists after a reload',()=>{
 const start=newRun(),v=start.profile,base=v.money
 for(const i of [3,8,2,4,0,1,6,7,5]){
  assert.equal(imprint(v,i),i===5?1280:90)
  assert.equal(imprint(v,i),0)
 }
 for(const j of [NaN,9,11,31,-1,.75])assert.equal(imprint(v,j),0)
 const w=restoreJourney(JSON.stringify(start)).profile
 assert.equal(w.passport,511)
 assert.equal(w.money,base+2000)
 assert.equal(filled(w.passport),9)
 assert.equal(imprint(w,2),0)
})
test('2070 / dishes require enough cash and the eight-meal bonus is only paid once',()=>{
 const start=newRun(),v=start.profile
 v.money=0
 assert.equal(supper(v,1),undefined)
 assert.equal(v.flavors,0)
 v.money=100
 let due=0
 for(const j of [0,1,3,4,5,6,7,2]){
  const meal=supper(v,j)!
  assert.equal(meal.t,bazaarMenus[j])
  assert.equal(meal.reward,j===2?760:0)
  due+=meal.t.price
 }
 const w=restoreJourney(JSON.stringify(start)).profile
 assert.equal(w.flavors,255)
 assert.equal(filled(w.flavors),8)
 assert.equal(w.money,860-due)
 assert.equal(supper(w,2)?.reward,0)
 assert.equal(w.money,860-due-bazaarMenus[2].price)
 for(const j of [NaN,8,-1,.75])assert.equal(supper(w,j),undefined)
})
