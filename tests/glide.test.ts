import {test} from 'node:test'
import assert from 'node:assert/strict'
import {Game} from '../src/game'
import {World} from '../src/world'
import {Wings,glideRoutes,launchPose} from '../src/glide'
import {launch} from '../src/decks'
import {Driver,neutral} from '../src/vehicles'
import {abs,clamp,dist,heading,wrap} from '../src/math'
import {readProfile} from '../src/save'

const w=new World()
test('Aim guides predict the next ring without advancing player, aircraft or bonus counters',()=>{
 for(const plan of glideRoutes){
  const p=new Driver(launchPose),f=new Wings(plan),k=neutral()
  for(let j=0;j<125;j++)f.update(p,k,1/90)
  const snapshot=JSON.stringify([f,p])
  const q=f.predict(p)
  assert.ok(q)
  assert.equal(JSON.stringify([f,p]),snapshot)
  for(let j=0;j<180&&!f.index;j++)f.update(p,k,1/90)
  assert.ok(dist(q,p)<.71)
  assert.ok(abs(q.y-p.y)<.33)
 }
})
test('All three glide paths are reachable using only directional taps and two discrete Space presses',()=>{
 const g=new Game(w),p=g.p
 for(const [id,plan] of glideRoutes.entries()){
  g.startJob('flight',id)
  const f=g.flight!,start=g.profile.money,k=neutral()
  let presses=0,frames=0
  assert.equal(p.y,launchPose.y)
  while(g.job&&frames<90*42){
   const q=f.current,prev=p.pose()
   if(frames%7===0){
    const error=wrap(heading(p,q)-p.yaw)
    const bank=(error-f.bank*.178+f.wind/(f.opened?12:34))*3.03
    k.steer=Math.sign(bank)*Number(abs(bank)>.19)
    const aim=((dist(p,q)-3)/(p.y-.6)-2.21)*.65
    k.gas=f.opened?Math.sign(aim)*Number(abs(aim)>.14):0
   }
   k.jump=f.ready||f.opened&&!f.used&&p.y<3.25
   if(k.jump)presses++
   g.update(k,1/90);frames++
   if(g.job){
    assert.ok(dist(p,prev)<.56)
    assert.ok(p.y<=prev.y+.01)
    assert.ok(!p.drowned)
   }
  }
  assert.ok(g.result.win,g.result.copy)
  assert.equal(presses,2)
  assert.equal(f.hits,7)
  assert.ok(f.bulls>=3)
  assert.ok(f.touchdown)
  assert.ok(f.impact<2.87,'impact '+f.impact)
  assert.ok(f.score>7000)
  assert.ok(f.distance<plan.target.r)
  assert.ok(g.profile.money>=start+plan.reward+300)
  assert.equal(g.result.track,id)
  assert.equal(g.profile.glides[id],f.score)
  assert.ok(w.canStand(p))
  assert.ok(!p.air&&!p.deck)
  g.pausedFor=null
 }
 assert.ok(g.profile.awards.includes(19))
 assert.deepEqual(readProfile(JSON.stringify(g.profile)).glides,g.profile.glides)
})
test('Wind, steering and pitch affect outcomes; idle runs lose and emergency chutes deploy',()=>{
 for(const plan of glideRoutes){
  const p=new Driver(launchPose),f=new Wings(plan),k=neutral()
  let emergency=false
  for(let i=0;i<4300;i++){
   const event=f.update(p,k,1/90)
   if(event==='canopy')emergency=true
   if(event==='landed'||event==='out')break
  }
  assert.ok(emergency&&!f.win&&!f.payout)
  const p1=new Driver(launchPose),p2=new Driver(launchPose),s1=new Wings(plan),s2=new Wings(plan)
  for(let i=0;i<350;i++){
   s1.update(p1,{...k,gas:1,steer:.046},1/90)
   s2.update(p2,{...k,gas:-1,steer:-.046},1/90)
  }
  assert.ok(p1.x<p2.x&&p1.y<p2.y&&p1.z>p2.z)
 }
})
test('A rooftop entrance, retry, abandoned challenge and late landing leave the avatar on a valid surface',()=>{
 const g=new Game(w)
 g.ascend(0)
 g.p.x=launch.x;g.p.z=launch.z
 assert.match(g.interact,/翼装/)
 g.use()
 assert.ok(g.flight)
 const k=neutral()
 for(let i=0;i<694;i++)g.update(k,1/90)
 g.reset()
 assert.equal(g.flight?.index,0)
 assert.equal(g.p.z,launchPose.z)
 g.stopJob()
 assert.equal(g.p.deck,'roof')
 g.startJob('flight',2)
 for(let i=0;i<3350;i++)g.update(k,1/90)
 assert.equal(g.result.win,false)
 assert.equal(g.result.pay,0)
 assert.equal(g.p.deck,'roof')
 g.pausedFor=null;g.reset()
 assert.equal(g.p.deck,null)
 assert.ok(w.canStand(g.p))
})
