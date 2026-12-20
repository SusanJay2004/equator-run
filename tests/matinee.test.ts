import {test} from 'node:test'
import assert from 'node:assert/strict'
import {packet,validState} from '../src/link'
import {Game} from '../src/game'
import {bintangModel,neutral} from '../src/vehicles'
import {readProfile} from '../src/save'
import {screenings} from '../src/townPlan'
import {scanNegative,movieFps,frameInterval} from '../src/filmClock'
import {Matinee,readFrame} from '../src/matinee'
import {studioTrack} from '../src/studioRoad'
import {completeTrilogy,cueSheet,restoreCard} from '../src/marquee'
import {eastPier} from '../src/katong'
import {abs,dist,offset} from '../src/math'
import {World,water} from '../src/world'

const idle={gas:0,steer:0,brake:false}
function perform(id:number,how='keys',gas=0,easy=true){
 const a=new Matinee(id,easy)
 const poses=[]
 for(let i=0;i<13400&&!a.end;i++){
  const q=a.current,d=q?q.lane-a.bias:0
  let brake=false,steer=0
  if(q&&a.clock>=0){
   if(how==='pointer')a.aim=q.lane
   if(how==='keys'||how==='wrong')steer=abs(d)>.071?Math.sign(d):0
   if(how!=='idle'){
    brake=a.cueTime<(q.hold?q.hold+.12:.046)
    if(how==='wrong'&&brake&&!q.hold)a.tap((q.slot+1)%3)
   }
  }
  a.tick({gas,steer,brake},1/90)
  if(i%5===0)poses.push(a.pose())
 }
 assert.equal(a.end,true)
 return {a,poses}
}
test('Offline sound and picture stay locked through every short cut and full screening',()=>{
 for(let id=0;id<3;id++){
  const {a}=perform(id,'pointer')
  assert.throws(()=>scanNegative(a))
  const print=a.develop(restoreCard())!
  for(const cut of ['trail','film'] as const){
   const f=new Matinee(id,true,cut,print)
   const clock=f.clock
   const plan=scanNegative(f)
   assert.equal(f.clock,clock)
   assert.equal(f.signals.length,0)
   assert.equal(plan.duration,plan.frames.length*frameInterval)
   assert.ok(plan.duration>(cut==='trail'?16:59)&&plan.duration<(cut==='trail'?25:70))
   let i=0,s=0
   while(!f.end){
    for(let k=0;k<3;k++){
     f.tick(idle,1/90)
     for(const effect of f.signals){
      const cue=plan.sounds[s++]
      assert.equal(cue.effect,effect)
      assert.ok(Math.abs(cue.at-i/movieFps)<1e-8)
     }
     f.signals.length=0
    }
    if(f.first||f.end)continue
    const frame=plan.frames[i++],p=f.pose()
    assert.equal(frame.clock,f.elapsed)
    assert.equal(frame.speed,p.speed)
    assert.equal(frame.steer,p.steering)
    assert.equal(frame.skid,p.skid)
    assert.ok([frame.clock,frame.speed,frame.steer,frame.skid].every(Number.isFinite))
   }
   assert.equal(i,plan.frames.length)
   assert.equal(s,plan.sounds.length)
   assert.ok(s>5)
  }
 }
})
test('All three productions have a unique sequence of recoverable stunts and a safe scorecard',()=>{
 const card=restoreCard({best:[9234,-22,'98'],prints:[null,Infinity,-1]})
 assert.deepEqual(card,{best:[100,0,0],prints:[0,0,0]})
 assert.deepEqual(restoreCard({best:'junk'}),restoreCard())
 assert.throws(()=>new Matinee(-1))
 assert.throws(()=>new Matinee(2,true,'film'))
 for(const id of [0,1,2]){
  const q=cueSheet(id)
  assert.equal(q.length,[14,15,24][id])
  for(let i=1;i<q.length;i++)assert.ok(q[i].t-q[i-1].t>2.145)
  assert.ok(q.every((p,i)=>abs(p.lane)<.8&&p.n===i&&p.t>q[0].t-1))
 }
})
test('Both bridges, the entire launch line and the narrow street clear each body at all lateral positions',()=>{
 const world=new World()
 for(const id of [0,1]){
  const r=studioTrack(id)
  for(let i=0;i<=1200;i++)for(let j=-10;j<=10;j++){
   const p=r.at(r.duration*i/1200,j*.1)
   for(const s of [-1.58,0,1.58]){
    const q=offset(p,p.yaw,s),e=world.road.nearest(q,true),sea=water(q.x,q.z)
    if(id===0)assert.ok(sea&&!eastPier(q,1.89)&&(e.d>=12||e.y>=4))
    else{
     assert.ok(!sea||e.d<=8.61&&abs(e.y-p.y)<=.25)
     assert.ok(!world.inside(q,1.072,p.y))
    }
   }
  }
 }
})
test('A stunt actor cannot score by ignoring the scene, mistiming lights or holding one control',()=>{
 for(const id of [0,1,2]){
  const {a}=perform(id,'idle')
  assert.equal(a.develop(restoreCard())!.award,0)
  const b=new Matinee(id)
  for(let j=0;j<8300;j++)b.tick({...idle,brake:true},1/90)
  assert.equal(b.earned,0)
 }
 const {a}=perform(2,'wrong')
 assert.equal(a.earned,0)
})
test('Keyboard and pointing can finish every cue at both speed limits including the last cut',()=>{
 for(const how of ['keys','pointer'])for(const gas of [-1,1]){
  const card=restoreCard()
  for(const id of [0,1,2]){
   const {a,poses}=perform(id,how,gas,false)
   assert.ok(poses.every(p=>Object.values(p).every(v=>typeof v==='boolean'||Number.isFinite(v))))
   if(id<2)assert.ok(poses.some(p=>p.air))
   if(id===1)assert.ok(poses.some(p=>p.skid>.72))
   const r=a.develop(card)!
   assert.equal(r.events.length,a.script.length)
   assert.ok(r.grade>=94,id+' '+how+' '+gas+' '+r.grade)
   assert.equal(r.stars,3)
   assert.ok(r.frames.length>1200)
   assert.equal(r.finale,id===2)
   assert.equal(a.develop(card),undefined)
  }
  assert.ok(completeTrilogy(card))
 }
})
test('Full films and highlight cuts seek to the recorded line, never settle twice or invent a bonus',()=>{
 const card=restoreCard()
 for(const id of [0,1,2]){
  const first=perform(id).a.develop(card)!
  const again=perform(id).a.develop(card)!
  assert.ok(again.award<first.award&&!again.finale)
  const state=JSON.stringify(card)
  for(const version of ['film','trail'] as const){
   const a=new Matinee(id,true,version,first)
   assert.equal(a.cut.length,version==='trail'?7:1)
   a.stepClip(1);a.tap()
   const at=a.elapsed
   a.tick(idle,.3);assert.equal(a.elapsed,at)
   a.tap();a.stepClip(-1)
   let prev=-1
   for(let j=0;j<9600&&!a.end;j++){
    a.tick(idle,1/90)
    assert.ok(a.elapsed>=prev)
    prev=a.elapsed
    if(j%41===0){
     const frame=readFrame(prev,first.frames)
     assert.ok(abs(frame.bias-a.bias)<.00001)
     if(id<2)assert.ok(dist(a.pose(),a.strip!.at(prev,frame.bias))<.001)
    }
   }
   assert.equal(a.end,true)
   assert.equal(a.develop(card),undefined)
   assert.equal(JSON.stringify(card),state)
  }
 }
})
test('Early and late takes never teleport a boat into mid-air or clip either deck',()=>{
 for(const delay of [-.44,.45]){
  const a=new Matinee(0)
  let y=a.pose().y
  while(!a.end){
   const q=a.current
   if(q){
    a.aim=q.lane
    if(a.clock>0&&a.cueTime< -delay)a.tap()
   }
   a.tick(idle,1/90)
   const p=a.pose()
   assert.ok(abs(p.y-y)<.149)
   if(abs(p.z-275)<22||abs(p.z+110)<22)assert.ok(p.y<.21)
   y=p.y
  }
 }
})

