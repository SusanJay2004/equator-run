import {test} from 'node:test'
import assert from 'node:assert/strict'
import {World,district} from '../src/world'
import {at,dist,heading} from '../src/math'
import {Driver,neutral} from '../src/vehicles'
import {axis,gelamGate,lots,shopNav,shopLevel,masjid,palmSites,gelamTables} from '../src/gelam'
import {gelamCrowd,hosts} from '../src/gelamPeople'

const w=new World()
test('All 80 retail bays have working approaches, a roof above, and a solid counter',()=>{
 assert.equal(lots.length,80)
 assert.equal(new Set(lots.map(l=>l.goods)).size,6)
 assert.equal(district(gelamGate.x,gelamGate.z),'gelam')
 for(const b of lots){
  const u=shopNav(b,-1.259)
  const p=new Driver({...u,y:w.ground(u),yaw:b.yaw+Math.PI})
  p.mode='foot'
  const k={...neutral(),view:p.yaw,gas:1}
  assert.ok(w.canStand(u,p.radius),'Street at '+b.id)
  for(let i=0;i<101;i++)p.update(w,k,0,1/90)
  assert.ok(dist(shopNav(b,1.98),p)<.08,'Counter at '+b.id+' stopped player at '+dist(b,p))
  assert.ok(w.inside(p,.06,shopLevel+.3))
  assert.equal(w.inside(p,p.radius,p.y),false)
  assert.ok(w.canStand(hosts(b),.34))
 }
})
test('Cross the quarter on foot. The three central sightlines and the cross lane stay open',()=>{
 for(const x of [axis-45.5,axis,axis+45.5]){
  for(let z=-307;z>=-386;z-=.22)assert.ok(w.canStand(at(x,z),.51),x+' / '+z)
 }
 for(let x=627;x<806;x+=.375)assert.ok(w.canStand(at(x,-345),.541))
 assert.ok(w.inside(masjid,.1,36))
 for(const p of [...palmSites,...gelamTables])assert.ok(w.inside(p,.1))
})
test('People circulating between Haji Lane, the square and Arab Street never walk through walls or tables',t=>{
 let n=0
 for(let i=0;i<1425;i++){
  gelamCrowd(at(axis,-377),i*.225,i%2,person=>{
   const r=person.sit?.007:.267
   if(w.inside(person,r,person.y))assert.fail('Wall overlap, pedestrian '+JSON.stringify(person))
   assert.ok(Number.isFinite(person.step+person.yaw))
   n++
  })
 }
 assert.ok(n>95000)
 t.diagnostic(n+' pedestrian samples')
})
