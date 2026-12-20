import {test} from 'node:test'
import assert from 'node:assert/strict'
import {World} from '../src/world'
import {Game} from '../src/game'
import {dist,heading,offset,lerp,P} from '../src/math'
import {stairs,cables,ridges as x,roofCards,roofId,rooftopRoutes,roofSpawn,surface,fixtures,boards,wire} from '../src/roofs'
import {actionRange,Rooftops} from '../src/rooftopRun'
import {neutral,Driver} from '../src/vehicles'
import {cleanProfile,readProfile} from '../src/save'
import {gelamGate,lots,lotBounds} from '../src/gelam'
import {roofZone,roofPath} from '../src/roofGuide'
const world=new World(),step=1/90

test('Travel directions from all shop lots and ladders have no unmarked gaps or impassable steps',t=>{
 const ends=[...roofCards,...stairs.map(q=>q.landing)]
 const starts=[...ends,...lots.map(lotBounds)]
 let legs=0
 for(const start of starts)for(const end of ends){
  if(dist(start,end)<1.83)continue
  let p:P=start
  const path=roofPath(start,end)
  if(roofZone(p)!==roofZone(end))assert.ok(path.length>1||path[0].way!=='屋脊')
  for(const q of path){
   if(q.way!=='跳板'&&q.way!=='滑索'){
    const count=Math.max(1,Math.ceil(dist(p,q)*8))
    let base=0
    for(let i=0;i<=count;i++){
     const x=lerp(p.x,q.x,i/count),z=lerp(p.z,q.z,i/count),h=surface(x,z)
     if(h<0||base&&h-base>.786)assert.fail(JSON.stringify({start,end,x,z,h,base}))
     base=h
    }
   }
   p=q;legs++
  }
  assert.ok(dist(p,end)<.1)
 }
 t.diagnostic(legs+' mapped segments')
})
test('Free-roam map changes target, clears an acquired target and returns home when all eight are found',()=>{
 const r=new Rooftops(0,[]),start=stairs[0].landing
 r.guide(start);assert.equal(r.destination,0)
 r.select(7);r.guide(start);assert.equal(r.destination,7)
 assert.ok(r.route.some(q=>q.way==='滑索')&&r.route.some(q=>q.way==='跳板'))
 r.cards.push(7);r.clock++;r.guide(start)
 assert.equal(r.pin,-1)
 r.cards.push(0,1,2,3,4,5,6);r.clock++;r.guide(start)
 assert.equal(r.destination,-1)
 assert.equal(dist(start,r.route.at(-1)!),0)
})

test('Street ladders, zip rigging and service bridges match the running surface',()=>{
 for(const q of stairs){
  assert.ok(world.canStand(q,.353))
  assert.ok(world.inside(offset(q,0,.47),.12))
 }
 for(const {a,b} of cables){
  for(const q of [a,b])assert.equal(surface(q.x,q.z),q.y)
  for(let i=0;i<11;i++){
   const q=wire(a,b,i/10)
   assert.ok(world.inside(q,.25,q.y-.7))
   assert.ok(q.y-surface(q.x,q.z)>2.73)
  }
 }
 for(const b of boards){
  assert.ok(surface(b.x,b.z)>=b.y-.001)
  assert.ok(surface(b.x1,b.z1)>=b.y1-.001)
 }
 for(const q of [...roofCards,...rooftopRoutes.flatMap(r=>r.gates)]){
  assert.ok(q.y>9&&q.y===surface(q.x,q.z))
 }
 assert.equal(roofId('#roofs=0'),0)
 assert.equal(roofId('#roofs=3'),3)
 for(const h of ['#roofs=4','#roofs=13','#roofs=-1','#roofs=2x','#roofs=2&code=x','#roofs=2.0'])assert.equal(roofId(h),-1)
})

