import {test} from 'node:test'
import {Game} from '../src/game'
import {partySize,reception} from '../src/reception'
import {walkFloor} from '../src/liner'
import {aboard,aftBoat,flightDoor,flightPad,skiff,shipTransfer} from '../src/liner'
import {Driver,neutral} from '../src/vehicles'
import {World} from '../src/world'
import {dist,heading} from '../src/math'
import {berth,position,decks,landing,flights,floorUnder,plates,shipHit,skyPool} from '../src/liner'
import assert from 'node:assert/strict'

const w=new World()
test('The gala crowd keeps to its salons, stairs, gangway and promenades for five minutes',()=>{
 let max=0
 for(let i=0;i<600;i++){
  let n=0
  reception(berth,i*.5,a=>{
   n++
   if(a.sit||a.z<883)return
   const h=walkFloor(a,a.x,a.z,.29)
   assert.ok(Math.abs(a.y-h)<.14,'guest '+a.seed+' off deck at '+(i*.5))
  })
  assert.equal(n,partySize)
  max=Math.max(n,max)
 }
 assert.ok(max>130)
})
test('Dancing follows the player onto the floor and releases on movement',()=>{
 const g=new Game(w)
 g.arrive(landing)
 g.p.move(position(1,1,2))
 assert.ok(g.canDance)
 for(const beat of [1,2,3,1]){
  g.use();g.update(neutral(),1/90)
  assert.equal(g.dance,beat)
 }
 g.update({...neutral(),steer:1},1/90)
 assert.equal(g.dance,0)
})
test('Sprint from the coastal crossing to the bridge and bow and leave by the gangway',()=>{
 const p=new Driver(landing),k=neutral()
 p.mode='foot'
 function go(u:number,v:number,tier=0){
  const q=position(u,v,tier)
  let t=0
  k.gas=1;k.boost=true
  for(;t<3400&&dist(p,q)>.679;t++){
   k.view=heading(p,q)
   p.update(w,k,.27,1/90)
   if(!p.speed&&t>10)break
   assert.equal(p.drowned,false)
  }
  k.gas=0;k.boost=false
  for(let i=0;i<53;i++)p.update(w,k,.27,1/90)
  const a=[+(p.x-berth.x).toFixed(2),p.y,+(p.z-berth.z).toFixed(2)]
  assert.ok(dist(p,q)<.401&&(v<-60||Math.abs(p.y-decks[tier])<.1),JSON.stringify({u,v,tier,a}))
 }
 go(0,0);go(22,0,1);go(22,10.69,1);go(43,10.69,2);go(43,0,2);go(52,0,2);go(0,0,2)
 go(0,-13.342,2);go(-43,-13.342,2);go(-43,-10.69,2);go(-25.86,-10.69,1);go(-25.86,-14,1)
 go(-63,-14,1);go(-69,-3,1);go(-62,0,1);go(-22,0,1);go(0,0);go(0,-9);go(0,-15);go(69,-15)
 go(69,0);go(98,0);go(69,0);go(69,15);go(0,15);go(0,-71)
 assert.ok(Math.abs(p.y-.14)<.012)
})
test('All six flights handle running jumps in both directions and have real overhead cutouts',()=>{
 for(const s of flights){
  const mid=(s.from+s.to)*.5*s.sign
  for(const q of plates.filter(q=>q.k===s.level+1&&q.a<mid&&q.b>mid)){
   assert.ok((q.m+q.n)*.5<Math.abs(s.z)||q.inner>Math.abs(s.z))
  }
  for(const dir of [1,-1])for(const jump of [-1,38,99,152]){
   const p=new Driver(position((dir===1?s.from-1.1:s.to+1.06)*s.sign,s.z,s.level+(dir<0?1:0)))
   p.mode='foot'
   const k={...neutral(),view:s.sign*dir*Math.PI*.5,boost:true,gas:1}
   for(let i=0;i<286;i++){
    k.jump=i===jump;k.gas=i<178?1:0
    p.update(w,k,.72,1/90)
    assert.ok(!p.drowned)
   }
   assert.ok(Math.abs(p.y-decks[s.level+(dir>0?1:0)])<.04,JSON.stringify({s,dir,jump,p:p.pose()}))
  }
 }
})
test('Atrium, railings, bridge threshold and swimming pool have distinct movement',()=>{
 for(const u of [2,7,15,19])assert.equal(Number.isFinite(floorUnder(u,5,12)),false)
 const p=new Driver(skyPool)
 p.mode='foot'
 for(let i=0;i<90;i++)p.update(w,neutral(),0,1/90)
 assert.ok(p.swim>.99)
 const k={...neutral(),gas:1,boost:true}
 for(let i=0;i<620;i++)p.update(w,k,0,1/90)
 assert.ok(p.swim<.001&&!p.drowned&&p.z-berth.z< -17.8)
 assert.ok(!Number.isFinite(floorUnder(-25,-12.5,12)))
 assert.ok(Number.isFinite(floorUnder(-25.8,-12.5,12)))
})
test('The cruise terminal rejects vehicles and boats can sail around both ends',()=>{
 for(const x of [-2,0,1.72,3.4]){
  const p=new Driver({...landing,x:landing.x+x,z:869})
  const k={...neutral(),gas:1,boost:true}
  for(let i=0;i<260;i++)p.update(w,k,0,1/90)
  assert.ok(!p.drowned&&p.z<881)
 }
 for(const z of [0,-15,15])assert.ok(shipHit(position(50,z)))
 assert.ok(shipHit(position(0,-34)))
 assert.ok(!shipHit(position(-100,0)))
 assert.ok(!shipHit(position(110,0)))
 assert.ok(!shipHit(position(-85,29)))
 const p=new Driver({...position(-85,33),yaw:0,y:-1.65})
 p.mode='boat'
 for(let i=0;i<180;i++)p.update(w,{...neutral(),gas:1},0,1/90)
 assert.ok(p.z>berth.z+21&&!shipHit(p))
})
test('Boarding and departing from the same berth works with E or F and respects the deck height',()=>{
 const g=new Game(w),p=g.p
 g.profile.story=false
 assert.ok(g.arrive(landing))
 assert.equal(p.mode,'foot')
 for(const door of [flightDoor,aftBoat]){
  const air=door===flightDoor
  p.move(position(door.x-berth.x,door.z-berth.z,air?0:1))
  assert.equal(shipTransfer(p),'')
  p.move(door)
  assert.ok(g.interact)
  g.use()
  assert.equal(p.mode,air?'heli':'boat')
  const k=air?{...neutral(),lift:1}:{...neutral(),gas:1}
  for(let i=0;i<(air?72:108);i++)g.update(k,1/90)
  if(air)assert.ok(p.y>flightPad.y+8)
  else assert.ok(p.x<skiff.x-4&&p.z>=skiff.z&&!shipHit(p))
  assert.equal(p.durability,100)
  assert.ok(g.interact)
  g.toggleVehicle()
  assert.ok(aboard(p))
  assert.equal(p.mode,'foot')
  assert.ok(dist(p,door)<.07)
  for(let i=0;i<90;i++)g.update(neutral(),1/90)
  assert.ok(aboard(p))
 }
})
