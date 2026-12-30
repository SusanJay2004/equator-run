import {test} from 'node:test'
import assert from 'node:assert/strict'
import {loadCity} from '../tools/sg/read'
import {Island} from '../src/sg/island'
import {dist,offset,wrap} from '../src/math'
import {neutral} from '../src/motion'
import {fareSites} from '../src/sg/life/nightCab'
import type {Walker} from '../src/sg/parade'
import {overlapVehicles} from '../src/sg/traffic'
const i=new Island(loadCity()),s=i.street,p=i.p
function scene(index:number,traffic=0){
 const a=fareSites.flatMap(f=>[f.pick,f.extra,f.finish])[index]
 s.clear();i.traffic.clear();i.crowd.clear();i.parked.length=i.others.length=0
 p.mode='foot';p.place({...a,...offset(a,a.yaw,-5.75,-2.19)})
 i.population=i.trafficScale=traffic
 i.sync()
 const w:Walker={...a.ped,seed:413+index,speed:0,phase:0,look:0,style:index%16}
 s.hosts=new Set([[w]])
 s.step(1/30)
 for(let j=0;j<30;j++)i.advance(neutral(),1/30,false,false)
 s.knock(w,'shot',a.yaw,.714)
 return w
}
test('the patient follows a continuous roll into the open rear doors at different frame rates',()=>{
 for(const [index,hz] of [[0,30],[1,60],[2,24],[7,72]]){
  const w=scene(index)
  let high=0,spin=0,snap=0,steps=0,loaded=false
  for(let n=0;n<hz*44;n++){
   const last={...w},h=w.y+(w.response?.air??0)
   s.step(1/hz)
   const c=s.medical.calls[0]
   if(!c)break
   if(c.phase==='leaving'){loaded=true;break}
   if(c.phase!=='carry'&&c.phase!=='load'&&c.phase!=='lift')continue
   steps++
   high=Math.max(high,dist(last,w)*hz)
   spin=Math.max(spin,Math.abs(wrap(w.yaw-last.yaw))*hz)
   snap=Math.max(snap,Math.abs(w.y+w.response!.air-h)*hz)
   if(c.phase==='carry'||c.phase==='load')assert.ok(w.response!.air>.632)
  }
  const key=JSON.stringify({index,hz,high,spin,snap,steps,loaded})
  assert.ok(loaded&&steps>hz*3&&w.removed,key)
  assert.ok(high<2.58&&spin<2.814&&snap<1.27,key)
 }
})
test('nearby lane traffic waits for the occupied trolley space',()=>{
 const w=scene(4,1)
 let steps=0,overlap=0
 for(let n=0;n<30*51;n++){
  i.advance(neutral(),1/30,false,false)
  const c=s.medical.calls[0]
  if(!c)break
  if(c.phase!=='carry')continue
  const bed={...w,half:.994,width:.341}
  steps++
  if(i.traffic.cars.some(b=>overlapVehicles(bed,b,-.041)))overlap++
 }
 assert.ok(w.removed&&steps>12)
 assert.equal(overlap,0)
})
test('no road access never leaves an immortal, stranded patient or duplicate cash',()=>{
 const lane=i.access.lane
 try{
  const w=scene(1)
  i.access.lane=()=>undefined
  for(let n=0;n<780;n++)s.step(.1)
  assert.equal(s.medical.calls.length,0)
  assert.equal(w.response?.outcome,'dead')
  assert.equal(s.wallets.length,1)
 }finally{i.access.lane=lane}
})
