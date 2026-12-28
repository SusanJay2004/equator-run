import {test} from 'node:test'
import assert from 'node:assert/strict'
import {join} from 'node:path'
import {newRun} from '../../src/sg/book'
import {cityMap} from '../Sim/world'
import {destinations,sleeveNear} from '../../src/vinyl'
import {dist} from '../../src/math'
import {stepKeys} from '../../src/backbeat'
import {Driver,fixed} from '../Sim/driver'
import {SceneProps} from '../Sim/sceneProps'
import {stationAt,station} from '../Sim/excursion'
import {tickets} from '../Sim/passenger'
import {visit} from '../Sim/itinerary'
import {Voyage} from '../Sim/voyage'
import {launch,pad,jetty} from '../../src/sg/port'
import {request} from '../Sim/wire'

const dir=join(process.env.EQUATOR_WORK!,'..','Equator','Content','IsleData')
const depot=()=>new Driver(cityMap(join(dir,'Survey')),dir,newRun())
function capture(g:Driver){
 const a=g.step(request(JSON.stringify({dt:0})))
 g.tour!.compose(a,fixed)
 const s=new SceneProps()
 s.frame(g)
 for(const q of [...a.lens,...a.place,...a.rig,...s.pieces])assert.ok(Number.isFinite(q))
 const keys=s.pieces.filter((_,j)=>j%12===0)
 assert.equal(new Set(keys).size,keys.length)
 assert.ok(g.tour!.status().label)
 return s
}
function tick(t:Voyage,held=0){
 t.g.i.clock+=fixed
 t.step(t.g.input(held),fixed)
}
test('fourteen destinations, six unique sleeves and both onward vehicles use the real gangway',()=>{
 const g=depot()
 try{
  const port=station('liner')!
  assert.ok(visit(g,port))
  assert.equal(stationAt(g)?.id,'liner')
  const db=g.save.profile,initial=db.money
  const d=tickets(g,port)
  assert.equal(d.rows.length,16)
  for(const [j,q] of destinations.entries()){
   const v=d.rows[j+2].go()
   assert.ok(v instanceof Voyage)
   assert.ok(g.board(v))
   assert.ok(v.guide?.active||dist(v.trip.p,q.p)<.6)
   for(let k=0;k<7200&&v.guide?.active;k++)tick(v,16)
   const p=v.trip.p
   assert.ok(dist(p,q.p)<.83&&Math.abs(p.y-q.p.y)<.61,q.name+' '+JSON.stringify(p.pose()))
   const data=capture(g)
   assert.ok(data.occupants.length>51)
   if(j<6){
    assert.equal(sleeveNear(p),j)
    v.key('E');v.key('E')
    assert.equal(db.sleeves.length,j+1)
   }
   if(j===6){v.key('E');assert.equal(v.dance,1);capture(g)}
   if(j===8||j===9){
    v.key('F')
    assert.ok(!g.tour)
    assert.equal(g.i.p.mode,j===8?'heli':'boat')
    assert.ok(dist(g.i.p,j===8?pad:launch)<2)
    assert.equal(stationAt(g)?.id,'liner')
    const back=new Voyage(g,false)
    assert.ok(g.board(back))
    assert.ok(dist(back.trip.p,q.p)<.6)
   }
   g.endTour()
   assert.ok(dist(g.i.p,jetty)<3)
  }
  assert.equal(db.money-initial,1680)
 }finally{g.dispose()}
})
test('four original outcomes use press edges, guided walking, shield and chase inputs, then restore clock and first receipt',()=>{
 const g=depot()
 try{
  const db=g.save.profile
  g.i.sky.setTime('hold',13.6);g.i.sky.weather='clear'
  for(const entry of [0,1])for(const route of [0,1]){
   const p=station('tide')!
   assert.ok(visit(g,p))
   const t=tickets(g,p).rows[0].go()
   assert.ok(t instanceof Voyage)
   assert.ok(g.board(t))
   const r=t.raid!,q=t.trip
   const seen=new Set<string>()
   let last='',frames=0
   while(frames++<23500&&!r.gameOver){
    const phase=r.phase
    if(last!==phase){last=phase;seen.add(last);capture(g)}
    let held=16
    if(r.movie)t.key('E')
    else if(r.card)t.key(String((phase==='invite'?entry:route)+1))
    else if(phase==='groove'){
     const b=r.dance!
     if(Math.abs(b.lead)<.031&&b.step>=0)t.key(stepKeys[b.step])
    }else if(phase==='tune'){
     const b=r.dial!
     if(b.moving&&b.caught)t.key('E')
    }else if(phase==='fight'){
     const w=r.fight!
     held=256
     if(w.nearBolt<.33&&w.cool<=0)t.key('K')
    }else if(phase==='chase'){
     const c=r.chase!
     if(!c.coPilot)t.key('U')
     if(c.window&&!c.flare)t.key('K')
     held=17
    }else if(phase==='down')assert.fail(r.broken)
    else if(r.near(q.p))t.key('E')
    else if(phase==='wire'){
     if(!q.p.crouch)t.key('X')
     held=1
    }else if(!r.pilot.active)t.key('U')
    tick(t,held)
   }
   assert.ok(r.gameOver,r.phase+' '+JSON.stringify(q.p.pose()))
   assert.ok(seen.has(entry?'tune':'groove'))
   if(entry)assert.equal(r.alarm,false)
   assert.equal(r.slot,entry*2+route)
   assert.ok(db.tideBest[r.slot]>0)
   const paid=db.money
   for(let n=0;n<30;n++)tick(t)
   assert.equal(paid,db.money)
   t.key('Enter')
   assert.ok(!g.tour)
   assert.equal(g.i.sky.weather,'clear')
   assert.ok(Math.abs(g.i.sky.hour-13.6)<.001)
   assert.ok(dist(g.i.p,jetty)<2.06)
  }
  assert.ok(db.tideBest.every(Boolean))
 }finally{g.dispose()}
})