test('Clearing all three features opens the roadster loan. Poster, retake, replay, exit and save do not sell the regular car',()=>{
 const w=new World(),g=new Game(w),p=g.p,k=neutral()
 g.visitEast(2,true)
 const own=g.profile.model
 assert.equal(g.hireBintang(),false)
 assert.equal(g.easternDoor?.key,'film')
 for(const i of [-1,9,6,4.2,NaN]){g.startJob('picture',i);assert.equal(g.matinee,undefined)}
 for(const id of [0,1,2]){
  p.move(screenings[id]);g.use()
  assert.equal(g.east.page,'film');assert.equal(g.east.id,id)
  g.startJob('picture',id);g.update(k,.01)
  g.reset()
  assert.equal(g.matinee!.clock,-3.13)
  assert.equal(p.mode,['boat','car','foot'][id])
  const first=g.profile.money
  for(let n=0;n<8000&&g.matinee;n++){
   const a=g.matinee
   if(a.current){
    a.aim=a.current.lane
    k.brake=a.clock>.1&&a.cueTime<Math.max(.012,a.current.hold+.1)
   }
   g.update(k,1/90)
   if(n%43===0)assert.ok(validState(packet(p)))
  }
  assert.equal(g.east.page,'premiere')
  assert.equal(g.profile.marquee.best[id],100)
  assert.equal(g.profile.money,first+g.east.reels[id]!.award)
  assert.equal(p.mode,'foot')
  assert.equal(p.model,own)
  assert.ok(dist(p,screenings[id])<.01)
  g.startJob('picture',id+6)
  const current=g.profile.money
  g.update(k,1/90);g.stopJob()
  assert.equal(p.mode,'foot');assert.equal(p.model,own)
  assert.equal(g.profile.money,current)
  g.startJob('picture',id+3)
  for(let i=0;i<3200&&g.matinee;i++)g.update(k,1/90)
  assert.equal(g.matinee,undefined)
  assert.equal(g.east.page,'premiere')
  assert.equal(g.profile.marquee.prints[id],1)
  assert.equal(g.profile.money,current)
 }
 const all=readProfile(JSON.stringify(g.profile))
 const next=new Game(w,all)
 assert.ok(next.hireBintang())
 assert.equal(next.p.model,bintangModel)
 assert.ok(!w.inside(next.p,1))
 next.toggleVehicle();assert.equal(next.p.mode,'foot')
 next.toggleVehicle();assert.equal(next.p.model,bintangModel);assert.equal(next.p.mode,'car')
 for(let i=0;i<190;i++)next.update({...neutral(),gas:1},1/90)
 assert.ok(next.p.kmh>34)
 assert.equal(next.profile.model,own)
 assert.ok(!next.profile.unlocked.includes(bintangModel))
 assert.ok(validState(packet(next.p)))
})
