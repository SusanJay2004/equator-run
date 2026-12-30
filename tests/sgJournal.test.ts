import assert from 'node:assert/strict'
import {test} from 'node:test'
import {cleanProfile} from '../src/save'
import {Journal,preferences,profileKey,restoreJourney,readSettings,visualsKey} from '../src/sg/book'
import {byId,landing,places} from '../src/sg/places'
import {plates,cardAt} from '../src/sg/cards'
import {loadCity} from '../tools/sg/read'
import {dist} from '../src/math'
import {Island,goldenShoe} from '../src/sg/island'
import {Guidance} from '../src/sg/guidance'

const shelf=()=>{
 const data=new Map<string,string>()
 return {data,getItem:(k:string)=>data.get(k)||null,setItem:(k:string,v:string)=>{data.set(k,v)}}
}
test('the Kite is available to a classmate on first launch and after importing a save',()=>{
 const b=new Journal(shelf())
 assert.deepEqual(b.profile.unlocked,[0,9])
 const old=cleanProfile()
 old.unlocked=[0,2]
 old.model=2
 const saved=restoreJourney(JSON.stringify({...b.run,profile:old}))
 assert.deepEqual(saved.profile.unlocked.slice().sort(),[0,2,9])
 assert.equal(saved.profile.model,2)
 assert.equal(saved.profile.money,old.money)
 const reloaded=restoreJourney(JSON.stringify(saved))
 assert.equal(reloaded.profile.unlocked.filter(id=>id===9).length,1)
})

test('2070 / migrate classic profile without moving, replacing or re-importing the old save slot',()=>{
 const storage=shelf()
 const p=cleanProfile()
 p.ending=1;p.chapter=8;p.stage=0;p.money=23904
 p.model=3;p.unlocked.push(3)
 p.colors[3]=8;p.tune[3]=2;p.finishes[3]=1617
 p.records=[80000,68000,79000]
 const raw=JSON.stringify(p)
 storage.setItem('equator.run.1',raw)
 const b=new Journal(storage)
 assert.equal(b.imported,true)
 assert.equal(b.run.last,undefined)
 assert.equal(b.profile.model,3)
 assert.equal(b.profile.finishes[3],1617)
 assert.deepEqual(b.profile.records,[0,0,0])
 assert.equal(b.profile.chapter,8);assert.equal(b.profile.ending,1)
 b.profile.money+=433
 b.run.actor=3
 assert.ok(b.write())
 assert.equal(storage.data.get('equator.run.1'),raw)
 const next=new Journal(storage)
 assert.equal(next.imported,false)
 assert.equal(next.profile.money,p.money+433)
 assert.equal(next.run.actor,3)
 assert.equal(next.profile.colors[3],8);assert.equal(next.profile.tune[3],2)
})
test('2070 / invalid progress is never overwritten implicitly and failed imports are atomic',()=>{
 const storage=shelf()
 storage.setItem(profileKey,'not json')
 const b=new Journal(storage)
 assert.equal(b.unreadable,true)
 assert.equal(b.write(),false)
 assert.equal(storage.getItem(profileKey),'not json')
 assert.throws(()=>b.apply('{"format":"SG-4"}'))
 assert.equal(storage.getItem(profileKey),'not json')
 const profile=b.profile
 assert.ok(b.apply(JSON.stringify({...cleanProfile(),money:1088})))
 assert.equal(profile,b.profile)
 assert.equal(profile.money,1088)
 assert.equal(b.unreadable,false)
 b.run.last={x:700000,z:0,y:0,yaw:0,hp:1,boost:1,mode:'foot',model:0}
 assert.equal(restoreJourney(JSON.stringify(b.run)).last,undefined)
 assert.throws(()=>b.apply(JSON.stringify({format:'SG-4',profile:1})))
 assert.equal(b.profile.money,1088)
})
test('2070 / malformed graphics, clock mode and player-provided data stay within range',()=>{
 const g=readSettings('{"clock":"Z","hour":65,"weather":"constructor","level":-14,"resolution":"2","look":8,"counter":"true","screen":{"volume":33,"touch":true}}')
 assert.equal(g.weather,'live');assert.equal(g.clock,'sg');assert.equal(g.hour,0)
 assert.equal(g.level,0);assert.equal(g.resolution,1);assert.equal(g.look,2.46)
 assert.equal(g.counter,false);assert.equal(g.screen.volume,1);assert.equal(g.screen.touch,true)
 const storage=shelf()
 const p=preferences()
 p.clock='hold';p.hour=7.346;p.weather='after';p.level=3;p.saturation=1.35
 storage.setItem(visualsKey,JSON.stringify(p))
 const b=new Journal(storage)
 assert.equal(b.visual.weather,'after')
 assert.equal(b.visual.level,3)
 assert.ok(Math.abs(b.visual.hour-7.346)<.00001)
})

// Destination validation runs before a renderer or any city sector exists.
const a=loadCity()
const i=new Island(a)
i.sky.weather='clear'
test('every waypoint lands on its surface with road or overwater guidance',()=>{
 assert.ok(places.length>=157)
 assert.equal(new Set(places.map(s=>s.id)).size,places.length)
 for(const t of places){
  assert.ok(i.visit(landing(t)),t.id)
  const d=dist(i.p,t)
  assert.ok(d<(t.mode==='car'?39:4.6),t.id+' '+d)
  assert.equal(i.p.mode,t.mode)
  assert.ok(Number.isFinite(i.p.y))
  if(t.mode==='boat')assert.ok(i.pavement.wet(i.p.x,i.p.z,i.p.y,true))
  if(t.mode==='foot')assert.equal(i.pavement.wet(i.p.x,i.p.z,i.p.y),false)
  if(t.mode==='boat'||t.mode==='heli'||t.mode==='plane')continue
  if(t.id==='tekong'||t.id==='tekong-base'){
   // There is no road to Tekong from the main island. Check that the
   // local road works, then guide across the sea using a direct bearing.
   const other=byId(t.id==='tekong'?'tekong-base':'tekong')!
   const local=i.n.route(i.p,other)
   assert.ok(local && local.walkOut<180,t.id)
   assert.ok(i.visit(landing(byId('robinson')!)))
   const nav=new Guidance(i)
   nav.set(t)
   assert.equal(nav.route,undefined)
   assert.ok(nav.final && Number.isFinite(nav.course))
   assert.ok(Math.abs(nav.left-dist(i.p,t))<.1)
   continue
  }
  const route=i.n.route(goldenShoe,t)
  assert.ok(route,t.id)
  assert.ok(route.walkOut<320,t.id)
 }
 for(const c of plates)assert.equal(cardAt(c.place)?.index,c.index,c.name)
})
test('2070 / route guidance advances and switches between road and direct modes',()=>{
 const g=new Guidance(i)
 assert.ok(i.visit(landing(byId('robinson')!)))
 const t=byId('ntu')!
 g.set(t)
 const route=g.route!
 assert.ok(route.length>21000&&route.length<29000)
 assert.ok(g.cue>18&&g.next.length)
 const p=route.path
 for(let j=0;j<p.length;j++){
  i.p.x=p[j].x;i.p.z=p[j].z
  g.update(.14)
  assert.ok(Number.isFinite(g.left+g.course))
  assert.ok(g.left>=dist(i.p,t)-1)
 }
 assert.ok(g.final)
 assert.ok(Math.abs(g.left-route.walkOut)<.05)
 assert.ok(i.visit(landing(byId('flight')!)))
 g.update(0)
 assert.equal(g.route,undefined)
 assert.ok(Math.abs(g.left-dist(i.p,t))<.1)
})
