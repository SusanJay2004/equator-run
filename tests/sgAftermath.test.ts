import {test} from 'node:test'
import assert from 'node:assert/strict'
import {loadCity} from '../tools/sg/read'
import {Island} from '../src/sg/island'
import {dist,offset} from '../src/math'
import {newRun,restoreJourney} from '../src/sg/book'
import {Guidance} from '../src/sg/guidance'
import {Career} from '../src/sg/life/career'
import {boundsOf} from '../src/sg/access'
import type {Walker} from '../src/sg/parade'

const journey=newRun(),db=journey.profile,i=new Island(loadCity(),db),s=i.street,p=i.p,home=p.pose()
const notes:string[]=[]
const c=new Career(i,()=>db,new Guidance(i),{note:t=>notes.push(t),save(){},open(){},refresh(){}})
function setup(){
 c.stop();s.clear();i.crowd.clear();i.traffic.clear()
 i.parked.length=i.others.length=0
 p.mode='foot';p.model=0;p.place(home);i.sync()
 db.money=420;db.proceeds=0;s.hosts=new Set();notes.length=0
}
function person(d:number,x=0,officer=false):Walker{
 const a={...home,...offset(p,p.yaw,d,x),speed:0,phase:0,look:0,seed:1131,officer}
 s.hosts!.add([a]);s.step(1/60)
 return a
}
function tick(n:number,law=false){
 for(let j=0;j<n;j++){s.step(1/60);if(law)c.update(1/60)}
}
test('several hits are cumulative even during a fall, bystanders cannot revive a casualty or duplicate cash',()=>{
 for(const officer of [false,true]){
  setup()
  const w=person(4,0,officer)
  person(6,1,true)
  for(let n=0;n<6;n++){s.knock(w,'shot',p.yaw,.71);tick(6)}
  assert.equal(w.response?.outcome,'dead')
  assert.equal(s.wallets.length,1)
  tick(900)
  assert.equal(w.response?.outcome,'dead')
  assert.equal(w.speed,0)
  assert.equal(s.wallets.length,1)
  assert.ok(!s.medical.calls.some(v=>v.patient===w))
 }
})
test('one serious wound waits for an actual ambulance and stretcher rather than getting up',()=>{
 setup()
 const w=person(5)
 s.knock(w,'shot',p.yaw,.71)
 let arrived=false,carried=false,departed=false
 for(let j=0;j<60*32;j++){
  tick(1)
  const call=s.medical.calls.find(a=>a.patient===w)
  if(call?.van)arrived=true
  if(call?.phase==='carry')carried=true
  if(call?.phase==='leaving')departed=true
  assert.ok(w.removed||w.response?.kind==='fall')
 }
 assert.ok(arrived&&carried&&departed,'ambulance, collection, transport')
 assert.equal(w.removed,true)
 assert.ok(!s.near.includes(w))
 assert.equal(s.wallets.length,0)
})
test('a punch allows a staggered recovery and pursuit, repeated blows cause a single drop',()=>{
 setup()
 const w=person(1.2)
 s.knock(w,'strike',p.yaw,.53)
 tick(258)
 assert.equal(w.response?.kind,'chase')
 const d=dist(p,w);tick(46)
 assert.ok(dist(p,w)<d||dist(p,w)<1.6)
 for(let j=0;j<5;j++)s.knock(w,'strike',p.yaw,.53)
 assert.equal(w.response?.outcome,'dead')
 assert.equal(s.wallets.length,1)
})
test('wallets reflect work and means, require a nearby foot pickup, and persist as proceeds across save/load',()=>{
 const amounts:number[]=[]
 for(const status of ['delivery','clerk','security','resident','executive'] as const){
  setup()
  const w=person(6)
  if(status==='resident'||status==='executive')w.means=status
  else w.role=status
  for(let j=0;j<4;j++)s.knock(w,'strike',p.yaw,.53)
  tick(90)
  assert.equal(db.money,420)
  const cash=s.wallets[0]
  assert.ok(cash.amount>0)
  amounts.push(cash.amount)
  Object.assign(p,{x:cash.x,y:cash.y+5,z:cash.z});tick(3)
  assert.equal(db.money,420)
  p.y=cash.y;tick(10)
  assert.equal(db.money,420+cash.amount)
  assert.equal(s.wallets.length,0)
  assert.equal(restoreJourney(JSON.stringify(journey)).profile.proceeds,cash.amount)
 }
 assert.equal(new Set(amounts).size,amounts.length)
 assert.ok(amounts[4]>amounts[3])
})
test('an oblique bike brush prompts a complaint without a charge but the front wheel still counts',()=>{
 for(const side of [.57,.09]){
  setup()
  const w=person(1.3,side)
  p.mode='car';p.model=9;p.speed=6
  const b=boundsOf({...home,...offset(home,p.yaw,.39)},9,'car',6)
  s.contact(home,b,true)
  if(side>.5){
   assert.notEqual(w.response?.kind,'fall')
   assert.equal(c.patrol.heat,0)
   assert.ok(notes.length)
  }else{
   assert.equal(w.response?.kind,'fall')
   assert.equal(c.patrol.heat,1)
  }
 }
})
test('every additional star raises both road and foot deployment capacity',()=>{
 setup()
 const units:number[]=[],feet:number[]=[]
 for(let j=1;j<=5;j++){
  c.patrol.start(j);units.push(c.patrol.roadLimit);feet.push(c.patrol.footLimit)
  assert.ok(j===1||units[j-1]>units[j-2]&&feet[j-1]>feet[j-2])
 }
})
test('arrest transfers to Hill Street, confiscates proceeds only, then releases the player outside',()=>{
 setup()
 db.proceeds=88;db.money+=88
 person(1.2,0,true)
 c.patrol.alert(3,'shot')
 tick(300,true)
 assert.equal(db.money,420)
 assert.equal(db.proceeds,0)
 assert.ok(c.custody)
 assert.equal(c.custody?.taken,88)
 assert.equal(c.patrol.heat,0)
 assert.equal(p.mode,'foot')
 assert.ok(dist(p,{x:-412,z:-526})<50)
 assert.ok(c.live)
 tick(1080,true)
 assert.ok(!c.custody&&!c.live)
 assert.ok(!i.pavement.wet(p.x,p.z,p.y))
 assert.ok(dist(p,{x:-385,z:-518})<13)
})

