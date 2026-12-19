import {test} from 'node:test'
import assert from 'node:assert/strict'
import {World,spawn,docks,water,stations,helipads,ramps,garages,height,roadPose,trapSites} from '../src/world'
import {Driver,neutral} from '../src/vehicles'
import {Traffic} from '../src/traffic'
import {at,dist,polyLength,offset} from '../src/math'
const w=new World()
test('Every road is connected, navigable and has space for two lanes',()=>{
 const visited=new Set(),queue=[w.road.nodes[0]]
 while(queue.length){
  const n=queue.pop()!
  if(visited.has(n))continue
  visited.add(n)
  for(const e of n.links)queue.push(e.a,e.b)
 }
 assert.equal(visited.size,w.road.nodes.length)
 for(const e of w.road.edges){
  assert.ok(e.length>0)
  for(const t of [0,.1,.25,.5,.75,.9,1])for(const dir of [true,false]){
    const p=roadPose(e,t,dir)
    assert.ok(w.canStand(p,1.1),'Lane blocked at '+JSON.stringify(p))
    if(e.kind===0)assert.ok(!water(p.x,p.z))
  }
 }
})
test('Land, sea and transit points have the right surface',()=>{
 for(const p of [...docks.map(d=>d.land),...ramps,...stations,...helipads,...garages,...trapSites])assert.ok(w.canStand(p,1.25))
 for(const p of docks)assert.ok(water(p.sea.x,p.sea.z))
})
test('Navigation takes the bay crossing and routes around open water',()=>{
 const ps=w.road.route(at(-175,275),at(200,-110))
 assert.ok(Math.abs(polyLength(ps)-w.road.bridge.length)<1)
 const a=w.road.route(at(0,-110),at(0,465))
 assert.ok(polyLength(a)>575&&polyLength(a)<1100)
 for(const p of a)assert.ok(w.canStand(p))
})
test('Road altitude is continuous across all three expressways',()=>{
 for(const path of w.road.curves){
  assert.ok(height(path[0],0)<.01)
  for(let i=1;i<path.length;i++)assert.ok(Math.abs(height(path[i-1],1)-height(path[i],0))<.001)
  assert.ok(height(path.at(-1)!,1)<.01)
 }
})
test('Initial drive crosses the bridge with brakes, reverse and guardrail contact',()=>{
 const p=new Driver(spawn(w)),k={...neutral(),gas:1}
 for(let i=0;i<1050;i++){p.update(w,k,.35,1/120);assert.ok(!p.drowned)}
 assert.ok(p.kmh>165&&p.y>3)
 k.gas=-1
 for(let i=0;i<400;i++)p.update(w,k,.35,1/120)
 assert.ok(p.speed<0)
 const q=new Driver(spawn(w))
 k.gas=1;k.steer=1
 for(let i=0;i<480;i++){q.update(w,k,.35,1/120);assert.ok(!q.drowned)}
})
test('A ramp produces an airborne interval followed by a measured landing',()=>{
 const a=ramps[0],p=new Driver({...offset(a,a.yaw,-75),yaw:a.yaw,y:0})
 let high=0,distance=0
 for(let i=0;i<850;i++){p.update(w,{...neutral(),gas:1},.1,1/120);high=Math.max(high,p.y);distance=Math.max(distance,p.landed)}
 assert.ok(high>3&&distance>12)
})
test('Traffic simulation and pursuit remain finite, and removing heat dismisses patrols',()=>{
 const t=new Traffic(w),p=new Driver(spawn(w))
 for(let i=0;i<1800;i++)t.update(1/30,i/30,p,3,()=>{})
 assert.ok(t.police.length)
 for(const a of [...t.vehicles,...t.people,...t.police])assert.ok(Number.isFinite(a.x+a.z+a.y+a.yaw))
 t.update(1/30,61,p,0,()=>{})
 assert.equal(t.police.length,0)
})
