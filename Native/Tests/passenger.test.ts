import {test} from 'node:test'
import assert from 'node:assert/strict'
import {join} from 'node:path'
import {newRun} from '../../src/sg/book'
import {dist} from '../../src/math'
import {orchardStops} from '../../src/sg/busLine'
import {trainDoors,stops} from '../../src/sg/expressLine'
import {liftDoors,liftStops} from '../../src/sg/lineRide'
import {places} from '../../src/sg/places'
import {cityMap} from '../Sim/world'
import {Driver} from '../Sim/driver'
import {Desk} from '../Sim/desk'
import {SceneProps} from '../Sim/sceneProps'
import {request} from '../Sim/wire'
import {Excursion,stationAt} from '../Sim/excursion'
import {SkyCar,Express,Coach,tickets} from '../Sim/passenger'
import {visit} from '../Sim/itinerary'
import {section,barrier,pod} from '../Sim/passengerKit'

const dir=join(process.env.EQUATOR_WORK!,'..','Equator','Content','IsleData')
const depot=()=>new Driver(cityMap(join(dir,'Survey')),dir,newRun())
function sample(g:Driver){
 const a=g.step(request(JSON.stringify({dt:1/30,dx:.02,dy:.003})))
 g.tour?.compose(a,1/30)
 const s=new SceneProps()
 s.frame(g)
 assert.ok([...a.rig,...a.lens,...a.place,...s.pieces].every(Number.isFinite))
 const ids=s.pieces.filter((_,i)=>i%12===0)
 assert.equal(new Set(ids).size,ids.length,'every visible prop must have a distinct key')
 return {a,s,meshes:s.pieces.filter((_,i)=>i%12===1)}
}
test('all ten proposed express platforms and their directional doors support boarding and exits',()=>{
 const g=depot()
 try{
  for(const b of stops){
   const door=trainDoors[b.id].spot
   assert.ok(visit(g,door))
   assert.equal(stationAt(g)?.id,door.id)
   const list=tickets(g,door)
   assert.ok(list.rows.length)
   const rail=g.tour=list.rows[0].go() as Express
   rail.start()
   assert.ok(sample(g).meshes.includes(barrier(-1)))
   if(!rail.ride.aboard)rail.key('X')
   assert.ok(rail.ride.aboard)
   for(let view=0;view<4;view++){
    assert.equal(rail.ride.view,view)
    const {a,meshes}=sample(g)
    assert.equal(a.hide,true)
    assert.ok(meshes.includes(section(b.line,1)+1))
    rail.key('V')
   }
   const to=rail.ride.train.next
   rail.key('X')
   assert.equal(rail.ride.id,to)
   if(rail.ride.aboard)rail.key('E')
   assert.equal(rail.ride.aboard,false)
   assert.equal(sample(g).a.hide,false)
   g.endTour()
   assert.ok(dist(g.i.p,trainDoors[to].spot)<14)
   assert.equal(g.i.p.mode,'foot')
  }
 }finally{g.dispose()}
})
test('all eight cable legs track a real cabin, swing through the landscape, then release at the other end',()=>{
 const g=depot()
 try{
  liftDoors.forEach((t,from)=>{
   const item=places.find(q=>q.id===t.id)!
   assert.ok(visit(g,item))
   assert.equal(stationAt(g)?.id,item.id)
   const list=tickets(g,item)
   assert.equal(list.rows.length,liftStops(from).length)
   for(const row of list.rows){
    const tour=g.tour=row.go() as SkyCar
    tour.start()
    const {trip:q}=tour
    q.step(q.duration*.56)
    const p=sample(g)
    assert.equal(p.a.hide,false)
    assert.ok(p.meshes.includes(pod(q.link.line)))
    assert.ok(dist(g.i.p,q.car)<.2)
    assert.equal(tour.cable?.id,q.pod)
    tour.key('V')
    assert.equal(sample(g).a.hide,true)
    tour.key('E')
    assert.equal(g.tour,undefined)
    assert.ok(dist(g.i.p,liftDoors[q.to])<15)
   }
  })
 }finally{g.dispose()}
})
test('bus passenger cancels or alights without turning the borrowed bus into a saved car',()=>{
 const g=depot()
 try{
  const orig=g.i.profile.model
  assert.ok(visit(g,orchardStops[0]))
  g.snapshot()
  const last=g.save.last
  const ride=g.tour=new Coach(g,0)
  ride.start()
  for(let i=0;i<7;i++){
   assert.equal(g.i.p.model,8)
   assert.ok(sample(g).a.motor)
   g.snapshot()
   assert.equal(g.save.last,last)
   ride.key('X')
  }
  ride.key('E')
  assert.equal(g.tour,undefined)
  assert.equal(g.i.busIndex,-1)
  assert.equal(g.i.profile.model,orig)
  assert.ok(dist(g.i.p,orchardStops[7])<14)
  assert.equal(g.i.p.mode,'foot')
 }finally{g.dispose()}
})
test('map, street and menu can reach the same trip without losing the return point',()=>{
 const g=depot(),menu=new Desk(g,true,process.env.EQUATOR_WORK!)
 try{
  menu.key('M')
  menu.map!.filter('train=1')
  menu.key('Enter')
  assert.equal(menu.page,'station')
  menu.key('Enter')
  assert.ok(g.tour instanceof Excursion)
  assert.equal(g.threshold(),undefined)
  menu.key('G')
  assert.equal(menu.page,undefined)
  menu.key('Tab')
  assert.equal(menu.page,'pause')
  menu.key('Escape')
  menu.key('R')
  assert.equal(g.tour,undefined)
  menu.key('E')
  assert.equal(menu.page,'station')
 }finally{g.dispose()}
})
