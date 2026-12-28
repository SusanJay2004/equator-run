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
import {Surf} from '../Sim/surf'
import {RemoteFrame} from '../Sim/companions'
import {request} from '../Sim/wire'
import {readRide} from '../../src/sg/sportsWater'
import {dist} from '../../src/math'
import {Vector3} from 'three'
const dir=join(process.env.EQUATOR_WORK!,'..','Equator','Content','IsleData')
test('Siloso regattas, stunt park, open water. Deck contact, manual reset, recording, podium and return',()=>{
 const g=new Driver(cityMap(join(dir,'Survey')),dir,newRun())
 const db=g.save.profile
 try{
  const pier=station('wake')!
  assert.ok(visit(g,pier))
  assert.equal(stationAt(g)?.id,'wake')
  const rows=tickets(g,pier).rows
  assert.ok(rows.length>=5)
  for(let n=0;n<5;n++){
   const t=rows[n].go()
   assert.ok(t instanceof Surf)
   assert.ok(g.board(t))
   const game=t.race
   const cash=db.money
   assert.equal(game.id,n)
   const props=new SceneProps()
   const a=g.step(request(JSON.stringify({dt:0})))
   for(let j=0;j<(n===4?500:53000)&&!t.finished;j++){
    t.buttons=17
    g.i.clock+=fixed
    t.step(g.input(17),fixed)
    if(j===235&&n===4)g.key('R')
    if(j%337===0||j===141||j===280){
     t.compose(a,fixed)
     const r=new RemoteFrame(),buf=r.pack(g,a,[],0,0,fixed)
     assert.equal(r.members.length,n<3?3:0)
     props.frame(g)
     assert.ok([...a.lens,...a.place,...a.rig,...props.pieces,...buf].every(Number.isFinite))
     assert.ok(t.status().label)
     if(j===280){
      const hands=t.hero.actor.flex
      for(let k=0;k<2;k++){
       const grip=new Vector3(k?.337:-.337,.044,.111)
       t.fleet[0].bars.localToWorld(grip)
       const d=hands[8+k*4].getWorldPosition(new Vector3()).distanceTo(grip)
       assert.ok(d<.055,'grip '+k+' distance '+d)
      }
      g.key('V');t.compose(a,fixed)
      assert.ok(a.hide)
      g.key('V');t.compose(a,fixed)
      assert.ok(!a.hide)
     }
    }
   }
   if(n<4){
    assert.ok(t.finished,'event '+n+' '+game.rider.gate+' / '+game.total)
    assert.equal(db.money,cash+game.pay)
    if(n<3){
     assert.equal(game.rider.gate,game.total)
     assert.equal(readRide(db.wakes[n].trace)?.track,n)
     assert.ok(db.wakes[n].lap>0)
    }
    g.key('E')
   }else{
    assert.ok(game.rider.recovered>0)
    g.key('F')
   }
   assert.ok(!g.tour)
   assert.ok(dist(g.i.p,pier)<5)
  }
 }finally{g.dispose()}
})
