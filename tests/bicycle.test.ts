import {test} from 'node:test'
import assert from 'node:assert/strict'
import {Game} from '../src/game'
import {World} from '../src/world'
import {neutral,cars,cycleModel,Driver} from '../src/vehicles'
import {eastShelter} from '../src/eastLots'
import {katongEntry} from '../src/eastTravel'
import {ridingLine,clubGate,bicycleCorner,trailLights} from '../src/marinePark'
import {readPeloton,Peloton} from '../src/peloton'
import {supporters,recreational,ridersOnPath} from '../src/eastRiders'
import {dist} from '../src/math'
import {lawn,surf,eastSurface} from '../src/katong'
import {onSand,Tracks,type Mark} from '../src/tracks'
import {packet,validState} from '../src/link'
import {jersey,helmet} from '../src/roadCrew'
import {bicycle} from '../src/fixedGear'
import {Batch} from '../src/geometry'
const w=new World()
test('club counter has shelter, a walkable central approach and an out-and-back rental',()=>{
 assert.equal(katongEntry('#peloton'),6)
 const g=new Game(w),p=g.p
 assert.ok(g.visitEast(6,true))
 assert.equal(g.easternDoor?.key,'velo')
 for(let z=659.19;z<clubGate.z;z+=.113){
  const q={x:clubGate.x,z}
  assert.ok(w.canStand(q,.402))
  if(z<660.71)assert.ok(eastShelter(q))
  if(z>661.13)assert.ok(!eastShelter(q))
 }
 for(const j of [-1,1])assert.ok(w.inside({x:bicycleCorner.x+j*6,z:bicycleCorner.z+3.523},.191,.141))
 g.use();assert.equal(g.east.page,'velo')
 g.profile.rides.kit=4
 assert.ok(g.hireCycle());assert.ok(p.bicycle)
 assert.equal(p.color,4);assert.equal(p.model,cycleModel)
 const pos=p.pose()
 assert.ok(ridingLine(pos))
 g.toggleVehicle()
 assert.equal(p.mode,'foot')
 assert.ok(g.parked.some(v=>v.model===cycleModel))
 g.toggleVehicle()
 assert.equal(p.mode,'car');assert.ok(p.bicycle);assert.equal(p.color,4)
 assert.ok(dist(pos,p)<.031)
 const k={...neutral(),gas:1}
 for(let i=0;i<220;i++)g.update(k,1/90)
 assert.ok(p.kmh>11&&p.legs.cadence>61)
 assert.ok(validState(packet(p)))
 assert.ok(!validState({...packet(p),model:cars.length}))
})
test('race recovery, dismount, results and retry keep the bike independent of garage ownership',()=>{
 const g=new Game(w),p=g.p
 g.visitEast(6);const car=g.profile.model
 g.startJob('cycle',5);g.startJob('cycle',0,true)
 assert.ok(!g.inRun)
 g.startJob('cycle',2)
 assert.ok(g.cycle&&p.bicycle);assert.equal(g.job?.elapsed,-3)
 assert.ok(!g.hireCycle());assert.ok(!g.hireSidecar())
 const k={...neutral(),gas:1}
 for(let i=0;i<620;i++)g.update(k,1/90)
 assert.ok(g.cycle.self.s>2&&g.remaining<188)
 g.reset()
 assert.equal(g.cycle.self.s,0)
 g.toggleVehicle()
 assert.ok(!g.inRun&&p.bicycle)
 const before=g.profile.money
 g.startJob('cycle',2)
 const storm=g.cycle
 for(let i=0;i<10000&&g.cycle;i++){
  const a=g.cycle
  g.update({...k,boost:!p.legs.fatigue&&(a.time<8||a.delta<42)},1/90)
 }
 assert.ok(storm.finished)
 const r=g.east.lastRace!
 assert.equal(r.points,25)
 assert.equal(r.rank,r.cards.find(m=>m.name==='林岚')!.rank)
 assert.equal(r.cards.map(c=>c.prizes.reduce((s,n)=>s+n,0)).reduce((s,n)=>s+n,0),55)
 assert.equal(g.profile.money,before+r.reward)
 assert.deepEqual(g.profile.rides,readPeloton(g.profile.rides))
 assert.equal(g.profile.rides.stars[2],3)
 assert.equal(g.profile.model,car);assert.ok(!g.profile.unlocked.includes(cycleModel))
 assert.equal(g.east.page,'podium');assert.equal(g.pausedFor,'east')
 assert.equal(p.speed,0);assert.ok(p.bicycle)
})
test('race marshals remain out of the lanes, weekend riders turn on both pads',()=>{
 for(let k=0;k<ridersOnPath;k++)for(let t=0;t<420;t+=.219){
  const q=recreational(k,t)
  assert.ok(w.canStand(q,.374),'Rider '+q.x+','+q.z)
  const next=recreational(k,t+.001)
  assert.ok(dist(q,next)<.022,'discontinuity '+t+' '+q.x)
 }
 for(const id of [0,1,2]){
  const a=new Peloton(id,0)
  let count=0
  supporters(a,clubGate,1000,73,q=>{
   count++
   assert.ok(!ridingLine(q))
   assert.ok(!w.inside(q,.34,q.y),q.x+','+q.z)
   assert.ok(trailLights.every(p=>dist(p,q)>.655))
  })
  assert.ok(count>39)
 }
})
test('sea breeze sand holds narrow freewheel marks and two alternating sets of shoeprints',()=>{
 const x=1934,z=(lawn(x)+surf(x))*.5,trail=new Tracks(),out:Mark[]=[]
 const p=new Driver({x,y:eastSurface({x,z}),z,yaw:Math.PI/2})
 p.model=cycleModel
 assert.ok(onSand(p))
 assert.ok(!onSand({x,z:lawn(x)-2}))
 for(let i=0;i<40;i++){
  p.x=x+i*.107;trail.advance(p,i/60,m=>out.push(m))
 }
 assert.ok(out.length>=7&&out.every(q=>q.span===.079&&q.kind===2))
 p.mode='foot'
 for(let i=0;i<45;i++){
  p.x+=.044;p.step=i*.3;trail.advance(p,1+i/60,m=>out.push(m))
 }
 assert.equal(out.filter(q=>Math.abs(q.kind)===1).length,4)
})
test('fine and coarse gear in all six colours packs finite geometry for the worker and showroom',()=>{
 for(let i=0;i<6;i++)for(const high of [true,false]){
  const b=bicycle(new Batch(),i,false,high)
  jersey(b,i,i,high);helmet(b,i,i,high)
  const data=b.pack()
  assert.ok(data.coords.every(Number.isFinite))
  assert.ok(data.indices.length>4000)
 }
})
