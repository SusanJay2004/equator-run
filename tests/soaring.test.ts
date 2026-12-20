import {test} from 'node:test'
import assert from 'node:assert/strict'
import {World,water} from '../src/world'
import {Game} from '../src/game'
import {Driver,neutral} from '../src/vehicles'
import {tracks,runways,finals,pathLength,launchIndex} from '../src/wingRoutes'
import {grade,Soaring,skyRecords} from '../src/soaring'
import {clamp,dist,wrap,heading,offset,lerp,mix} from '../src/math'
import {readProfile} from '../src/save'
import {lantern,reef} from '../src/terraces'
import {islandEntry} from '../src/isle'

const w=new World()
const ids=[0,1,2]
const dt=1/90

test('All three takeoffs and beach finals have clear approaches and no overlap with water',()=>{
 assert.equal(islandEntry('#monsoon'),10)
 assert.equal(islandEntry('#monsoon=1'),11)
 assert.equal(islandEntry('#monsoon=2'),12)
 assert.equal(islandEntry('#monsoon=21'),-1)
 assert.deepEqual(tracks.map(g=>g.length),[8,10,14])
 for(const id of ids){
  const q=runways[id],a=finals[id],line=[q,...tracks[id],a]
  if(id===2){
   assert.ok(dist(q,lantern)+1.316<lantern.r)
   assert.ok(dist(offset(q,q.yaw,0,2.155),lantern)+.161<lantern.r)
  }
  if(id===1){
   const sock=offset(q,q.yaw,0,2.732)
   const radius=(p:{x:number,z:number})=>Math.hypot((p.x-reef.x)/reef.w,(p.z-reef.z)/reef.d)
   assert.ok(radius(sock)+.161/reef.d<1)
   assert.ok(radius(q)+1.846/reef.d<1)
  }
  assert.equal(launchIndex(q),id)
  assert.equal(launchIndex({...q,y:q.y-9}),-1)
  assert.ok(pathLength(id)>[530,670,1100][id])
  for(let j=1;j<line.length;j++){
   const src=line[j-1],dst=line[j],d=dist(src,dst)
   for(let x=0;x<=d;x+=.45){
    const p=mix(src,dst,x/d),y=lerp(src.y,dst.y,x/d)
    assert.ok(!w.inside(p,.476,y+.36),'Pilot '+id+' / '+j+' / '+x)
   }
  }
  for(let j=0;j<180;j++){
   const p=offset(a,j*Math.PI/90,a.r*.999)
   assert.ok(!water(p.x,p.z))
   assert.ok(!w.inside(p,.442,w.ground(p)+.306))
  }
 }
})
test('The instructor flies every turn for level, full dive, boost, nose up and long flare',()=>{
 for(const i of ids)for(const power of ['flat','dive','boost','wind','flare']){
  const f=new Soaring(i),p=new Driver(runways[i])
  f.start(p)
  assert.equal(f.update(w,p,{...neutral(),gas:1},dt),'launch')
  let lift=false,low=200
  for(let j=0;j<90*120&&!f.finished;j++){
   const k={...neutral(),gas:power==='dive'?1:power==='wind'?-1:0,boost:power==='boost',brake:power==='flare'&&f.final}
   const event=f.update(w,p,k,dt)
   if(event==='lift')lift=true
   if(!f.final&&f.time>2)low=Math.min(low,f.height)
   assert.ok(f.energy>=0&&f.energy<=100)
  }
  assert.ok(f.win,i+' '+power+' '+f.error)
  assert.ok(lift&&f.assisted&&f.score>=84&&low>8)
  assert.equal(f.longest,tracks[i].length)
  assert.ok(f.distance<=f.zone.r&&f.glide<3)
 }
})

// A feedback driver sees the next hoop, crosswind and lift gauge only.
// It sends ordinary inputs with four reaction delays, never moves the
// pilot directly. Quantised trials use only keyboard values -1, 0, +1.
function solo(f:Soaring,p:Driver,quant=true){
 const q=f.target,d=dist(p,q)
 const slip=f.wind.x*Math.cos(p.yaw)+f.wind.z*Math.sin(p.yaw)
 const rate=wrap(heading(p,q)-p.yaw-Math.asin(clamp(slip/Math.max(9,f.speed),-.41,.41)))
 const h=q.y-p.y,t=Math.max(.6,d/Math.max(10,f.speed))
 const desire=clamp(h/t,-6,7.4)
 const err=desire+1.84-f.heat
 const boost=err>3.33&&h>2&&!f.final
 let gas=clamp(-(err-(boost?4.86:0))/(err>0?2.488:4.51),-1,1)
 let steer=clamp(rate*2.84,-1,1)
 if(quant){
  steer=Math.abs(steer)>.206?Math.sign(steer):0
  gas=Math.abs(gas)>.29?Math.sign(gas):0
 }
 return {...neutral(),gas,steer,brake:f.final&&d<13&&p.y<4.46,boost}
}

