import {test} from 'node:test'
import assert from 'node:assert/strict'
import {loadCity} from '../tools/sg/read'
import {Island} from '../src/sg/island'
import {cleanProfile} from '../src/save'
import {Guidance} from '../src/sg/guidance'
import {landing} from '../src/sg/places'
import {AirRescue,Strait} from '../src/sg/life/strait'
import {dist,offset,heading,wrap,clamp} from '../src/math'
import {alongside} from '../src/sg/roadstead'
import {neutral} from '../src/motion'

const db=cleanProfile(),i=new Island(loadCity(),db),nav=new Guidance(i),p=i.p
const h={i,db,nav,note:()=>{}},dt=1/60

test('2070 / both outriggers of the Sentosa strait course lie on navigable open water',()=>{
 const r=new Strait(h,{kind:'sea',id:0})
 assert.equal(r.stops.length,19)
 for(let j=0;j<r.line.length;j+=1){
  const p=r.line.sample(j)
  for(const side of [-28,0,28]){
   const q=offset(p,p.yaw,0,side)
   assert.ok(!alongside(q,2.65))
   assert.ok(i.pavement.wet(q.x,q.z,p.y,true),j+' '+side)
  }
 }
 assert.ok(Math.abs(r.line.length-4050)<45)
 assert.ok(i.visit(landing(r.start)))
 r.begin()
 let maxImpact=0
 for(let j=0;j<189*60&&!r.report;j++){
  const target=r.goal,yaw=heading(p,target),d=dist(p,target)
  const k=neutral()
  const predicted=heading({x:p.x+p.vx*.32,z:p.z+p.vz*.32},target)
  const align=wrap((d<25?yaw:predicted)-p.yaw)
  k.steer=clamp(align*2.72,-1,1)
  k.boost=d>66&&Math.abs(align)<.42
  k.gas=Math.abs(align)<1.09?1:.38
  k.brake=Math.abs(align)>1
  if(!r.locked)p.travel(k,0,dt)
  r.step(dt,k)
  maxImpact=Math.max(p.impact,maxImpact)
 }
 console.log('Race',r.gate,r.report,r.elapsed,r.rivals.map(r=>r.split),p.pose())
 assert.equal(r.gate,19)
 assert.ok(r.report?.win)
 assert.ok(r.perfect>=8)
 assert.equal(maxImpact,0)
 assert.equal(db.seaWins,1)
})
test('2070 / east coast rescue requires controlled approach, cable travel and handover',()=>{
 const r=new AirRescue(h,{kind:'rescue',id:0})
 assert.ok(i.visit(landing(r.start)));r.begin()
 assert.equal(p.mode,'heli')
 const k=neutral()
 for(let j=0;j<3;j++){
  const t=r.goal
  assert.ok(t)
  const q=offset(t,t.yaw!,5)
  assert.ok(i.visit({mode:'heli',point:q,yaw:t.yaw,y:42}))
  assert.equal(r.rig.canLock(p),false)
  p.y=23.61
  assert.ok(r.act('use'))
  assert.equal(r.rig.phase,'align')
  let low=10
  for(let h=0;h<60*24&&r.rig.active&&!r.report;h++){
   p.travel(r.control(k),0,dt)
   r.step(dt,k)
   low=Math.min(low,r.rig.hook.y)
  }
  console.log('Winch',j,p.pose(),r.gate,low,r.rig.phase)
  if(j<2){
   assert.equal(r.gate,j+1)
   assert.ok(low<-.8)
  }else assert.ok(r.report?.win)
 }
 assert.equal(db.rescues,2)
 assert.equal(r.rig.precise,2)
})
