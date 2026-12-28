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

import {Ember} from '../Sim/ember'
test('Hill Street | ten calls from engine bay to final passenger, water and ladder, payout once, traffic restored',()=>{
 const g=depot(),i=g.i,db=g.save.profile,prev=i.sky.weather
 for(let j=0;j<10;j++){
  const t=select(g,'ember',j)
  assert.ok(t instanceof Ember)
  const q=t.work.shift,cash=db.money
  assert.equal(q.track,j)
  assert.ok(i.traffic.closure)
  sample(g)
  g.key('E')
  let pause=false,jet=false
  const stages=new Set<string>()
  for(let n=0;n<60*700&&!q.ready;n++){
   const k=neutral()
   if(q.working){
    if(q.stage==='wash'?q.highlight<0:!q.aligned)t.key('Q')
    if(q.rig.pressure<.071)pause=true
    if(q.rig.pressure>.88)pause=false
    if(q.age>.064&&!pause)k.fire=true
   }
   t.step(k,fixed)
   if(!stages.has(q.stage)){
    stages.add(q.stage)
    const art=sample(g)
    if(!q.driving)assert.ok(art.includes(407+j%5),q.stage)
   }
   if(q.rig.flow>.794&&!jet)jet=sample(g).includes(416)
  }
  assert.ok(q.ready,j+' '+q.stage+' '+t.work.distance+' '+q.currentHeat)
  assert.equal(q.saved,q.call.seats.length)
  assert.equal(q.currentHeat,0)
  assert.ok(jet)
  assert.equal(stages.size,10)
  assert.ok(db.dispatch.scores[j]>=35)
  assert.ok(db.money>cash)
  const paid=db.money
  for(let n=0;n<90;n++)t.step(neutral(),fixed)
  assert.equal(db.money,paid)
  assert.equal(db.dispatch.cleared[j],1)
  g.key('Escape')
  assert.equal(i.traffic.closure,undefined)
  assert.equal(i.sky.weather,prev)
 }
})
test('truck | manual drive, horn, recovery, camera and locked livery',()=>{
 const g=depot(),t=select(g,'ember')
 assert.ok(t instanceof Ember)
 const q=t.work.shift
 t.key('C')
 assert.equal(g.save.profile.dispatch.paint,0)
 t.key('V');assert.equal(q.camera,1);sample(g)
 t.key('J');assert.equal(g.i.p.siren,false)
 t.step({...neutral(),steer:1},fixed)
 assert.equal(q.guide.assisted,false)
 t.key('R');assert.ok(q.guide.assisted&&g.i.p.siren)
 g.endTour()
})
