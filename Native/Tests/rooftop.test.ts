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
import {Rooftop} from '../Sim/rooftop'
import {request} from '../Sim/wire'
import {dist} from '../../src/math'
import {actionRange} from '../../src/ridgeRunner'
import {ladderSites} from '../../src/sg/gelamCourse'

const dir=join(process.env.EQUATOR_WORK!,'..','Equator','Content','IsleData')
test('Kampong Gelam. Three delayed response runs, moving rig and street ladders',()=>{
 const g=new Driver(cityMap(join(dir,'Survey')),dir,newRun()),db=g.save.profile
 try{
  const door=station('roofs')!,rows=tickets(g,door).rows
  assert.ok(visit(g,door))
  assert.ok(stationAt(g)?.id.startsWith('roofs'))
  for(let n=0;n<4;n++){
   const t=rows[n].go()
   assert.ok(t instanceof Rooftop)
   assert.ok(g.board(t))
   const r=t.run,p=t.p,cash=db.money
   const a=g.step(request(JSON.stringify({dt:0})))
   const s=new SceneProps()
   let due=-1,key='',prior={x:0,z:0}
   for(let j=0;j<3333&&!t.finished;j++){
    if(n===0&&!r.fromGround&&j>68){
     g.key('8');t.step(g.input(0),fixed)
     assert.equal(r.destination,7)
     assert.ok(r.route.length)
     g.key('E')
     for(let f=0;f<22&&g.tour;f++)t.step(g.input(0),fixed)
     break
    }
    if(n>0&&!r.line&&!r.mantle&&!p.air&&!r.slide&&due<0){
     const h=r.alert(p,r.facing(p))
     if(h&&actionRange[h.kind]&&h.d<=actionRange[h.kind]&&dist(prior,h.at)>1){
      due=j+9;key=h.kind==='wire'?'E':h.kind==='bar'?'X':'Space';prior=h.at
     }
    }
    if(j===due){g.key(key);due=-1}
    g.i.clock+=fixed;t.step(g.input(n?17:0),fixed)
    if(j%11===0){
     t.compose(a,fixed)
     s.frame(g)
     assert.ok([...a.lens,...a.rig,...a.place,...s.pieces].every(Number.isFinite))
     assert.ok(t.status().label)
     assert.ok(Math.hypot(a.place[1]*.01-g.i.p.x,a.place[0]*.01+g.i.p.z)<.03)
    }
   }
   if(n>0){
    assert.ok(t.finished&&r.jumped&&r.grabbed&&r.rolled)
    assert.equal(r.gate,r.path.gates.length)
    assert.equal(r.award,'金')
    assert.equal(db.roofBest[n-1],r.elapsed)
    assert.equal(db.money,cash+r.path.pay+780)
    g.key('E')
   }
   assert.ok(!g.tour)
   assert.ok(ladderSites.some(q=>dist(q,g.i.p)<5))
  }
 }finally{g.dispose()}
})
