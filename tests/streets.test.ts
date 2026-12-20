import {test} from 'node:test'
import assert from 'node:assert/strict'
import {World,signal} from '../src/world'
import {at} from '../src/math'
import {crosswalks,orchardFront,plate,roads,streetOf} from '../src/streets'
import {crossing,promenade} from '../src/promenade'

const w=new World()
test('32 bilingual names avoid rail, bus, storefront and pedestrian tiles and every local surface street is named',()=>{
 const ids=roads.map((_,i)=>plate(i))
 assert.equal(new Set(ids).size,32)
 assert.ok(ids.every(id=>id>=20&&id<36||id>=92&&id<108))
 for(const [x,z,name] of [[-100,1440,'珊瑚大道'],[167,1730,'月贝海滨路'],[610,1150,'星沙大桥'],[835,1585,'金沙环道']] as const)assert.equal(streetOf(w.road.nearest(at(x,z)).e)?.[1],name)
 for(const e of w.road.edges.filter(e=>!e.kind))assert.ok(streetOf(e),e.a.x+' '+e.a.z)
 assert.equal(streetOf(w.road.nearest(at(-594,-465)).e)?.[1],'乌节路')
})
test('Twenty shop fronts are solid up to the window line. Two galleries leave street traffic clear',()=>{
 const malls=w.buildings.filter(b=>orchardFront(b,b.z< -465?2:0))
 assert.equal(malls.length,20)
 for(const b of malls){
  const s=b.z< -465?1:-1
  const pos=(d:number)=>at(b.x,b.z+s*(b.d/2+d))
  assert.ok(w.inside(pos(.69),.1))
  assert.equal(w.inside(pos(2),.45),false)
 }
 for(const x of crosswalks)for(let j=-9;j<=9;j++){
  const q=at(x,-465+j)
  assert.ok(w.canStand(q,1.7))
  assert.equal(w.inside(q,1.3,5),false)
  assert.equal(w.inside(q,1.3,10),true)
  assert.equal(w.inside(q,1.3,18),false)
 }
})
test('Crosswalks use the parallel traffic phase. Shoppers stay outside the buildings',()=>{
 for(const n of w.road.nodes.filter(n=>n.signal&&n.links.length===4)){
  for(let t=0;t<44;t+=.235)for(let i=0;i<6;i++){
   const p=crossing(n,i,t)
   if(p.y>.01)continue
   const phase=signal(n.x,n.z,t)
   assert.ok(i%2===1?phase>=10:phase<=11)
  }
 }
 let count=0
 for(let t=0;t<180;t+=.55)promenade(w,at(-450,-465),600,t,a=>{
  assert.ok(Number.isFinite(a.x+a.z+a.yaw+a.y+a.speed))
  if(a.y<.13||a.y>8||a.bag===undefined)return
  count++
  assert.ok(!w.inside(a,.38),JSON.stringify(a))
 })
 assert.ok(count>1000)
})
