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
import {WildLens} from '../Sim/wildLens'
import {animalFrame,animals,faunaStride,rigFor} from '../Sim/wildlife'
import {request} from '../Sim/wire'
import {readJournal,counts} from '../../src/fieldwork'
import {observe} from '../../src/habitats'
import {refuges} from '../../src/sg/refuges'
const dir=join(process.env.EQUATOR_WORK!,'..','Equator','Content','IsleData')

test('8 anatomical rigs. Every animal joint has a parent in bind order and normalized weights',()=>{
 for(const kind of animals){
  const {plan}=rigFor(kind),order=plan.order
  assert.ok(order.length<=28&&order.length>3)
  const joints=plan.geometry().getAttribute('jointPair')
  const ids=order.map(q=>q.index)
  for(let j=0;j<order.length;j++)assert.ok(j===0?order[j].parent<0:ids.indexOf(order[j].parent)>=0&&ids.indexOf(order[j].parent)<j)
  for(let j=0;j<joints.count;j++){
   assert.ok(ids.includes(joints.getX(j))&&ids.includes(joints.getY(j)))
   assert.ok(joints.getZ(j)>=0&&joints.getZ(j)<=1)
  }
 }
 for(const h of refuges)for(let t=0;t<17;t+=.125){
  const a=observe(h,t),buf=animalFrame(a.creatures)
  assert.equal(buf.length,faunaStride*a.creatures.length)
  assert.ok([...buf].every(Number.isFinite))
  for(let j=0;j<buf.length;j+=faunaStride){
   assert.ok(buf[j+1]>=1&&buf[j+1]<=28)
   for(let i=0;i<buf[j+1];i++){
    const start=j+12+i*10
    assert.ok(Math.abs(Math.hypot(...buf.slice(start+3,start+7))-1)<.0001)
   }
  }
 }
})
test('Six sites. Twelve camera assignments with independent framing, shutter, score and album persistence',()=>{
 const g=new Driver(cityMap(join(dir,'Survey')),dir,newRun()),db=g.save.profile
 const weather=g.i.sky.weather,start=db.money
 try{
  for(let n=0;n<6;n++){
   const door=station('wild='+(n+1))!
   assert.ok(visit(g,door))
   assert.equal(stationAt(g)?.id,door.id)
   for(let j=0;j<2;j++){
    const t=tickets(g,door).rows[j].go()
    assert.ok(t instanceof WildLens)
    assert.ok(g.board(t))
    const f=g.step(request(JSON.stringify({dt:0})))
    const s=new SceneProps()
    g.key('V');g.key('V')
    for(let k=0;k<230&&!db.fieldbook[n*2+j];k++){
     t.step(g.input(0),fixed)
     if(k%15===0){
      t.compose(f);s.frame(g)
      assert.ok([...f.lens,...s.pieces].every(Number.isFinite))
      assert.ok(f.hide&&t.status().label&&s.animals.length)
      for(let a=0;a<s.pieces.length;a+=12)assert.ok(s.pieces.slice(a+8,a+11).every(v=>v>0&&v<=655),'positive scale on set '+s.pieces[a+1])
     }
     if(t.work.action===j&&t.work.evaluate().score>=94)g.key('Space')
    }
    assert.ok(db.fieldbook[n*2+j],'wildlife '+n+' frame '+j)
    assert.equal(counts(readJournal(JSON.parse(JSON.stringify(db.fieldbook)))),n*2+j+1)
    g.key('Escape')
    assert.equal(g.i.sky.weather,weather)
   }
  }
  assert.equal(db.money,start+12*(175+54*3)+1250)
 }finally{g.dispose()}
})
