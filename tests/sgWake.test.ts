import {test} from 'node:test'
import assert from 'node:assert/strict'
import {neutral} from '../src/motion'
import {dist} from '../src/math'
import {wakeRecords} from '../src/wakeline'
import {readLine} from '../src/raceTrace'
import {sentosaBasin,seaTracks,schoolLoop,outside,readRide,launch,boatLane,surfGate} from '../src/sg/sportsWater'
import {newRun,restoreJourney} from '../src/sg/book'
import {loadCity} from '../tools/sg/read'
import {boardwalkFootprint,coveredWalk,rampX,walkY} from '../src/sg/gatewayRoute'
import {Island} from '../src/sg/island'
import {invalidSpot} from '../src/sg/footing'
import {byId} from '../src/sg/places'
import {ridges,trail,mast,gallery,galleryAxial,wings} from '../src/sg/resortPlan'

const i=new Island(loadCity()),f=i.pavement
test('2070 / centre and both outer lanes stay in the water, with a level passage under the causeway',()=>{
 assert.ok(!f.wet(surfGate.x,surfGate.z,0))
 for(const c of [...seaTracks,schoolLoop]){
  for(let u=0;u<c.length;u+=4.3){
   for(const d of [0,c.def.radius,-c.def.radius]){
    const p=c.at(u,d)
    assert.ok(!outside(p)&&f.wet(p.x,p.z,-1.37,true),'track '+c.id+' @ '+Math.round(u)+' m, side '+d)
    if(c.id===2&&p.x> -3201&&p.x< -3102&&p.z>2850&&p.z<3010)assert.ok(boatLane(p.x,p.z),JSON.stringify(p))
   }
  }
  assert.ok(c.jumps.every(v=>!boatLane(v.x,v.z)))
 }
})
for(const [id,c] of seaTracks.entries())test('2070 / Siloso regatta '+(id+1)+' · check all four riders, splits and 2070 challenge playback',()=>{
 const profile=newRun()
 const times:number[][]=[]
 for(const rain of [0,1]){
  const g=launch(f,id),k={...neutral(),gas:1}
  for(let j=0;j<500*90&&!g.finished;j++)g.update(k,1/90,rain)
  assert.ok(g.finished)
  assert.equal(g.rider.gate,[26,38,43][id])
  assert.ok(g.rider.jumps>=c.def.ramps.length)
  const stamp=profile.profile.wakes[id]
  assert.ok(g.settle(stamp,'海峡车队')>0)
  assert.equal(g.settle(stamp),0)
  assert.ok(g.reel)
  const line=readRide(g.reel)!
  assert.equal(line.track,id)
  assert.equal(line.name,'海峡车队')
  assert.equal(readLine(g.reel),undefined)
  assert.equal(line.splits.length,[26,38,43][id])
  assert.ok(dist(line.samples.at(-1)!,g.bike)<.65)
  assert.equal(restoreJourney(JSON.stringify(profile)).profile.wakes[id].trace,stamp.trace)
  // Keep simulating any remaining opponents after the result screen
  // would normally freeze their motion. A finished rider cannot score again.
  for(let j=0;j<90*143&&!g.racers.every(r=>r.finished);j++){
   g.finished=false
   g.update(k,1/90,rain)
  }
  for(const r of g.racers){
   assert.ok(r.finished>0)
   assert.equal(r.recovered,0)
   assert.equal(r.gate,c.def.count*c.def.laps)
  }
  times.push(g.racers.map(r=>Math.round(r.finished*100)/100))
 }
 console.log('SILOSO',id,'dry, storm (s)',JSON.stringify(times))
})
test('2070 / ten platforms in the trick zone and the free harbour restart are reachable',()=>{
 const g=launch(f,3),k={...neutral(),gas:1}
 assert.equal(g.jumps.length,10)
 g.start()
 for(let k0=0;k0<90*94&&!g.finished;k0++)g.update(k,1/90)
 assert.ok(g.finished)
 assert.equal(g.time,90)
 assert.ok(g.rider.touches>15)
 assert.ok(g.settle(wakeRecords(null,sentosaBasin)[3])>0)
 const open=launch(f,4)
 assert.ok(open.free&&open.map.skiWater(open.bike))
 open.start();open.update(k,1/90)
 assert.ok(open.recover())
 assert.ok(open.map.skiWater(open.bike))
})

test('2070 / Boardwalk and Siloso decking have a continuous floor above the water',()=>{
 const r=f.r
 const walk=i.atlas.streets[coveredWalk]
 assert.ok(i.atlas.areas.find(boardwalkFootprint))
 for(let k=0;k<=410;k+=2.5){
  for(const w of [-4.98,0,4.98]){
   const t=r.at(walk,4+k,w)
   assert.ok(!f.wet(t.x,t.z,t.y))
   assert.ok(Math.abs(f.at(t.x,t.z,t.y)-t.y-.131)<.065,'path at metre '+[k,w,t.x,t.z,t.y,f.at(t.x,t.z,t.y)])
  }
 }
 for(let z=2581;z<3050;z+=.735){
  const x=z<2996?r.at(walk,Math.min(414,2996-z+3.8)).x:rampX(z)
  const y=walkY(z)
  assert.ok(!f.wet(x,z,y),'landing at '+z)
  assert.ok(Math.abs(f.at(x,z,y)-y)<.347,'step at '+z)
 }
 assert.ok(f.wet(-3178,2948,-1.37,true))
 for(let z=surfGate.z;z<=3748.952;z+=.513){
  assert.ok(!f.wet(surfGate.x,z,0))
  const h=f.at(surfGate.x,z,0)
  assert.ok(h>=.065&&h<.201)
 }
})

test('2070 / match the waterfront visitor routes to the new collision and map footprints',()=>{
 for(const id of ['gateway','beacon','trail','oceanarium','weave','uss']){
  const t=byId(id)!
  const h=f.at(t.x,t.z,t.y||0)
  assert.ok(!invalidSpot(i.atlas,t.x,h,t.z)&&!f.wet(t.x,t.z,h),id+' arrival '+h)
 }
 for(const route of [trail,gallery]){
  let prev:number|undefined
  for(let j=0;j<=400;j++){
   const [x,,z]=route(j/400)
   const h=f.at(x,z,prev||.14)
   assert.ok(!f.wet(x,z,h)&&!invalidSpot(i.atlas,x,h,z),'route '+[j,x,z,h])
   if(prev!==undefined)assert.ok(Math.abs(h-prev)<.393,'step '+[j,x,z,h,prev])
   prev=h
  }
 }
 for(const t of [...ridges,mast]){
  assert.ok(invalidSpot(i.atlas,t.x,0,t.z))
 }
 for(const {k,first,end} of wings){
  for(let j=first;j<end;j++){
   const [x,,z]=galleryAxial((j+.5)/32,k*15)
   assert.ok(invalidSpot(i.atlas,x,0,z),'missing shop '+[j,x,z])
  }
 }
})
