import {test} from 'node:test'
import assert from 'node:assert/strict'
import {join} from 'node:path'
import {newRun} from '../../src/sg/book'
import {goldenShoe} from '../../src/sg/island'
import {cityMap} from '../Sim/world'
import {Driver} from '../Sim/driver'
import {FleetFrame} from '../Sim/convoy'
import {MotionStream,RemoteFrame} from '../Sim/companions'
import {NetworkRoom} from '../Sim/linkRoom'
import {Crew,publish} from '../Sim/crew'
import type {Member} from '../../src/link'
import {request} from '../Sim/wire'
import {JourneyMap} from '../Sim/itinerary'
import {LanRun} from '../../src/sg/life/lanRun'

const sample:Member={...goldenShoe,y:.13,id:1,emote:0,model:0,color:2,mode:'foot',yaw:3.13,speed:1}
test('remote motion plays out in order across a lost packet, angle wrap, travel and a change of seat',()=>{
 const stream=new MotionStream()
 stream.push(sample,20)
 stream.push({...sample,x:sample.x+2,yaw:-3.13},120)
 const mid=stream.at(70)!
 assert.ok(Math.abs(mid.x-sample.x-1)<1e-4&&Math.abs(mid.yaw)>3.125)
 stream.push({...sample,x:sample.x-20},75)
 assert.equal(stream.at(120)!.x,sample.x+2)
 stream.push({...sample,x:sample.x+145},256)
 assert.equal(stream.at(230)!.x,sample.x+145)
 stream.push({...sample,mode:'car',x:sample.x+149},300)
 assert.equal(stream.at(285)!.mode,'car')
 assert.equal(stream.at(285)!.x,sample.x+149)
})
test('a peer in every vehicle has an independent skeleton and pivots and never overwrites the local pose',()=>{
 const dir=join(process.env.EQUATOR_WORK!,'..','Equator','Content','IsleData')
 const g=new Driver(cityMap(join(dir,'Survey')),dir,newRun())
 try{
  assert.ok(g.enter({point:goldenShoe,mode:'car',yaw:goldenShoe.yaw}))
  const a=g.step(request(JSON.stringify({dt:.016})))
  const before=a.rig.slice(),bones=a.motor!.bones().slice()
  const group=new RemoteFrame(),fleet=new FleetFrame()
  let now=200
  const pose=publish(g)!
  for(let j=-2;j<15;j++){
   const member:Member={...pose,x:pose.x+3,id:2,emote:2,actor:3,kit:6,model:Math.max(0,j)%14,mode:j===-2?'heli':j===-1?'boat':j===14?'foot':'car'}
   const body=group.pack(g,a,[member],now,now,.02)
   const speed=member.mode==='foot'?0:g.cars.variant(j).bp.nodes.length
   assert.equal(body.length,204+speed*7)
   assert.equal(body[203],speed)
   assert.ok(body.every(Number.isFinite))
   assert.equal(group.members[0].id,2)
   for(let p=8;p<8+27*7;p+=7)assert.ok(Math.abs(Math.hypot(...body.subarray(p+3,p+7))-1)<.001)
   const vehicles=fleet.pack(g,a,undefined,group.motors)
   if(speed)assert.equal(vehicles[24],8223002)
   assert.deepEqual(a.rig,before)
   assert.deepEqual(a.motor!.bones(),bones)
   now+=200
  }
  assert.equal(group.pack(g,a,[],now,now,.016).length,0)
  const net=new NetworkRoom(true),crew=new Crew(g,net)
  net.id=0;net.participants=[sample]
  const map=new JourneyMap(g,crew.pins)
  map.next(1)
  assert.equal(map.dest?.id,'lan-1')
  assert.ok(crew.action('pin.1').back)
  net.race={id:1,track:0,phase:'countdown',owner:0,remaining:4,players:[0,1].map(id=>({id,gate:0,out:false,time:0}))}
  net.deadline=performance.now()+4000
  const db=g.save.profile,records=[...db.records],money=db.money
  assert.ok(crew.frame(performance.now(),false))
  assert.ok(g.shifts.run instanceof LanRun)
  assert.ok(g.shifts.run.locked)
  net.race.phase='ended';net.race.players[0].time=90;net.race.players[0].gate=8
  g.shifts.run.tick()
  assert.ok(g.shifts.run.report?.win)
  g.shifts.leave()
  assert.equal(db.money,money)
  assert.deepEqual(db.records,records)
 }finally{g.dispose()}
})
