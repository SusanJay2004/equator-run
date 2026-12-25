import {test} from 'node:test'
import assert from 'node:assert/strict'
import {neutral} from '../src/motion'
import {readShift} from '../src/fireShift'
import {dist,offset} from '../src/math'
import {overlapVehicles} from '../src/sg/traffic'
import {Island} from '../src/sg/island'
import {Response,incidentLine} from '../src/sg/response'
import {appliance} from '../src/sg/hillStreet'
import {invalidSpot} from '../src/sg/footing'
import {incidents} from '../src/sg/incidentSites'
import {loadCity} from '../tools/sg/read'

const i=new Island(loadCity())
for(const [index,q] of incidents.entries())test('2070 / ladder dispatch '+(index+1)+' · district, apron, route, windows, lift and payout',()=>{
 const line=incidentLine(i,index),book=readShift()
 assert.ok(dist(line.sample(0),appliance)<.006)
 assert.ok(dist(line.sample(line.length),q.truck)<.06)
 const obstructions=[]
 let height=0,step=0,at=0
 for(let j=1;j<line.points.length;j++){
  const p=line.points[j],b=line.points[j-1]
  for(const d of [-1.316,0,1.316]){
   const {x,z}=offset(p,p.yaw,0,d)
   if(invalidSpot(i.atlas,x,p.y,z))obstructions.push([Math.round(p.station),Math.round(x),Math.round(z),d])
  }
  if(Math.abs(p.y-b.y)>step){step=Math.abs(p.y-b.y);at=p.station}
  height=Math.max(height,p.y)
 }
 console.log('Drive',index,Math.round(line.length),'obstructions',obstructions.length,JSON.stringify(obstructions.slice(0,6)),'top',height.toFixed(2),'step',step.toFixed(2),'at',at.toFixed(1))
 assert.equal(obstructions.length,0);assert.ok(step<.462)
 for(const id of [index,index+5]){
  const r=new Response(i,id,0),a=r.shift
  r.begin();a.use(i.p)
  assert.equal(a.driving,true)
  const k=neutral()
  i.sky.wet=id>4?1:.024
  for(let j=0;j<90*1510&&!a.ready;j++){
   if(a.stage==='wash'||a.stage==='lift'){
    if(a.stage==='lift'?!a.aligned:a.highlight<0)a.seek()
    if(!a.aimHold)a.use(i.p)
   }
   r.tick(k,1/90)
   if(!a.driving)assert.ok(Number.isFinite(a.seatGap)&&a.floor.y>=q.truck.y+.451)
   if(!a.driving&&a.age>120)break
  }
  console.log(id,a.stage,a.saved,a.cooled,a.driveTime.toFixed(1),a.elapsed.toFixed(1),'/',a.par,'best',a.guide.best.toFixed(2),'seat',a.seatGap.toFixed(3))
  assert.ok(a.ready)
  assert.equal(a.cooled,a.call.heat.length)
  assert.equal(a.saved,a.call.seats.length)
  const t=a.result(book)!
  assert.ok(t.score>79&&t.money>0)
  assert.equal(a.result(book),undefined)
  r.end()
  assert.equal(i.traffic.closure,undefined)
 }
})

test('2070 / priority and manual override on Hill Street',()=>{
 i.quality=1
 const r=new Response(i,0,1),g=r.shift,p=i.p,k=neutral()
 r.begin()
 const t=i.traffic
 // On the first bend, the tail can swing into a queued car that is
 // outside the centre-line corridor. A separate storey must stay open.
 assert.equal(t.closure?.(-298.798,.132,-679.47,2.316,true,.424),true)
 assert.equal(t.closure?.(-298.798,6.132,-679.47,2.316,true,.424),false)
 const entry=r.line.sample(75)
 assert.equal(t.closure?.(entry.x,entry.y,entry.z,2,true,entry.yaw),true)
 assert.equal(t.closure?.(entry.x,entry.y+6,entry.z,2,true,entry.yaw),false)
 g.use(p)
 let count=0,overlaps=0,moved=0
 const step=()=>{
  r.tick(k,1/90);i.advance(k,1/90,false)
  if(i.step%3)return
  count=Math.max(count,t.cars.length)
  const truck=p.body()
  for(const c of t.cars){
   if(c.speed>3.2)moved++
   if(overlapVehicles(truck,c,-.04))overlaps++
  }
 }
 for(let j=0;j<90*14;j++)step()
 assert.ok(r.at>80&&g.guide.assisted)
 const station=r.at
 k.steer=.24
 for(let j=0;j<20;j++)step()
 assert.equal(g.guide.assisted,false)
 assert.ok(r.at>station)
 g.toggleSiren(p)
 const spot=r.line.sample(r.at+35)
 assert.equal(t.closure?.(spot.x,spot.y,spot.z,2,true,spot.yaw),false)
 r.reset()
 assert.equal(g.guide.assisted,true);assert.equal(g.guide.siren,true)
 assert.equal(g.guide.recoveries,1)
 k.steer=0;g.use(p)
 for(let j=0;g.driving&&j<90*143;j++)step()
 console.log('Fleet',count,moved,overlaps)
 assert.equal(g.driving,false)
 assert.ok(count>10&&moved>2000)
 assert.equal(overlaps,0)
 r.end()
})
