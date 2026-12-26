import {test} from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import {Batch} from '../src/geometry'
import {Pavement} from '../src/sg/pavement'
import {Streams} from '../src/sg/stream'
import type {Optics} from '../src/sg/optics'
import {RNG} from '../src/math'
import {reliefGrid} from '../src/sg/reliefMesh'
import {Horizon,shell,orderSurfaces,surfaceCount} from '../src/sg/sight'

import {Surround} from '../src/sg/probe'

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

test('distant street hardware sheds subpixel details without cutting rails, words or signals',()=>{
 const b=new Batch()
 for(const x of [0,1,2,3])b.tile(x,0,0,.012,.012,0xff0000,71)
 b.tile(0,0,0,1.8,.008,0x111111,71)
 b.tile(0,0,0,.012,.012,0x111111,26)
 b.tile(0,0,0,.012,.012,0x111111,140)
 b.tile(0,0,0,.358,.414,0xffffff,71)
 const g=b.geometry(true),index=g.index!.array
 const counts=orderSurfaces(g)
 assert.equal(surfaceCount(counts,.013),48)
 assert.equal(surfaceCount(counts,.049),24)
 assert.equal(surfaceCount(counts,.081),24)
 assert.equal(surfaceCount(counts,.139),24)
 assert.equal(surfaceCount(counts,.25),12)
 assert.equal(index.length,48)
 for(const n of counts)assert.equal(n%6,0)
 for(let j=0;j<24;j++)assert.ok(index[j]>=16,'small hardware should be last')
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

test('Dense cell bounds give the same floor, body and camera hits as individual triangles',()=>{
 const compact=new Pavement(),plain=new Pavement(),b=new Batch(),r=new RNG(216734)
 const drop:(()=>void)[]=[]
 // An individual ungrouped block has fewer faces than the threshold for
 // indexing. Concatenating them into a single mesh exercises dense pages.
 const part=(draw:(batch:Batch)=>void)=>{
  const s=new Batch()
  draw(b);draw(s)
  const g=s.geometry(true)
  drop.push(plain.register(g,false,true),()=>g.dispose())
 }
 for(let i=0;i<198;i++){
  const x=r.range(-9,9),z=r.range(-8,8),w=r.range(.066,2),h=r.range(.11,16),yaw=r.range(-3,3)
  if(i%3)part(p=>p.box(x,h*.5,z,w,h,.187,0xcdcdcd,1,yaw))
  else part(p=>p.beam([x,0,z],[x+w,h*.4,z+w],w,0xaaaaaa,1,.311))
 }
 part(p=>p.tile(0,-.004,0,48,48))
 const shape=b.geometry(true)
 drop.push(compact.register(shape,false,true),()=>shape.dispose())
 for(const p of [compact,plain])p.update({x:0,z:0})
 for(let j=0;j<741;j++){
  const x=r.range(-9,9),z=r.range(-8,8),y=r.range(-.27,7)
  const a={x,y,z},c={x:x+r.range(-3.7,3.7),y:y+r.range(0,5.6),z:z+r.range(-3.7,3.7)}
  const q=r.range(.121,.678),tiny=j%2===0
  assert.equal(compact.surface(x,z,y,.431,5),plain.surface(x,z,y,.431,5))
  assert.deepEqual(compact.bump(x,y,z,q,.24,1.772,tiny),plain.bump(x,y,z,q,.24,1.772,tiny))
  assert.equal(compact.trace(a,c,.037),plain.trace(a,c,.037))
 }
 for(const f of drop)f()
 assert.equal(compact.surface(0,0,.38),-Infinity)
})

test('Dense surfaces are published whole and only on approach, even after cancelling a preload',()=>{
 const street=new Pavement(),b=new Batch()
 for(let i=0;i<8401;i++){
  const z=(i%100)*.26,x=100+Math.floor(i/100)*.28
  b.tile(x,i===8400?4:2,z,.23,.21)
 }
 const mesh=b.geometry(true),last=100+84*.28
 const away={x:0,z:1},near={x:54,z:1}
 let clear=street.register(mesh,false,true)
 street.update(away)
 assert.equal(street.surface(100,0,2),-Infinity)
 clear()
 street.update(near)
 assert.equal(street.surface(100,0,2),-Infinity)
 clear=street.register(mesh,false,true)
 street.update(away)
 street.update(near)
 assert.equal(street.surface(100,0,2),2)
 assert.equal(street.surface(last,0,4),4)
 street.update({x:-200,z:1})
 for(let i=0;i<8;i++)street.update(away)
 assert.equal(street.surface(last,0,4),-Infinity)
 street.update(near)
 assert.equal(street.surface(last,0,4),4)
 clear()
 street.update(near)
 assert.equal(street.surface(last,0,4),-Infinity)
 mesh.dispose()
})

test('Changing draw distance preserves street geometry and standing surfaces inside both ranges',()=>{
 const pavement=new Pavement(),scene=new T.Scene(),material=new T.MeshBasicMaterial()
 const engine={scene,pavement,quality:2} as Optics
 const streams=new Streams(engine)
 let made=0,cleared=0
 streams.layer(112,[86,302,418,792],(c,{x,z})=>{
  const b=new Batch()
  b.tile(x+56,1,z+56,112,112)
  c.static(b,material)
  made++
  c.cleanup(()=>cleared++)
 })
 const p={x:56,z:56}
 const visit=()=>streams.update(p,Infinity)
 visit()
 const original=new Set(scene.children),initial=made
 engine.quality=0
 visit()
 assert.ok(cleared>0&&scene.children.length>1)
 assert.equal(made,initial)
 const near=new Set(scene.children)
 for(const item of near)assert.ok(original.has(item))
 assert.equal(pavement.surface(56,56,1),1)
 engine.quality=3
 visit()
 assert.ok(scene.children.length>initial)
 for(const item of near)assert.ok(scene.children.includes(item))
 assert.equal(pavement.surface(56,56,1),1)
 streams.dispose()
 assert.equal(scene.children.length,0)
 assert.equal(made,cleared)
 assert.equal(pavement.surface(56,56,1),-Infinity)
 material.dispose()
})

test('City reflections present complete cubes, interleave with mirrors and catch up after teleports',()=>{
 const u={} as Record<string,T.IUniform>
 const probe=new Surround(true,u,[0,1,3])
 const fac:number[]=[]
 const scene=new T.Scene()
 let bound=-1
 const renderer={
  setRenderTarget(_target:unknown,n:number){bound=n},
  render(_scene:T.Scene,camera:T.Camera){assert.equal(camera.userData.surroundCapture,true);fac.push(bound)}
 } as never
 u.conditions={value:new T.Vector4()}
 u.mirrorState={value:new T.Vector4(1,-.831,0,0)}
 const render=(x:number,clock:number,reserve=true,q=3)=>probe.render(renderer,scene,{x,y:.12,z:0,headlamps:0,yaw:0},q,clock,reserve)
 render(0,0)
 assert.deepEqual(fac,[0,1,2,3,4,5])
 const start=u.environmentA.value
 assert.ok(start)
 fac.length=0
 render(6,.3)
 assert.equal(fac.length,0)
 for(let j=0;j<11;j++){
  assert.equal(start,u.environmentA.value)
  render(6,.34+.032*j)
 }
 assert.deepEqual(fac,[0,1,2,3,4,5])
 assert.notEqual(start,u.environmentA.value)
 assert.equal(start,u.environmentB.value)
 assert.equal(u.mirrorState.value.y,-.831)
 fac.length=0
 render(206,3)
 assert.deepEqual(fac,[0,1,2,3,4,5])
 assert.equal(u.probeA.value.x,206)
 assert.equal(u.environmentB.value,null)
 render(206,4,true,1)
 assert.equal(u.environmentA.value,null)
 probe.dispose()
})

test('Breaking work into frames keeps the synchronous terrain order on both sides of a map jump',async()=>{
 const play=async(step:boolean,worker:boolean)=>{
  const pavement=new Pavement(),scene=new T.Scene(),material=new T.MeshBasicMaterial()
  const engine={scene,pavement,quality:2} as Optics
  const streams=new Streams(engine)
  const events:string[]=[],history:string[]=[],taken=new Set<string>()
  let drops=0,served=0
  const layer=(name:string,side:number,base:number)=>streams.layer(side,[53,120,232,329],(c,{x,z})=>{
   const g=new Batch()
   g.tile(x+side/2,base,z+side/2,side,side)
   c.static(g,material)
   events.push(name+'/'+x+'/'+z);c.cleanup(()=>drops++)
  },base*.74,name)
  layer('shell',144,1);layer('road',48,2)
  if(worker)streams.background={
   plan:jobs=>{
    taken.clear()
    assert.equal(jobs.length,new Set(jobs.map(j=>j.key)).size)
    assert.ok(jobs.some(j=>j.weight<0))
   },
   take:(job,c,force)=>{
    assert.ok(force&&!taken.has(job.key))
    taken.add(job.key)
    if(taken.size%3===0)return 'local'
    served++
    streams.list[job.group==='shell'?0:1].build(c,job)
    return 'ready'
   },
   close:()=>{}
  }
  for(const p of [{x:39,z:22},{x:-4238,z:3315},{x:113,z:120},{x:-203,z:-1864}]){
   if(step){
    const fractions:number[]=[]
    await streams.buildAround(p,(n,total)=>fractions.push(n/total))
    assert.equal(fractions.at(-1),1)
    assert.deepEqual(fractions,fractions.slice().sort((a,b)=>a-b))
    assert.equal(streams.pending,0)
   }else streams.update(p,Infinity,true)
   pavement.update(p)
   assert.equal(pavement.surface(p.x,p.z,2),2)
   assert.equal(events.length-drops,scene.children.length)
   history.push(events.length+'/'+drops)
  }
  if(worker)assert.ok(served>45)
  streams.dispose();material.dispose()
  assert.equal(drops,events.length)
  return {events,history}
 }
 const reference=await play(false,false)
 assert.deepEqual(await play(true,false),reference)
 assert.deepEqual(await play(true,true),reference)
})
