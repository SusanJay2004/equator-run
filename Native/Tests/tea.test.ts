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
import {Tea,Cowries,DragonRun} from '../Sim/tea'
import {request} from '../Sim/wire'
import {studies} from '../../src/studies'
import {toSquare,file,row} from '../../src/xiangqi'
import {columnOf} from '../../src/congkak'
import {dailySeed} from '../../src/shellMatch'
import {hoops} from '../../src/playground'
import {setImmediate as next} from 'node:timers/promises'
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
const step=(g:Driver,n=1)=>{for(let j=0;j<n;j++)g.tour!.step({} as never,fixed)}
function mouse(t:Tea,sq:number){
 const v=t.q.cursor
 for(let j=0;j<Math.abs(file(sq)-file(v));j++)t.key(file(sq)<file(v)?'Left':'Right')
 for(let j=0;j<Math.abs(row(sq)-row(v));j++)t.key(row(sq)<row(v)?'Up':'Down')
 t.key('E')
}
test('Xiangqi problems. Use an in-game suggestion and cursor to close every study',()=>{
 const g=depot()
 try{
  for(let j=0;j<studies.length;j++){
   const t=select(g,'chess',4+j)
   assert.ok(t instanceof Tea)
   const q=t.q
   step(g,60)
   assert.ok(sample(g).includes(354))
   for(let n=0;n<studies[j].limit&&!q.over;n++){
    t.key('J');assert.ok(q.hint>=0)
    mouse(t,toSquare(q.hint));step(g,125)
   }
   assert.ok(q.over&&!q.failed&&q.match.result?.winner===1,studies[j].name)
   t.key('L');t.key('Left');sample(g)
   assert.equal(q.replayIndex,q.match.history.length-1)
   g.endTour()
  }
 }finally{g.dispose()}
})
test('A resident replies on a worker. Undo and close while thinking cannot mutate the next table',async()=>{
 const g=depot()
 try{
  for(let j=0;j<3;j++){
   const t=select(g,'chess',j)
   assert.ok(t instanceof Tea)
   const q=t.q
   step(g,60);mouse(t,58);mouse(t,49);step(g,69)
   const end=Date.now()+7000
   while(q.match.history.length<2&&Date.now()<end){await next();step(g)}
   assert.equal(q.match.history.length,2)
   step(g,65);t.key('X');assert.equal(q.match.history.length,0)
   t.key('J');step(g);g.endTour()
  }
 }finally{g.dispose()}
})
test('Both lodges, all five table variants, 98 shells conserved, puzzle paid once',()=>{
 const g=depot()
 try{
  for(let j=0;j<10;j++){
   const t=select(g,j<5?'jade':'tides',j%5)
   assert.ok(t instanceof Cowries)
   const q=t.q
   const n=sample(g).filter(id=>id===387).length
   assert.equal(n,q.table.reduce((x,y)=>x+y,0))
   const pit=q.puzzle?dailySeed(q.day).best:q.cursor
   t.key(String(columnOf(pit)+1));t.key('V');t.key('V')
   assert.ok(q.moving)
   for(let i=0;i<4100&&q.moving;i++){if(i%67===0)assert.equal(sample(g).filter(id=>id===387).length,n);step(g)}
   assert.ok(!q.moving)
   if(q.puzzle){
    assert.equal(q.score?.winner,0)
    const money=g.save.profile.money
    step(g,120);assert.equal(g.save.profile.money,money)
   }
   g.endTour()
  }
 }finally{g.dispose()}
})
test('All dragon arches hit, score conserved on return and no duplicate reward',()=>{
 const g=depot()
 try{
  const t=select(g,'dragon')
  assert.ok(t instanceof DragonRun)
  const b=g.save.profile.money
  g.key('Space')
  for(let j=0;j<1200&&!t.q.done;j++){
   if(t.q.next>=0&&Math.abs(t.q.t-hoops[t.q.next].t)<.0167)t.key('Space')
   if(j%31===0)sample(g)
   step(g)
  }
  assert.equal(t.q.score,1500)
  assert.ok(t.q.done&&g.save.profile.slide.perfect)
  step(g,60);assert.equal(g.save.profile.money,b+770)
 }finally{g.dispose()}
})