test('All three rooftop routes can earn gold with actual game inputs, checkpoints, rewards and a saved best',t=>{
 const g=new Game(world)
 for(const track of [1,2,3]){
  const p=g.p,k=neutral(),cash=g.profile.money
  g.startJob('roofs',track)
  const r=g.roofs!
  for(let i=0;i<90;i++)g.update(k,step)
  assert.equal(r.elapsed,0)
  k.gas=1;k.boost=true
  for(let i=0;i<3600&&!r.done;i++){
   k.view=r.facing(p)
   const h=r.alert(p,k.view)
   k.jump=false
   if(i%3===0&&!r.line&&!r.mantle&&!p.air&&h){
    k.jump=(h.kind==='gap'&&h.d<=2.916||h.kind==='fan'&&h.d<=3.28)&&r.clock-r.jumpTime>.7
    if(h.kind==='bar'&&h.d<2.63&&!r.slide)r.crouch()
    if(h.kind==='wire'&&h.d<3.1)g.use()
   }
   g.update(k,step)
  }
  assert.equal(r.falls,0)
  assert.equal(r.done,true)
  assert.equal(r.gate,r.path.gates.length)
  assert.ok(r.grabbed&&r.jumped&&r.rolled)
  assert.equal(g.roofs,undefined)
  assert.equal(g.pausedFor,'result')
  assert.equal(g.result.win,true)
  assert.match(g.result.copy,/金牌/)
  assert.equal(g.profile.roofBest[track-1],r.elapsed)
  assert.equal(g.profile.money-cash,r.path.pay+780)
  assert.equal(dist(p,gelamGate),0)
  t.diagnostic(g.result.copy)
 }
 assert.deepEqual(readProfile(JSON.stringify(g.profile)).roofBest,g.profile.roofBest)
})

test('Delayed button taps and missed frames still clear a double jump, the angled fan, and both wires',()=>{
 for(const track of [1,2,3])for(const boost of [true,false])for(const frames of [1,4,7])for(const delay of [6,14,21]){
  const p=new Driver(roofSpawn(track)),r=new Rooftops(track,[]),k=neutral()
  p.mode='foot';k.gas=1;k.boost=boost
  let due=-1,key='',prior={x:0,z:0}
  for(let i=0;i<3750&&!r.done;i++){
   k.view=r.facing(p)
   if(i%frames===0&&!r.line&&!r.mantle&&!p.air&&!r.slide&&due<0){
    const h=r.alert(p,k.view)
    if(h&&actionRange[h.kind]&&h.d<=actionRange[h.kind]&&dist(prior,h.at)>1){
     key=h.kind;prior=h.at;due=i+delay
    }
   }
   if(i===due){
    if(key==='wire')r.request()
    else if(key==='bar')r.crouch()
    else k.jump=true
    due=-1
   }
   const event=r.update(p,k,step,true)
   k.jump=false
   assert.notEqual(event,'fall')
   assert.notEqual(event,'bump')
  }
  assert.ok(r.done&&r.gate===r.path.gates.length,JSON.stringify({track,boost,frames,delay,gate:r.gate}))
 }
})

test('Falls, late jumps, timeouts and an aborted challenge restore control at safe locations',()=>{
 const g=new Game(world),p=g.p,k=neutral()
 g.startJob('roofs',1)
 const r=g.roofs!,cash=g.profile.money
 k.gas=1
 for(let i=0;i<251;i++)g.update(k,step)
 assert.ok(r.hitTime>0)
 assert.ok(p.speed<.01)
 k.jump=true
 for(let i=0;i<119;i++){g.update(k,step);k.jump=false}
 assert.ok(p.z<fixtures[0].z-1.7)
 const gap=r.elapsed
 g.reset()
 assert.equal(r.falls,1)
 assert.ok(Math.abs(r.elapsed-gap-2.8)<1e-6)
 assert.ok(dist(p,r.checkpoint)<.01)
 k.steer=1;k.gas=0
 for(let i=0;i<775&&r.falls===1;i++)g.update(k,step)
 assert.equal(r.falls,2)
 assert.ok(dist(p,r.checkpoint)<.01)
 r.elapsed=r.path.limit-.001
 g.update(k,step)
 assert.equal(g.result.win,false)
 assert.equal(g.profile.money,cash)
 assert.equal(g.profile.roofBest[0],0)
 assert.equal(dist(gelamGate,p),0)
 g.startJob('roofs',3)
 g.stopJob()
 assert.equal(dist(gelamGate,p),0)
 assert.equal(p.mode,'foot')
})

