import assert from 'node:assert/strict'
import {test} from 'node:test'
import {loadCity} from '../tools/sg/read'
import {Island} from '../src/sg/island'
import {cleanProfile} from '../src/save'
import {Guidance} from '../src/sg/guidance'
import {landing} from '../src/sg/places'
import {Flyover} from '../src/sg/life/flyover'
import {heading,wrap,clamp} from '../src/math'
import {neutral} from '../src/motion'

test('2070 / East Coast Parkway, all 33 gates, three launches, original bike scoring',()=>{
 const db=cleanProfile(),i=new Island(loadCity(),db),nav=new Guidance(i),p=i.p,dt=1/60
 const r=new Flyover({db,i,nav,note:()=>{}},{kind:'bike',id:0})
 assert.ok(i.visit(landing(r.start)));r.begin()
 const b=r.round
 assert.equal(i.ramps.length,3)
 assert.equal(r.stops.length,33)
 let longest=0,air=0,at=0,max=0
 for(let j=0;j<153*60&&!r.report;j++){
  const k=neutral()
  const track=b.road.nearest(p,at)
  max=Math.max(max,track.distance);at=track.at
  const a=b.road.sample(at+8+Math.abs(p.speed)*.51)
  k.steer=clamp(wrap(heading(p,a)-p.yaw)*4.8,-1,1)
  k.gas=p.speed>47?.317:1
  k.lift=p.air||j<4*60?-1:0
  if(!r.locked)p.travel(k,0,dt,[],i.ramps)
  r.step(dt,k)
  if(p.air)air+=dt
  longest=Math.max(longest,p.landed)
 }
 console.log({max,air,longest,result:r.report,stunts:b.stunts,score:r.score,clock:r.elapsed,at})
 assert.ok(r.report?.win)
 assert.equal(b.stunts,3)
 assert.equal(b.hits,33)
 assert.ok(db.unlocked.includes(9))
 assert.ok(longest>25)
 r.release()
 assert.equal(i.ramps.length,0)
})
