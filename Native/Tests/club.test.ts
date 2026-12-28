import {test} from 'node:test'
import assert from 'node:assert/strict'
import {join} from 'node:path'
import {newRun} from '../../src/sg/book'
import {cityMap} from '../Sim/world'
import {Driver,fixed} from '../Sim/driver'
import {SceneProps} from '../Sim/sceneProps'
import {station,stationAt} from '../Sim/excursion'
import {visit} from '../Sim/itinerary'
import {tickets} from '../Sim/passenger'
import {request} from '../Sim/wire'
import {neutral} from '../../src/motion'
const dir=join(process.env.EQUATOR_WORK!,'..','Equator','Content','IsleData')
const depot=()=>new Driver(cityMap(join(dir,'Survey')),dir,newRun())
function select(g:Driver,id:string,n=0){
 const v=station(id)!
 assert.ok(v&&visit(g,v),id)
 assert.equal(stationAt(g)?.id,id)
 const t=tickets(g,v).rows[n].go()
 if(!('start' in t))throw Error('No game at '+id)
 assert.ok(g.board(t))
 return t
}
function sample(g:Driver){
 const f=g.step(request(JSON.stringify({dt:0}))),s=new SceneProps()
 g.tour!.compose(f,fixed);s.frame(g)
 assert.ok([...f.lens,...f.rig,...s.pieces,...s.lamps].every(Number.isFinite))
 assert.ok(f.lens[6]>10&&f.lens[6]<120)
 assert.ok(g.tour!.status().label)
 const keys=s.pieces.filter((_,i)=>i%12===0)
 assert.equal(new Set(keys).size,keys.length)
 return s.pieces.filter((_,i)=>i%12===1)
}

import {Pinball,DrivingSchool} from '../Sim/club'
import {aliases} from '../../src/amberVisit'
import {lessons,measure} from '../../src/training'
import {parkedView} from '../../src/sg/baySpace'

test('Golden Mile | directory, upper floors, three-ball table, mechanical parts and settlement',()=>{
 const g=depot()
 const shop=station('amber')!
 assert.ok(visit(g,shop))
 const table=tickets(g,shop)
 for(const k of aliases){
  const v=station(k)!
  assert.ok(v&&visit(g,v),k)
  assert.equal(stationAt(g)?.id,k,'door '+k)
 }
 const choice=table.rows[0].go()
 assert.ok(choice instanceof Pinball&&g.board(choice))
 const t=choice
 for(let j=0;j<270*60&&!t.q.over;j++){
  t.buttons=t.q.ready&&t.q.charged<.853?32:0
  t.step(neutral(),fixed)
  if(j%301===0){
   const art=sample(g)
   for(let n=422;n<=426;n++)assert.ok(art.includes(n))
   if(t.q.active)assert.ok(art.includes(427))
  }
 }
 assert.ok(t.q.over&&t.q.paid&&t.q.launches>=3)
 const db=g.save.profile
 assert.equal(db.pins.balls,3)
 assert.ok(db.pins.best>0)
 const cash=db.money
 t.step(neutral(),fixed);assert.equal(db.money,cash)
 t.key('R');assert.equal(t.q.ball,1);assert.ok(t.q.ready)
 g.endTour()
})
test('South Motor Club | full three turn spiral in both directions, assisted parking in all eight bays',()=>{
 const g=depot(),db=g.save.profile
 for(let j=0;j<10;j++){
  const t=select(g,'spiral',j)
  assert.ok(t instanceof DrivingSchool)
  sample(g)
  const r=t.r,p=g.i.p
  const speed=r.race?1:r.lesson.reverse?-1:1
  let stopped=false
  for(let frame=0;frame<60*154&&r.enabled;frame++){
   if(!r.race){
    const q=parkedView(p),m=measure(q,lessons[j-2])
    stopped=stopped||Math.abs(m.dz)<p.speed**2/(p.bus?13:18)+.21&&Math.abs(m.dx)<.579
   }
   t.step({...neutral(),gas:stopped?0:speed,brake:stopped},fixed)
  }
  assert.ok(t.won,'event '+j+' '+r.stamp+' '+r.passed+' '+r.proximity+' '+t.status().label)
  if(j<2)assert.ok(db.spiral.time[j]>0)
  else assert.ok(db.spiral.marks[j-2]>0)
  const cash=db.money
  t.step(neutral(),fixed);assert.equal(db.money,cash)
  t.key('E');assert.equal(t.r.assisted,false)
  t.key('R');assert.ok(t.r.enabled&&t.r.time<0)
  g.endTour()
 }
})
