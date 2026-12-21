import {test} from 'node:test'
import assert from 'node:assert/strict'
import {World} from '../src/world'
import {neutral} from '../src/vehicles'
import {cleanProfile,readProfile} from '../src/save'
import {Game} from '../src/game'
import {deckOf,ends,liftPosition,visitSky} from '../src/amberPlan'
import {destinations,aliases,amberLink,liftSide,pointAt} from '../src/amberVisit'
import {directory,directoryKey} from '../src/amberMenu'
import {clockAngle,treadZ,pitch,stepCount} from '../src/amberDrive'
import {dist} from '../src/math'
const w=new World()
test('Every share link reaches a real door and opens the right local activity',()=>{
 const g=new Game(w)
 const points=g.poi.filter(a=>a.kind==='amber')
 assert.equal(points.length,destinations.length)
 const stops=new Set(aliases)
 assert.equal(stops.size,destinations.length)
 for(const [i,{q,name}] of destinations.entries()){
  assert.equal(amberLink('#'+aliases[i]),i)
  assert.ok(g.visitAmber(i))
  assert.deepEqual(g.p.pose(),q)
  assert.equal(g.p.mode,'foot')
  assert.ok(!w.inside(g.p,.454,q.y))
  assert.ok(Math.abs(w.ground(g.p)-q.y)<.01)
  assert.equal(pointAt(g.p),i)
  assert.equal(points[i].name,name)
  assert.equal(dist(points[i],g.p),0)
  assert.equal(g.interact,g.amberDoor)
  g.use()
  assert.equal(g.pausedFor,'amber')
  assert.equal(g.directoryPlace,i)
  assert.equal(g.directory,[2,3,4,5,7,9].includes(i)?'shop':'guide')
  assert.ok(directory(g).includes(name))
  assert.ok(g.directoryOpen(-1,true))
  for(let j=0;j<10;j++)assert.equal(directoryKey(g,'Digit'+(j+1)%10),'go'+j)
  g.pausedFor=null
 }
 for(const hash of ['#amber=1','amber','#tide','#Amber','#amber/',''])assert.equal(amberLink(hash),-1)
})
test('The lift cannot move a character who left the door, is airborne or joined a chase',()=>{
 const g=new Game(w)
 assert.ok(g.visitAmber(1))
 assert.ok(!g.takeAmberLift(2))
 for(const s of ends){
  g.p.move(liftPosition(s,0))
  for(const i of [2,0,1,3,2,3,0]){
   assert.equal(liftSide(g.p),s)
   assert.ok(g.interact.includes('升降机'))
   g.use()
   assert.equal(g.directory,'lift')
   assert.equal(directoryKey(g,'Digit'+(i+1)),'level'+i)
   assert.ok(directory(g).includes('当前位置'))
   assert.ok(g.takeAmberLift(i))
   assert.equal(deckOf(g.p.y),i)
   assert.deepEqual(g.p.pose(),visitSky(i,s))
   assert.equal(liftSide(g.p),s)
   g.pausedFor=null
  }
  for(const invalid of [-1,NaN,2.5,4,88])assert.ok(!g.takeAmberLift(invalid))
 }
 g.p.air=true
 assert.ok(!g.takeAmberLift(1));g.p.air=false
 for(const kind of ['online','heat']){
  if(kind==='online')g.online=true
  else g.heat=1
  assert.ok(!g.visitAmber(2))
  assert.ok(!g.takeAmberLift(2))
  assert.ok(!g.directoryOpen(2))
  g.online=false;g.heat=0
 }
})
test('The two clocks agree across midnight, tread spacing and direction stay stable over time',()=>{
 for(const [i,period] of [12,1,1/60].entries()){
  for(const hour of [0,1.4,6.915,13.33,23.998]){
   const a=clockAngle(hour,i),b=clockAngle(hour+period,i)
   assert.ok(Math.abs(Math.cos(a)-Math.cos(b))<1e-8)
   assert.ok(Math.abs(Math.sin(a)-Math.sin(b))<1e-8)
  }
 }
 for(const t of [.071,1.756,23.142,100391,777601.2])for(const d of [-1,1]){
  const a=Array.from({length:stepCount},(_,j)=>treadZ(t,j,d)).sort((a,b)=>a-b)
  for(let j=1;j<a.length;j++)assert.ok(Math.abs(a[j]-a[j-1]-pitch)<1e-8)
  const z=treadZ(t,6,d),diff=treadZ(t+.1,6,d)-z
  assert.ok(Math.abs(diff-d*.1425+(Math.abs(diff)>10?d*17.2:0))<1e-8)
 }
})

