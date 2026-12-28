import {test} from 'node:test'
import assert from 'node:assert/strict'
import {join} from 'node:path'
import {newRun} from '../../src/sg/book'
import {cityMap} from '../Sim/world'
import {Driver,fixed} from '../Sim/driver'
import {SceneProps} from '../Sim/sceneProps'
import {station} from '../Sim/excursion'
import {visit} from '../Sim/itinerary'
import {tickets} from '../Sim/passenger'
import {Midnight} from '../Sim/midnight'
import {request} from '../Sim/wire'
import {axisCheck} from '../Sim/nightArt'
import {sweepers} from '../../src/relay'
const dir=join(process.env.EQUATOR_WORK!,'..','Equator','Content','IsleData')
test('Midnight. Two moving trains, nine gates, four tapes, three counters, one extraction, two exits',()=>{
 const g=new Driver(cityMap(join(dir,'Survey')),dir,newRun()),db=g.save.profile
 try{
  const door=station('relay')!
  assert.ok(visit(g,door))
  const weather=g.i.sky.weather
  for(let n=0;n<2;n++){
   const t=tickets(g,door).rows[0].go()
   assert.ok(t instanceof Midnight)
   assert.ok(g.board(t))
   const r=t.race,cash=db.money
   const f=g.step(request(JSON.stringify({dt:0}))),s=new SceneProps()
   for(let j=0;j<5900&&!t.finished;j++){
    const h=r.avoid
    let bits=r.close?0:r.dx>0?1:2
    if(h&&r.eta<.524){
     if(h.type===0&&!r.jump)g.key('Space')
     if(h.type===1&&!r.slide)g.key('X')
     if(h.type>1)bits|=h.type===2?4:8
    }
    if(r.synced)g.key('J')
    if(r.ready)g.key('E')
    g.i.clock+=fixed;t.step(g.input(bits),fixed)
    if(j%44===0){
     t.compose(f,fixed)
     s.frame(g)
     assert.ok([...f.lens,...f.rig,...f.place,...s.pieces,...s.lamps].every(Number.isFinite))
     assert.ok(t.status().label)
     assert.ok(axisCheck(r.train)<.015,'train alignment '+r.t+' drift '+axisCheck(r.train))
     if(j%132===0)g.key('V')
    }
   }
   assert.ok(t.finished&&r.perfect)
   assert.equal(r.jam,3)
   assert.equal(r.evaded,sweepers.length)
   assert.equal(db.money,cash+r.payout)
   assert.equal(db.relayClean,n+1)
   g.key(n?'F':'E')
   assert.ok(!g.tour)
   assert.equal(g.i.sky.weather,weather)
   assert.equal(g.i.p.mode,n?'heli':'foot')
   if(n)assert.ok(g.i.p.y>20&&g.i.p.speed>=20)
  }
 }finally{g.dispose()}
})
