import {test} from 'node:test'
import assert from 'node:assert/strict'
import {loadCity} from '../tools/sg/read'
import {dist,wrap} from '../src/math'
import {landing,shipTransfer,flightDoor,aftBoat,position} from '../src/liner'
import {footwork} from '../src/backbeat'
import {neutral} from '../src/motion'
import {TideRaid} from '../src/tide'
import {Purser} from '../src/purser'
import {sleeveNear,destinations} from '../src/vinyl'
import {Island} from '../src/sg/island'
import {escapeBy,Manifest} from '../src/sg/crossing'
import {dockEntry,jetty,launch,pad,cabinLimit,landward,shipward} from '../src/sg/port'
import {byId,landing as spot} from '../src/sg/places'
const i=new Island(loadCity()),dt=1/60

test('2070 / the rotated cruise pier belongs to the island, including the dock, three floors and helipad',()=>{
 for(const id of ['mbcc','liner','tide']){
  const target=byId(id)!
  assert.ok(i.visit(spot(target)))
  assert.ok(dist(i.p,target)<1.22,id+' '+dist(i.p,target))
 }
 assert.equal(dockEntry({...jetty,mode:'foot'}),'walk')
 assert.equal(dockEntry({...launch,mode:'boat'}),'boat')
 assert.equal(dockEntry({...pad,mode:'heli'}),'heli')
 for(const p of [landing,flightDoor,aftBoat,...destinations.map(v=>v.p)]){
  const q=shipward(landward(p))
  assert.ok(dist(p,q)<1e-9&&p.y===q.y&&Math.abs(wrap(p.yaw-q.yaw))<1e-9)
 }
 const ceiling=landward(position(49,0,2))
 assert.ok(cabinLimit({...ceiling,y:ceiling.y+2},{...ceiling,y:ceiling.y+12})<4)
 i.p.mode='heli';i.p.place({...pad,y:pad.y+1})
 for(let n=0;n<150;n++)i.p.travel({...neutral(),lift:-1},.2,dt)
 assert.ok(i.p.grounded&&i.p.y>=pad.y)
})
test('2070 / the purser walks the passenger to all 14 destinations, including every sleeve and both transfers',()=>{
 const v=new Manifest(i),g=new Purser()
 for(let k=0;k<destinations.length;k++){
  assert.equal(g.toggle(v.p,k,[]),k)
  let tick=0
  while(g.active&&tick++<4800){
   const input=g.input(v.p,neutral(),dt)
   if(typeof input==='string'){
    assert.equal(input,'arrived')
    g.cancel();break
   }
   v.advance(input,dt)
   assert.ok(dist(i.p,landward(v.p))<1e-7)
  }
  const goal=destinations[k]
  assert.ok(dist(v.p,goal.p)<.256&&Math.abs(v.p.y-goal.p.y)<.24,goal.name)
  assert.ok(!g.active)
  if(k<6)assert.equal(sleeveNear(v.p),k)
  if(k===8||k===9)assert.equal(shipTransfer(v.p),k===8?'lift':'launch')
 }
})
for(const entry of [0,1])for(const route of [0,1]){
 test('2070 / from Marina South to broadcast through the connected world, path '+entry+' → '+route,()=>{
  const r=new TideRaid(true,escapeBy),v=new Manifest(i,r)
  for(let j=0;j<60*280&&!r.stopped;j++){
   const p=v.p,k=neutral()
   k.view=p.yaw
   if(r.phase==='invite')v.key('Digit'+(1+entry))
   if(r.phase==='choice')v.key('Digit'+(1+route))
   if(r.phase==='wire'){
    if(!p.crouch)v.key('KeyX')
    else if(r.age>.346)k.gas=1
    if(r.near(p))v.key('KeyE')
   }else if(r.goal){
    if(r.near(p)&&!r.pilot.active)v.key('KeyE')
    else if(!r.pilot.active&&r.age>.48)v.key('KeyU')
    k.boost=true
   }else if(r.phase==='groove'){
    const b=r.dance!
    if(b.lead<.037&&footwork[b.index])v.key('Key'+footwork[b.index])
   }else if(r.phase==='tune'&&r.dial!.caught&&r.dial!.moving)v.key('KeyE')
   else if(r.phase==='fight'){
    k.fire=true;k.view=Math.PI*.5
    if(r.fight!.nearBolt<.231)v.key('KeyK')
   }else if(r.phase==='chase'){
    if(!r.chase!.coPilot)v.key('KeyU')
    if(r.chase!.window)v.key('KeyK')
    k.gas=1;k.boost=true
   }
   i.clock+=dt
   v.advance(k,dt)
  }
  assert.ok(r.gameOver,r.phase+' '+JSON.stringify(v.p.pose()))
  assert.equal(r.fight?.kills,9)
  assert.equal(r.alarm,false)
  assert.equal(r.perk,entry?'jam':'echo')
  assert.ok(r.chase?.done&&v.offshore)
  assert.equal(i.p.mode,route?'heli':'boat')
  const take=r.receipt(true)
  assert.ok(take.clean)
  assert.equal(take.index,2*entry+route)
  assert.equal(take.pay-r.receipt(false).pay,750)
 })
}
test('2070 / no contact with the harbour or the skyline at either speed, including 30 and 144 Hz',()=>{
 for(const hz of [30,60,90,144])for(const air of [false,true])for(const boost of [false,true]){
  const dt=1/hz,r=escapeBy(air,true),p=i.p
  r.begin(p);r.coPilot=true
  for(let j=0;j<hz*130&&!r.done&&!r.broken;j++){
   if(r.window)r.decoy()
   p.travel(r.control(p,{...neutral(),gas:1,boost},dt),.534,dt)
   assert.ok(p.impact<.01,'hit at '+p.x+', '+p.z+' '+p.mode+' '+hz)
   r.update(p,dt)
  }
  assert.equal(p.durability,100)
  assert.ok(r.done&&r.i===(air?9:10))
 }
})
