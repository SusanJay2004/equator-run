import {test} from 'node:test'
import assert from 'node:assert/strict'
import {join} from 'node:path'
import {newRun,restoreJourney} from '../../src/sg/book'
import {cityMap} from '../Sim/world'
import {Driver,fixed} from '../Sim/driver'
import {SceneProps} from '../Sim/sceneProps'
import {station,stationAt} from '../Sim/excursion'
import {visit} from '../Sim/itinerary'
import {tickets} from '../Sim/passenger'
import {Studio} from '../Sim/studio'
import {request} from '../Sim/wire'
import {places,room,clear,type Interaction} from '../../src/apartment'
import {dist} from '../../src/math'
const dir=join(process.env.EQUATOR_WORK!,'..','Equator','Content','IsleData')
const lobby=station('home')!
function ascend(){
 const g=new Driver(cityMap(join(dir,'Survey')),dir,newRun())
 assert.ok(lobby);assert.ok(visit(g,lobby))
 assert.equal(stationAt(g)?.id,'home')
 const h=tickets(g,lobby).rows[0].go()
 assert.ok(h instanceof Studio)
 assert.ok(g.board(h));g.key('E')
 return {g,h}
}
function inspect(g:Driver){
 const f=g.step(request(JSON.stringify({dt:0}))),s=new SceneProps()
 g.tour!.compose(f,1/60);s.frame(g)
 assert.ok([...f.lens,...f.place,...f.rig,...s.pieces,...s.lamps].every(Number.isFinite))
 assert.ok(g.tour!.status().label)
 const ids=s.pieces.filter((_,j)=>j%12===1)
 assert.ok(ids.includes(292)&&!ids.includes(294))
 assert.ok(s.animals.some(x=>x.kind==='cat'))
 return ids
}
function step(g:Driver,held=0){g.step(request(JSON.stringify({dt:fixed,held})))}
function go(h:Studio,to:Interaction){
 const {g,home:q}=h
 if(!q.walking)g.key('R')
 g.key('M')
 assert.equal(q.page,'plan')
 for(let j=0;places[q.focus].id!==to&&j<places.length;j++)g.key('Right')
 assert.equal(places[q.focus].id,to)
 g.key('E')
 for(let j=0;j<1700&&q.steering;j++)step(g)
 assert.ok(!q.steering&&clear(q.area))
 assert.ok(dist(q.area,room(to))<.25)
 if(to!=='lift')assert.equal(String(q.page),to)
 return inspect(g)
}
test('105 Lorong 1, guide through all rooms without hitting walls or getting stuck',()=>{
 const {g,h}=ascend()
 try{
  const db=g.save.profile
  assert.ok(inspect(g).includes(295))
  for(const p of places.slice(1)){
   const ids=go(h,p.id)
   if(p.id==='salon'){
    const before=db.money
    g.key('Right');g.key('E');assert.equal(db.money,before)
    g.key('E');assert.equal(db.money,before-620);assert.ok(inspect(g).includes(296));g.key('E');assert.equal(db.money,before-620)
   }
   if(p.id==='cat'){g.key('Right');g.key('E');assert.ok(db.flat.friend)}
   if(p.id==='bed'){g.key('E');assert.ok(Math.abs(g.i.sky.hour-6.945)<.03)}
   if(p.id==='kitchen'){g.key('E');assert.equal(g.nourished,240)}
   if(p.id==='garden'){
    g.key('E')
    assert.ok(!ids.includes(311)&&inspect(g).includes(311));db.time+=13
    g.key('E');assert.ok(db.flat.garden[0].water);db.time+=95;g.key('E');assert.equal(db.flat.garden[0].count,1)
   }
  }
  go(h,'lift');g.key('E');assert.ok(!g.tour)
  assert.ok(dist(g.i.p,lobby)<14)
  const saved=restoreJourney(JSON.stringify(g.save)).profile.flat
  assert.equal(saved.design,1);assert.equal(saved.garden[0].count,1);assert.equal(saved.friend,true)
 }finally{g.dispose()}
})
test('Tangerine can reach ten rooftop lures through regular walking inputs',()=>{
 const {g,h}=ascend()
 try{
  go(h,'toy');g.key('E')
  const t=h.home.toy!,before=g.save.profile.money
  assert.equal(t.stage,'chase')
  for(let i=0;i<2200&&!t.done;i++){
   const p=t.now!,q=t.lure
   let b=p.z<q.z-.107?1:p.z>q.z+.107?2:0
   b|=p.x<q.x-.107?4:p.x>q.x+.107?8:0
   step(g,b|16)
  }
  assert.ok(t.won);assert.equal(t.index,10)
  assert.equal(g.save.profile.money,before+480)
  for(let j=0;j<90;j++)step(g)
  assert.equal(g.save.profile.money,before+480)
 }finally{g.dispose()}
})
