import {test} from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import {World} from '../src/world'
import {dining,kitchens,streetLife,shoppingGroups,occupation} from '../src/streetLife'
import {Walker} from '../src/promenade'
import {dist,offset,at} from '../src/math'
import {stalls} from '../src/food'
import {reachTo} from '../src/reach'
import {castPattern,tailorBuffers,design} from '../src/silhouette'

const w=new World()
test('Kitchens and meal tables share the street coordinates and leave a path to each counter',()=>{
 assert.equal(kitchens.length,12);assert.equal(dining.length,26)
 for(const a of stalls)assert.ok(w.canStand(a,.32),a.name)
 for(const a of dining)assert.ok(w.inside(a,.31,.27))
 const visitors:Walker[]=[]
 streetLife([],stalls[0],61,3.487,0,a=>visitors.push(a))
 assert.equal(visitors.filter(a=>a.activity==='cook').length,7)
 assert.ok(visitors.filter(a=>a.sit).length>20)
 for(const person of visitors.filter(a=>a.sit)){
  const table=offset(person,person.yaw,Math.hypot(.834,.834))
  assert.ok(dining.some(q=>dist(q,table)<.0001))
 }
 const rain:Walker[]=[]
 streetLife([],stalls[0],61,3.487,.72,a=>rain.push(a))
 assert.ok(rain.length<visitors.length)
 assert.ok(rain.filter(a=>a.sit).every(a=>a.cover))
})
test('Mall forecourts include groups and people travelling together, with consistent hand use',()=>{
 const people:Walker[]=[]
 shoppingGroups(w,at(-565,-449),105,18.91,a=>people.push(a))
 assert.ok(people.length>5)
 assert.ok(people.some(a=>a.speed>0))
 assert.ok(people.some(a=>a.activity==='chat'))
 for(const a of people){
  assert.ok(Number.isFinite(a.yaw))
  assert.equal(occupation({...a,activity:undefined,grip:true}),undefined)
  if(!a.speed)assert.ok(!w.inside(a,.19))
 }
})
test('Elbow solution keeps arm lengths stable and reaches a phone, cup or camera from either side',()=>{
 const j=new T.Object3D(),b=new T.Object3D()
 const tip=new T.Vector3()
 b.position.set(0,-.273,0)
 for(const side of [-1,1]){
  j.position.set(side*.187,.402,0)
  for(const [x,y,z] of [[.042,.347,-.338],[.21,.17,-.323],[.146,.591,-.037],[.081,.567,-.179],[1,.33,-.98],[.051,.402,-.114]]){
   const point=new T.Vector3(side*x,y,z)
   reachTo(j,b,side,point.x,point.y,point.z)
   j.updateMatrix();b.updateMatrix()
   const elbow=b.position.clone().applyMatrix4(j.matrix)
   tip.set(0,-.285,0).applyMatrix4(b.matrix).applyMatrix4(j.matrix)
   assert.ok(Math.abs(elbow.distanceTo(j.position)-.273)<.00001)
   assert.ok(Math.abs(elbow.distanceTo(tip)-.285)<.00001)
   if(point.distanceTo(j.position)<.55)assert.ok(tip.distanceTo(point)<.00001)
  }
 }
})
test('Character packets transferred from block workers match on-demand meshes',()=>{
 const hit=new Set<number>()
 for(let i=0;i<w.blocks.length;i++){
  const slot=castPattern(i)
  if(!slot)continue
  const [key,q]=slot
  assert.ok(!hit.has(key));hit.add(key)
  if(i%9===0||q.design===18||q.design>=24){
   const data=tailorBuffers(q)
   const wire=structuredClone(data,{transfer:Object.values(data).map(a=>a.buffer as ArrayBuffer)})
   assert.equal(data.coords.byteLength,0)
   const a=design(q,wire),b=design(q)
   assert.deepEqual(a.attributes.position.array,b.attributes.position.array)
   assert.deepEqual(a.attributes.joint.array,b.attributes.joint.array)
   assert.deepEqual(a.index!.array,b.index!.array)
   a.dispose();b.dispose()
  }
 }
 assert.equal(hit.size,71)
 for(let i=0;i<6;i++)assert.ok(hit.has(1500+i),'Missing passenger model '+(i+1))
})
