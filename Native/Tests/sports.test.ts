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
import {SwimMeet,Hoops,Spar,Rackets} from '../Sim/sports'
import {RemoteFrame} from '../Sim/companions'
import {requiredLooks} from '../Sim/sportStyles'
import {request} from '../Sim/wire'
import {dist} from '../../src/math'
import {katong} from '../../src/sg/venues/basin'

const dir=join(process.env.EQUATOR_WORK!,'..','Equator','Content','IsleData')
const depot=()=>new Driver(cityMap(join(dir,'Survey')),dir,newRun())
function fr(g:Driver,n:number){
 const a=g.step(request(JSON.stringify({dt:0})))
 g.tour!.compose(a,fixed)
 const r=new RemoteFrame(),buf=r.pack(g,a,[],0,0,fixed)
 assert.equal(r.members.length,n)
 assert.equal(buf.length,204*n)
 assert.equal(g.tour!.players.length,n)
 for(const m of r.members){
  assert.ok(requiredLooks(m.actor).includes(m.kit))
  const [x,y,z,w]=buf.slice(m.at+3,m.at+7)
  assert.ok(Math.abs(Math.hypot(x,y,z,w)-1)<.0001)
 }
 const s=new SceneProps()
 s.frame(g)
 assert.ok([...a.lens,...a.rig,...a.place,...s.pieces,...buf,...s.lamps].every(Number.isFinite))
 assert.ok(g.tour!.status().label)
 return {s,a,buf}
}
test('swimmers cover 25, 50 and 100 m with six independent rigs, starts and turns, then restore street kit',()=>{
 const g=depot(),d=g.save.profile
 try{
  const spot=station('pool')!
  assert.ok(visit(g,spot))
  assert.equal(stationAt(g)?.id,'pool')
  for(let j=0;j<3;j++){
   const t=tickets(g,spot).rows[j].go()
   assert.ok(t instanceof SwimMeet)
   assert.ok(g.board(t))
   const v=t.game,kit=d.kit
   assert.equal(t.outfit,8)
   const {a,buf}=fr(g,5)
   assert.ok(dist({x:a.place[1]/100,z:-a.place[0]/100},katong)<16)
   assert.ok(Math.abs(buf[1]+500)<.1)
   t.key('Space')
   const before=d.money
   for(let n=0;n<9100&&v.mode!=='over';n++){
    if(v.mode==='race'){
     if(!v.me.ready||v.atWall&&!v.me.push&&v.wallIn<.237)t.key('Space')
     else if(v.next<=.026)t.key(v.side==='left'?'J':'K')
    }
    t.step(g.input(0),fixed)
    if(n%208===0)fr(g,5)
   }
   assert.equal(v.mode,'over')
   assert.ok(v.perfect>=5)
   assert.ok(d.aquatic.times[j]>0&&d.money>before)
   t.key('E')
   assert.ok(!g.tour)
   assert.equal(d.kit,kit)
  }
 }finally{g.dispose()}
})
test('all basketball courts, both racket modes and the training ring animate real equipment',()=>{
 const g=depot()
 try{
  for(let j=0;j<3;j++){
   const q=station('court='+(j+1))!
   assert.ok(visit(g,q))
   assert.equal(stationAt(g)?.id,q.id)
   const t=tickets(g,q).rows[0].go()
   assert.ok(t instanceof Hoops)
   assert.ok(g.board(t))
   const h=t.game
   for(let n=0;n<7800&&!h.done;n++){
    const k=g.input(0)
    if(!h.fly){
     k.steer=Math.abs(h.aim)>.009?-Math.sign(h.aim):0
     k.brake=h.power<h.sweet-.004
    }
    t.step(k,fixed)
    if(n%141===0)assert.ok(fr(g,0).s.pieces.includes(121))
   }
   assert.ok(h.done&&h.made>4,'shots '+h.made)
   assert.equal(g.save.profile.baskets[j],h.score)
   g.endTour()
  }
  for(const id of ['shuttle','delta','marine'])for(const pair of [0,1]){
   const door=station(id)!
   assert.ok(visit(g,door))
   const t=tickets(g,door).rows[pair].go()
   assert.ok(t instanceof Rackets)
   assert.ok(g.board(t))
   assert.equal(t.game.pair,!!pair)
   for(let j=0;j<418;j++){
    if(j%15===0)t.key(t.game.receiver?'1':'J')
    t.step(g.input(0),fixed)
    if(j%41===0)assert.ok(fr(g,1).s.pieces.includes(124))
   }
   g.endTour()
  }
  const door=station('spar')!
  assert.ok(visit(g,door))
  const t=tickets(g,door).rows[0].go()
  assert.ok(t instanceof Spar)
  assert.ok(g.board(t))
  for(let n=0;n<1631;n++){
   if(n%26===0)t.key(n%52?'K':'J')
   t.step(g.input(1),fixed)
   if(n%147===0)fr(g,1)
  }
  assert.ok(t.game.elapsed>4)
 }finally{g.dispose()}
})
