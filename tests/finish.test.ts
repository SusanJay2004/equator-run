import assert from 'node:assert/strict'
import {test} from 'node:test'
import {decodeFinish,encodeFinish,updateFinish,validFinish,deform,factory} from '../src/finish'
import {Game,upgrade} from '../src/game'
import {World} from '../src/world'
import {cleanProfile,readProfile} from '../src/save'
import {neutral,bikeModel,modelsForSale,cars} from '../src/vehicles'
import {pitStop,serviceLots,shutterHeight,garages} from '../src/serviceLots'
import {coachwork} from '../src/coachwork'
import {calliper,roadWheel} from '../src/alloy'
import {Rewind} from '../src/rewind'
import {sin,cos} from '../src/math'
import type {Batch} from '../src/geometry'
const w=new World(),dt=1/90
function start(){const g=new Game(w);g.profile.story=false;return g}
test('All 2048 body finishes round-trip bit for bit with independent channels',()=>{
 for(let i=0;i<2048;i++){
  assert.ok(validFinish(i))
  const f=decodeFinish(i)
  assert.equal(encodeFinish(f),i)
  for(const [k,n] of Object.entries({rim:4,accent:8,decal:8,coat:4})){
   assert.equal(updateFinish(i,{[k]:n}),i)
   assert.deepEqual(decodeFinish(updateFinish(i,{[k]:n-1})),{...f,[k]:n-1})
  }
  assert.equal(updateFinish(i,{neon:!f.neon}),i^1024)
 }
 for(const x of [-1,1.1,2048,NaN,Infinity,null,{},'1',true])assert.equal(validFinish(x),false)
})
test('Shops preserve per-car editions, reject bad or unaffordable orders, and never charge for cosmetics',()=>{
 const g=start(),a=g.profile,initial=structuredClone(a)
 for(const args of [[3,0,0,223],[0,0,0,2048],[0,1,1,-1],[0,12,1,1],[6,3,0,0],[9,0,2,0]]){
  assert.equal(g.service(args[0],args[1],args[2],args[3]),false)
  assert.deepEqual(a,initial)
 }
 const first=a.money
 assert.ok(g.service(0,0,0,2047));assert.equal(a.money,first)
 assert.ok(g.service(0,4,1,575));assert.equal(a.money,first-upgrade(0))
 assert.equal(g.service(0,0,0,0),false)
 const total=modelsForSale.reduce((sum,id)=>sum+cars[id].cost+upgrade(1)+(id===0?0:upgrade(0)),0)
 a.money=total
 const tried=new Map<number,number>()
 for(const id of modelsForSale){
  const n=1321+id*35,expected=id===bikeModel?0:n
  const price=(id===0?0:cars[id].cost)+upgrade(1)+(id===0?0:upgrade(0)),balance=a.money
  assert.ok(g.service(id,id,2,n));assert.equal(a.money,balance-price)
  assert.equal(g.p.finish,expected)
  tried.set(id,expected)
 }
 assert.equal(a.money,0)
 const b=readProfile(JSON.stringify(a))
 for(const [i,f] of tried)assert.equal(b.finishes[i],f)
 b.model=5
 assert.equal(new Game(w,b).p.finish,tried.get(5))
 const older=cleanProfile()
 assert.deepEqual(readProfile(JSON.stringify({...a,finishes:undefined})).finishes,older.finishes)
 assert.deepEqual(readProfile(JSON.stringify({...a,finishes:[-7,203,2048,'2',1.5,null,987,5,0,37]})).finishes,[0,203,0,0,0,0,0,5,0,0,...Array(cars.length-10).fill(0)])
 // Rentals and the studio loan may be parked, but never get a garage finish.
 const external=readProfile(JSON.stringify({...a,finishes:cars.map(()=>159)}))
 assert.deepEqual(external.finishes,cars.map((_,i)=>modelsForSale.includes(i)&&i!==bikeModel?159:0))
})
test('All detailed chassis, glazing, wheel and brake meshes have finite vertices and valid indices',()=>{
 const inspect=(b:Batch)=>{
  assert.ok(b.count>8);const q=b.pack(),n=q.coords.length/5
  assert.ok(q.coords.every(Number.isFinite));assert.ok(q.indices.every(x=>x<n))
 }
 for(const id of modelsForSale)if(id!==bikeModel){
  const {shell,glass,cabin}=coachwork(id)
  assert.ok(shell.count>15000);inspect(shell);inspect(glass);inspect(cabin)
  for(const s of [1,-1]){
   for(let mode=0;mode<4;mode++)inspect(roadWheel(id,s,mode))
   inspect(calliper(id,s,true));inspect(calliper(id,s,false))
  }
 }
})
test('Impacts deform the four corresponding corners independently at every yaw',()=>{
 for(let i=0;i<12;i++)for(const j of [0,1,2,3]){
  const a=i*Math.PI/6,d=factory(),l=j%2===0?-1:1,t=j<2?1:-1
  const x=(cos(a)*l+sin(a)*t)*.707,z=(sin(a)*l-cos(a)*t)*.707
  deform(d,3,a,x,z,t);assert.deepEqual(d,factory())
  deform(d,35,a,x,z,t)
  assert.ok(d[j]>.76)
  assert.ok(d.every((damage,k)=>k===j||damage<.15))
  for(let k=0;k<20;k++)deform(d,56,a,x,z,t)
  assert.ok(d.every(k=>k<=1));assert.equal(d[j],1)
 }
})
test('Damage and the selected trim survive parking and rewind without shared mutable snapshots',()=>{
 const g=start(),r=new Rewind(),p=g.p
 g.service(0,3,0,1756);r.apply(g,false,.01)
 p.invuln=0;p.hit(25,-1,0,1)
 const durability=p.durability,dents=p.dents.slice()
 assert.ok(durability<100)
 assert.ok(g.p.dents.some(x=>x>0))
 g.toggleVehicle();assert.equal(p.mode,'foot')
 assert.equal(g.parked[0].finish,1756)
 assert.deepEqual(g.parked[0].dents,dents)
 g.toggleVehicle();assert.equal(g.p.mode,'car');assert.equal(p.finish,1756)
 assert.deepEqual(p.dents,dents);assert.equal(p.durability,durability)
 assert.ok(r.apply(g,true,1/30))
 assert.equal(p.durability,100);assert.deepEqual(p.dents,factory())
 assert.equal(p.finish,1756)
})
test('Each physical workshop admits a van, opens its shutter and repairs only after parking',()=>{
 for(const a of serviceLots){
  const g=start(),p=g.p
  assert.ok(g.arrive(garages[a.id]));assert.match(g.interact,/车行/)
  assert.equal(shutterHeight(a,{x:a.x,z:a.road}),0)
  assert.equal(shutterHeight(a,{x:a.x,z:a.z}),1)
  for(let s=0;s<=23;s+=.53)assert.ok(w.canStand({x:a.x,z:a.road+s*a.side},1.36),'obstruction '+a.name+' '+s)
  p.model=7;p.invuln=0;p.move({x:a.x,z:a.road+7*a.side,y:.14,yaw:a.side>0?Math.PI:0})
  p.dents=[.14,.34,.18,.06];p.durability=39;p.boost=15
  const gas={...neutral(),gas:1},stop={...neutral(),brake:true}
  for(let j=0;j<275&&(p.z-a.road)*a.side<16.17;j++)g.update(gas,dt)
  for(let j=0;j<92;j++)g.update(stop,dt)
  assert.ok(pitStop(p),'missed '+a.name+' '+p.z)
  assert.ok(g.repair>0&&g.repair<1);assert.equal(p.durability,39)
  for(let j=0;j<151;j++)g.update(stop,dt)
  assert.equal(p.durability,100);assert.equal(p.boost,100)
  assert.deepEqual(p.dents,factory());assert.equal(g.repair,0)
  p.durability=33;g.stageTimer=35
  for(let j=0;j<186;j++)g.update(stop,dt)
  assert.equal(p.durability,33)
 }
})
