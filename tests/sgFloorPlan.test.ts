import {test} from 'node:test'
import assert from 'node:assert/strict'
import {floorPlan,canStand,moveWithin,roomCamera,type FloorPlan} from '../src/sg/street/plan'
import {roomLabel,type Place,type Entrance} from '../src/sg/doorways'
import {RNG} from '../src/math'
import {shopModel} from '../src/sg/street/shopModel'

test('walk-in geometry is finite, bounded and includes true street-facing windows',()=>{
 const counts=[] as number[]
 for(const kind of Object.keys(roomLabel) as Place[]){
  const p=sample(kind,3)
  const kit=shopModel(p),g=kit.geometry(),glass=kit.glass.geometry()
  g.computeBoundingBox()
  const box=g.boundingBox!
  assert.ok(Math.abs(box.min.x)<p.width*.5+.55&&box.max.z<.6&&box.max.y<p.height+.6&&box.min.y>-.4,JSON.stringify({kind,box}))
  for(const attr of ['position','normal','tint','surface','uv'])assert.ok(g.getAttribute(attr).count>2000)
  assert.ok((glass.index?.count||0)>=6)
  counts.push(g.index!.count/3)
  assert.ok(g.index!.count/3<540000)
  g.dispose();glass.dispose()
 }
 console.log('triangles',counts)
 assert.ok(new Set(counts).size>=8)
})
const sample=(k:Place,i:number)=>{
 const seed=(i*1599331883)>>>0
 const door:Entrance={x:-637,y:1,z:421,yaw:1.17,title:'远洋书局',kind:'retail',interior:6,
  span:[3.55,7,12,28][i%4],id:'walkin-05',seed,floor:15,height:72}
 return floorPlan(door,k)
}
test('each shop type has a different fixture schedule, with a clear entrance',()=>{
 const seen=new Set<string>()
 for(const k of Object.keys(roomLabel) as Place[]){
  const plan=sample(k,3)
  const signature=plan.parts.map(x=>x.id).join('/')
  assert.ok(!seen.has(signature),k+' repeats another floor plan')
  seen.add(signature)
  for(let z=-.59;z> -4.72;z-=.062)assert.ok(canStand(plan,0,z,.36),k+' blocked at '+z)
 }
})
function flood(p:FloorPlan){
 const grid=.22
 const span=141,seen=new Set<number>(),queue=[[0,-8]]
 for(let i=0;i<queue.length;i++){
  const [x,z]=queue[i],key=x+z*span
  if(seen.has(key))continue
  seen.add(key)
  if(!canStand(p,x*grid,z*grid,.332))continue
  for(const pt of p.vistas)if(Math.hypot(x*grid-pt.x,z*grid-pt.z)<.58)pt.ok=true
  queue.push([x-1,z],[x+1,z],[x,z-1],[x,z+1])
 }
 const missing=p.vistas.filter(v=>!v.ok)
 assert.equal(missing.length,0,JSON.stringify({id:p.place,seed:p.door.seed,missing}))
 return queue.length/4
}
for(const kind of Object.keys(roomLabel) as Place[])test('walkable '+kind+' at every frontage width',()=>{
 const variants=new Set<string>()
 for(let i=0;i<12;i++){
  const p=sample(kind,i)
  assert.ok(p.blocks.length>=6)
  assert.ok(p.vistas.length>=3)
  assert.ok(canStand(p,0,-1.76,.36))
  assert.ok(canStand(p,0,-.59,.36))
  assert.ok(flood(p)>.29*p.width*p.depth/(.22*.22))
  assert.deepEqual(sample(kind,i).blocks,p.blocks)
  variants.add(p.width.toFixed(2)+' '+p.depth.toFixed(2)+' '+p.side)
  if(kind==='apartment')for(const id of ['bed','vanity','sink','sofa'])assert.ok(p.parts.some(x=>x.id===id),id)
 }
 assert.ok(variants.size>=6)
})
test('continuous movement, wall sliding, no tunnelling through narrow partitions',()=>{
 const r=new RNG(947913)
 for(const kind of Object.keys(roomLabel) as Place[]){
  const p=sample(kind,r.int(10)),a={x:0,z:-1.76}
  for(let i=0;i<450;i++){
   const dx=r.range(-1,1),dz=r.range(-1,1)
   moveWithin(p,a,dx,dz)
   assert.ok(canStand(p,a.x,a.z,.2999),[i,a.x,a.z,kind].join(' '))
   const pos=roomCamera(p,a,i*.32,.03,2.4)
   assert.ok(Math.abs(pos.x)<p.width*.5&&pos.z<0&&pos.z> -p.depth&&pos.y<p.height)
  }
  moveWithin(p,a,0,-p.depth*2)
  assert.ok(a.z> -p.depth)
 }
})
