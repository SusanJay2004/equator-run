import {test} from 'node:test'
import assert from 'node:assert/strict'
import {World} from '../src/world'
import {arches,displayStand} from '../src/flowerLane'
import {offset,dist} from '../src/math'
import {stops} from '../src/line'
import {murals} from '../src/postcards'

const w=new World()
test('Market arches allow all four traffic lanes underneath, with solid pillars and overhead beams',()=>{
 assert.equal(arches.length,6)
 for(const a of arches){
  for(const dx of [-7.5,-2.5,2.5,7.5])for(let i=-6;i<=6;i++){
   assert.equal(w.inside(offset(a,a.yaw,i,dx),1.53,3),false)
  }
  for(const dx of [-12.67,12.67])assert.ok(w.inside(offset(a,a.yaw,0,dx),.15))
  assert.ok(w.inside(a,.01,7.5))
  assert.ok(w.inside(a,.01,14.5))
  assert.equal(w.inside(a,.01,16.2),false)
 }
})
test('Market displays stay on the pavement and keep the bus platforms and mural faces accessible',()=>{
 const stands=w.buildings.flatMap(p=>displayStand(p)||[])
 assert.equal(stands.length,90)
 for(const p of stands){
  assert.ok(w.inside(p,.05))
  assert.ok(w.road.nearest(p,true).d>15)
  assert.ok(stops.every(q=>dist(q.wait,p)>4&&dist(q.platform,p)>5))
  assert.ok(murals.every(m=>dist(m,p)>3.5))
 }
 for(const a of arches)for(const dx of [-14.5,14.5]){
  for(let u=-9;u<=9;u++)assert.ok(w.canStand(offset(a,a.yaw,u,dx),.49))
 }
})
