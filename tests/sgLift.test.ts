import {test} from 'node:test'
import assert from 'node:assert/strict'
import {loadCity} from '../tools/sg/read'
import {Island} from '../src/sg/island'
import {inShape} from '../src/sg/atlas'
import {dist} from '../src/math'
import {liftDoors,liftLinks,loading,basket,spacing,sheave,LineRide} from '../src/sg/lineRide'
import {byId,landing} from '../src/sg/places'

const a=loadCity(),city=new Island(a)

test('2070 / six cable stations have dry entrances at ground level',()=>{
 for(const [id,door] of liftDoors.entries()){
  const q=byId(door.id)!
  assert.equal(q.group,'缆车')
  assert.ok(city.visit(landing(q)))
  assert.ok(dist(door,city.p)<2.13)
  assert.ok(!city.pavement.wet(door.x,door.z,city.p.y))
  assert.ok(dist(door,loading[id])<33)
 }
})
test('2070 / both rope lanes clear all roof envelopes and approach the boarding platform level',()=>{
 for(const l of liftLinks){
  const h1=loading[l.from],h2=loading[l.from+1]
  for(const dir of [-1,1]){
   const low=sheave(l,l.start,spacing*dir)
   const high=sheave(l,l.end,spacing*dir)
   assert.equal(low.y,h1.y)
   assert.equal(high.y,h2.y)
   assert.ok(!low.pitch&&!high.pitch)
   for(let d=l.start;d<=l.end;d+=.611){
    for(const u of [-1.86,0,1.86]){
     const v=sheave(l,d,spacing*dir+u)
     assert.ok(v.y>a.height.y(v.x,v.z)+13.1)
     for(const p of a.cell(v.x,v.z).towers)if(inShape(v.x,v.z,p)){
      assert.ok(v.y-p.h-a.height.y(p.x,p.z)>4.1,'Low cabin over '+p.id)
     }
    }
   }
  }
 }
})
test('2070 / turning cabins keep a safe gap while the gates slide',()=>{
 for(const l of liftLinks){
  for(let j=0;j<500;j++){
   const clock=l.cycle*j/l.count/500
   const v=Array.from({length:l.count},(_,id)=>basket(l,id,clock))
   for(const [k,b] of v.entries()){
    if(b.open>.165)assert.ok(b.v===0||b.v>.99)
    for(const q of v.slice(0,k))assert.ok(dist(q,b)>5.88)
   }
  }
 }
})
test('2070 / service runs both ways with a known car and reproducible boarding and arrival',()=>{
 assert.throws(()=>new LineRide(2,3,114))
 assert.throws(()=>new LineRide(2,0,515))
 for(const l of liftLinks){
  for(const dir of [-1,1])for(const start of [0,5.61,1544.41,35288.493,56644.271]){
   const from=l.from+Number(dir<0),to=from+dir,t=new LineRide(from,to,start)
   assert.ok(t.wait<t.link.cycle/l.count+.0001)
   t.step(t.wait+.01)
   assert.equal(t.seated,true)
   assert.equal(t.car.open,1)
   assert.equal(t.car.sign,dir)
   const id=t.pod
   let progress=-1
   for(let k=0;k<3331&&!t.arrived;k++){
    t.step(.0233)
    assert.ok(t.progress>=progress)
    assert.equal(id,t.pod)
    progress=t.progress
   }
   assert.ok(t.arrived)
   assert.equal(t.progress,1)
   assert.ok(dist(t.car,loading[to])<9)
   assert.ok(t.car.open>.43)
  }
 }
})
