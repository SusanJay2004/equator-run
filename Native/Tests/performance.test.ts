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

import {RainScore,NightHouse,Dragon} from '../Sim/performance'
import {Residents} from '../Sim/residents'
import {laneKeys} from '../../src/concert'
import {encodeGroove,initDeck,parseGroove} from '../../src/nightSet'
test('Jewel reads the original chart, simultaneous presses and the one-time first encore',()=>{
 const g=depot(),t=select(g,'concert') as RainScore
 const a=g.save.profile,before=a.money
 for(let turn=0;turn<2;turn++){
  const m=turn?select(g,'concert') as RainScore:t,q=m.q
  m.key('Space')
  for(let j=0;j<2275;j++){
   for(const u of q.notes)if(!u.judgement&&u.time<=q.elapsed)m.key(laneKeys[u.lane])
   m.step(neutral(),fixed)
   if(j===250){
    sample(g);assert.ok(m.scorecard?.notes.length)
    assert.ok(Math.hypot(g.place[0]-g.lens[0],g.place[1]-g.lens[1])<5000,'terrain should be streamed around Jewel')
   }
  }
  assert.equal(q.score,10000)
  assert.equal(a.encores,turn+1)
  assert.equal(a.concertBest,10000)
  m.key('E')
  assert.ok(!g.tour)
 }
 assert.equal(a.money-before,860+(890+720)*2)
 g.dispose()
})
test('Quay main decks, studio finish, local tape, clipboard replay and nine cue keys',()=>{
 const g=depot(),t=select(g,'mix') as NightHouse,q=t.q,db=g.save.profile
 let old=-1
 for(let j=0;j<3920;j++){
  if(old!==q.round&&!q.finished){
   old=q.round;t.key(String(q.requested+1));t.key(q.quiet?'D':'A')
  }
  if(j%480===300)t.key('Space')
  t.step(neutral(),fixed)
  if(j===305){assert.ok(sample(g).includes(449));assert.ok(t.scorecard)}
 }
 assert.equal(q.score,10000)
 assert.equal(db.booth.top,10000)
 t.key('C')
 const code=t.showCard()!.copy!
 assert.ok(code.startsWith('#mix=')&&parseGroove(code.slice(5)))
 t.key('E')
 const c=select(g,'mix',1) as NightHouse
 c.key('9');assert.equal(c.q.selected,8)
 for(let j=0;j<145;j++)c.step(neutral(),fixed)
 c.key('F')
 for(let j=0;j<139;j++)c.step(neutral(),fixed)
 assert.ok(c.finished)
 c.key('X')
 const short=db.booth.take
 assert.ok(parseGroove(short)!.length<49)
 c.key('K');c.receive(code)
 assert.equal(c.q.mode,'replay');assert.equal(c.q.cut,t.q.cut)
 for(let j=0;j<3902;j++)c.step(neutral(),fixed)
 assert.equal(db.booth.nights,1)
 assert.equal(db.booth.take,short)
 c.key('E');g.dispose()
})
test('Performer audience culling follows the actual rendering lens, even away from the street',()=>{
 const g=depot(),t=select(g,'mix',1) as NightHouse
 const a=g.step(request('{}')),s=new SceneProps(),crowd=new Residents(dir)
 t.compose(a,fixed);s.frame(g)
 assert.ok(s.occupants.length>10)
 crowd.collect(g,[s.occupants])
 assert.ok(crowd.count>10&&crowd.nearCount>2)
 g.dispose()
})
test('A full-length take can change every eighth of a second and fit in a local request',()=>{
 const txt='#mix='+encodeGroove(Array.from({length:512},(_,j)=>initDeck(j%9,(j+1)%9)))
 assert.equal(txt.length,2055)
 const body=request(JSON.stringify({subject:txt}))
 assert.equal(parseGroove(body.subject.slice(5))?.length,512)
})
test('East Coast dragon follows the original articulated silk and six playbills',()=>{
 const g=depot(),db=g.save.profile
 for(let j=0;j<7;j++){
  const u=select(g,'pearl',j) as Dragon,q=u.q
  u.key('Space')
  if(j===6)u.key('Q')
  for(let n=0;n<4200&&!u.finished;n++){
   const v=q.pending
   if(v){q.gesture(v.x,v.y);if(q.clock>=v.t)u.key(v.voice==='drum'?'J':'K')}
   u.step(neutral(),fixed)
   if(n===213){
    const p=sample(g)
    assert.ok(Math.hypot(g.place[0]-g.lens[0],g.place[1]-g.lens[1])<5000,'theatre should be streamed')
    assert.ok(p.includes(450)&&p.includes(456))
    assert.equal(p.filter(k=>k===455).length,22)
   }
  }
  if(j<6){assert.ok(u.finished);assert.ok(q.points/q.peak>.90)}
  else assert.ok(q.guide&&!u.finished)
  g.endTour()
 }
 assert.deepEqual(db.bill.count,[2,2,2])
 g.dispose()
})
