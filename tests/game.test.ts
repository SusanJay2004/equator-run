import {test} from 'node:test'
import assert from 'node:assert/strict'
import {World,docks,helipads,garages,stations,water,spawn,roadPose} from '../src/world'
import {Game} from '../src/game'
import {cleanProfile,readProfile} from '../src/save'
import {chapters,courses,finales,tapes} from '../src/content'
import {neutral,Mode} from '../src/vehicles'
import {at,dist,P} from '../src/math'
const w=new World()
const frame=(g:Game,n=1)=>{while(n-->0)g.update(neutral(),1/90)}
function to(g:Game,q:P,mode:Mode='car',y=w.ground(q)){
 g.p.mode=mode;g.p.move({...q,y,yaw:0})
}
test('The 3D land, sea and air checkpoints match the generated world',()=>{
 for(const c of chapters)for(const a of c.stages){
  if(a.mode==='boat'){assert.ok(water(a.x,a.z));continue}
  if(a.mode==='heli'){assert.ok(!w.inside(a,1,a.altitude!));continue}
  assert.ok(w.canStand(a,1.08),c.name+' '+a.text)
 }
 for(const q of tapes)assert.equal(w.canStand(q),!q.sea)
 for(const c of courses(w))for(const q of c.points)assert.ok(w.canStand(q))
})
for(const ending of [0,1])test('Campaign checkpoints, transfers, choice and reload — ending '+ending,()=>{
 const g=new Game(w)
 for(let i=0;i<chapters.length;i++){
  const c=chapters[i]
  for(let j=0;j<c.stages.length;j++){
   const s=c.stages[j]
   assert.equal(g.stage,s,i+' / '+j+' '+g.stage?.text)
   assert.ok(!g.pausedFor)
   if(s.trigger==='escape'){
    assert.ok(g.heat)
    g.escapeTime=g.escapeGoal+.01;g.sight=0;g.traffic.police.length=0
    frame(g);continue
   }
   if(s.trigger==='launch'){to(g,docks[3].land);g.use();assert.equal(g.p.mode,'boat');continue}
   if(s.trigger==='dock'){to(g,docks[2].sea,'boat',-1.65);g.use();assert.equal(g.p.mode,'foot');continue}
   if(s.trigger==='lift'){to(g,helipads[0]);g.use();assert.equal(g.p.mode,'heli');continue}
   if(s.trigger==='land'){to(g,helipads[2],'heli',8);g.toggleVehicle();assert.equal(g.p.mode,'car');continue}
   to(g,s,s.mode||'car',s.altitude||w.ground(s))
   frame(g)
   if(s.trigger==='choice'){
    assert.equal(g.pausedFor,'choice');g.chooseEnding(ending)
   }
  }
 }
 assert.equal(g.pausedFor,'end')
 const p=readProfile(JSON.stringify(g.profile))
 assert.equal(p.ending,ending);assert.equal(p.chapter,8)
 assert.ok(p.money>=1600+chapters.reduce((n,a)=>n+a.pay,0)+finales[ending].reward)
 assert.equal(new Game(w,p).stage,undefined)
})
test('All stage saves can reload, including timed, sea, flight, and escape segments',()=>{
 for(let i=0;i<chapters.length;i++)for(let j=0;j<chapters[i].stages.length;j++){
  const a=cleanProfile();a.chapter=i;a.stage=j
  const g=new Game(w,readProfile(JSON.stringify(a)))
  assert.equal(g.chapter,chapters[i])
  if(g.stage?.mode==='boat')assert.equal(g.p.mode,'boat')
  if(g.stage?.mode==='heli')assert.equal(g.p.mode,'heli')
  if(g.stage?.seconds)assert.ok(g.stageTimer>0)
  if(g.stage?.trigger==='escape')assert.ok(g.heat>0)
  frame(g);assert.ok(!g.p.drowned)
 }
})
test('A timed mission fails and restarts from its own clock',()=>{
 const a=cleanProfile();a.chapter=2;a.stage=2
 const g=new Game(w,a);g.stageTimer=.002;frame(g)
 assert.equal(g.pausedFor,'retry')
 g.setStory(true,true);assert.equal(g.pausedFor,null);assert.equal(a.stage,1);assert.equal(g.stageTimer,72)
})
test('Exit, walk, get in and reset at a dock and on the bridge',()=>{
 const g=new Game(w)
 g.toggleVehicle();assert.equal(g.p.mode,'foot');g.toggleVehicle();assert.equal(g.p.mode,'car')
 to(g,docks[0].land);g.use();assert.equal(g.p.mode,'boat')
 g.use();assert.equal(g.p.mode,'foot');g.reset();assert.equal(g.p.mode,'car')
 g.p.move({x:300,z:40,y:0,yaw:1});frame(g);assert.ok(!water(g.p.x,g.p.z)||w.canStand(g.p))
})
test('Shop transaction prevents overdrafts and remembers tuning',()=>{
 const g=new Game(w)
 assert.equal(g.service(3,4,3),false);assert.equal(g.profile.money,1600)
 assert.equal(g.service(0,3,1),true);assert.equal(g.profile.money,950)
 assert.equal(g.service(0,3,0),false);assert.equal(g.service(4,233,1),false)
 const h=new Game(w,readProfile(JSON.stringify(g.profile)))
 assert.equal(h.p.color,3);assert.equal(h.p.power,1)
})
test('All race gates register, store a replay and a best time',()=>{
 const g=new Game(w)
 for(let i=0;i<3;i++){
  g.startJob('race',i);frame(g,280)
  for(const q of g.courses[i].points){to(g,q);frame(g,12)}
  assert.equal(g.pausedFor,'result');assert.equal(g.result.win,true)
  assert.ok(g.profile.records[i]>0&&g.profile.ghosts[i].length>2)
  g.startJob('race',i);frame(g,279);assert.ok(g.ghost)
  g.stopJob()
 }
})
test('Taxi requires a full stop, delivery and drift have separate payouts',()=>{
 const g=new Game(w);g.startJob('taxi')
 to(g,g.job!.points[0]);frame(g,30);assert.equal(g.job!.index,0);frame(g,35)
 to(g,g.job!.points[1]);frame(g,65)
 assert.equal(g.profile.taxi,1);assert.ok(g.result.pay>0)
 g.startJob('courier')
 for(const q of g.job!.points){to(g,q);frame(g)}
 assert.equal(g.profile.orders,1)
 g.startJob('drift');g.job!.score=1602;g.job!.elapsed=90;frame(g)
 assert.equal(g.profile.drift,1602);assert.ok(g.result.win)
})
test('Malformed import cannot introduce an invalid car, trap or ghost frame',()=>{
 assert.throws(()=>readProfile('{}'))
 const p=readProfile(JSON.stringify({...cleanProfile(),unlocked:[6,8,10],model:10,ghosts:[[['bad']]],traps:[-8]}))
 assert.equal(p.model,0);assert.deepEqual(p.unlocked,[0]);assert.deepEqual(p.ghosts[0],[]);assert.equal(p.traps[0],0)
})
