import {test} from 'node:test'
import assert from 'node:assert/strict'
import {loadCity} from '../tools/sg/read'
import {Room} from '../server/room'
import {tracks} from '../server/tracks'
import {Island} from '../src/sg/island'
import {calendar,circuit,raceStart} from '../src/sg/life/courses'
import {places} from '../src/sg/places'
import {limits} from '../src/sg/atlas'
import {packet,validState,type NetPose} from '../src/link'

const i=new Island(loadCity())
for(const [track,c] of calendar.entries()){
 test('LAN / '+c.name+' / all projected checkpoints, bridge levels, finish order',()=>{
  const stored=tracks[track],line=circuit(i,track)!
  assert.ok(stored.seconds>c.par)
  const {x,z,y,yaw}=raceStart(track)
  assert.deepEqual({x,z,y,yaw},stored.start)
  assert.deepEqual(line.points.map(({x,z,y,radius})=>({x,z,y,radius})),stored.points)
  const r=new Room(),ids=Array.from({length:8},()=>r.enter())
  r.message(0,{type:'host',track},100)
  for(const id of ids)r.message(id,{type:'join'},300)
  r.message(0,{type:'start'},500)
  assert.equal(r.tick(6001).race?.phase,'live')
  let time=6020
  for(const [j,g] of stored.points.entries()){
   for(const id of ids){
    const send=(state:NetPose)=>r.message(id,{type:'pose',state},time+=66)
    const state:NetPose={x:g.x,y:g.y,z:g.z,yaw:0,speed:16,model:3,color:2,mode:'car'}
    send({...state,y:state.y-5})
    send({...state,mode:'foot'})
    assert.equal(r.race!.players[id].gate,j)
    send(state)
    assert.equal(r.race!.players[id].gate,j+1)
   }
  }
  const {race}=r.tick(time)
  assert.equal(race?.phase,'ended')
  assert.ok(race!.players.every((p,j,a)=>p.time>0&&(!j||a[j-1].time<p.time)))
 })
}
test('All 2070 destinations including Tuas, NUS, NTU and Changi round-trip; no private state on the wire',()=>{
 const room=new Room(),id=room.enter()
 const meta={mode:'car' as const,model:13,color:4,speed:21.2,yaw:1.731,actor:3,tone:0xca7b08,bank:.1,grade:.22,steer:.2,stop:.25}
 for(const p of places){
  const pose={...meta,x:p.x,y:p.y??0,z:p.z,money:5000,kit:7}
  const out=packet(pose)
  assert.ok(validState(out),p.title)
  assert.ok(JSON.stringify(out).length<1024)
  assert.ok(!('money' in out))
  room.message(id,{type:'pose',state:out},1000)
  assert.deepEqual(room.tick(1001).states[0],{id,emote:0,...out})
 }
 const last=room.tick(1001).states[0]
 for(const invalid of [{actor:4},{actor:1.5},{tone:0x1000000},{tone:-1},{steer:2},{stop:-.1},{grade:NaN},{yaw:1e30},{x:limits.east},{z:limits.south}]){
  assert.ok(!validState({...last,...invalid}))
  room.message(id,{type:'pose',state:{...last,...invalid}},1200)
  assert.deepEqual(room.tick(1200).states[0],last)
 }
})
