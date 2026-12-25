import {test} from 'node:test'
import assert from 'node:assert/strict'
import {loadCity} from '../tools/sg/read'
import {Batch} from '../src/geometry'
import {dist} from '../src/math'
import {Island} from '../src/sg/island'
import {Pavement} from '../src/sg/pavement'
import {Guidance} from '../src/sg/guidance'
import {landing,byId} from '../src/sg/places'
import {cleanProfile} from '../src/save'
import {WestPort} from '../src/sg/life/yard'
import {containers,stackMesh,berthPoint,yardPoint,eastGate,paving,containerHeight} from '../src/sg/tuasPlan'

const i=new Island(loadCity()),nav=new Guidance(i),p=i.p,db=cleanProfile()
const make=()=>{
 const r=new WestPort({i,nav,db,note:()=>{}},{kind:'yard',id:0})
 assert.ok(i.visit(landing(r.start)))
 r.begin()
 assert.ok(dist(p,eastGate)>6)
 return r
}
test('Each visible cargo wall has a physical top, four blocking sides and clear approach aisles',()=>{
 const b=new Batch(),mesh=new Pavement()
 for(const t of containers)stackMesh(b,t)
 // Include palette bytes which would denote non-solid effects in the regular shader.
 for(const j of [13,14,23,33,39,41,136,138,149,152])b.box(j*5,2,0,2,4,2,0xffffff,j)
 const shape=b.geometry(true)
 const remove=mesh.register(shape,false,true)
 for(const t of containers){
  const at=berthPoint(t),h=t.levels*containerHeight+paving
  mesh.update(at)
  assert.ok(Math.abs(h-mesh.surface(at.x,at.z,h))<.001)
  for(const [dx,dz] of [[0,1],[0,-1],[1,0],[-1,0]]){
   const x=at.x+dx*t.w*.5,z=at.z+dz*t.d*.5
   const from={x:x+dx*1.5,y:1.569,z:z+dz*1.5}
   const d=mesh.trace(from,{...at,y:from.y})
   assert.ok(Math.abs(d-1.5)<.002,JSON.stringify({t,d}))
   assert.equal(mesh.bump(from.x,paving,from.z,.35).push,0)
   const m=mesh.bump(x+dx*.09,paving,z+dz*.09,.35)
   assert.ok(m.push>.239&&m.x*dx+m.z*dz>.99)
  }
 }
 for(const j of [13,14,23,33,39,41,136,138,149,152]){
  mesh.update({x:j*5,z:0})
  assert.ok(mesh.bump(j*5+1.1,0,0,.35).push>.24)
 }
 remove()
 assert.equal(mesh.bump(13*5+1.1,0,0,.35).push,0)
 shape.dispose()
})
test('Walking guidance reaches all three scans and the car without crossing a container',()=>{
 const r=make()
 for(let j=0;j<=3;j++){
  r.gate=j
  const route=r.goal.walk!()
  assert.ok(dist(route[0],p)<.01)
  assert.ok(dist(route.at(-1)!,r.goal)<.01)
  for(let k=1;k<route.length;k++){
   assert.ok(r.yard.clear(yardPoint(route[k-1]),yardPoint(route[k]),.338))
  }
  p.place({...r.goal,yaw:0,y:paving})
 }
 r.release()
})
for(const alert of [0,2]){
 test('Tuas F2 / '+(alert?'two interference gates':'silent delivery and bonus')+' / one settlement',()=>{
  const r=make(),cash=db.money,quiet=db.quiet,vaults=db.vaults
  r.yard.alarms=alert
  const land=(index:number)=>p.place({...r.stops[index],yaw:0,y:r.stops[index].y??paving})
  for(const v of r.yard.guards)v.stun=30
  for(let j=0;j<3;j++){
   land(j)
   assert.ok(r.act('use'))
   assert.ok(r.yard.copying)
   if(j===0){
    p.place(eastGate);r.step(.027,i.input);assert.ok(!r.yard.copying)
    land(j);r.act('use')
   }
   for(let k=0;k<44;k++)r.step(1/30,i.input)
   assert.equal(r.gate,j+1)
  }
  land(3);r.act('toggle')
  assert.equal(p.mode,'car');assert.equal(r.gate,4)
  assert.equal(r.watch.heat,alert?4:1)
  assert.ok(r.watch.cars.length)
  assert.ok(r.watch.cars.every(c=>Math.abs(c.x-p.x)<.2&&c.z>p.z+21))
  land(4);r.step(1/30,i.input)
  land(5);r.step(1/30,i.input)
  if(alert){
   assert.equal(r.gate,6)
   assert.ok(r.watch.heat>0)
   land(6);r.step(1/30,i.input)
  }
  assert.equal(r.watch.heat,0)
  assert.equal(r.gate,7)
  land(7);r.step(1/30,i.input)
  assert.ok(r.report?.win)
  assert.equal(r.report.pay,2200+(alert?0:1200)+Math.round((r.limit-r.elapsed)*3))
  r.step(2,i.input)
  assert.equal(db.quiet,quiet+(alert?0:1))
  assert.equal(db.vaults,vaults+1)
  assert.equal(db.money,cash+r.report.pay)
  r.release()
  assert.equal(nav.goal,undefined)
 })
}
test('F2 Avenue connects to the quay in both directions with a walk of less than ten metres',()=>{
 const quay=byId('quayside')!,city=byId('robinson')!
 const inbound=i.n.route(city,quay)!,outbound=i.n.route(quay,city)!
 assert.ok(inbound.accessOut!>360&&inbound.walkOut<10)
 assert.ok(outbound.accessIn!>360&&outbound.walkIn<10)
 assert.ok(dist(inbound.end,outbound.start)<.01)
 assert.ok(dist(inbound.path.at(-2)!,outbound.path[1])<10)
 assert.equal(i.n.route(eastGate,quay)?.legs.length,0)
})
test('The container yard timer cannot charge a failed extraction to the player',()=>{
 const cash=db.money,r=make()
 r.elapsed=r.limit-.015
 r.step(1/30,i.input)
 assert.equal(r.report?.win,false)
 assert.equal(db.money,cash)
 assert.equal(nav.goal,undefined)
 r.release()
})
