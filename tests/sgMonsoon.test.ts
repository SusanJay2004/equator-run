import {test} from 'node:test'
import assert from 'node:assert/strict'
import {loadCity} from '../tools/sg/read'
import {neutral} from '../src/motion'
import {dist} from '../src/math'
import {grade,skyRecords} from '../src/aerodynamics'
import {monsoon,touchdown,liftOff,airDistance} from '../src/sg/airspace'
import {Island} from '../src/sg/island'
import {byId,landing} from '../src/sg/places'
const a=loadCity(),i=new Island(a),f=i.pavement

test('2070 / all three launch lobbies are walkable and target mats stay above the waterline',()=>{
 for(const [j,t] of monsoon.entries()){
  const point=byId(t.id)!
  assert.ok(i.visit(landing(point)))
  assert.ok(dist(i.p,t)<2.7)
  assert.ok(!f.wet(i.p.x,i.p.z,i.p.y))
  const d=touchdown[j]
  for(let r=0;r<=1.01;r+=.2)for(let k=0;k<180;k++){
   const x=d.x+d.r*r*Math.cos(k*Math.PI/90),z=d.z+d.r*r*Math.sin(k*Math.PI/90)
   assert.ok(!f.wet(x,z,-1.37,true))
  }
 }
})
test('2070 / the three new courses retain 8, 10 and 14 rings, clean approaches and one-time assisted rewards',()=>{
 const records=skyRecords()
 for(let j=0;j<3;j++)for(const hz of [60,30,90,120]){
  const {game:g,body:p}=liftOff(f,j)
  const k=neutral()
  assert.ok(!g.go)
  g.update(f,p,{...k,jump:true},1/hz)
  assert.ok(g.go)
  while(!g.finished)g.update(f,p,k,1/hz)
  assert.ok(g.win,g.error)
  assert.equal(g.perfect,[8,10,14][j])
  assert.ok(g.travel>airDistance[j]*.94)
  assert.equal(g.miss,0)
  assert.equal(grade(g.score),'银翼')
  assert.ok(g.distance<g.zone.r*.502)
  assert.ok(!f.wet(p.x,p.z,p.y))
  const pay=g.settle(records[j])
  if(hz===60)assert.equal(pay,275+115*j)
  else assert.ok(pay<=90)
  assert.equal(g.settle(records[j]),0)
 }
})
test('2070 / assisted, manual and free flight remain separate',()=>{
 for(let id=0;id<3;id++){
  const {game:g,body:p}=liftOff(f,id,true),k=neutral()
  assert.ok(!g.pilot)
  g.switchMode()
  g.takeoff(p)
  g.update(f,p,k,1/60)
  g.switchMode()
  assert.ok(g.assisted&&!g.pilot)
  const free=liftOff(f,id,true,true)
  free.game.switchMode()
  assert.ok(!free.game.pilot&&free.game.free)
  free.game.takeoff(free.body)
  free.body.x=-5234
  free.game.update(f,free.body,k,1/60)
  assert.equal(free.game.error,'已离开圣淘沙空域')
 }
})
