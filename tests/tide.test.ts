import assert from 'node:assert/strict'
import {test} from 'node:test'
import {Game} from '../src/game'
import {cleanProfile,readProfile} from '../src/save'
import {Backbeat,Tuner} from '../src/backbeat'
import {TideRaid} from '../src/tide'
import {World} from '../src/world'
import {Driver,neutral} from '../src/vehicles'
import {landing} from '../src/liner'
import {footwork} from '../src/backbeat'
import {tideButton} from '../src/undertow'
import {hasMaster} from '../src/midnight'
import {payout} from '../src/undertow'
const world=new World()

const dt=1/90
function issue(g:TideRaid,p:Driver,entry:number,route:number,noisy=false){
 const k=neutral();k.view=p.yaw
 const key=(s:string)=>g.key(p,s)
 if(g.phase==='invite')key('Digit'+(entry+1))
 if(g.phase==='choice')key('Digit'+(route+1))
 if(g.phase==='wire'){
  if(!p.crouch&&!noisy)key('KeyX')
  else if(g.age>.346)k.gas=1
  if(g.near(p))key('KeyE')
 }else if(g.goal){
   if(g.near(p)&&!g.pilot.active)key('KeyE')
   else if(!g.pilot.active&&g.age>.48)key('KeyU')
   k.boost=true
 }else if(g.phase==='groove'){
   const a=g.dance!
   if(a.lead<.037&&footwork[a.index])key('Key'+footwork[a.index])
 }else if(g.phase==='tune'&&g.dial!.caught&&g.dial!.moving)key('KeyE')
 else if(g.phase==='fight'){
   k.fire=true;k.view=Math.PI*.5
   if(g.fight!.nearBolt<.231)key('KeyK')
 }else if(g.phase==='chase'){
   if(!g.chase!.coPilot)key('KeyU')
   if(g.chase!.window)key('KeyK')
   k.gas=1;k.boost=true
 }

 return k
}
for(const entry of [0,1])for(const route of [0,1])for(const assist of [true,false]){
 test('Undertow '+entry+' → '+route+', assist '+assist+' from the gangway to the midnight broadcast',()=>{
  const a=new TideRaid(assist),p=new Driver(landing)
  p.mode='foot'
  for(let i=0;i<90*225&&!a.stopped;i++){
   a.update(world,p,issue(a,p,entry,route),dt,19+i*dt)
   a.sounds.length=0
  }
  assert.ok(a.gameOver,a.phase)
  assert.equal(a.fight?.kills,9)
  assert.equal(a.alarm,false)
  assert.equal(a.perk,entry?'jam':'echo')
  assert.ok(a.time>95&&a.time<155)
  assert.ok(a.chase?.done)
  const take=a.receipt(true)
  assert.ok(take.clean)
  assert.equal(take.index,2*entry+route)
  assert.equal(take.grade,3)
  assert.equal(take.pay-a.receipt(false).pay,750)
 })
}
test('The two light barriers survive a missed approach. A loud entry actually changes the last battle',()=>{
 const a=new TideRaid(false),p=new Driver(landing)
 p.mode='foot'
 for(let i=0;i<90*140&&!a.stopped;i++){
  a.update(world,p,issue(a,p,1,0,true),dt,i*dt)
  if(a.fight?.wave===3)break
 }
 assert.equal(a.alarm,true);assert.equal(a.perk,'none')
 assert.equal(a.fight?.units.find(u=>u.boss)?.hp,16)
 for(let i=0;i<90*44&&!a.stopped;i++)a.update(world,p,neutral(),dt,144+i*dt)
 assert.equal(a.phase,'down')
 a.key(p,'KeyR')
 assert.equal(a.phase,'fight');assert.equal(a.fight?.hp,100);assert.equal(a.resets,1)
})
test('Finishing through the public game loop records the correct ending and pays exactly once',()=>{
 const g=new Game(world,cleanProfile())
 g.startJob('tide')
 const a=g.tide!,start=g.profile.money
 for(let i=0;i<90*230&&!g.pausedFor;i++){
  g.update(issue(a,g.p,0,1),dt)
  g.events.length=0
 }
 assert.equal(g.pausedFor,'result')
 assert.equal(g.result.job,'tide')
 assert.equal(g.result.take?.index,1)
 // The long escape also crosses the lifetime 1 km threshold.
 assert.deepEqual(g.profile.awards,[0])
 assert.equal(g.profile.money,start+g.result.take!.pay+200)
 assert.equal(g.profile.tideBest[1],g.result.take!.value)
 assert.equal(g.p.mode,'foot')
 g.update(neutral(),dt)
 assert.equal(g.profile.money,start+g.result.take!.pay+200)
 const loaded=readProfile(JSON.stringify(g.profile))
 assert.deepEqual(loaded.tideBest,g.profile.tideBest)
 const edited={...loaded,tideBest:[-2,null,11111,'1385',5344]}
 assert.deepEqual(readProfile(JSON.stringify(edited)).tideBest,[0,0,0,0])
})
test('A hard-won finish is distinct from a missing record, including after import',()=>{
 const stats={alarm:true,hits:0,shots:45,damage:88,parry:0,centre:0,rings:9,evaded:0,strikes:4,retries:27,entry:1,route:1,time:851}
 const profile=cleanProfile(),g=new Game(world,profile)
 assert.equal(hasMaster(g),false)
 const first=payout(stats,true)
 assert.equal(first.value,1)
 profile.tideBest[first.index]=first.value
 const imported=new Game(world,readProfile(JSON.stringify(profile)))
 assert.equal(hasMaster(imported),true)
 assert.equal(first.pay-payout(stats,!imported.profile.tideBest[first.index]).pay,750)
})
test('The same gamepad reaches both forks, four dance arrows, shields and the escape pilot',()=>{
 const a=new TideRaid(true),p=new Driver(landing)
 a.key(p,tideButton(a.phase,2))
 a.key(p,tideButton(a.phase,15));a.key(p,tideButton(a.phase,0))
 assert.equal(a.phase,'service')
 assert.deepEqual([12,13,14,15].map(i=>tideButton('groove',i)),['ArrowUp','ArrowDown','ArrowLeft','ArrowRight'])
 assert.equal(tideButton('service',5),'KeyU')
 assert.equal(tideButton('wire',11),'KeyX')
 assert.equal(tideButton('fight',5),'KeyK')
 assert.equal(tideButton('fight',7),'KeyJ')
 assert.equal(tideButton('exit',1),'KeyF')
 assert.equal(tideButton('chase',5),'KeyK')
 assert.equal(tideButton('chase',12),'KeyU')
 assert.equal(tideButton('chase',13),'KeyR')
 assert.equal(tideButton('down',2),'KeyE')
})
test('Backbeat rejects repeated keys and wrong notes. The dial lockout really prevents a double tap',()=>{
 const b=new Backbeat(19,true)
 assert.equal(b.press('A'),'early')
 assert.equal(b.index,0)
 for(let n=0;n<270;n++)b.update(dt)
 assert.equal(b.press('D'),'wrong')
 assert.equal(b.press('A'),undefined)
 while(!b.done)b.update(dt)
 assert.equal(b.hits,0);assert.equal(b.index,12)
 const d=new Tuner(true)
 assert.equal(d.press(),false)
 assert.equal(d.press(),undefined)
 for(let i=0;i<90*30&&!d.done;i++){
  d.update(dt)
  if(d.moving&&d.caught){assert.equal(d.press(),true);assert.equal(d.press(),undefined)}
 }
 assert.ok(d.done)
 assert.equal(d.errors,1)
})
