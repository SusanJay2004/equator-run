import {test} from 'node:test'
import assert from 'node:assert/strict'
import {dist,offset} from '../src/math'
import {cleanProfile} from '../src/save'
import {Island} from '../src/sg/island'
import {loadCity} from '../tools/sg/read'
import {Guidance} from '../src/sg/guidance'
import {Career} from '../src/sg/life/career'
import {Walker} from '../src/sg/parade'

const db=cleanProfile(),i=new Island(loadCity(),db),p=i.p,home=p.pose(),s=i.street
const notes:string[]=[]
const c=new Career(i,()=>db,new Guidance(i),{save:()=>{},note:t=>notes.push(t),open:()=>{},refresh:()=>{}})
const patrol=c.patrol
const setup=(mode:'foot'|'car'='foot')=>{
 c.stop();s.clear();i.others.length=0
 p.mode=mode;p.place(home)
 i.traffic.clear();i.crowd.clear();i.sync()
 s.hosts=new Set();s.step(1/60);notes.length=0
}
function person(front:number,right=0,officer=false):Walker{
 const q={...home,...offset(home,home.yaw,front,right),speed:0,phase:0,look:0,seed:112+front*20,officer}
 s.hosts!.add([q])
 return q
}
function ticks(n:number){
 for(let t=0;t<n;t++){
  s.step(1/60);c.update(1/60)
  i.others.splice(0,i.others.length,...patrol.cars)
 }
}
test('foot patrol and police livery are in normal traffic at all crowd budgets',()=>{
 for(const q of [0,1,2,3]){
  setup()
  i.quality=q;i.populate()
  const officers=i.crowd.people.filter(w=>w.officer)
  assert.ok(officers.length>0&&officers.length<=4,'foot beats at quality '+q)
  assert.ok(officers.some(w=>dist(p,w)<40&&w.role==='security'))
  const patrolCars=i.traffic.cars.filter(w=>w.model===6)
  assert.ok(patrolCars.length>0&&patrolCars.length<=2,'livery at quality '+q)
  assert.ok(patrolCars.every(c=>!c.siren))
  assert.ok(i.traffic.cars.length<=Math.round([19,38,67,103][q]*.6*1.3))
 }
})
test('on foot, a real witness pursues and catches a stationary player, even outside a mission',()=>{
 setup()
 const witness=person(9,0,true),other=person(1,.51)
 ticks(1)
 db.money=420
 s.knock(other,'strike',p.yaw,.6)
 assert.equal(patrol.heat,1)
 assert.ok(c.recall())
 ticks(19)
 assert.equal(witness.response?.kind,'chase')
 assert.ok(dist(witness,p)<8.88)
 ticks(494)
 assert.equal(patrol.heat,0)
 assert.equal(db.money,420)
 assert.ok(c.custody)
 ticks(421)
 assert.ok(!c.custody)
 assert.ok(notes.some(x=>x.includes('截停')))
 assert.notEqual(witness.response?.kind,'chase')
})
test('foot dispatch starts on the road and sends an officer from the car, without any initial witness',()=>{
 setup()
 p.yaw+=1.47
 patrol.alert(2,'shot')
 assert.ok(patrol.cars.length>0)
 assert.ok(patrol.cars.every(c=>dist(c,p)>14&&c.model===6&&c.siren))
 ticks(309)
 assert.ok(s.responders.some(w=>w.officer&&w.response?.kind==='chase'))
 ticks(588)
 if(c.custody)ticks(600)
 assert.equal(patrol.heat,0)
 assert.ok(notes.some(x=>x.includes('截停')))
})
test('an officer and car on the wrong level cannot see or arrest the player',()=>{
 setup()
 person(4,0,true)
 ticks(1)
 patrol.alert(1,'collision')
 p.y+=14
 ticks(240)
 assert.equal(patrol.sight,0)
 assert.equal(patrol.lock,0)
 const before=db.escapes
 ticks(665)
 assert.equal(db.escapes,before+1)
 assert.equal(patrol.heat,0)
})
test('offences escalate to five, have a debounce and clear sirens when the incident ends',()=>{
 setup('car');i.populate()
 patrol.alert(1,'fire')
 patrol.alert(1,'fire')
 assert.equal(patrol.heat,1)
 patrol.alert(3,'patrol')
 assert.equal(patrol.heat,3)
 ticks(3)
 assert.ok(i.traffic.cars.some(v=>v.model===6&&v.siren))
 for(let j=0;j<5;j++){ticks(73);patrol.alert(2,'shot')}
 assert.equal(patrol.heat,5)
 patrol.clear()
 assert.ok(i.traffic.cars.every(v=>!v.siren))
})

test('refreshing an officer’s sighting preserves the stop signal and a lost lead expires',()=>{
 setup()
 const w=person(2.21,0,true)
 ticks(1)
 let age=0
 for(let n=0;n<166;n++){
  if(n%11===0)s.pursue(1,[],true)
  s.step(1/60)
  assert.equal(w.response?.kind,'chase')
  assert.ok(w.response!.age>age,'an updated location restarted the animation')
  age=w.response!.age
 }
 assert.ok(dist(w,p)<1.51)
 assert.ok(Math.abs(Math.cos(w.yaw-p.yaw)+1)<.14)
 ticks(370)
 assert.notEqual(w.response?.kind,'chase')
})
