import assert from 'node:assert/strict'
import {test} from 'node:test'
import {Breakwater,range3} from '../src/breakwater'
import {Driver,neutral} from '../src/vehicles'
import {World} from '../src/world'
import {abs,clamp,dist,heading,wrap} from '../src/math'

const w=new World(),dt=1/90
for(const air of [false,true])for(const boost of [false,true]){
 test('Evade every incoming round in a '+(air?'helicopter':'boat')+', '+(boost?'boosted':'unboosted'),()=>{
  const c=new Breakwater(air,true),p=new Driver(c.spawn)
  c.begin(p);c.coPilot=true
  let locks=0,shots=0
  for(let j=0;j<c.budget*90;j++){
   if(c.window)c.decoy()
   const k=c.control(p,{...neutral(),gas:1,boost},dt)
   p.update(w,k,.61,dt)
   assert.equal(p.impact,0,'hit on leg '+c.i+' at '+[p.x,p.y,p.z])
   const a=c.update(p,dt)
   if(a==='lock')locks++
   if(a==='rocket')shots++
   if(a==='end')break
  }
  assert.ok(c.done)
  assert.ok(locks>=4&&shots>=4)
  assert.equal(c.strikes,0);assert.equal(c.evaded,c.wave)
  assert.equal(p.durability,100)
  assert.ok(c.t>30&&c.t<52)
 })
}
for(const air of [false,true]){
 test('Independently steer the '+(air?'skyline':'sea')+' course without the co-pilot or timing assist',()=>{
  const c=new Breakwater(air,false),p=new Driver(c.spawn)
  c.begin(p)
  assert.ok(!c.coPilot)
  for(let i=0;i<105*90;i++){
   const q=c.target
   const a=wrap(heading(p,q)-p.yaw),d=dist(p,q)
   const k=neutral()
   k.gas=abs(a)<.64?.82:.42
   k.steer=clamp(1.84*a,-1,1)
   k.lift=clamp((q.y-p.y)/(Math.max(.34,d/36)*16),-1,1)
   if(c.timer<.52)c.decoy()
   p.update(w,c.control(p,k,dt),0,dt)
   assert.equal(p.impact,0,'collision on leg '+c.i)
   if(c.update(p,dt)==='end')break
  }
  assert.ok(c.done)
  assert.equal(c.strikes,0)
 })
 test('Late, early and missed countermeasures and a '+(air?'flight':'boat')+' restart',()=>{
  const c=new Breakwater(air,false),p=new Driver(c.spawn)
  c.begin(p)
  c.timer=2.2;c.decoy()
  for(let i=0;i<225;i++)c.update(p,dt)
  assert.equal(c.strikes,1)
  assert.equal(p.durability,79)
  c.timer=.23;c.decoy()
  for(let i=0;i<26;i++)c.update(p,dt)
  assert.equal(c.strikes,2,'the first flare is still cooling down')
  c.i=4;c.recover(p)
  assert.equal(c.i,4);assert.equal(p.durability,100)
  assert.ok(range3(p,c.gates[3])<.01)
  assert.equal(c.shot,null)
  c.timer=.11;c.decoy()
  for(let i=0;i<16;i++)c.update(p,dt)
  assert.equal(c.evaded,1)
  c.t=c.budget
  assert.equal(c.update(p,dt),'late')
  c.recover(p);assert.equal(c.i,0)
 })
}

test('co-pilot eases through climbing turns and keeps full cruise on the long leg',()=>{
 for(const hz of [30,60,90,144]){
  const c=new Breakwater(true,true),p=new Driver(c.spawn)
  c.begin(p);c.coPilot=true
  let fastest=0,turn=0
  for(let i=0;i<61*hz&&!c.done;i++){
   if(c.window)c.decoy()
   const input=c.control(p,{...neutral(),gas:1,boost:true},1/hz)
   p.update(w,input,.61,1/hz)
   fastest=Math.max(fastest,p.speed)
   if(c.i===1&&dist(p,c.target)<63)turn=Math.max(turn,p.speed)
   c.update(p,1/hz)
  }
  const report=JSON.stringify({hz,fastest,turn,centred:c.centre,evaded:c.evaded,time:c.t})
  assert.ok(c.done&&c.evaded>=4&&c.strikes===0&&p.durability===100,report)
  assert.ok(fastest>80&&turn>18&&turn<58&&c.centre>=8,report)
 }
})
