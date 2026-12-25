import {test} from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import {Batch} from '../src/geometry'
import {reliefGrid} from '../src/sg/reliefMesh'
import {Horizon,shell,orderSurfaces,surfaceCount} from '../src/sg/sight'

const eye=new T.Vector3(0,1.7,0)
test('Opaque walls hide entire boxes only behind their farthest corner in every quadrant',()=>{
 for(let i=0;i<24;i++){
  const k=Math.PI*i/12,c=Math.cos(k),s=Math.sin(k)
  const xy=(x:number,z:number)=>[x*c-z*s,z*c+x*s]
  const h=new Horizon()
  const gate=shell(new Float32Array([...xy(-10,29),...xy(10,29),...xy(10,34),...xy(-10,34)]),-1.9,16)
  h.districts.add([gate]);h.build(eye,1)
  const blocked=(a:number,d:number,y:number,r=1)=>{
   const [x,z]=xy(a,d)
   return h.hidden(x-r,0,z-r,x+r,y,z+r)
  }
  assert.equal(blocked(0,96,4),true)
  assert.equal(blocked(0,96,66),false)
  assert.equal(blocked(0,31,2),false)
  assert.equal(blocked(0,70,2,28),false)
  assert.equal(blocked(24,50,2),false)
  assert.equal(blocked(0,-77,3),false)
  h.districts.clear();h.build(eye,2)
  assert.equal(blocked(0,96,4),false)
 }
})
test('Undercrofts and reflective sight lines respect the real eye and waterline',()=>{
 const h=new Horizon(),ring=new Float32Array([-13,30,13,30,13,44,-13,44])
 const covered=()=>h.hidden(-2,0,141,2,5,145)
 const floor=shell(ring,3,28)
 h.districts.add([floor]);h.build(eye,1);assert.ok(!covered())
 floor.bottom=-1.3
 h.build(eye,2);assert.ok(covered())
 h.build(new T.Vector3(0,-12,0),3,0);assert.ok(covered())
 h.build(new T.Vector3(0,-51,0),4,0);assert.ok(!covered())
 h.build(new T.Vector3(0,-1.7,0),5,-2);assert.ok(!covered())
})
test('Nested mesh ranges never drop a vertex or a collision triangle from the source',()=>{
 const b=new Batch()
 for(const d of [.075,5.2,.27,2.2,.071,.67,.93,.35,.017,.064]){
  b.box(0,0,-1,d,d,d,0xffffff)
  b.tube([0,0,0],[d,d,d],d/4,0x464646)
  b.oval(3,4,-2,d,d,d,0x464646)
 }
 const g=b.geometry(true),idx=g.index!.array
 function faces(){
  const list:string[]=[]
  for(let i=0;i<idx.length;i+=3)list.push(idx[i]+' '+idx[i+1]+' '+idx[i+2])
  return list.sort()
 }
 const saved=faces()
 const counts=orderSurfaces(g)
 assert.deepEqual(faces(),saved)
 assert.equal(surfaceCount(counts,0),idx.length)
 for(let i=1;i<5;i++)assert.ok(counts[i]>counts[i-1])
 assert.equal(surfaceCount(counts,4),counts[0])
 for(let i=0;i<idx.length;i+=6){
  if(idx[i]!==idx[i+3]||idx[i+2]!==idx[i+4]){i-=3;continue}
  assert.ok(!counts.includes(i+3))
 }
 g.dispose()
})

test('Terrain rings have one connected edge at each resolution transition and no hidden holes',()=>{
 const g=reliefGrid(),a=g.getAttribute('position'),idx=g.getIndex()!.array
 const edges=new Map<number,number>(),span=512*9.5
 let area=0
 for(let i=0;i<idx.length;i+=3){
  const x=idx[i],y=idx[i+1],z=idx[i+2]
  const d=(a.getZ(y)-a.getZ(x))*(a.getX(z)-a.getX(x))-(a.getX(y)-a.getX(x))*(a.getZ(z)-a.getZ(x))
  assert.ok(d>0)
  area+=d*.5
  for(let j=0;j<3;j++){
   const s=idx[i+j],t=idx[i+(j+1)%3],k=Math.max(s,t)*a.count+Math.min(s,t)
   edges.set(k,(edges.get(k)||0)+1)
  }
 }
 assert.equal(area,(2*span)**2)
 for(const [k,n] of edges){
  if(n===2)continue
  assert.equal(n,1)
  const x=Math.floor(k/a.count),y=k%a.count
  assert.ok(a.getX(x)===a.getX(y)&&Math.abs(a.getX(x))===span||a.getZ(x)===a.getZ(y)&&Math.abs(a.getZ(x))===span)
 }
 assert.ok(a.count<65536)
 g.dispose()
})
