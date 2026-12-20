import {test} from 'node:test'
import assert from 'node:assert/strict'
import {Wardens,jammer,clampArea,clipCover,lockers} from '../src/wardens'
import {position} from '../src/liner'
import {Driver,neutral} from '../src/vehicles'
import {World} from '../src/world'

const dt=1/90,w=new World()
function defend(assist:boolean,style:'move'|'peek'|'parry'|'idle'|'hold'|'click'|'block',advantage:'echo'|'jam'|'none'='none',alarm=false){
 const p=new Driver(style==='peek'?position(20.96,4.57,2,jammer.yaw):jammer)
 p.mode='foot'
 const a=new Wardens(assist,advantage,alarm)
 let shields=0,warnings=0
 for(let j=0;j<120*90;j++){
  const k={...neutral(),view:jammer.yaw}
  if(style==='move'){k.steer=Math.cos(a.t*1.22)>0?1:-1;k.boost=true}
  if(style==='peek')p.crouch=a.nearBolt<.67||!!a.danger&&a.danger.cool<.31
  if(style==='click'&&j%36===0)a.press(a.target)
  if((style==='parry'||style==='block')&&a.nearBolt<.298)a.parry()
  const prev=p.pose()
  p.update(w,k,0,dt);clampArea(p,prev)
  a.update(p,k,dt,['hold','move','block','peek'].includes(style))
  if(a.events.includes('shield'))shields++
  if(a.events.includes('lock'))warnings++
  assert.ok(a.bolts.length<18&&a.sparks.length<20)
  assert.ok(a.hp>=0&&a.hp<=100)
  if(a.done||a.failed)break
 }
 assert.ok(warnings>0)
 assert.ok(shields>=a.parries/2)
 return a
}
test('Swept rays distinguish ducking behind the locker, firing over it and missing its edge',()=>{
 const q=lockers[1]
 const p={...q,x:q.x-1,y:q.y+.68},s={...q,x:q.x+19,y:q.y+3}
 assert.ok(clipCover(p,s)<.04)
 assert.ok(clipCover(s,p)<1)
 assert.equal(clipCover({...p,y:q.y+1.5},s),Infinity)
 assert.equal(clipCover({...p,z:p.z+2.4},s),Infinity)
 const actor=new Driver(position(20.85,4.57,2,jammer.yaw))
 actor.mode='foot'
 for(let i=0;i<72;i++){
  const prev=actor.pose()
  actor.update(w,{...neutral(),gas:1,boost:true,view:jammer.yaw},0,dt)
  clampArea(actor,prev)
 }
 assert.ok(actor.x<=q.x-q.w*.5-.37)
})
for(const assist of [true,false]){
 test('Take cover at the warning and survive three waves without taking a hit. Assist '+assist,()=>{
  const r=defend(assist,'peek')
  assert.ok(r.done);assert.equal(r.kills,9);assert.equal(r.damage,0)
 })
 test('All three waves can be cleared by well-timed reflections alone. Assist '+assist,()=>{
  const r=defend(assist,'parry')
  assert.ok(r.done);assert.equal(r.total,0);assert.equal(r.kills,9)
  assert.ok(r.parries>=12)
 })
 test('Precision selection beats sustained fire, shield deflects damage, sprinting evades. Assist '+assist,()=>{
  const idle=defend(assist,'idle'),hold=defend(assist,'hold'),aim=defend(assist,'click')
  const shield=defend(assist,'block'),dash=defend(assist,'move','none',true)
  assert.ok(idle.failed&&!idle.kills)
  for(const a of [hold,aim,shield,dash])assert.ok(a.done&&a.kills===9)
  assert.ok(aim.t<hold.t&&aim.total<hold.total&&aim.precise>20)
  assert.ok(dash.damage<hold.damage&&shield.damage<hold.damage)
 })
}
test('An escort can block a shot at the gold leader, a selected escort can be hit, and the barrier has a real cooldown',()=>{
 const a=new Wardens(true,'echo'),p=new Driver(jammer)
 p.mode='foot'
 const k={...neutral(),view:jammer.yaw}
 for(let i=0;i<90*60&&a.wave<3;i++)a.update(p,k,dt,true)
 assert.ok(a.protected)
 const lead=a.units.find(u=>u.boss)!
 for(let i=0;i<90;i++)a.update(p,k,dt)
 a.press(lead.id)
 for(let i=0;i<51;i++)a.update(p,k,dt)
 assert.equal(lead.hp,lead.max)
 a.parry();a.update(p,k,dt)
 const t=a.shield
 for(let i=0;i<38;i++){a.parry();a.update(p,k,dt)}
 assert.ok(a.shield<t-.35&&a.cool>0)
 a.next();a.update(p,k,dt)
 assert.equal(a.target,a.selection)
})
