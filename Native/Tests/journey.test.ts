import {test} from 'node:test'
import assert from 'node:assert/strict'
import {join} from 'node:path'
import {newRun} from '../../src/sg/book'
import {byId} from '../../src/sg/places'
import {goldenShoe} from '../../src/sg/island'
import {Driver} from '../Sim/driver'
import {cityMap} from '../Sim/world'
import {JourneyMap,nearby,walkIn} from '../Sim/itinerary'

test('a traveller can find a street, mark the sea, drive a route or visit the university and enter a shop',()=>{
 const dir=join(process.env.EQUATOR_WORK!,'..','Equator','Content','IsleData')
 const g=new Driver(cityMap(join(dir,'Survey')),dir,newRun())
 const {i}=g
 try{
  i.sky.weather='cloud'
  assert.ok(g.enter({point:goldenShoe,mode:'car',yaw:goldenShoe.yaw}))
  const t=new JourneyMap(g)
  t.filter('robinson road')
  assert.ok(t.rows.some(r=>r.title.toLowerCase()==='robinson road'))
  t.filter('ntu')
  assert.equal(t.dest?.id,'ntu')
  assert.equal(t.route(),'')
  assert.equal(g.nav.goal?.id,'ntu')
  assert.ok(t.pin(1e9,-400))
  const point=byId('nus')!
  assert.equal(t.pin(point.x,point.z),'')
  assert.equal(t.dest?.id,'pin')
  t.filter('1.28360, 103.8510')
  assert.equal(t.dest?.group,'选点')
  t.filter('国立大学')
  assert.equal(t.travel(16/9),'')
  assert.ok(Math.hypot(i.p.x-point.x,i.p.z-point.z)<20)
  const shops=nearby(g)
  assert.ok(shops.length>=5)
  const shop=shops.find(q=>q.kind==='bookshop')??shops[0]
  assert.equal(walkIn(g,shop),'')
  assert.ok(g.room)
  g.key('Escape')
  assert.ok(!g.room)
  i.p.air=false
  g.career.patrol.alert(2,'patrol')
  assert.ok(t.travel(16/9))
  assert.ok(walkIn(g,shop))
 }finally{g.dispose()}
})
