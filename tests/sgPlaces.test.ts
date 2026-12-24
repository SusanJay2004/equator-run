import {test} from 'node:test'
import assert from 'node:assert/strict'
import {places,byId} from '../src/sg/places'
import {galleryDoor,collection,lotLevel,photoNumber,walkY} from '../src/sg/lotusPlan'
import {plates} from '../src/sg/cards'
import type {Pose} from '../src/math'

test('Every named fast travel point has a single canonical link, including the two ways to fly over the bay',()=>{
 const seen=new Set<string>()
 for(const p of places){
  assert.ok(!seen.has(p.id),'duplicate '+p.id)
  seen.add(p.id)
  assert.equal(byId(p.id),p,p.id)
 }
 assert.equal(byId('flight')?.mode,'heli')
 assert.equal(byId('wing')?.mode,'foot')
 assert.equal(byId('glide')?.id,'wing')
 for(const n of [1,2,3])assert.equal(byId('flight='+n)?.x,byId('wing')?.x)
})
test('Each gallery location opens its own postcard, and the lower path cannot open the upper wall',()=>{
 assert.equal(byId('gallery'),galleryDoor)
 assert.equal(plates.length,collection.length)
 for(const [i,{spot}] of collection.entries()){
  assert.ok(plates[i].place)
  assert.equal(photoNumber(spot as Pose),i)
  assert.equal(photoNumber({...spot,yaw:0,y:0}),-1)
  assert.equal(lotLevel(spot.x,spot.z),walkY)
  assert.equal(byId('gallery='+(i+1)),spot)
 }
})