test('a retaliation is telegraphed, lands once at extension, and stops at an obstruction or a late sidestep',()=>{
 for(const mode of ['stay','leave','turn','block','low']){
  setup()
  const w=person(.964)
  w.yaw=p.yaw+Math.PI
  const r=s.react(w,'chase',p,6)
  r.retaliate=true
  p.vx=p.vz=0
  for(let n=0;n<25&&!r.blows;n++)tick(1)
  assert.equal(r.blows,1,'no wind-up')
  assert.ok(dist(w,p)<=.813,'steps into reach before swinging')
  const start=r.age
  tick(8)
  assert.equal(Math.hypot(p.vx,p.vz),0,'hurt before contact')
  if(mode==='leave')Object.assign(p,offset(p,p.yaw,-2.13))
  if(mode==='turn')Object.assign(p,offset(p,p.yaw,1.07,.844))
  if(mode==='block'||mode==='low'){
   const barrier={...p.pose(),...offset(p,p.yaw,.447)}
   // A two-wheeler's low body leaves the hand path clear. The same
   // line through the glazing of a taxi must stop an unarmed swing.
   const b=mode==='block'?boundsOf(barrier,5,'car'):{...barrier,speed:0,half:.077,width:.52}
   i.others.push(b)
   i.sync(false)
  }
  while(r.age-start<.391)tick(1)
  const hit=Math.hypot(p.vx,p.vz)
  if(mode==='stay'||mode==='low'){
   assert.ok(hit>1.79&&s.hands.stagger>0)
   tick(32)
   assert.equal(Math.hypot(p.vx,p.vz),hit)
   assert.equal(s.hands.stagger,0)
  }else assert.equal(hit,0,mode)
 }
})

test('loot clears the body length, solid obstacles and nearby traffic when a pedestrian falls sideways',()=>{
 for(const a of [0,.719,1.78,3.14,-1.67]){
  setup()
  const w=person(4)
  const dir=w.yaw+a
  s.knock(w,'shot',dir,.71);tick(3)
  s.knock(w,'shot',dir,.71)
  tick(60)
  assert.equal(s.wallets.length,1)
  const q=s.wallets[0]
  const along=(q.x-w.x)*Math.sin(w.yaw)-(q.z-w.z)*Math.cos(w.yaw)
  const side=(q.x-w.x)*Math.cos(w.yaw)+(q.z-w.z)*Math.sin(w.yaw)
  assert.ok(Math.abs(side)>.633||Math.abs(along)>1.083,'behind the fallen silhouette '+[side,along])
  assert.ok(i.access.stand(q,q.y,.127),'blocked drop')
  assert.ok(dist(q,w)<1.863)
 }
})

test('driving one block away and returning leaves no stranded critical patient',()=>{
 setup()
 const w=person(5)
 s.knock(w,'shot',p.yaw,.94)
 tick(218)
 const id=s.medical.calls[0]?.id
 assert.ok(id!==undefined)
 for(const d of [37,66,93,101,65,38,0]){
  p.place({...home,...offset(home,home.yaw,-d)})
  tick(31)
  assert.equal(s.medical.calls[0]?.id,id,'lost dispatch at '+d)
 }
 tick(60*54)
 assert.ok(w.removed||w.response?.outcome==='dead')
})
test('a fatal second shot during a lift does not delete the crew, relaunch the patient or duplicate a wallet',()=>{
 setup()
 const w=person(5)
 s.knock(w,'shot',p.yaw,.82)
 let at=0
 for(;at<60*26;at++){
  tick(1)
  const call=s.medical.calls[0]
  if(call?.phase==='carry')break
 }
 assert.ok(at<60*26)
 const v=s.medical.calls[0].van!
 s.knock(w,'shot',p.yaw,.74)
 tick(1)
 assert.equal(s.medical.calls[0]?.van,v)
 assert.equal(w.response?.outcome,'dead')
 assert.ok(w.response?.guided&&w.response.air>.67)
 assert.equal(s.wallets.length,1)
 tick(1100)
 assert.ok(w.removed)
 assert.equal(w.response?.outcome,'dead')
 assert.equal(s.wallets.length,1)
})
