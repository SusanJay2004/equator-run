import {test} from 'node:test'
import assert from 'node:assert/strict'
import {Game} from '../src/game'
import {World} from '../src/world'
import {fares,cabPosition} from '../src/fares'
import {neutral} from '../src/vehicles'
import {pilotControls,Overtake} from '../src/pilot'
import {dist,abs,wrap,min,max,offset} from '../src/math'
import {readProfile} from '../src/save'
import {onLine,atPlatform} from '../src/line'
import {challenges} from '../src/content'

const w=new World()
function drive(g:Game,path:0|1){
 const p=g.p,w=g.w,o=new Overtake()
 let k=neutral(),interactions=0
 for(let i=0;i<90*185&&g.cab;i++){
  const a=g.cab
  if(a.choosing)g.chooseFare(path)
  if(i%4===0){
   k=neutral()
   if(!a.locked){
    const q=a.target,d=dist(p,q)
    if(d<5.01&&p.kmh<=13){
     g.use()
     if(a.locked)interactions++
    }else{
     const route=d<41&&abs(wrap(p.yaw-q.yaw))<1.06?[p.pose(),q]:w.road.route(p.pose(),q)
     const lane=route.length===2?0:d<63?-6.3:o.choose(g,route)
     const limit=min(27,Math.sqrt(max(2,19*(d-4))))
     k=pilotControls(p,route,limit,lane)
    }
   }
  }
  g.update(k,1/90)
  g.events.length=0
 }
 return interactions
}
test('A single shift in live traffic, all 12 branches from the hail to the kerb, without a reset',()=>{
 const g=new Game(w)
 for(let id=0;id<fares.length;id++)for(const path of [0,1] as const){
  g.startJob('cab',id)
  const a=g.cab!
  assert.equal(g.p.model,5)
  assert.equal(drive(g,path),2+path,'Stops on ride '+id+' '+path+' '+a.instruction)
  assert.equal(g.pausedFor,'result')
  const r=g.result.receipt!
  assert.equal(r.n,id)
  assert.equal(r.path,path)
  assert.ok(r.first)
  assert.ok(r.rating>=10&&r.rating<=50)
  assert.ok(r.tip>0&&r.base>300)
  assert.equal(g.result.pay,r.base+r.tip+280)
  assert.equal(g.result.copy,fares[id].endings[path])
  assert.equal(g.p.model,g.profile.model)
  assert.equal(g.profile.cabs[id*2+path],r.rating)
  assert.ok(dist(g.p,fares[id].finish)<.01)
 }
 assert.equal(g.profile.taxi,12)
 for(const item of challenges.slice(26,28))assert.ok(g.profile.awards.includes(challenges.indexOf(item)))
 assert.deepEqual(readProfile(JSON.stringify(g.profile)).cabs,g.profile.cabs)
})
test('18 stops are clear of buildings, parked cars and bus stops with room at the left door',()=>{
 const g=new Game(w)
 for(const a of fares)for(const q of [a.pick,a.extra,a.finish]){
  assert.equal(atPlatform(q.ped,1),false)
  assert.equal(onLine(q),false)
  for(let f=-6;f<=6;f+=.5)for(let side=-5;side<=.8;side+=.25)assert.ok(w.canStand(offset(q,q.yaw,f,side),.45))
  assert.ok(!g.parked.some(v=>dist(v,q)<12))
  assert.ok(w.canStand(cabPosition(q),1.6))
 }
})
test('The meter pauses during boarding and dialogue. A choice commits once. Cancel restores the personal car.',()=>{
 const g=new Game(w),p=g.p
 const a=fares[1]
 g.setStory(false);p.move(a.pick)
 assert.ok(g.interact.includes(a.name))
 g.use()
 const c=g.cab!
 const advance=(n:number)=>{
  for(let i=0;i<n*90;i++)g.update({...neutral(),gas:1},1/90)
 }
 g.use();assert.equal(c.phase,'hail')
 p.move(a.pick);p.vx=-7;g.use();assert.equal(c.phase,'hail')
 p.vx=0;g.use();advance(2)
 assert.ok(c.door>0)
 advance(9)
 assert.ok(c.choosing&&c.door===0)
 assert.equal(c.seconds,0);assert.equal(dist(p,a.pick),0)
 g.chooseFare(1);g.chooseFare(0)
 assert.equal(c.path,1)
 advance(2);assert.ok(c.seconds>1.9)
 g.stopJob()
 assert.equal(g.p.model,g.profile.model);assert.ok(!g.cab)
 assert.ok(!g.profile.cabs.some(Boolean))
})
test('Old or corrupted ratings load into the same 12 fixed positions',()=>{
 const a={version:1,chapter:0,unlocked:[0]}
 assert.deepEqual(readProfile(JSON.stringify(a)).cabs,Array(12).fill(0))
 assert.deepEqual(readProfile(JSON.stringify({...a,cabs:[-1,0,1,'46',23.4,10,50,99,null,{},32,39,50]})).cabs,[0,0,0,0,0,10,50,0,0,0,32,39])
})
