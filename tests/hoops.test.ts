import {test} from 'node:test'
import assert from 'node:assert/strict'
import {Game} from '../src/game'
import {World,pillars,liftCenter} from '../src/world'
import {neutral} from '../src/vehicles'
import {at,clamp,dist,offset} from '../src/math'
import {CourtSession,courts,attempts,PlaySound} from '../src/hoops'
import {readProfile} from '../src/save'

const w=new World()
test('All 48 residential blocks have a traversable void deck and solid pillars and lift cores',()=>{
 const buildings=w.buildings.filter(b=>b.style==='hdb')
 assert.equal(buildings.length,48)
 for(const b of buildings){
  const walk=at(b.x-2,b.z)
  assert.ok(w.canStand(walk,.42))
  assert.ok(w.inside(walk,.23,5))
  assert.ok(w.inside(liftCenter(b),.21))
  for(const p of pillars(b))assert.ok(w.inside(p,.25))
  const g=new Game(w)
  g.setStory(false);g.p.mode='foot'
  const start=offset(walk,Math.PI,-b.d*.5-2)
  g.p.move({...start,y:.14,yaw:Math.PI})
  for(let j=0;j<360;j++)g.update({...neutral(),boost:true,gas:1,view:Math.PI},1/90)
  assert.ok(g.p.z>b.z+b.d*.5,b.unit+' failed to cross')
 }
})
test('On-foot entry at all three actual courts, ten makes per court, with no duplicate final bonus',()=>{
 const g=new Game(w)
 g.setStory(false)
 for(let i=0;i<4;i++){
  const id=Math.min(2,i),court=courts[id]
  g.p.mode='foot';g.p.move({...court,y:.18,yaw:0})
  assert.match(g.interact,/街球/)
  g.use();assert.equal(g.job?.kind,'hoops')
  const game=g.basketball!
  for(let j=0;j<5100&&g.job;j++){
   const key=neutral()
   key.steer=clamp(-game.aim*32,-1,1)
   key.brake=!game.fly&&game.power<game.sweet
   g.update(key,1/90)
   assert.ok(!w.inside(g.p))
  }
  assert.equal(g.pausedFor,'result')
  assert.equal(g.result.win,true)
  assert.equal(game.made,10)
  assert.equal(game.clean,10)
  assert.equal(game.score,27)
  assert.equal(g.result.pay,court.reward+39*27+210+(i===2?1500:0))
  g.pausedFor=null
 }
 assert.deepEqual(readProfile(JSON.stringify(g.profile)).baskets,[27,27,27])
})
function tryBall(delta:number,aim=0){
 const h=new CourtSession(0),fx:PlaySound[]=[]
 for(let i=0;i<450&&!h.turns;i++){
  const key=neutral()
  key.steer=clamp((aim-h.aim)*23,-1,1)
  key.brake=!h.fly&&h.power<h.sweet+delta
  h.update(key,1/90,s=>fx.push(s))
 }
 return {h,fx}
}
test('Off-centre and short shots miss, the rim can reject or tip in the ball, baskets register once',()=>{
 assert.equal(tryBall(-.44).h.score,0)
 assert.equal(tryBall(0,.58).h.score,0)
 const swish=tryBall(0)
 assert.equal(swish.h.clean,1)
 assert.equal(swish.fx.filter(s=>s==='net').length,1)
 const rolls=Array.from({length:21},(_,i)=>tryBall(.052+i*.01))
 assert.ok(rolls.some(r=>r.fx.includes('rim')&&r.h.made===0))
 assert.ok(rolls.some(r=>r.fx.includes('rim')&&r.h.made===1&&!r.h.clean))
 for(const r of rolls)assert.equal(r.fx.filter(s=>s==='net').length,r.h.made)
})
test('Tap input works and a complete series of misses awards zero',()=>{
 const g=new Game(w)
 g.startJob('hoops',0)
 const h=g.basketball!
 for(let i=0;i<attempts;i++){
  g.use()
  for(let t=0;t<19;t++)g.update(neutral(),1/90)
  assert.ok(h.charge)
  g.use()
  for(let t=0;t<270&&g.job;t++)g.update(neutral(),1/90)
 }
 assert.equal(h.turns,attempts)
 assert.equal(g.result.win,false)
 assert.equal(g.result.pay,0)
})