test('Three courses support manual, discontinuous keyboard and analogue controls at 3 to 18 tick intervals',()=>{
 for(const i of ids)for(const keys of [true,false])for(const interval of [3,9,14,18]){
  const f=new Soaring(i,true),p=new Driver(runways[i])
  f.start(p);f.takeoff(p)
  let k=neutral()
  for(let j=0;j<90*120&&!f.finished;j++){
   if(j%interval===0)k=solo(f,p,keys)
   f.update(w,p,k,dt)
  }
  assert.ok(f.win,[i,keys,interval,f.error].join(' / '))
  assert.ok(!f.assisted&&f.score>=84)
  assert.equal(f.longest,tracks[i].length)
  const saved=skyRecords()
  const pay=f.settle(saved[i])
  assert.ok(pay>880)
  assert.equal(f.settle(saved[i]),0)
  assert.equal(saved[i].solo,f.score)
  assert.ok(saved[i].soloTime>0&&saved[i].score===0)
 }
})
test('Hands off in solo does not clear a course and safety rescue never pays out',()=>{
 for(const i of ids){
  const f=new Soaring(i,true),p=new Driver(runways[i])
  f.start(p);f.takeoff(p)
  for(let j=0;j<90*180&&!f.finished;j++)f.update(w,p,neutral(),dt)
  assert.ok(f.finished&&!f.win&&f.error)
  assert.equal(f.settle(skyRecords()[i]),0)
 }
 const f=new Soaring(0,true,true),p=new Driver(runways[0])
 f.start(p);f.switchMode();assert.ok(!f.pilot)
 f.takeoff(p)
 for(let j=0;j<90*70&&!f.finished;j++)f.update(w,p,{...neutral(),gas:1},dt)
 assert.ok(f.finished)
 assert.equal(f.settle(skyRecords()[0]),0)
})
test('Normal play, abort, deck restoration, switching the instructor, landing, persistence and repeat protection',()=>{
 const g=new Game(w)
 for(const id of [1,2,0]){
  assert.ok(g.launchWing(id,false))
  assert.ok(g.inRun&&!g.canWave)
  assert.equal(g.goIsland(2),false)
  g.use();assert.equal(g.soar?.pilot,false)
  g.reset()
  assert.equal(g.soar?.time,0)
  assert.equal(g.soar?.pilot,false)
  g.toggleVehicle()
  assert.equal(g.p.deck,[null,'crescent','beacon'][id])
  assert.equal(g.launchSite,id)
  assert.ok(!g.inRun)
  g.use()
  assert.equal(g.soar?.id,id)
 }
 const v=g.profile.money
 g.update({...neutral(),gas:1},dt)
 for(let i=0;i<90*45&&!g.pausedFor;i++){
  if(i===1407||i===1435)g.use()
  g.update(neutral(),dt)
 }
 const a=g.soar!
 assert.ok(a.win&&a.assisted)
 assert.equal(g.pausedFor,'island')
 assert.equal(g.profile.money-v,a.pay)
 assert.equal(a.pay,275)
 assert.equal(a.settle(g.profile.skies[0]),0)
 const profile=readProfile(JSON.stringify(g.profile))
 assert.equal(profile.skies[0].score,a.score)
 assert.equal(profile.skies[0].solo,0)
 assert.equal(profile.skies[0].time,a.time)
 assert.ok(g.landWing(true))
 assert.ok(!g.soar&&!g.pausedFor&&!g.inRun&&!g.p.air)
 assert.ok(dist(g.p,finals[0])<finals[0].r)
 g.online=true
 assert.equal(g.launchWing(0),false)
})
test('Invalid flight records and legacy saves keep bounded per-course records',()=>{
 assert.deepEqual(skyRecords(undefined),skyRecords([null,{},false]))
 const saved=skyRecords([{time:NaN,soloTime:-929,score:998.9,solo:'22'},null,[],{}])
 assert.equal(saved.length,3)
 assert.deepEqual(saved[0],{time:0,soloTime:0,score:100,solo:0})
 assert.deepEqual(readProfile('{"version":1,"chapter":0,"unlocked":[0]}').skies,skyRecords())
 assert.deepEqual([1,68,69,84,95].map(grade),['入门','入门','铜翼','银翼','金翼'])
})
