import {test} from 'node:test'
import assert from 'node:assert/strict'
import {join} from 'node:path'
import {Driver,Keys} from '../Sim/driver'
import {newRun} from '../../src/sg/book'
import {cityMap} from '../Sim/world'
import {bikeModel} from '../../src/motion'
import {wrap} from '../../src/math'
import {goldenShoe} from '../../src/sg/island'

test('camera-relative traversal, crowd response and returning to a bike',async()=>{
 const dir=join(process.env.EQUATOR_WORK!,'..','Equator','Content','IsleData')
 const game=new Driver(cityMap(join(dir,'Survey')),dir,newRun())
 try{
  const {i}=game
  i.sky.weather='clear'
  i.sky.setTime('hold',15.5)
  assert.ok(game.enter({point:goldenShoe,mode:'foot',yaw:goldenShoe.yaw}))
  const advance=(n:number,held=0,dx=0)=>{
   for(let f=0;f<n;f++){
    const view=game.step({dt:1/60,held,dx,dy:0,aspect:16/9})
    assert.ok(view.lens.every(Number.isFinite))
    assert.ok(view.rig.every(Number.isFinite))
    assert.equal(view.rig.length,195)
   }
  }
  const p=i.p,yaw=p.yaw
  advance(30,0,.012)
  assert.ok(Math.abs(wrap(i.follow.yaw-yaw)-.36)<.01)
  advance(10,Keys.Back|Keys.Right)
  assert.ok(Math.abs(wrap(p.yaw-i.follow.yaw))<.1)
  const prev=p.odometer
  advance(36,Keys.Forward|Keys.Run)
  assert.ok(p.odometer-prev>2||p.speed>6)
  assert.ok(i.crowd.people.length)
  assert.ok(i.traffic.cars.length)
  game.key('2');advance(1)
  assert.equal(i.active,1)
  game.key('Q');advance(29,Keys.Aim)
  assert.ok(i.street.hands.aiming)
  advance(1,Keys.Aim|Keys.Attack)
  assert.ok(game.career.patrol.heat>0)
  game.career.patrol.clear()
  game.key('Q');advance(32)
  game.key('B');advance(1)
  assert.equal(p.model,bikeModel)
  assert.equal(p.mode,'car')
  advance(65,Keys.Forward)
  assert.ok(p.speed>0)
  console.log('Kite before exit',p.kmh,p.air)
  if(p.kmh>35){
   game.key('F')
   assert.equal(p.mode,'car')
   assert.ok(game.note.includes('35'))
  }
  for(let j=0;j<140&&(p.kmh>6||p.air);j++)advance(1,Keys.Space)
  game.key('F');advance(1)
  console.log('Kite after braking',p.kmh,game.note)
  assert.equal(p.mode,'foot')
  const visit=JSON.parse(game.snapshot())
  assert.equal(visit.actor,1)
  assert.equal(visit.last.mode,'foot')
  assert.ok(Number.isFinite(visit.last.yaw))
 }finally{game.dispose()}
})
