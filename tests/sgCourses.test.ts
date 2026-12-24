import assert from 'node:assert/strict'
import {test} from 'node:test'
import {loadCity} from '../tools/sg/read'
import {cleanProfile} from '../src/save'
import {Island} from '../src/sg/island'
import {Guidance} from '../src/sg/guidance'
import {landing} from '../src/sg/places'
import {restoreJourney,newRun} from '../src/sg/book'
import {dist} from '../src/math'
import {Bus,Dispatch,Drift} from '../src/sg/life/service'
import {ChaseDrive} from '../src/sg/life/chaseDrive'
import {Race} from '../src/sg/life/race'
import {calendar,busStops,depot} from '../src/sg/life/courses'
import {RoadLine} from '../src/sg/life/roadLine'
import {echoAt,parseEcho} from '../src/sg/life/echo'
const db=cleanProfile(),i=new Island(loadCity(),db),nav=new Guidance(i),p=i.p
const h={db,i,nav,note:()=>{}}
for(const [id,track] of calendar.entries()){
 test('2070 / '+track.name+' directed course, timed rivals and a shareable full-distance ghost',()=>{
  const r=new Race(h,{kind:'race',id})
  const route=r.line
  assert.ok(Math.abs(route.length-track.km*1000)<102,[route.length,track.km].join(' '))
  assert.ok(i.visit(landing(r.start)));r.begin()
  assert.equal(r.stops.length,[8,13,25][id])
  assert.ok(r.locked)
  for(let j=0;j<91;j++)r.step(1/30,i.input)
  assert.ok(!r.locked)
  let bad=0,max=0
  for(let j=1;j<route.points.length;j++){
   const a=route.points[j-1],b=route.points[j],gap=Math.abs(a.y-b.y)
   max=Math.max(max,gap)
   if(gap>.97)bad++
  }
  assert.ok(bad<4,'grade '+max+' bad '+bad)
  // A deliberately slow endurance drive must still survive export/import
  // with the last checkpoint in the route and an accurate elevation.
  const speed=id===2?17.69:28.4
  for(let j=1;j<75000&&!r.report;j++){
   route.sample(j*speed/30,p)
   r.step(1/30,i.input)
  }
  assert.ok(r.report)
  assert.ok(r.report.record)
  assert.ok(r.entries.every(e=>e.time>1&&e.at>route.length*.62))
  assert.equal(r.gate,r.stops.length)
  assert.equal(db.records[id],r.elapsed)
  const code=r.report.code
  assert.ok(code)
  const lap=parseEcho(code,()=>r.stops)
  assert.ok(lap)
  assert.equal(lap.track,id)
  const copy=restoreJourney(JSON.stringify({...newRun(),profile:db})).profile
  assert.equal(copy.reels[id],code)
  assert.equal(copy.ghosts[id].length,db.ghosts[id].length)
  assert.ok(copy.ghosts[id].length<=6500)
  for(let j=0;j<r.stops.length;j++){
   const at=echoAt(lap,lap.splits[j])
   assert.ok(dist(at,r.stops[j])<34.9)
   assert.ok(Math.abs(at.y-r.stops[j].y!)<5)
  }
  const after=db.money
  r.step(.03,i.input);assert.equal(db.money,after)
  console.log({km:Math.round(route.length)/1000,seconds:Math.round(r.elapsed),code:code.length,frames:copy.ghosts[id].length,gradeStep:max})
  assert.equal(parseEcho(code.slice(0,-4)),undefined)
  assert.equal(parseEcho(code+'='+code),undefined)
  assert.equal(parseEcho(code,()=>r.stops.slice(1)),undefined)
  assert.ok(!!new Race(h,{kind:'race',id,challenge:lap}))
 })
}
test('2070 / Orchard – Bras Basah eight city stops lie in travel order on the left',()=>{
 const road=RoadLine.join(i,[depot,...busStops],0)!
 assert.ok(road)
 assert.equal(road.stations.length,8)
 assert.ok(Math.abs(road.length-3570)<30)
 for(const [id,s] of busStops.entries()){
  const f=road.sample(road.stations[id])
  assert.ok(dist(s,f)<2)
  assert.ok(Math.abs(s.y!-f.y)<.55)
  assert.ok(Math.cos(s.yaw!-f.yaw)>.68)
 }
})

test('2070 / left-side door travel only at rest, one paid shift and all eight calls',()=>{
 const shift=new Bus(h,{kind:'bus',id:0})
 assert.ok(i.visit(landing(shift.start)));shift.begin()
 assert.equal(i.p.model,8)
 for(const [j,t] of busStops.entries()){
  assert.equal(shift.gate,j)
  assert.ok(i.visit({...landing(t),model:8}))
  p.vx=4
  shift.act('use');assert.equal(shift.locked,false)
  p.vx=0
  assert.ok(shift.close&&shift.aligned)
  shift.act('use');assert.ok(shift.locked)
  for(let k=0;k<208;k++){
   shift.step(1/60,i.input)
   if(k===73)assert.equal(i.door,1)
  }
  assert.equal(i.door,0)
 }
 assert.ok(shift.report?.win)
 assert.equal(db.riders,48)
 assert.equal(db.busBest,50)
})
test('2070 / delivery timer, taxi hold, drift scoring and a pedestrian spare key transfer',()=>{
 for(const kind of ['taxi','courier'] as const){
  const job=new Dispatch(h,{kind,id:0})
  i.visit(landing(job.start));job.begin()
  for(const t of job.stops){
   assert.ok(i.visit(landing(t)))
   for(let j=0;j<46;j++)job.step(1/60,i.input)
  }
  assert.ok(job.report?.win)
 }
 const job=new Dispatch(h,{kind:'courier',id:0})
 job.begin();job.step(136,i.input);assert.ok(job.report&&!job.report.win)
 const d=new Drift(h,{kind:'drift',id:0})
 i.visit(landing(d.start));d.begin()
 p.skid=1;p.steering=.55;p.vx=21
 for(let j=0;j<5410;j++)d.step(1/60,i.input)
 assert.ok(d.report?.win)
 const a=new ChaseDrive(h,{kind:'heat',id:1},false)
 assert.ok(i.visit(landing(a.start)));a.begin()
 const place=a.goal
 assert.equal(a.gate,0);a.act('use');assert.equal(a.gate,0)
 assert.ok(i.visit(landing(place)))
 a.act('use');assert.equal(a.gate,1);a.act('use')
 assert.equal(a.goal.title,'纸鸢摩托')
 assert.ok(i.visit(landing(a.goal)));a.act('toggle')
 assert.equal(p.mode,'car');assert.equal(p.model,9)
 const b=new ChaseDrive(h,{kind:'heat',id:2},false)
 i.visit(landing(b.start));b.begin()
 assert.ok(i.visit(landing(b.goal)))
 assert.ok(b.close)
 p.y-=11;assert.ok(!b.close)
})
