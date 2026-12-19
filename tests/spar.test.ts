import {test} from 'node:test'
import assert from 'node:assert/strict'
import {Game} from '../src/game'
import {World} from '../src/world'
import {atRing,guild,guildVisitors,ringRadius,stallPitch} from '../src/guild'
import {Sparring} from '../src/spar'
import {neutral} from '../src/vehicles'
import {dist} from '../src/math'
import {readProfile} from '../src/save'

const dt=1/90,w=new World()
test('Courtyard gates lead to a clear ring and visitors keep off the mat',()=>{
 for(let u=-55;u<=58;u+=.31){
  assert.ok(w.canStand({x:guild.x+u,z:guild.z},.5))
  if(u>=-40)assert.ok(w.canStand({x:guild.x,z:guild.z+u},.5))
 }
 for(const k of [-1,1]){
  for(let x=-520;x< -487;x+=.28)assert.ok(w.canStand({x,z:guild.z+k*stallPitch*.5},.64))
  for(let d=0;d<stallPitch*.5;d+=.28)assert.ok(w.canStand({x:-487,z:guild.z+d*k},.64))
 }
 for(let t=0;t<90;t+=.4)guildVisitors(guild,t,p=>{
  assert.ok(!atRing(p))
  assert.ok(w.canStand(p,.3))
 })
 assert.equal(w.inside(guild,2.71),false)
 assert.equal(w.inside({x:guild.x,z:guild.z-44},.2,17),true)
})
function play(policy:'step'|'block'|'kick'|'jab'|'combo'|'idle',g?:Game){
 const s=g?.duel||new Sparring()
 let last=-100
 for(let i=0;i<90*198&&!s.done;i++){
  const a=s.me,t=s.telegraph,k={...neutral(),gas:policy!=='idle'&&s.gap>.958?1:0}
  if(policy==='step'||policy==='block'){
   if(s.active&&t&&t.left<.141&&t.left>0&&i-last>32){s.request(policy);last=i}
   if(a.free&&a.counter>0&&s.gap<1.92){s.request(a.charge>=100?'palm':'kick');last=i}
   if(a.free&&s.foe.stun>.03&&i-last>60&&a.stamina>27&&s.gap<1.41)s.request('jab')
  }
  if((policy==='jab'||policy==='kick')&&i%16===0)s.request(policy)
  if(policy==='combo'&&a.free&&i%15===0)s.request(a.charge>=100?'palm':a.chain===2?'kick':'jab')
  if(g)g.update(k,dt)
  else s.update(k,dt)
  for(const p of [s.me,s.foe]){
   assert.ok(dist(guild,p)<ringRadius)
   assert.ok(p.hp>=0&&p.hp<=p.capacity)
   assert.ok(p.stamina>=0&&p.stamina<=100&&p.charge>=0&&p.charge<=100)
  }
 }
 assert.ok(s.done)
 return s
}
test('Timing, stance and late guard each open real counters without changing simulation state externally',()=>{
 const parry=play('block'),slip=play('step'),combo=play('combo')
 assert.ok(parry.win&&parry.parries>=5)
 assert.ok(slip.win&&slip.evades>=5)
 assert.ok(combo.win&&combo.bestCombo>=3)
 assert.equal(play('block').score,parry.score)
})
test('A quick tap on the first frame of the gold cue guards through contact at 18–90 FPS',()=>{
 for(const frames of [1,2,3,4,5]){
  const s=new Sparring()
  let taps=0
  for(let i=0;i<700&&!s.parries;i++){
   if(i%frames===0&&s.telegraph&&s.telegraph.left<=.193&&!taps){s.request('block');taps++}
   s.update({gas:1,steer:0,brake:false},dt)
  }
  assert.equal(taps,1)
  assert.equal(s.parries,1)
  assert.equal(s.me.hp,100)
 }
})
test('Opponents punish repeated attacks, idle players lose, and defeat pays no cash',()=>{
 for(const policy of ['jab','kick','idle'] as const){
  const s=play(policy)
  assert.ok(!s.win&&s.passed<3)
  assert.equal(s.reward,0)
 }
})
test('A side kick reaches contact before separation, holds in hit-stop, then drives the opponent back',()=>{
 const s=new Sparring(),k={gas:0,steer:0,brake:false}
 s.intro=0;s.me.x=guild.x-.58;s.foe.x=guild.x+.58
 s.request('kick')
 for(let i=0;i<55&&!s.impact;i++)s.update(k,dt)
 assert.ok(s.impact?.dealt)
 const atContact=s.gap
 assert.ok(atContact<1.03)
 for(let i=0;i<5;i++)s.update(k,dt)
 assert.equal(s.gap,atContact)
 for(let i=0;i<19;i++)s.update(k,dt)
 assert.ok(s.gap>atContact+.45)
})
test('Interaction from the street, a full three-round victory, persistence, reset and leaving',()=>{
 const g=new Game(w)
 g.profile.story=false;g.p.mode='foot';g.p.move({...guild,y:.14,yaw:0})
 assert.match(g.interact,/南拳/)
 g.use()
 assert.ok(g.duel)
 const wallet=g.profile.money
 const s=play('block',g)
 assert.equal(g.result.win,true)
 assert.equal(g.job,null)
 assert.equal(g.pausedFor,'result')
 assert.ok(g.profile.money>=wallet+s.reward)
 assert.equal(g.profile.sparWins,1)
 const saved=readProfile(JSON.stringify(g.profile))
 assert.equal(saved.sparBest,s.score)
 assert.equal(saved.parries,s.parries)
 assert.ok(saved.awards.includes(20)&&saved.awards.includes(21))
 g.startJob('spar')
 const first=g.duel
 g.reset()
 assert.ok(g.duel!==first)
 g.stopJob()
 assert.equal(g.job,null)
 assert.equal(g.inRun,false)
 assert.equal(g.p.mode,'foot')
 assert.ok(atRing(g.p))
})