test('Climb from every street and return with the interaction key',()=>{
 const g=new Game(world),k=neutral()
 g.profile.story=false
 for(const ladder of stairs){
  assert.ok(g.arrive(ladder));assert.match(g.interact,/爬上/)
  g.use()
  for(let i=0;i<270;i++)g.update(k,step)
  assert.ok(dist(g.p,ladder.landing)<.01)
  assert.ok(g.roofs?.free)
  g.use()
  g.update(k,step)
  assert.equal(g.job,null)
  assert.ok(dist(g.p,ladder)<.01)
  assert.ok(g.w.canStand(g.p,.37))
 }
})
test('Reach and collect eight distinct recordings starting at street level with movement, jumps and zip lines',()=>{
 const g=new Game(world),p=g.p,k=neutral()
 g.profile.story=false
 const money=g.profile.money
 function tick(n=1){
  for(let i=0;i<n;i++){
   g.update(k,step);g.events=[]
   k.jump=false
  }
 }
 function climb(n:number){
  if(g.job)g.stopJob()
  assert.ok(g.arrive(stairs[n]));g.use()
  assert.ok(g.roofs?.fromGround)
  tick(261);assert.equal(g.roofs?.climbing,0)
 }
 function go(row:number,z:number,jump?:number){
  const target={x:x[row],z}
  const r=g.roofs!,start=r.falls
  let timeout=0,jumped=false
  k.gas=1;k.boost=true
  while(dist(p,target)>.79&&timeout++<1370){
   k.view=heading(p,target)
   const h=r.alert(p,k.view)
   k.lift=h?.kind==='bar'&&h.d<3?-1:0
   if(!p.air&&r.clock-r.jumpTime>.74&&(h?.kind==='fan'&&h.d<=3.22||h?.kind==='gap'&&h.d<=2.85||jump!==undefined&&!jumped&&dist(p,target)<jump)){
    k.jump=true;jumped=true
   }
   tick()
   if(r.falls>start)break
  }
  k.gas=k.lift=0;k.boost=false
  tick(55)


  assert.ok(dist(p,target)<1.891&&r.falls===start)
 }
 function zip(id:number){
  const r=g.roofs!
  const line=r.nearbyLine(p)
  assert.equal(line?.id,id)
  g.use();tick()
  assert.ok(r.line)
  for(let i=0;i<368&&r.line;i++)tick()
  assert.ok(dist(p,line!.to)<.03)
  tick(90)
 }
 climb(0);go(2,-313.21);go(2,-318.1);zip(3)
 go(4,-333.2);go(4,-370.01);zip(1);go(8,-436.81);go(10,-436.81);go(10,-440.19)
 climb(0);go(0,-370.48);zip(0);go(3,-370.64);go(1,-370.48,10.146);go(1,-332.01)
 climb(1);go(5,-315.32);go(7,-314.76);go(5,-315.32);go(5,-331.9);go(5,-370.01);zip(2);go(9,-440.15);go(9,-436.81);go(11,-436.81);go(11,-399.24)
 assert.equal(g.profile.roofCards.length,8)
 assert.equal(g.profile.money-money,3500)
 const saved=readProfile(JSON.stringify(g.profile))
 assert.deepEqual(saved.roofCards,[0,1,2,3,4,5,6,7])
 g.stopJob()
 climb(0);go(2,-313.21)
 assert.equal(g.profile.money-money,3500)
})
test('An old or edited save cannot inject a route, malformed times or extra recording IDs',()=>{
 const save=cleanProfile()
 const read=(a:object)=>readProfile(JSON.stringify({...save,...a}))
 assert.equal(read({roofCards:undefined}).roofCards.length,0)
 assert.deepEqual(read({roofCards:[2,8,7,-1,'4',2,null]}).roofCards,[2,7])
 assert.deepEqual(read({roofBest:[.01,0,165,31]}).roofBest,[0,0,0])
 assert.deepEqual(read({roofBest:['fast',16,42.934]}).roofBest,[0,16,42.934])
})
