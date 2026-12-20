import {test} from 'node:test'
import assert from 'node:assert/strict'
import {World} from '../src/world'
import {Game} from '../src/game'
import {at,along,heading,dist,offset,P} from '../src/math'
import {neutral} from '../src/vehicles'
import {pilotControls,Overtake} from '../src/pilot'
import {chaseID,serviceBox,loaners} from '../src/chase'
import {readProfile} from '../src/save'
const w=new World()
test('Deep links select only known jobs, old and malformed personal records import safely',()=>{
 assert.equal(chaseID('#chase'),0)
 assert.deepEqual([0,1,2,3].map(i=>chaseID('#chase='+i)),[0,1,2,3])
 for(const s of ['#chase=/','chase=1','#chase=-1','#chase=27','#chase=3demo'])assert.equal(chaseID(s),-1)
 const legacy={version:1,chapter:0,unlocked:[0]}
 assert.deepEqual(readProfile(JSON.stringify(legacy)).chaseBest,[0,0,0,0,0])
 assert.deepEqual(readProfile(JSON.stringify({...legacy,chaseBest:[-7,'13.6',34.8691,1e7,8]})).chaseBest,[0,0,34.8691,0,8])
})
test('A tracked key blocks F and early escapes, restart and cancellation return all loaners',()=>{
 const g=new Game(w),owned=g.p.model
 for(let i=0;i<3;i++){
  g.startJob('heat',1);g.toggleVehicle();g.use()
  assert.equal(g.p.mode,'foot')
  assert.equal(g.chase?.collected,false)
  g.escapeTime=19;g.update(neutral(),1/90)
  assert.equal(g.escapeTime,0)
  assert.equal(g.pausedFor,null)
  assert.equal(g.parked.filter(a=>loaners.some(q=>dist(a,q)<.1)).length,2)
  g.reset()
  g.stopJob()
  assert.equal(g.p.model,owned)
  assert.equal(g.heat,0)
  assert.ok(!g.parked.some(a=>loaners.some(q=>dist(a,q)<.1)))
 }
})
test('A wrong lane or a slow crossing loses the bonus, the next gate is still reachable',()=>{
 const g=new Game(w)
 g.startJob('heat',2)
 const c=g.chase!,p=g.p
 const [a,b]=c.gates
 p.move({...a,...offset(a,a.yaw,0,-a.side*3.87)});p.vx=49
 assert.equal(c.cross(p),'lane')
 assert.equal(c.cross(p),undefined)
 p.move({...b,...offset(b,b.yaw,0,b.side*3.87)});p.vx=19
 assert.equal(c.cross(p),'slow')
 assert.equal(c.pass,2)
 assert.equal(c.clean,0)
})
test('Standing still and hiding do not count as a diversion. Broadcast has a cooldown.',()=>{
 const g=new Game(w)
 g.startJob('heat',3);const c=g.chase!,p=g.p
 c.distract(p,true,5)
 assert.equal(c.engaged,0)
 p.vx=11;c.distract(p,false,10)
 assert.equal(c.engaged,0)
 g.use();assert.equal(c.signal,3.75)
 const x=g.patrol.report!.x;p.x+=10;g.use()
 assert.equal(g.patrol.report!.x,x)
 c.distract(p,true,4)
 assert.equal(c.signal,0)
 g.use()
 assert.equal(g.patrol.report!.x,p.x)
})

for(const [id,route] of [[0,0],[1,0],[1,1],[2,0],[3,0]])test('Complete pursuit '+id+' / route '+route+' at 90 Hz through play inputs',()=>{
 const g=new Game(w),p=g.p
 g.startJob('heat',id)
 const job=g.job!,c=job.chase!
 const pass=new Overtake()
 let n=0,v=neutral(),marker=0
 const targets=[id===1?route?at(-705,465):at(200,-635):id===2?at(-350,-110):at(825,-110),id===1&&route?at(-175,465):at(825,-820),at(0,-820),at(-900,-290),at(-900,465),at(0,465)]
 for(;n<90*160&&!g.pausedFor&&g.job;n++){
  if(n%3===0){
   v=neutral()
   if(c.onFoot){
    if(!c.collected&&dist(p,serviceBox)<3.89)g.use()
    else if(c.collected&&c.selected!==route)g.use()
    else if(c.collected&&c.nearCar(p)>=0)g.toggleVehicle()
    if(c.onFoot){
     const route=g.gps
     const q=along(route,1.4);v.view=heading(p,q);v.gas=1;v.boost=true
    }
   }else{
    if(dist(p,targets[marker])<37)marker=(marker+1)%targets.length
    const dest=targets[marker],r=w.road.route(p.pose(),dest)
    const free=c.away
    if(id===2&&!free){
     const gates=[...c.gates.slice(c.pass),at(-350,-816)]
     r.length=0
     let from:P=p.pose()
     for(const target of gates){
      const seg=w.road.route(from,target)
      r.push(...(r.length?seg.slice(1):seg));from=target
     }
    }
    if(id===3&&!free&&!g.patrol.spotted&&g.patrol.hidden>1.87&&!c.signal)g.use()
    const lane=c.track===2&&!free?c.gates[c.pass].side*4.3:pass.choose(g,r)
    v=pilotControls(p,r,free?56:id===2?42:26,lane)
    v.boost=free&&p.speed>9&&Math.abs(v.steer)<.29
    if(free&&g.patrol.spotted&&g.patrol.cooldown<=0&&p.kmh>20&&job.elapsed>4)g.pulse()

   }
  }
  g.update(v,1/90);g.events.length=0
 }
 assert.equal(g.pausedFor,'result')
 assert.equal(g.result.win,true,g.result.copy)
 if(id===1)assert.equal(c.car,route)
 if(id===2)assert.equal(c.clean,4)
 if(id===3)assert.ok(c.engaged>=18)
 assert.ok(g.result.pay>=c.file.pay)
 const best=g.profile.chaseBest
 assert.ok(best[c.record]>7)
 assert.equal(best.filter(Boolean).length,1)
 assert.deepEqual(readProfile(JSON.stringify(g.profile)).chaseBest,best)
 const before=best[c.record]
 c.receipt(before+10,best,3)
 assert.equal(best[c.record],before)
 assert.equal(g.heat,0)
 assert.equal(g.patrol.units.length,0)
 assert.equal(g.patrol.air,undefined)
 assert.equal(g.profile.escapes,1)
})
