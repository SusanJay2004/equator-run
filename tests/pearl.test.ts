import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readBill,acts,procession,PearlShow,archField,rating} from '../src/pearlShow'
import {SilkFlight,parade,rest} from '../src/silkFlight'
import {Game} from '../src/game'
import {World} from '../src/world'
import {dist} from '../src/math'
import {lineAt,stageEast} from '../src/townPlan'
import {eastVisits,katongEntry} from '../src/eastTravel'
import {Driver,neutral} from '../src/vehicles'
import {eastShelter} from '../src/eastLots'
import {pearlKey} from '../src/pearlHUD'

test('The hoops keep their measured lengths, respect the proscenium and turn without whipping the tail',()=>{
 for(const hz of [18,30,60,90,120])for(const p of [0,1]){
  const a=new SilkFlight()
  for(let i=0;i<10*hz;i++){
   const prev={...a.points[a.points.length-1]},t=i/hz
   const head=p?parade(t):{x:6.111*Math.sin(t*1.787),y:2.267*Math.sin(t*3.87)}
   a.advance(1/hz,t,head)
   for(let j=1;j<a.points.length;j++){
    const v=a.points[j],w=a.points[j-1]
    const gap=Math.hypot(v.x-w.x,v.y-w.y,v.z-w.z)
    assert.ok(Math.abs(gap-rest(j))<1e-6)
    assert.ok(Math.abs(v.y)<2.85&&Math.abs(v.x)<7.24&&Math.abs(v.z)<1.77)
    if(j>1&&i>hz){
     const u=a.points[j-2]
     const dot=(v.x-w.x)*(w.x-u.x)+(v.y-w.y)*(w.y-u.y)+(v.z-w.z)*(w.z-u.z)
     assert.ok(dot>0)
    }
    if(j===a.points.length-1&&i>hz)assert.ok(Math.hypot(v.x-prev.x,v.y-prev.y,v.z-prev.z)*hz<20)
   }
  }
 }
})
test('Both opera lenses contain all three pearl trails, from narrow phones to panoramic monitors',()=>{
 for(const [id,a] of acts.entries()){
  const qs=procession(id)
  assert.equal(qs.length,[24,52,84][id])
  for(const [i,q] of qs.entries()){
   assert.equal(q.i,i)
   if(i>0){
    const p=qs[i-1]
    assert.ok(q.t-p.t>.452)
    assert.ok(Math.hypot(q.x-p.x,q.y-p.y)/(q.t-p.t)<9.42)
   }
   assert.ok(q.t<a.bars*240/a.bpm)
   for(const v of [0,1])for(const r of [320/640,390/844,4/3,16/9,21/9,32/9]){
    const h=archField(r,v)
    assert.ok(Math.abs(q.x)+a.reach<h*r&&Math.abs(q.y)+a.reach<h)
   }
  }
 }
})