test('The physical cabinet starts only at the arcade and returns the player to the same shop',()=>{
 const g=new Game(w)
 for(let j=0;j<destinations.length;j++){
  if(j===5)continue
  assert.ok(g.visitAmber(j))
  assert.ok(!g.startPins())
 }
 g.visitAmber(5)
 g.online=true;assert.ok(!g.startPins());g.online=false
 g.heat=2;assert.ok(!g.startPins());g.heat=0
 g.use()
 assert.equal(g.pausedFor,'amber')
 assert.match(directory(g),/开始打弹珠/)
 assert.equal(directoryKey(g,'Enter'),'game')
 assert.ok(g.startPins())
 assert.ok(g.pins&&g.inRun&&!g.pausedFor)
 assert.ok(!g.startPins()&&!g.replayPins()&&!g.visitAmber(9)&&!g.directoryOpen())
 assert.ok(!g.boarding(0)&&!g.perform('live'))
 g.pinKeys.pull=true
 const start=g.profile.money
 for(let i=0;i<12;i++)g.update(neutral(),1/60)
 assert.ok(g.pins.charged>.193)
 g.pinKeys.pull=false;g.update(neutral(),1/60)
 assert.equal(g.pins.launches,1)
 assert.ok(g.events.some(e=>e.sound==='pinshoot'))
 const t=g.profile.time
 g.pins.pause=true
 g.update(neutral(),1/30)
 assert.equal(g.profile.time,t)
 g.stopJob()
 assert.ok(!g.pins)
 assert.equal(g.profile.money,start)
 assert.equal(g.profile.pins.balls,0)
 assert.equal(pointAt(g.p),5)
 assert.deepEqual(g.p.pose(),destinations[5].q)
 assert.ok(g.amberDoor)
})
test('A whole three-ball game pays once and keeps the high score across replays and old saves',()=>{
 const old=cleanProfile()
 const before=old.money
 const g=new Game(w,readProfile(JSON.stringify({...old,pins:undefined})))
 assert.deepEqual(g.profile.pins,{best:0,clears:0,jackpots:0,balls:0})
 g.visitAmber(5);assert.ok(g.startPins())
 const t=g.pins!
 // Play without touching the internal ball list or the score.
 for(let j=0;j<60*360&&!t.over;j++){
  if(t.ready){t.charged=.22;t.shoot()}
  const p=t.active
  // Take shots for thirty seconds, then let all remaining balls drain.
  const play=j<60*30&&p.y>757&&p.y<864&&p.vy>41
  g.pinKeys.left=play&&p.x<269;g.pinKeys.right=play&&p.x>269
  g.update(neutral(),1/60)
  g.events.length=0
 }
 assert.ok(t.over&&t.paid)
 assert.ok(t.score>=38000&&t.jackpots>0)
 assert.equal(g.profile.money-before,120+180+650+Math.min(900,Math.floor(t.score/100)*2))
 assert.ok(g.autoSave)
 const after=g.profile.money
 for(let j=0;j<100;j++)g.update(neutral(),1/60)
 assert.equal(g.profile.money,after)
 const book=readProfile(JSON.stringify(g.profile)).pins
 assert.deepEqual(book,{best:t.score,balls:3,jackpots:t.jackpots,clears:1})
 assert.ok(g.replayPins())
 assert.equal(g.pins!.score,0)
 assert.equal(g.pins!.ball,1)
 assert.ok(g.pins!==t)
 g.leavePins()
 assert.deepEqual(g.profile.pins,book)
})
