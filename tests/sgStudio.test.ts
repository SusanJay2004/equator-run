import assert from 'node:assert/strict'
import {test} from 'node:test'
import {loadCity} from '../tools/sg/read'
import {Island} from '../src/sg/island'
import {landing,byId} from '../src/sg/places'
import {jadeLocation,redLocation} from '../src/sg/venues/locations'
import {invalidSpot} from '../src/sg/footing'
import {offset,clamp} from '../src/math'
import {Matinee} from '../src/matinee'
import {scanNegative} from '../src/filmClock'
import {completeTrilogy,restoreCard} from '../src/marquee'
const a=loadCity(),city=new Island(a),ground=city.pavement
const red=redLocation(city),jade=jadeLocation()
test('2070 / Katong film unit opens on the pavement and stays clear of shop houses around seven bends',()=>{
 const door=byId('rivoli')!
 assert.ok(city.visit(landing(door)))
 const s=red.strip
 assert.equal(s.bends.length,7)
 assert.ok(s.length>2860&&s.length<2900)
 assert.equal(red.shots.length,15)
 for(let t=0;t<s.duration;t+=.042){
  for(const bias of [-1,-.75,-.625,-.32,0,.32,.625,.75,1]){
   const q=s.at(t,bias)
   assert.ok(!ground.wet(q.x,q.z,q.y))
   for(const k of [-1,1])for(const w of [-.99,.99])for(const lean of [-1,1]){
    const v=offset(q,q.yaw+lean*.083+clamp(q.turn*1.72,-1,1)*.466,k*2.485,w)
    if(invalidSpot(a,v.x,q.y+.06,v.z))assert.fail('Obstacle in shot at '+[t,bias,lean,v.x,v.z].join(' '))
   }
  }
 }
})
test('2070 / East Coast shoot leaves room for the other boats on both sides',()=>{
 const s=jade.strip
 assert.ok(s.length>2000&&s.length<2100)
 for(let t=0;t<s.duration;t+=.053)for(const u of [-7,-4,-1,0,1,4,7]){
  const q=s.at(t,u)
  assert.ok(ground.wet(q.x,q.z,-1.374,true))
 }
})
test('2070 / the three location shoots develop once, unlock the roadster and supply full and edited prints',()=>{
 const card=restoreCard(),k={steer:0,gas:0,brake:false}
 for(const [id,location] of [jade,red,undefined].entries()){
  const f=new Matinee(id,true,'live',undefined,location)
  for(let i=0;i<16000&&!f.end;i++){
   const b=f.current
   k.brake=false
   if(b){
    f.aim=b.lane
    if(b.hold)k.brake=f.clock>b.t-b.hold-.15
    else if(f.clock>=b.t)f.tap(b.slot)
   }
   f.tick(k,1/90)
  }
  assert.equal(f.results.length,[14,15,24][id])
  const print=f.develop(card)
  assert.ok(print&&print.grade>=94)
  assert.equal(f.develop(card),undefined)
  assert.equal(completeTrilogy(card),id===2)
  for(const version of ['trail','film'] as const){
   const replay=new Matinee(id,true,version,print,location)
   const negative=scanNegative(replay)
   const duration=negative.duration
   assert.ok(version==='film'?Math.abs(duration-f.limit)<.58:duration>=17&&duration<25)
   assert.ok(negative.frames.every(q=>Number.isFinite(q.clock+q.speed+q.steer+q.skid)))
   assert.equal(replay.first,true)
  }
 }
})