function play(track:number,hz:number,policy:'gesture'|'stick'|'delay'|'wait'|'wrong'|'quiet'){
 const q=new PearlShow(track),log=readBill()
 pearlKey(q,'Enter')
 for(let n=0;n<hz*65&&q.mode!=='done';n++){
  const p=q.pending
  let x=0,y=0
  if(p&&policy!=='wait'){
   if(policy==='stick'){
    const u=p.x-q.head.x,v=p.y-q.head.y
    x=Math.abs(u)<.096?0:Math.sign(u)
    y=Math.abs(v)<.096?0:Math.sign(v)
   }else q.gesture(p.x,p.y)
   if(policy!=='quiet'&&q.clock>=p.t+(policy==='delay'?.141:0)){
    const k=(p.voice==='drum')!==(policy==='wrong')?'KeyJ':'KeyK'
    pearlKey(q,k);pearlKey(q,k)
   }
  }
  q.tick(1/hz,x,y)
 }
 const a=q.review(log)!
 assert.ok(a)
 assert.equal(a.points,q.points)
 assert.equal(a.perfect+a.right+a.catch+a.lost,q.pearls.length)
 assert.equal(log.count[q.id],1)
 assert.equal(log.chain,a.chain)
 assert.equal(q.review(log),undefined)
 assert.ok(!q.pearls.some(p=>p.type==='waiting'))
 return a
}
test('All six scorecards support keyboard and pointer play. Drum hits count once at different refresh rates',()=>{
 for(const mode of [0,1,2,3,4,5])for(const hz of [30,60,90,120]){
  for(const control of ['stick','gesture'] as const){
   const r=play(mode,hz,control)
   assert.equal(r.points,r.max)
   assert.equal(r.stars,3);assert.equal(r.duet,mode>2)
   assert.equal(r.log.length,r.perfect)
   assert.ok(r.medal&&r.record)
  }
  const r=play(mode,hz,'delay')
  assert.equal(r.stars,2)
  assert.equal(r.log.length,r.right)
  assert.ok(r.timing>=140)
 }
})
test('Solo movement can catch a pearl. A duet needs the correct instrument, with no prize for idling',()=>{
 for(let id=0;id<3;id++){
  const single=play(id,90,'quiet')
  assert.equal(single.catch,single.log.length);assert.equal(single.stars,1)
  for(const policy of ['wait','wrong','quiet'] as const){
   const r=play(id+3,90,policy)
   assert.equal(r.reward,0);assert.equal(r.lost,r.log.length)
  }
  assert.equal(play(id,90,'wait').reward,0)
 }
})
test('Free rehearsal loops without a ledger entry. Venue actions can exit the automatic parade',()=>{
 const a=new PearlShow(6)
 pearlKey(a,'Space');pearlKey(a,'KeyQ');assert.ok(a.guide)
 for(let i=0;i<6600;i++)a.tick(1/90)
 assert.ok(a.sequence>=3&&a.clock>0)
 a.tick(1/90,.4,0)
 assert.equal(a.guide,false)
 assert.equal(a.review(readBill()),undefined)
 assert.ok(!pearlKey(a,'KeyN'))
 for(let i=0;i<3;i++)pearlKey(a,'KeyV')
 assert.equal(a.camera,0);assert.ok(!a.pending)
 a.hit('metal');assert.ok(a.history.length>0)
 const b=readBill({best:[101,50,-3,20],stars:[3,3,3],count:[5,3.8,NaN],chain:1200})
 assert.deepEqual(b,{best:[100,50,0],stars:[3,1,0],count:[5,3,0],chain:128})
 assert.deepEqual([0,44,45,71,72,90,91,100].map(rating),[0,0,1,1,2,2,3,3])
})

const world=new World()
test('The plaza, centre aisle and the two wings admit a visitor. The wings give shelter',()=>{
 for(const [x,z,tx,tz,roof] of [[0,-29,0,-12,0],[0,-23,22,-23,0],[-17.356,-22,-17.356,11.61,1],[17.356,-22,17.356,11.61,1],[14.7,-15,14.7,-7.1,1],[-9.127,-26.6,-9.127,-12,0]]){
  const a=lineAt(stageEast,x,z),b=lineAt(stageEast,tx,tz)
  const yaw=Math.atan2(b.x-a.x,a.z-b.z)
  const p=new Driver({...a,y:.146,yaw}),k=neutral()
  k.gas=1;k.view=yaw;p.mode='foot'
  for(let i=0;i<90*12&&dist(b,p)>.1;i++)p.update(world,k,.16,1/90)
  assert.ok(dist(p,b)<.11)
  assert.equal(eastShelter(p),!!roof)
  assert.ok(!world.inside(p,.288))
 }
})
test('Opening the playbill, restarting a duet and playing to the final bow pays once and returns to the aisle',()=>{
 const g=new Game(world),k=neutral()
 assert.ok(g.visitEast(katongEntry('#pearl'),true))
 assert.equal(g.easternDoor?.key,'pearl')
 g.use();assert.equal(g.east.page,'pearl')
 g.startJob('puppet',4);const first=g.pearl!
 g.startJob('puppet',1,true)
 for(const i of [7,-1,.4,NaN])g.startJob('puppet',i)
 g.online=true;g.startJob('puppet',0);g.online=false
 assert.equal(g.pearl,first)
 g.reset();assert.notEqual(g.pearl,first)
 const a=g.pearl!,before=g.profile.money
 assert.equal(a.track,4)
 a.start()
 for(let i=0;i<9000&&g.pearl;i++){
  const q=a.pending
  if(q){a.gesture(q.x,q.y);if(q.t<=a.clock)a.hit(q.voice)}
  g.update(k,1/90)
 }
 const score=g.east.review!
 assert.ok(!g.pearl)
 assert.equal(g.east.page,'curtain')
 assert.equal(score.stars,3)
 assert.equal(g.profile.money,before+score.reward)
 assert.deepEqual(g.profile.bill.best,[0,100,0])
 assert.equal(g.pausedFor,'east');assert.equal(g.autoSave,true)
 assert.ok(dist(g.p,eastVisits[5])<.05)
 g.startJob('puppet',6)
 g.stopJob();assert.ok(dist(g.p,eastVisits[5])<.05)
 assert.equal(g.profile.money,before+score.reward)
})
