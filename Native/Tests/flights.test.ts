import {test} from 'node:test'
import assert from 'node:assert/strict'
import {join} from 'node:path'
import {newRun} from '../../src/sg/book'
import {cityMap} from '../Sim/world'
import {monsoon} from '../../src/sg/airspace'
import {stationAt,station} from '../Sim/excursion'
import {Driver,fixed} from '../Sim/driver'
import {visit} from '../Sim/itinerary'
import {BayFall,Monsoon,airTickets} from '../Sim/air'
import {SceneProps} from '../Sim/sceneProps'
import {gear} from '../Sim/windRig'
import {wingsuit,infinity,lobbyStops,highStops} from '../../src/sg/skyPath'
import {request} from '../Sim/wire'

const dir=join(process.env.EQUATOR_WORK!,'..','Equator','Content','IsleData')
const depot=()=>new Driver(cityMap(join(dir,'Survey')),dir,newRun())
function frame(g:Driver){
 const c=g.step(request(JSON.stringify({dt:0})))
 g.tour!.compose(c,fixed)
 const s=new SceneProps()
 s.frame(g)
 assert.ok([...c.place,...c.rig,...c.lens,...s.pieces].every(Number.isFinite))
 return {c,parts:s.pieces.filter((_,j)=>j%12===1)}
}
test('all three ground lifts, upper return pads and the infinity pool support a round trip',()=>{
 const g=depot()
 try{
  for(const [j,t] of lobbyStops.entries()){
   assert.ok(visit(g,t))
   assert.equal(stationAt(g)?.id,t.id)
   const top=highStops[j]
   assert.ok(airTickets(g,t)?.rows.some(q=>q.go()===top))
   assert.ok(visit(g,top))
   assert.ok(Math.abs(g.i.p.y-top.y!)<.65)
   assert.ok(airTickets(g,top)?.rows.some(q=>q.go()===t))
  }
  assert.ok(visit(g,infinity))
  assert.ok(g.i.p.y>205)
 }finally{g.dispose()}
})
test('all three SkyPark drops extend and stow wings, open a canopy, preserve scores and return to the deck',()=>{
 const g=depot()
 try{
  assert.ok(visit(g,wingsuit))
  for(let j=0;j<3;j++){
   const t=new BayFall(g,j)
   assert.ok(g.board(t))
   for(let v=0;v<315;v++)t.step(g.input(0),fixed)
   assert.ok(frame(g).parts.includes(gear.wing+j))
   t.key('V')
   assert.ok(frame(g).c.hide)
   t.key('V')
   let parachute=false
   for(let i=0;i<2510&&!t.done;i++){
    t.step(g.input(0),fixed)
    if(!parachute&&t.flight.f.inflate===1){assert.ok(frame(g).parts.includes(gear.canopy+j));parachute=true}
   }
   assert.ok(parachute&&t.done)
   const money=g.save.profile.money
   for(let i=0;i<120;i++)t.step(g.input(0),fixed)
   assert.equal(g.save.profile.money,money)
   g.endTour()
   assert.ok(g.i.p.y>205)
  }
 }finally{g.dispose()}
})
test('Sentosa autopilot follows each route from its actual launch pad and grants only one payout',()=>{
 const g=depot()
 try{
  for(let j=0;j<3;j++){
   const at=station(monsoon[j].id)!
   assert.ok(visit(g,at))
   const t=new Monsoon(g,j,0)
   assert.ok(g.board(t))
   assert.ok(frame(g).parts.includes(gear.canopy+j))
   t.key('V');assert.ok(frame(g).c.hide);t.key('V')
   const start=g.save.profile.money
   t.step(g.input(1),fixed)
   for(let v=0;v<8200&&!t.flight.game.finished;v++){
    t.step(g.input(0),fixed)
    if(v%60===0)frame(g)
   }
   const f=t.flight.game
   assert.ok(f.finished&&f.win,JSON.stringify({j,hits:f.all,why:f.error,d:f.distance}))
   assert.ok(f.pay>0)
   for(let v=0;v<141;v++)t.step(g.input(0),fixed)
   assert.equal(g.save.profile.money,start+f.pay)
   t.key('E')
   assert.equal(g.tour,undefined)
   assert.equal(g.i.p.mode,'foot')
  }
 }finally{g.dispose()}
})
