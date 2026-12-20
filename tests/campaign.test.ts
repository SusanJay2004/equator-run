import {test} from 'node:test'
import assert from 'node:assert/strict'
import {Game} from '../src/game'
import {World,docks} from '../src/world'
import {neutral} from '../src/vehicles'
import {pilotControls,Overtake} from '../src/pilot'
import {P,abs,heading,wrap,clamp,dist,min,max,at} from '../src/math'
import {chapters} from '../src/content'

// This is a single continuous playthrough. Only the driver's inputs and
// public player actions (including the prompted R pickup at the jetty) can
// move the character. No checkpoint teleporting, saves or progress edits.
test('From the bay crossing to the broadcast using road, foot, sea and air',()=>{
 const w=new World(),g=new Game(w),p=g.p
 const loop=[at(1020,855),at(825,855),at(825,-465),at(1020,-465)]
 const overtake=new Overtake()
 let corner=0
 function control(){
  const s=g.stage!,a=g.profile,d=dist(p,s)
  const head=wrap(heading(p,s)-p.yaw)
  const k=neutral()
  if(p.mode==='foot'){
   const q=s.trigger==='foot'?s:g.parked[0]
   if(s.trigger!=='foot'){
    if(dist(p,q)>56){g.reset();return k}
    if(dist(p,q)<4.6){g.toggleVehicle();return k}
   }
   k.view=heading(p,q);k.gas=1;k.boost=true
   return k
  }
  if(p.mode==='boat'){
   if(s.trigger==='dock'&&dist(p,docks[2].sea)<34){g.use();return k}
   k.steer=clamp(head*2.3,-1,1)
   const desired=abs(head)>1?2:abs(head)>.45?10:25
   k.gas=clamp((desired-p.speed)*.42+.24,0,1)
   k.brake=p.speed>desired+3
   return k
  }
  if(p.mode==='heli'){
   const landing=s.trigger==='land'
   const desired=landing&&d<24?12:155
   k.lift=clamp((desired-p.y)*.13,-1,1)
   k.steer=clamp(head*1.6,-1,1)
   k.gas=p.y>112&&abs(head)<.3?clamp((d-4)*.027):0
   if(d<26&&landing)k.brake=true
   if(p.y<21&&landing&&d<32)g.toggleVehicle()
   return k
  }
  if(s.trigger==='foot'){
   if(p.kmh<15&&!p.air){g.toggleVehicle();return k}
   k.gas=p.speed>1?-1:0;k.brake=true;return k
  }
  if((s.trigger==='launch'&&dist(p,docks[3].land)<24)||(s.trigger==='lift'&&d<23)){
   g.use();return k
  }
  let q:P=s
  const following=g.chapter.stages[a.stage+1]||chapters[a.chapter+1]?.stages[0]
  let next:P|undefined=!s.trigger&&following?.trigger!=='escape'&&following?.trigger!=='foot'?following:undefined
  if(s.trigger==='escape'){
   if(dist(p,loop[corner])<22)corner=(corner+1)%loop.length
   q=loop[corner];next=loop[(corner+1)%loop.length]
  }
  let route=dist(p,q)<26?[p.pose(),q]:w.road.route(p.pose(),q)
  let limit=33,lane=-4.89
  if(next&&dist(p,q)<85)route.push(...w.road.route(q,next).slice(1))
  if(s.trigger==='lift'&&d<140){route=[p.pose(),s];lane=0;limit=22}
  if(s.trigger==='launch'||s.trigger==='lift'||following?.trigger==='foot')limit=min(limit,Math.sqrt(16*max(1,d)))
  if(s.trigger==='escape')limit=60
  if(lane&&dist(p,q)>24)lane=overtake.choose(g,route)
  const drive=pilotControls(p,route,limit,lane)
  drive.boost=s.trigger==='escape'&&dist(p,q)>110
  return drive
 }
 const visited=new Set<string>(),modes=new Set<string>()
 let k=neutral()
 for(let i=0;i<90*820&&!g.pausedFor&&g.stage;i++){
  visited.add(g.profile.chapter+'-'+g.profile.stage);modes.add(p.mode)
  if(i%4===0)k=control()
  g.update(k,1/90)
  assert.ok(!g.events.some(e=>e.notice==='落水救援'||e.notice==='车辆受损'||e.notice==='被巡逻队截停'))
  g.events.length=0
 }
 assert.equal(g.pausedFor,'choice','Stopped at '+g.stage?.text+' after '+g.t+' s')
 assert.equal(visited.size,chapters.reduce((n,c)=>n+c.stages.length,0))
 assert.deepEqual([...modes],['car','foot','boat','heli'])
 assert.ok(g.profile.escapes>=1)
 g.chooseEnding(0)
 assert.equal(g.pausedFor,'end')
 assert.equal(g.profile.ending,0)
})
