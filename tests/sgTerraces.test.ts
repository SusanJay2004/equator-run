import {test} from 'node:test'
import assert from 'node:assert/strict'
import {offset,dist2} from '../src/math'
import {byId,places} from '../src/sg/places'
import {atSight,views,bell} from '../src/sg/outlook'
import {inSkyPool,skyPool,hotel,levelAt} from '../src/sg/highTide'
import {launchPads,terraces} from '../src/sg/airspace'
import {waterLine,poolLevel,katong} from '../src/sg/venues/basin'

test('2070 / every map link is unambiguous, including the two levels of Imbiah',()=>{
 assert.equal(new Set(places.map(t=>t.id)).size,places.length)
 for(const t of places)assert.equal(byId(t.id),t)
 assert.equal(byId('imbiah')?.group,'缆车')
 assert.equal(byId('rainbell'),terraces[0])
 for(const [n,t] of terraces.entries()){
  assert.equal(levelAt({...t,y:t.y!}),n)
  assert.equal(levelAt({...t,y:0}),-1)
  assert.equal(atSight(launchPads[n]),undefined)
 }
})
test('2070 / the rotated rooftop tank, Katong baths and street use separate levels',()=>{
 const {x,y,z,yaw,width,length}=skyPool
 assert.equal(poolLevel(x,y,z),y)
 assert.equal(poolLevel(katong.x,katong.y,katong.z),waterLine)
 assert.equal(poolLevel(x,0,z),undefined)
 assert.ok(!inSkyPool(x,z,6))
 assert.ok(!inSkyPool(x,z))
 for(const a of [-1,0,1])for(const b of [-1,0,1]){
  const p=offset(skyPool,yaw,a*(length/2-.054),b*(width/2-.054))
  assert.ok(inSkyPool(p.x,p.z,hotel.y))
  if(!a&&!b)continue
  const q=offset(skyPool,yaw,a*(length/2+.01),b*(width/2+.01))
  assert.ok(!inSkyPool(q.x,q.z,hotel.y))
 }
})
test('2070 / each instrument can be identified at its eyepiece without intercepting the lift',()=>{
 assert.equal(atSight({...bell,y:bell.y!}),bell)
 assert.equal(byId('chime'),bell)
 for(const [i,{deck,spot:t,glass}] of views.entries()){
  assert.equal(byId('scope='+(i+1)),t)
  assert.equal(levelAt({...t,y:t.y!}),deck)
  assert.equal(atSight({...t,y:t.y!}),t)
  assert.ok(!atSight({...t,y:0}))
  assert.ok(dist2(t,glass)<4)
 }
})
