import {test} from 'node:test'
import assert from 'node:assert/strict'
import {World} from '../src/world'
import {Game} from '../src/game'
import {walkway} from '../src/urbanSight'
import {plates} from '../src/nightMenu'
import {eastVisits,findDish,katongEntry} from '../src/eastTravel'
import {marketRows,fairEntry,onShift} from '../src/nightOut'
import {readProfile,cleanProfile} from '../src/save'
import {flavorsOf,readService,Service,starsFor} from '../src/hawker'

const w=new World()
const customer=(g:Game,i:number)=>{
 const q=marketRows[i]
 g.p.move({...q.receipt,y:.14,yaw:q.yaw+Math.PI})
 g.use()
 assert.equal(g.pausedFor,'east')
 assert.equal(g.east.id,i)
}
test('Each East Coast entry lands on foot and rejects teleport requests mid-race',()=>{
 const g=new Game(w)
 for(const [i,q] of eastVisits.entries()){
  assert.equal(katongEntry('#'+q.slug),i)
  assert.ok(g.visitEast(i,true))
  assert.ok(w.canStand(g.p,.438),q.name)
  assert.equal(g.hour,q.hour)
  assert.equal(g.p.mode,'foot')
  assert.ok(g.interact.length,q.name)
 }
 assert.equal(katongEntry('#katong;'),-1)
 assert.ok(!g.visitEast(-1)&&!g.visitEast(.92))
 g.startJob('race')
 assert.ok(!g.visitEast(0))
 g.east.show(g,'menu')
 assert.notEqual(g.pausedFor,'east')
})
test('Route from both entrances and every counter to every other counter clears the steel trusses and tables',()=>{
 const g=new Game(w)
 g.visitEast(1,true)
 for(const a of [fairEntry,g.p.pose(),...marketRows.map(q=>q.receipt)])for(const q of marketRows){
  g.p.move({...a,y:.14,yaw:q.yaw+Math.PI})
  g.routeTo(q.receipt)
  const r=g.gps
  assert.ok(r.length>=2)
  for(let i=1;i<r.length;i++)assert.ok(walkway(w,{...r[i-1],y:.14},{...r[i],y:.14},g.parked))
  assert.ok(g.current?.text.includes(plates[q.dish][0]))
 }
})
test('Every taste is available overnight and a pinned stall switches when its owner goes home',()=>{
 const g=new Game(w)
 g.visitEast(1,true)
 for(const h of [0,6,6.4,15,22,23.69,23.71])for(let i=0;i<6;i++){
  const q=findDish(g.p,h,i)!
  assert.equal(q.dish,i)
  assert.ok(onShift(q.i,h))
 }
 const old=marketRows[13]
 g.routeTo(old.receipt)
 g.hour=23.73
 g.navigate()
 assert.deepEqual(g.waypoint,marketRows[1].receipt)
 customer(g,old.i)
 assert.equal(g.east.order(g),false)
 assert.equal(g.east.cook(g),false)
})
test('A customer pays the posted price and earns a single six-taste bonus, with no repeat from double-clicks',()=>{
 const g=new Game(w)
 g.visitEast(1,true)
 const {profile:p,east:e}=g,cash=p.money
 for(let i=0;i<6;i++){
  customer(g,i)
  assert.ok(e.order(g))
  assert.ok(!e.order(g))
  assert.equal(flavorsOf(p.night),i+1)
 }
 const full=cash-plates.reduce((n,a)=>n+a[2],0)+860
 assert.equal(p.money,full)
 assert.ok(g.nourished>0)
 customer(g,0)
 assert.ok(e.order(g))
 assert.equal(p.money,full-plates[marketRows[0].dish][2])
 p.money=0
 customer(g,0)
 assert.equal(e.order(g),false)
 assert.ok(e.cook(g))
 assert.ok(e.service?.running)
})
test('Wrong taps cost time, pauses freeze all three burners and finished orders cannot pay twice',()=>{
 const s=readService(),a=new Service(3)
 assert.equal(a.hit(0),'idle')
 assert.equal(a.settle(s),0)
 a.toggle()
 assert.equal(a.hit(0),'miss')
 assert.equal(a.hit(1),'idle')
 a.tick(.98);a.toggle()
 const t=JSON.stringify(a)
 a.tick(5)
 assert.equal(JSON.stringify(a),t)
 a.toggle()
 a.tick(3)
 assert.ok(a.mistakes>1)
 const now=a.now;a.tick(Infinity)
 assert.equal(a.now,now)
 while(!a.finished){
  for(const q of a.stations)if(q.hot)a.hit(q.lane)
  a.tick(.04)
 }
 assert.equal(a.stars,3)
 assert.ok(a.settle(s)>0)
 assert.equal(a.settle(s),0)
 assert.equal(a.hit(1),'idle')
 assert.equal(s.best[3],a.score)
 assert.equal(s.delivered[3],a.served)
 assert.deepEqual([0,4,7,8,13,14,32].map(starsFor),[0,1,1,2,2,3,3])
})
test('Same timing track scores equally at 20, 60 and 144 FPS on all six initial menus',()=>{
 for(const fps of [20,60,144])for(let i=0;i<6;i++){
  const a=new Service(i),b=new Service(i)
  a.toggle();b.toggle()
  let t=0
  const step=1/fps
  while(!a.finished){
   a.tick(1/120)
   while(t+step<=a.now+1e-7){b.tick(step);t+=step}
   for(const h of a.stations)if(h.time>h.span-.003){
    a.hit(h.lane);b.hit(h.lane)
   }
  }
  b.tick(.11)
  assert.ok(a.served>=22&&a.chain>88)
  assert.equal(b.score,a.score)
  assert.equal(b.served,a.served)
  assert.equal(b.perfect,a.perfect)
  assert.equal(b.mistakes,0)
 }
})
test('Kitchen saves survive a round trip and malformed or older data falls back safely',()=>{
 const p=cleanProfile()
 p.night.tastes=37;p.night.best[2]=4908;p.night.delivered[2]=6
 assert.deepEqual(readProfile(JSON.stringify(p)).night,p.night)
 const old={...p,night:undefined}
 assert.deepEqual(readProfile(JSON.stringify(old)).night,readService())
 assert.deepEqual(readService({tastes:-2,best:[9e9,NaN,9.7],delivered:[-1,333]}),
 {tastes:0,best:[90000,0,0,0,0,0],delivered:[0,99,0,0,0,0]})
})
